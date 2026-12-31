import http from "node:http";
import type { AddressInfo } from "node:net";

type Value = { S?: string; N?: string; NULL?: boolean };
type Item = Record<string, Value>;
type Expr = {
  Key?: Item; Item?: Item; ConditionExpression?: string; UpdateExpression?: string; KeyConditionExpression?: string; ProjectionExpression?: string; ConsistentRead?: boolean; ReturnValues?: string;
  ReturnValuesOnConditionCheckFailure?: string; ExpressionAttributeNames?: Record<string, string>; ExpressionAttributeValues?: Item; TransactItems?: { Update?: Expr; Put?: Expr }[];
};
export type Call = { op: string; pk: string; status: string; reads: number; writes: number };

/** DynamoDB refuses these as bare names. A few likely ones from its long list. */
const RESERVED = /(^|[^#:\w])(name|day|text|at|date|time|status|count|data|key|value)(?=\W|$)/i;
const bytes = (it?: Item) => Object.entries(it ?? {}).reduce((n, [k, v]) => n + k.length + (v.S !== undefined ? Buffer.byteLength(v.S) : v.N !== undefined ? v.N.length / 2 + 1 : 1), 0);
const writeUnits = (...its: (Item | undefined)[]) => Math.max(1, ...its.map((x) => Math.ceil(bytes(x) / 1024)));
const readUnits = (n: number, strong?: boolean) => Math.max(1, Math.ceil(n / 4096)) * (strong ? 1 : 0.5);

/** Every name and value must be used, as on AWS. */
function check(e: Expr) {
  const all = [e.ConditionExpression, e.UpdateExpression, e.KeyConditionExpression, e.ProjectionExpression].filter(Boolean).join(" ");
  for (const k of [...Object.keys(e.ExpressionAttributeNames ?? {}), ...Object.keys(e.ExpressionAttributeValues ?? {})]) if (!new RegExp(`${k}(?!\\w)`).test(all)) throw new Error(`${k} is not used`);
  for (const [k] of all.matchAll(/[#:]\w+/g)) if (!(e.ExpressionAttributeNames?.[k] ?? e.ExpressionAttributeValues?.[k])) throw new Error(`${k} is not defined`);
  if (RESERVED.test(all)) throw new Error(`reserved word in ${all}`);
}
function holds(e: Expr, it?: Item): boolean {
  const name = (s: string) => e.ExpressionAttributeNames?.[s] ?? s;
  const one = (s: string): boolean => {
    let m: RegExpExecArray | null;
    if ((m = /^\((.+) OR (.+)\)$/.exec(s))) return one(m[1]) || one(m[2]);
    if ((m = /^attribute_not_exists\((\S+)\)$/.exec(s))) return it?.[name(m[1])] === undefined;
    if ((m = /^attribute_exists\((\S+)\)$/.exec(s))) return it?.[name(m[1])] !== undefined;
    if ((m = /^(\S+) = (:\w+)$/.exec(s))) return JSON.stringify(it?.[name(m[1])]) === JSON.stringify(e.ExpressionAttributeValues![m[2]]);
    throw new Error(`condition ${s}`);
  };
  return !e.ConditionExpression || e.ConditionExpression.split(" AND ").every(one);
}
function changed(e: Expr, old?: Item): Item {
  const it: Item = { ...(old ?? e.Key!) }, [verb, rest] = [e.UpdateExpression!.slice(0, 3), e.UpdateExpression!.slice(4)], name = (s: string) => e.ExpressionAttributeNames?.[s] ?? s;
  if (verb === "SET") for (const part of rest.split(", ")) { const [a, b] = part.split(" = "); it[name(a)] = e.ExpressionAttributeValues![b]; }
  else { const [a, b] = rest.split(" "); it[name(a)] = { N: String(Number(it[name(a)]?.N ?? 0) + Number(e.ExpressionAttributeValues![b].N)) }; }
  return it;
}

/**
 * Enough of DynamoDB and STS to run the real AWS client against, on this machine. It counts calls and capacity units,
 * and can refuse calls over a ceiling, refuse all of them, or never answer.
 */
export async function fakeDynamo() {
  const table = new Map<string, Map<string, Item>>(), calls: Call[] = [];
  const at = (k: Item) => table.get(k.pk.S!)?.get(k.sk.S!);
  const put = (it: Item) => { let m = table.get(it.pk.S!); if (!m) table.set(it.pk.S!, m = new Map()); m.set(it.sk.S!, it); };
  const fake = {
    calls, table, signIns: 0, mode: "ok" as "ok" | "throttle" | "stall", delay: 0, maxWrites: 0, maxReads: 0,
    /** Refuse or ignore only these, for as long as it says so. */
    only: null as ((c: { op: string; pk: string }) => boolean) | null,
    url: "", count: () => fake.calls.splice(0).reduce<Record<string, number>>((m, c) => ({ ...m, [c.op]: (m[c.op] ?? 0) + 1 }), {}), stop: () => { server.closeAllConnections(); server.close(); },
  };
  let second = 0, reads = 0, writes = 0;
  const allow = (r: number, w: number) => {
    const now = Math.floor(Date.now() / 1000);
    if (now !== second) { second = now; reads = writes = 0; }
    if ((fake.maxReads && r && reads + r > fake.maxReads) || (fake.maxWrites && w && writes + w > fake.maxWrites)) return false;
    reads += r; writes += w; return true;
  };
  type Out = { error?: string; body: object; r?: number; w?: number };
  const condition = (e: Expr, old: Item | undefined, w: number): Out => ({ error: "ConditionalCheckFailedException", body: e.ReturnValuesOnConditionCheckFailure === "ALL_OLD" && old ? { Item: old } : {}, w });
  const throttled: Out = { error: "ThrottlingException", body: {} };
  const run = (op: string, e: Expr): Out => {
    if (op === "GetItem") { const it = at(e.Key!), r = readUnits(bytes(it), e.ConsistentRead); return allow(r, 0) ? { body: it ? { Item: it } : {}, r } : throttled; }
    if (op === "Query") {
      check(e); const Items = [...(table.get(e.ExpressionAttributeValues![":pk"].S!)?.values() ?? [])], r = readUnits(Items.reduce((n, x) => n + bytes(x), 0), e.ConsistentRead);
      return allow(r, 0) ? { body: { Items, Count: Items.length }, r } : throttled;
    }
    if (op === "PutItem" || op === "UpdateItem") {
      check(e); const old = at(e.Key ?? e.Item!), ok = holds(e, old), it = op === "PutItem" ? e.Item! : ok ? changed(e, old) : old, w = writeUnits(it, old);
      if (!allow(0, w)) return throttled;
      if (!ok) return condition(e, old, w);
      put(it!); return { body: e.ReturnValues === "ALL_NEW" ? { Attributes: it } : {}, w };
    }
    if (op === "TransactWriteItems") {
      const parts = e.TransactItems!.map((x) => { const t = (x.Update ?? x.Put)!; check(t); const old = at(t.Key ?? t.Item!), ok = holds(t, old); return { ok, old, it: x.Put ? t.Item! : ok ? changed(t, old) : old! }; });
      const w = parts.reduce((n, p) => n + 2 * writeUnits(p.it, p.old), 0);
      if (!allow(0, w)) return throttled;
      if (parts.some((p) => !p.ok)) return { error: "TransactionCanceledException", body: { CancellationReasons: parts.map((p) => ({ Code: p.ok ? "None" : "ConditionalCheckFailed" })) }, w };
      for (const p of parts) put(p.it);
      return { body: {}, w };
    }
    throw new Error(op);
  };
  const server = http.createServer((q, s) => {
    let text = ""; q.on("data", (d) => { text += d; }).on("end", () => {
      if (text.includes("AssumeRoleWithWebIdentity")) {
        fake.signIns++; s.setHeader("Content-Type", "text/xml");
        s.end(`<AssumeRoleWithWebIdentityResponse xmlns="https://sts.amazonaws.com/doc/2011-06-15/"><AssumeRoleWithWebIdentityResult><Credentials><AccessKeyId>A</AccessKeyId><SecretAccessKey>B</SecretAccessKey><SessionToken>C</SessionToken><Expiration>${new Date(Date.now() + 36e5).toISOString()}</Expiration></Credentials></AssumeRoleWithWebIdentityResult></AssumeRoleWithWebIdentityResponse>`);
        return;
      }
      const op = String(q.headers["x-amz-target"]).split(".")[1], e = JSON.parse(text) as Expr;
      const pk = (e.Key ?? e.Item ?? e.TransactItems?.[1].Put?.Item)?.pk.S ?? e.ExpressionAttributeValues?.[":pk"].S ?? "", bad = fake.mode !== "ok" && (!fake.only || fake.only({ op, pk }));
      if (bad && fake.mode === "stall") { calls.push({ op, pk, status: "stalled", reads: 0, writes: 0 }); return; }
      let out: Out;
      try { out = bad ? throttled : run(op, e); } catch (x) { out = { error: "ValidationException", body: { message: (x as Error).message } }; }
      calls.push({ op, pk, status: out.error ?? "ok", reads: out.r ?? 0, writes: out.w ?? 0 });
      setTimeout(() => {
        s.writeHead(out.error ? 400 : 200, { "Content-Type": "application/x-amz-json-1.0" });
        s.end(JSON.stringify(out.error ? { __type: `com.amazonaws.dynamodb.v20120810#${out.error}`, message: out.error, ...out.body } : out.body));
      }, fake.delay);
    });
  });
  server.keepAliveTimeout = 60000;
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  server.unref();
  fake.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  Object.assign(process.env, { AWS_ENDPOINT_URL_DYNAMODB: fake.url, AWS_ENDPOINT_URL_STS: fake.url, AWS_ACCESS_KEY_ID: "x", AWS_SECRET_ACCESS_KEY: "y" });
  return fake;
}
