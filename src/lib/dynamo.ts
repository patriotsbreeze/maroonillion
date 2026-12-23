import "server-only";
import { ConditionalCheckFailedException, DynamoDBClient, TransactionCanceledException } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, paginateQuery, PutCommand, QueryCommand, TransactWriteCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import { awsCredentialsProvider } from "@vercel/oidc-aws-credentials-provider";
import { standings, type Finished, type PickRow, type RunKey, type RunRow, type Store } from "./store";

/** Vercel's Cleveland region (cle1, see vercel.json) is the same place, so a call takes a few milliseconds. */
const REGION = "us-east-2";
type Item = Record<string, unknown>;

/**
 * One table, four kinds of item:
 *   run#<day>#<player>  run        the run with its picks: s0 started, a0 answer, p0 points, t0 answered, then s1...
 *   board#<day>         <player>   name, house and score, written when the run ends
 *   tally#<prompt>      =<answer>  how many people gave this answer
 *   report#<prompt>     <guess>    how many people say this guess should have counted
 */
export class DynamoStore implements Store {
  private db: DynamoDBDocumentClient;
  /** For counters. A second try could count twice, and missing one is better. */
  private once: DynamoDBDocumentClient;
  /** Who finished each day, kept for a few seconds so that a crowd opening the board costs one read. */
  private recent = new Map<number, { until: number; rows: Promise<Map<string, Finished>> }>();
  constructor(private table: string) {
    const roleArn = process.env.AWS_ROLE_ARN;
    const quick = { region: REGION, requestHandler: { connectionTimeout: 800, requestTimeout: 1500, throwOnRequestTimeout: true } };
    // On Vercel each server trades a short-lived pass for access, so there is no AWS key to leak.
    const access = roleArn ? { credentials: awsCredentialsProvider({ roleArn, clientConfig: { ...quick, maxAttempts: 2 } }) } : {};
    this.db = DynamoDBDocumentClient.from(new DynamoDBClient({ ...quick, ...access, maxAttempts: 3 }));
    this.once = DynamoDBDocumentClient.from(new DynamoDBClient({ ...quick, ...access, maxAttempts: 1 }));
  }
  private key = (r: RunKey) => ({ pk: `run#${r.day}#${r.player}`, sk: "run" });

