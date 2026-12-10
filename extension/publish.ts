// Uploads the store zip to the Chrome Web Store with a Google service account, then publishes it.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { zipPathFor } from "./pack.ts";

export type PublishEnv = Record<string, string | undefined>;
export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;
export type Sleep = (ms: number) => Promise<void>;

type Json = Record<string, unknown>;
type ServiceAccountKey = { client_email: string; private_key: string };

const EXTENSION_DIR = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_PATH = path.join(EXTENSION_DIR, "package.json");
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/chromewebstore";
const UPLOAD_BASE = "https://chromewebstore.googleapis.com/upload/v2";
const API_BASE = "https://chromewebstore.googleapis.com/v2";
const JWT_LIFETIME_SECONDS = 3600;
const MAX_STATUS_CHECKS = 30;
const STATUS_INTERVAL_MS = 10_000;

const defaultSleep: Sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function publish(
  env: PublishEnv,
  zip: Uint8Array,
  fetchFn: FetchFn = fetch,
  sleep: Sleep = defaultSleep,
): Promise<string> {
  const keyJson = required(env, "CWS_SERVICE_ACCOUNT_KEY");
  const publisherId = required(env, "CWS_PUBLISHER_ID");
  const extensionId = required(env, "CWS_EXTENSION_ID");

  const key = parseServiceAccountKey(keyJson);
  const itemName = `publishers/${publisherId}/items/${extensionId}`;
  const token = await fetchAccessToken(key, fetchFn);
  const auth = { authorization: `Bearer ${token}` };

  const upload = await requestJson(
    fetchFn,
    `${UPLOAD_BASE}/${itemName}:upload`,
    { method: "POST", headers: { ...auth, "content-type": "application/zip" }, body: zip as BodyInit },
    "upload",
  );
  if (upload.uploadState === "IN_PROGRESS") {
    await waitForUpload(fetchFn, `${API_BASE}/${itemName}:fetchStatus`, auth, sleep);
  } else if (upload.uploadState !== "SUCCEEDED") {
    throw new Error(`upload ended in state ${stateText(upload.uploadState)}`);
  }

  const published = await requestJson(
    fetchFn,
    `${API_BASE}/${itemName}:publish`,
    { method: "POST", headers: auth },
    "publish",
  );
  const state = published.state;
  if (typeof state !== "string") {
    throw new Error("publish response has no state");
  }
  if (state === "REJECTED" || state === "CANCELLED") {
    throw new Error(`publish ended in state ${state}`);
  }
  return state;
}

function required(env: PublishEnv, name: string): string {
  const value = env[name];
  if (value === undefined || value === "") {
    throw new Error(`Missing environment variable ${name}`);
  }
  return value;
}

function stateText(value: unknown): string {
  return typeof value === "string" ? value : "UNKNOWN";
}

function parseServiceAccountKey(json: string): ServiceAccountKey {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("CWS_SERVICE_ACCOUNT_KEY is not valid JSON");
  }
  const record: Json = typeof parsed === "object" && parsed !== null ? (parsed as Json) : {};
  const email = record.client_email;
  const privateKey = record.private_key;
  if (typeof email !== "string" || typeof privateKey !== "string") {
    throw new Error("CWS_SERVICE_ACCOUNT_KEY must contain client_email and private_key");
  }
  return { client_email: email, private_key: privateKey };
}

function encodeSegment(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function signAssertion(key: ServiceAccountKey): string {
  const now = Math.floor(Date.now() / 1000);
  const signingInput = [
    encodeSegment({ alg: "RS256", typ: "JWT" }),
    encodeSegment({
      iss: key.client_email,
      scope: SCOPE,
      aud: TOKEN_URL,
      iat: now,
      exp: now + JWT_LIFETIME_SECONDS,
    }),
  ].join(".");
  let signature: Buffer;
  try {
    signature = crypto.sign("RSA-SHA256", Buffer.from(signingInput), key.private_key);
  } catch {
    throw new Error("could not sign the service account assertion; check private_key in CWS_SERVICE_ACCOUNT_KEY");
  }
  return `${signingInput}.${signature.toString("base64url")}`;
}

async function fetchAccessToken(key: ServiceAccountKey, fetchFn: FetchFn): Promise<string> {
  const response = await fetchFn(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: signAssertion(key),
    }),
  });
  // The token endpoint body is never included in an error message.
  if (!response.ok) {
    throw new Error(`token request failed with HTTP ${response.status}`);
  }
  const body = parseJsonObject(await response.text(), "token request");
  if (typeof body.access_token !== "string") {
    throw new Error("token response has no access_token");
  }
  return body.access_token;
}

async function requestJson(fetchFn: FetchFn, url: string, init: RequestInit, label: string): Promise<Json> {
  const response = await fetchFn(url, init);
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${label} failed with HTTP ${response.status}: ${text}`);
  }
  return parseJsonObject(text, label);
}

function parseJsonObject(text: string, label: string): Json {
  try {
    const parsed: unknown = text === "" ? {} : JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null) {
      throw new Error("not an object");
    }
    return parsed as Json;
  } catch {
    throw new Error(`${label} returned an invalid JSON object`);
  }
}

async function waitForUpload(
  fetchFn: FetchFn,
  statusUrl: string,
  auth: Record<string, string>,
  sleep: Sleep,
): Promise<void> {
  for (let check = 1; check <= MAX_STATUS_CHECKS; check++) {
    await sleep(STATUS_INTERVAL_MS);
    const status = await requestJson(fetchFn, statusUrl, { headers: auth }, "upload status");
    const state = status.lastAsyncUploadState;
    if (state === "SUCCEEDED") {
      return;
    }
    if (state !== "IN_PROGRESS") {
      throw new Error(`upload ended in state ${stateText(state)}`);
    }
  }
  throw new Error(`upload still IN_PROGRESS after ${MAX_STATUS_CHECKS} status checks`);
}

async function main(): Promise<void> {
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, "utf8")) as { version: string };
  const zip = fs.readFileSync(zipPathFor(pkg.version));
  const state = await publish(process.env, zip);
  console.log(`fivehearts ${pkg.version} publish state: ${state}`);
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
