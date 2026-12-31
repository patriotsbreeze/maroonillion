import "server-only";
import { ConditionalCheckFailedException, DynamoDBClient, TransactionCanceledException } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, paginateQuery, PutCommand, QueryCommand, TransactWriteCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import { awsCredentialsProvider } from "@vercel/oidc-aws-credentials-provider";
import { Fresh, later } from "./fresh";
import { standings, type Finished, type Opened, type PickRow, type RunKey, type RunRow, type Store } from "./store";

/** Vercel's Cleveland region (cle1, see vercel.json) is the same place, so a call takes a few milliseconds. */
const REGION = "us-east-2";
type Item = Record<string, unknown>;

/**
 * One table, five kinds of item:
 *   run#<day>#<player>  run        the run with its picks: s0 started, a0 answer, p0 points, t0 answered, then s1...
 *   board#<day>         <player>   name, house and score, written when the run ends
 *   tally#<prompt>      =<answer>  how many people gave this answer
 *   report#<prompt>     <guess>    how many people say this guess should have counted
 *   feedback#0          <player>   what a day 0 tester thought, the latest
 */
export class DynamoStore implements Store {
  private db: DynamoDBDocumentClient;
  /** For counters. A second try could count twice, and missing one is better. */
  private once: DynamoDBDocumentClient;
  /** Who finished each day, and how each prompt was answered. */
  private days = new Fresh<Map<string, Finished>>(5000);
  private counts = new Fresh<Record<string, number>>(5000);
  constructor(private table: string) {
    const roleArn = process.env.AWS_ROLE_ARN;
    const limits = (requestTimeout: number) => ({ region: REGION, requestHandler: { connectionTimeout: 800, requestTimeout, throwOnRequestTimeout: true } });
    // On Vercel each server trades a short-lived pass for access, so there is no AWS key to leak. Signing in gets longer than a read or a write.
    const access = roleArn ? { credentials: awsCredentialsProvider({ roleArn, clientConfig: { ...limits(1500), maxAttempts: 2 } }) } : {};
    this.db = DynamoDBDocumentClient.from(new DynamoDBClient({ ...limits(700), ...access, maxAttempts: 3 }));
    // The same sign-in and connections, so that a server pays for them once.
    const { credentials, requestHandler } = this.db.config;
    this.once = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION, credentials, requestHandler, maxAttempts: 1 }));
  }
  private key = (r: RunKey) => ({ pk: `run#${r.day}#${r.player}`, sk: "run" });

  async warm() { await this.db.send(new GetCommand({ TableName: this.table, Key: { pk: "warm", sk: "warm" } })); }

  /** Writes if the condition holds. Returns the item: as it is now, or if the condition failed, as it was already. */
  private async change(key: Item, set: Item, condition: string, extra: Item = {}): Promise<{ done: boolean; item: Item | null }> {
    const names = Object.keys(set);
    try {
      const { Attributes } = await this.db.send(new UpdateCommand({
        TableName: this.table, Key: key, ReturnValues: "ALL_NEW", ConditionExpression: condition,
        UpdateExpression: `SET ${names.map((n) => `#${n} = :${n}`).join(", ")}`,
        ExpressionAttributeNames: Object.fromEntries(names.map((n) => [`#${n}`, n])),
        ExpressionAttributeValues: { ...Object.fromEntries(names.map((n) => [`:${n}`, set[n]])), ...extra },
        ReturnValuesOnConditionCheckFailure: "ALL_OLD",
      }));
      return { done: true, item: Attributes ?? null };
    } catch (e) {
      if (e instanceof ConditionalCheckFailedException) return { done: false, item: e.Item ? unmarshall(e.Item) : null };
      throw e;
    }
  }
  private async all(pk: string, strong = false): Promise<Item[]> {
    const out: Item[] = [];
    for await (const page of paginateQuery({ client: this.db }, {
      TableName: this.table, KeyConditionExpression: "pk = :pk", ExpressionAttributeValues: { ":pk": pk }, ConsistentRead: strong,
    })) out.push(...(page.Items ?? []));
    return out;
  }
  private async add(pk: string, sk: string) {
    await this.once.send(new UpdateCommand({ TableName: this.table, Key: { pk, sk }, UpdateExpression: "ADD n :one", ExpressionAttributeValues: { ":one": 1 } }));
  }

  async openRun(r: RunKey, first?: { prompt: string; now: number }) {
    let item: Item = { ...this.key(r), id: r.id, day: r.day, player: r.player, ...(first ? { s0: first.now, q0: first.prompt } : {}) };
    try {
      await this.db.send(new PutCommand({ TableName: this.table, Item: item, ConditionExpression: "attribute_not_exists(pk)", ReturnValuesOnConditionCheckFailure: "ALL_OLD" }));
    } catch (e) {
      if (!(e instanceof ConditionalCheckFailedException) || !e.Item) throw e;
      item = unmarshall(e.Item);
    }
    return this.opened(r, item);
  }
  async peekRun(r: RunKey) {
    const { Item: item } = await this.db.send(new GetCommand({ TableName: this.table, Key: this.key(r), ConsistentRead: true }));
    return item ? this.opened(r, item) : null;
  }
  private opened(r: RunKey, item: Item): Opened {
    const run: RunRow = {
      id: item.id as string, day: r.day, player_id: r.player, name: null, house: null,
      score: (item.score as number) ?? 0, finished_at: (item.done as string) ?? null,
    };
    const picks: PickRow[] = [];
    for (const k of Object.keys(item)) {
      const idx = Number(/^s(\d+)$/.exec(k)?.[1] ?? -1);
      if (idx >= 0) picks.push({
        run_id: run.id, idx, prompt_id: item[`q${idx}`] as string, started_at: new Date(item[k] as number).toISOString(),
        answer: (item[`a${idx}`] as string) ?? null, points: (item[`p${idx}`] as number) ?? null, answered_at: (item[`t${idx}`] as string) ?? null,
      });
    }
    return { run, picks: picks.sort((a, b) => a.idx - b.idx) };
  }
  async startPick(r: RunKey, i: number, prompt: string, now: number) {
    // If the write that opened the run was lost, this one opens it.
    const { done, item } = await this.change(this.key(r), { id: r.id, day: r.day, player: r.player, [`s${i}`]: now, [`q${i}`]: prompt },
      `(attribute_not_exists(id) OR id = :id) AND attribute_not_exists(s${i})`);
    if (done) return now;
    if (item?.id !== r.id) throw new Error("no such run");
    return item[`s${i}`] as number;
  }
  async lockPick(r: RunKey, i: number, answer: string | null, points: number, now: number) {
    const { done, item } = await this.change(this.key(r), { [`a${i}`]: answer, [`p${i}`]: points, [`t${i}`]: new Date(now).toISOString() },
      `id = :id AND attribute_exists(s${i}) AND attribute_not_exists(t${i})`, { ":id": r.id });
    if (!done) {
      if (item?.id !== r.id || !item[`t${i}`]) throw new Error("no such pick");
      return { answer: item[`a${i}`] as string | null, points: item[`p${i}`] as number };
    }
    const prompt = item![`q${i}`] as string, given = answer ?? "";
    this.counts.edit(prompt, (c) => { c[given] = (c[given] ?? 0) + 1; });
    await later(() => this.add(`tally#${prompt}`, `=${given}`));
    return { answer, points };
  }
  async finish(r: RunKey, name: string | null, house: string | null, now: number, known?: number, tries = 4): Promise<number> {
    let score = known ?? 0;
    if (known === undefined) {
      const { Item: item } = await this.db.send(new GetCommand({ TableName: this.table, Key: this.key(r), ConsistentRead: true }));
      if (item?.id !== r.id) throw new Error("no such run");
      if (item.done) return item.score as number;
      score = Object.keys(item).reduce((s, k) => s + (/^p\d+$/.test(k) ? (item[k] as number) : 0), 0);
    }
    const at = new Date(now).toISOString();
    try {
      // Both or neither, so nobody finishes without a place on the board.
      await this.db.send(new TransactWriteCommand({ TransactItems: [
        { Update: { TableName: this.table, Key: this.key(r), UpdateExpression: "SET done = :at, score = :score",
          ConditionExpression: "id = :id AND attribute_not_exists(done)", ExpressionAttributeValues: { ":at": at, ":score": score, ":id": r.id } } },
        { Put: { TableName: this.table, Item: { pk: `board#${r.day}`, sk: r.player, name, house, score, at } } },
      ] }));
      this.days.edit(String(r.day), (d) => { d.set(r.player, { name, house, score, at }); });
    } catch (e) {
      if (!(e instanceof TransactionCanceledException) || tries <= 1) throw e;
      // Another tab is finishing the same run. Look again: if it got there first, its score stands.
      await new Promise((ok) => setTimeout(ok, 40 + Math.random() * 120));
      return this.finish(r, name, house, now, undefined, tries - 1);
    }
    return score;
  }
  async tally(prompt: string) {
    return this.counts.get(prompt, async () => Object.fromEntries((await this.all(`tally#${prompt}`)).map((x) => [(x.sk as string).slice(1), x.n as number])), 30000);
  }
  private async finished(day: number, stale = 0): Promise<Finished[]> {
    const rows = await this.days.get(String(day), async () => new Map((await this.all(`board#${day}`, true)).map((x) => [x.sk as string, {
      name: (x.name as string) ?? null, house: (x.house as string) ?? null, score: x.score as number, at: x.at as string,
    }])), stale);
    return [...rows.values()];
  }
  async board(day: number) { return standings(await this.finished(day)); }
  async rank(day: number, score: number) {
    // This player is already in the copy in memory, so a slightly old one is good enough to rank against.
    const done = await this.finished(day, 15000);
    return { above: done.filter((x) => x.score > score).length, players: done.length };
  }
  async report(prompt: string, guess: string) {
    const pk = `report#${prompt}`;
    const { Count = 0, Items = [] } = await this.db.send(new QueryCommand({ TableName: this.table, KeyConditionExpression: "pk = :pk", ExpressionAttributeValues: { ":pk": pk }, ProjectionExpression: "sk" }));
    // At most 300 different guesses a prompt, so that nobody can bury the real ones.
    if (Count < 300 || Items.some((x) => x.sk === guess)) await this.add(pk, guess);
  }
  async feedback(player: string, text: string, now: number) {
    await this.db.send(new PutCommand({ TableName: this.table, Item: { pk: "feedback#0", sk: player, text, at: new Date(now).toISOString() } }));
  }
}