  /** Writes if the condition holds. If it does not, returns the item that was already there. */
  private async change(key: Item, set: Item, condition: string, extra: Item = {}): Promise<{ done: boolean; old: Item | null }> {
    const names = Object.keys(set);
    try {
      await this.db.send(new UpdateCommand({
        TableName: this.table, Key: key, ConditionExpression: condition,
        UpdateExpression: `SET ${names.map((n) => `#${n} = :${n}`).join(", ")}`,
        ExpressionAttributeNames: Object.fromEntries(names.map((n) => [`#${n}`, n])),
        ExpressionAttributeValues: { ...Object.fromEntries(names.map((n) => [`:${n}`, set[n]])), ...extra },
        ReturnValuesOnConditionCheckFailure: "ALL_OLD",
      }));
      return { done: true, old: null };
    } catch (e) {
      if (e instanceof ConditionalCheckFailedException) return { done: false, old: e.Item ? unmarshall(e.Item) : null };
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

  async openRun(r: RunKey) {
    let item: Item = { ...this.key(r), id: r.id, day: r.day, player: r.player };
    try {
      await this.db.send(new PutCommand({ TableName: this.table, Item: item, ConditionExpression: "attribute_not_exists(pk)", ReturnValuesOnConditionCheckFailure: "ALL_OLD" }));
    } catch (e) {
      if (!(e instanceof ConditionalCheckFailedException) || !e.Item) throw e;
      item = unmarshall(e.Item);
    }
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
    const { done, old } = await this.change(this.key(r), { [`s${i}`]: now, [`q${i}`]: prompt }, `id = :id AND attribute_not_exists(s${i})`, { ":id": r.id });
    if (done) return now;
    if (old?.id !== r.id) throw new Error("no such run");
    return old[`s${i}`] as number;
  }
  async lockPick(r: RunKey, i: number, answer: string | null, points: number, now: number) {
    const { done, old } = await this.change(this.key(r), { [`a${i}`]: answer, [`p${i}`]: points, [`t${i}`]: new Date(now).toISOString() },
      `id = :id AND attribute_exists(s${i}) AND attribute_not_exists(t${i})`, { ":id": r.id });
    if (!done) {
      if (old?.id !== r.id || !old[`t${i}`]) throw new Error("no such pick");
      return { answer: old[`a${i}`] as string | null, points: old[`p${i}`] as number };
    }
    const run = await this.db.send(new GetCommand({ TableName: this.table, Key: this.key(r), ProjectionExpression: `q${i}`, ConsistentRead: true }));
    await this.add(`tally#${run.Item?.[`q${i}`]}`, `=${answer ?? ""}`);
    return { answer, points };
  }
  async finish(r: RunKey, name: string | null, house: string | null, now: number, tries = 4): Promise<number> {
    const { Item: item } = await this.db.send(new GetCommand({ TableName: this.table, Key: this.key(r), ConsistentRead: true }));
    if (item?.id !== r.id) throw new Error("no such run");
    if (item.done) return item.score as number;
    const score = Object.keys(item).reduce((s, k) => s + (/^p\d+$/.test(k) ? (item[k] as number) : 0), 0), at = new Date(now).toISOString();
    try {
      // Both or neither, so nobody finishes without a place on the board.
      await this.db.send(new TransactWriteCommand({ TransactItems: [
        { Update: { TableName: this.table, Key: this.key(r), UpdateExpression: "SET done = :at, score = :score",
          ConditionExpression: "id = :id AND attribute_not_exists(done)", ExpressionAttributeValues: { ":at": at, ":score": score, ":id": r.id } } },
        { Put: { TableName: this.table, Item: { pk: `board#${r.day}`, sk: r.player, name, house, score, at } } },
      ] }));
      (await this.recent.get(r.day)?.rows.catch(() => null))?.set(r.player, { name, house, score, at });
    } catch (e) {
      if (!(e instanceof TransactionCanceledException) || tries <= 1) throw e;
      // Another tab is finishing the same run. Look again: if it got there first, its score stands.
      await new Promise((ok) => setTimeout(ok, 40 + Math.random() * 120));
      return this.finish(r, name, house, now, tries - 1);
    }
    return score;
  }
  async tally(prompt: string) {
    return Object.fromEntries((await this.all(`tally#${prompt}`)).map((x) => [(x.sk as string).slice(1), x.n as number]));
  }
  private async finished(day: number): Promise<Finished[]> {
    let hit = this.recent.get(day);
    if (!hit || hit.until < Date.now()) {
      const rows = this.all(`board#${day}`, true).then((xs) => new Map(xs.map((x) => [x.sk as string, {
        name: (x.name as string) ?? null, house: (x.house as string) ?? null, score: x.score as number, at: x.at as string,
      }])));
      this.recent.set(day, hit = { until: Date.now() + 5000, rows });
      rows.catch(() => this.recent.delete(day));
    }
    return [...(await hit.rows).values()];
  }
  async board(day: number) { return standings(await this.finished(day)); }
  async rank(day: number, score: number) {
    const done = await this.finished(day);
    return { above: done.filter((x) => x.score > score).length, players: done.length };
  }
  async report(prompt: string, guess: string) {
    const pk = `report#${prompt}`;
    const { Count = 0, Items = [] } = await this.db.send(new QueryCommand({ TableName: this.table, KeyConditionExpression: "pk = :pk", ExpressionAttributeValues: { ":pk": pk }, ProjectionExpression: "sk" }));
    // At most 300 different guesses a prompt, so that nobody can bury the real ones.
    if (Count < 300 || Items.some((x) => x.sk === guess)) await this.add(pk, guess);
  }
}
