// A fake Upstash REST server for the end-to-end sync tests. It serves HTTPS on 127.0.0.1 with the test-only
// certificate in fixtures/, answers the commands the extension sends (HGET, HMGET and the compare-and-set EVAL),
// and keeps its data in memory. Nothing leaves the machine and no real token is used.
import { EventEmitter } from "node:events";
import fs from "node:fs";
import https from "node:https";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures");
// The token the tests save. Any other bearer token is refused with 401.
export const TEST_TOKEN = "test-token";
// The host the extension calls. The tests map it to 127.0.0.1 with --host-resolver-rules.
export const FAKE_HOST = "fake-db.upstash.io";
// The Redis key the extension keeps its library under.
export const UPSTASH_KEY = "fivehearts:v1:library";

export type FakeState = {
  // Hashes by key; a hash maps field names to their string values, as Upstash returns them.
  hashes: Map<string, Map<string, string>>;
};

export type FakeUpstash = {
  port: number;
  state: FakeState;
  // The command name of every request received, in order. Never the token.
  requests: string[];
  // Resolves once check() is true, checked after every request; rejects after timeoutMs.
  waitFor(check: () => boolean, timeoutMs?: number): Promise<void>;
  close(): Promise<void>;
};

type Reply = { status: number; body: unknown };

const BAD_COMMAND: Reply = { status: 400, body: { error: "bad command" } };

function ok(result: unknown): Reply {
  return { status: 200, body: { result } };
}

function hashFor(state: FakeState, key: string): Map<string, string> {
  let hash = state.hashes.get(key);
  if (hash === undefined) {
    hash = new Map();
    state.hashes.set(key, hash);
  }
  return hash;
}

// Runs one command. EVAL is recognised by its name and given the semantics of the extension's script: KEYS[1]
// is the key, ARGV is the expected version, the data, the device and the time. The script itself is not run.
function execute(state: FakeState, args: unknown[]): Reply {
  const [name, ...rest] = args;
  if (typeof name !== "string") {
    return BAD_COMMAND;
  }
  const strings = (values: unknown[]): values is string[] => values.every((value) => typeof value === "string");
  switch (name.toUpperCase()) {
    case "HGET": {
      if (!strings(rest) || rest.length !== 2) {
        return BAD_COMMAND;
      }
      const [key, field] = rest;
      return ok(state.hashes.get(key)?.get(field) ?? null);
    }
    case "HMGET": {
      if (!strings(rest) || rest.length < 2) {
        return BAD_COMMAND;
      }
      const [key, ...fields] = rest;
      const hash = state.hashes.get(key);
      return ok(fields.map((field) => hash?.get(field) ?? null));
    }
    case "EVAL": {
      // EVAL script numkeys key expected data by time: seven values after the name.
      if (!strings(rest) || rest.length !== 7 || rest[1] !== "1") {
        return BAD_COMMAND;
      }
      const [, , key, expected, data, by, time] = rest;
      const hash = hashFor(state, key);
      const current = hash.get("v") ?? "0";
      if (current !== expected) {
        return ok(0);
      }
      hash.set("v", String(Number(current) + 1));
      hash.set("d", data);
      hash.set("by", by);
      hash.set("t", time);
      return ok(1);
    }
    default:
      return { status: 400, body: { error: "unknown command" } };
  }
}

function commandName(text: string): string {
  try {
    const parsed: unknown = JSON.parse(text);
    if (Array.isArray(parsed) && typeof parsed[0] === "string") {
      return parsed[0].toUpperCase();
    }
  } catch (error) {
    // Not JSON: recorded below as unparsed.
  }
  return "(unparsed)";
}

export async function startFakeUpstash(): Promise<FakeUpstash> {
  const state: FakeState = { hashes: new Map() };
  const requests: string[] = [];
  const events = new EventEmitter();

  const server = https.createServer(
    {
      key: fs.readFileSync(path.join(FIXTURES, "key.pem")),
      cert: fs.readFileSync(path.join(FIXTURES, "cert.pem")),
    },
    (req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        let reply: Reply;
        if (req.method !== "POST" || req.url !== "/") {
          requests.push("(other)");
          reply = { status: 404, body: { error: "not found" } };
        } else {
          requests.push(commandName(text));
          if (req.headers.authorization !== `Bearer ${TEST_TOKEN}`) {
            reply = { status: 401, body: { error: "Unauthorized" } };
          } else {
            let args: unknown;
            try {
              args = JSON.parse(text);
            } catch (error) {
              args = null;
            }
            reply = Array.isArray(args) ? execute(state, args) : BAD_COMMAND;
          }
        }
        res.writeHead(reply.status, { "Content-Type": "application/json" });
        res.end(JSON.stringify(reply.body));
        events.emit("request");
      });
    },
  );

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;

  return {
    port,
    state,
    requests,
    waitFor(check, timeoutMs = 15000) {
      return new Promise<void>((resolve, reject) => {
        const onRequest = () => {
          if (check()) {
            clearTimeout(timer);
            events.off("request", onRequest);
            resolve();
          }
        };
        const timer = setTimeout(() => {
          events.off("request", onRequest);
          reject(new Error("fake upstash: the awaited state was not reached"));
        }, timeoutMs);
        events.on("request", onRequest);
        onRequest();
      });
    },
    close() {
      return new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      });
    },
  };
}
