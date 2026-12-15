// The owner's Upstash database over its REST API: reads the library and writes it only when the version is the expected one.

import { isPlainObject } from "./library.ts";

export type CloudConfig = { url: string; token: string };

export type CloudState = { version: number; data: string | null; time: number | null; by: string | null };

export type Cloud = {
  read(): Promise<CloudState>;
  readVersion(): Promise<number>;
  write(expectedVersion: number, data: string, by: string, time: number): Promise<boolean>;
};

const KEY = "fivehearts:v1:library";
const TIMEOUT_MS = 30000;

// Compare-and-set on a hash that holds a version (v) and the data (d). Returns 1 when written, 0 when the
// expected version is stale.
const SCRIPT = [
  "local cur = redis.call('HGET', KEYS[1], 'v')",
  "if not cur then cur = '0' end",
  "if cur == ARGV[1] then",
  "  redis.call('HSET', KEYS[1], 'v', tostring(tonumber(cur) + 1), 'd', ARGV[2], 'by', ARGV[3], 't', ARGV[4])",
  "  return 1",
  "end",
  "return 0",
].join("\n");

// Error text from the server must never show the token or the url.
function redact(text: string, secrets: string[]): string {
  return secrets.reduce((out, secret) => (secret === "" ? out : out.split(secret).join("[redacted]")), text);
}

// A version is a whole number of zero or more; anything else means the cloud answered something unexpected.
function toVersion(value: unknown, name: string): number {
  if (value == null) {
    return 0;
  }
  const version = typeof value === "string" || typeof value === "number" ? Number(value) : NaN;
  if (!Number.isSafeInteger(version) || version < 0) {
    throw new Error(`${name} failed: unexpected version`);
  }
  return version;
}

// True only for an https url with no credentials whose host is upstash.io or a subdomain of it, so the token
// can never be sent to another host, even after a typing mistake.
export function isUpstashUrl(text: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(text.trim());
  } catch (error) {
    return false;
  }
  const host = parsed.hostname;
  return (
    parsed.protocol === "https:" &&
    parsed.username === "" &&
    parsed.password === "" &&
    (host === "upstash.io" || host.endsWith(".upstash.io"))
  );
}

export const REFUSED_URL_TEXT = "the REST URL must be an https address on upstash.io, without a user name or password";

// Returns null unless the url is an https Upstash address and a token is saved; nothing is sent without both.
export function cloudFrom(
  config: Partial<CloudConfig> | null | undefined,
  fetchImpl: typeof fetch = globalThis.fetch,
): Cloud | null {
  const url = typeof config?.url === "string" ? config.url.trim() : "";
  const token = typeof config?.token === "string" ? config.token.trim() : "";
  if (!isUpstashUrl(url) || token === "") {
    return null;
  }
  const base = url.replace(/\/+$/, "");
  const host = new URL(base).host;
  const secrets = [token, base, url, host];
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  // One POST of a command array. Returns the result, or throws with the command name and the HTTP status.
  async function command(args: unknown[]): Promise<unknown> {
    const name = String(args[0]);
    let res: Response;
    try {
      res = await fetchImpl(base, {
        method: "POST",
        headers,
        body: JSON.stringify(args),
        signal: AbortSignal.timeout(TIMEOUT_MS),
        // A redirect could carry the token to another host.
        redirect: "error",
      });
    } catch (error) {
      // A network error text can hold the url; it is redacted and the cause is not kept.
      const text = error instanceof Error ? error.message : "request failed";
      throw new Error(`${name} failed: ${redact(text, secrets)}`);
    }
    const body: unknown = await res.json().catch(() => null);
    const hasError = isPlainObject(body) && "error" in body;
    if (!res.ok || !isPlainObject(body) || hasError || !("result" in body)) {
      const detail =
        isPlainObject(body) && typeof body.error === "string" && body.error !== ""
          ? redact(body.error, secrets)
          : "unreadable response";
      throw new Error(`${name} failed: HTTP ${res.status} ${detail}`);
    }
    return body.result;
  }

  return {
    async read() {
      const result = await command(["HMGET", KEY, "v", "d", "t", "by"]);
      if (!Array.isArray(result) || result.length !== 4) {
        throw new Error("HMGET failed: unexpected response shape");
      }
      const [version, data, time, by] = result as unknown[];
      return {
        version: toVersion(version, "HMGET"),
        data: typeof data === "string" ? data : null,
        time: typeof time === "string" && Number.isFinite(Number(time)) ? Number(time) : null,
        by: typeof by === "string" ? by : null,
      };
    },
    async readVersion() {
      const result = await command(["HGET", KEY, "v"]);
      return toVersion(result, "HGET");
    },
    async write(expectedVersion, data, by, time) {
      const result = await command(["EVAL", SCRIPT, "1", KEY, String(expectedVersion), data, by, String(time)]);
      if (result === 1) {
        return true;
      }
      if (result === 0) {
        return false;
      }
      throw new Error("EVAL failed: unexpected response shape");
    },
  };
}
