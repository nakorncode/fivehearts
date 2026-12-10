import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { publish, type FetchFn, type PublishEnv } from "../publish.ts";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const UPLOAD_URL = "https://chromewebstore.googleapis.com/upload/v2/publishers/pub-id/items/ext-id:upload";
const STATUS_URL = "https://chromewebstore.googleapis.com/v2/publishers/pub-id/items/ext-id:fetchStatus";
const PUBLISH_URL = "https://chromewebstore.googleapis.com/v2/publishers/pub-id/items/ext-id:publish";
const SERVICE_ACCOUNT_EMAIL = "publisher@example.iam.gserviceaccount.com";
const FAKE_ACCESS_TOKEN = "fake-access-token";
const POLL_INTERVAL_MS = 10_000;

const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

type Json = Record<string, unknown>;
type Reply = { status?: number; json?: Json };
type Call = { url: string; method: string; headers: Headers; body: RequestInit["body"] };

// A fake store: records every request and answers from the route function.
function fakeStore(route: (call: Call) => Reply) {
  const calls: Call[] = [];
  const fetchFn: FetchFn = async (url, init) => {
    const call: Call = {
      url,
      method: init?.method ?? "GET",
      headers: new Headers(init?.headers),
      body: init?.body,
    };
    calls.push(call);
    const reply = route(call);
    return new Response(JSON.stringify(reply.json ?? {}), {
      status: reply.status ?? 200,
      headers: { "content-type": "application/json" },
    });
  };
  return { calls, fetchFn };
}

function fakeSleep() {
  const delays: number[] = [];
  const sleep = async (ms: number): Promise<void> => {
    delays.push(ms);
  };
  return { delays, sleep };
}

function validEnv(): PublishEnv {
  return {
    CWS_SERVICE_ACCOUNT_KEY: JSON.stringify({
      client_email: SERVICE_ACCOUNT_EMAIL,
      private_key: privateKey,
    }),
    CWS_PUBLISHER_ID: "pub-id",
    CWS_EXTENSION_ID: "ext-id",
  };
}

function tokenReply(): Reply {
  return { json: { access_token: FAKE_ACCESS_TOKEN, expires_in: 3600, token_type: "Bearer" } };
}

const ZIP = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3]);

test("publish names the missing credential and sends no request", async () => {
  for (const name of ["CWS_SERVICE_ACCOUNT_KEY", "CWS_PUBLISHER_ID", "CWS_EXTENSION_ID"]) {
    const env = validEnv();
    delete env[name];
    const { calls, fetchFn } = fakeStore(() => ({}));
    const { sleep } = fakeSleep();
    await assert.rejects(publish(env, ZIP, fetchFn, sleep), new RegExp(name));
    assert.equal(calls.length, 0);
  }
});

test("publish treats an empty credential as missing", async () => {
  const env = validEnv();
  env.CWS_PUBLISHER_ID = "";
  const { calls, fetchFn } = fakeStore(() => ({}));
  await assert.rejects(publish(env, ZIP, fetchFn, fakeSleep().sleep), /CWS_PUBLISHER_ID/);
  assert.equal(calls.length, 0);
});

test("publish uploads and publishes with the expected requests and a verifiable JWT", async () => {
  const { calls, fetchFn } = fakeStore((call) => {
    if (call.url === TOKEN_URL) return tokenReply();
    if (call.url === UPLOAD_URL) return { json: { uploadState: "SUCCEEDED" } };
    if (call.url === PUBLISH_URL) return { json: { state: "PUBLISHED" } };
    throw new Error(`unexpected request ${call.method} ${call.url}`);
  });
  const { delays, sleep } = fakeSleep();

  const state = await publish(validEnv(), ZIP, fetchFn, sleep);
  assert.equal(state, "PUBLISHED");
  assert.deepEqual(
    calls.map((call) => `${call.method} ${call.url}`),
    [`POST ${TOKEN_URL}`, `POST ${UPLOAD_URL}`, `POST ${PUBLISH_URL}`],
  );
  assert.deepEqual(delays, []);

  const [tokenCall, uploadCall, publishCall] = calls;
  const form = new URLSearchParams(String(tokenCall.body));
  assert.equal(form.get("grant_type"), "urn:ietf:params:oauth:grant-type:jwt-bearer");
  const assertion = form.get("assertion") ?? "";
  const [header, payload, signature] = assertion.split(".");
  assert.deepEqual(JSON.parse(Buffer.from(header, "base64url").toString("utf8")), {
    alg: "RS256",
    typ: "JWT",
  });
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
    iss: string;
    scope: string;
    aud: string;
    iat: number;
    exp: number;
  };
  assert.equal(claims.iss, SERVICE_ACCOUNT_EMAIL);
  assert.equal(claims.scope, "https://www.googleapis.com/auth/chromewebstore");
  assert.equal(claims.aud, TOKEN_URL);
  assert.equal(claims.exp - claims.iat, 3600);
  assert.ok(Math.abs(claims.iat - Math.floor(Date.now() / 1000)) < 120);
  assert.equal(
    crypto.verify("RSA-SHA256", Buffer.from(`${header}.${payload}`), publicKey, Buffer.from(signature, "base64url")),
    true,
  );

  assert.equal(uploadCall.headers.get("authorization"), `Bearer ${FAKE_ACCESS_TOKEN}`);
  assert.equal(uploadCall.headers.get("content-type"), "application/zip");
  assert.ok(Buffer.from(uploadCall.body as Uint8Array).equals(Buffer.from(ZIP)));

  assert.equal(publishCall.headers.get("authorization"), `Bearer ${FAKE_ACCESS_TOKEN}`);
});

test("publish polls while the upload is in progress and then succeeds", async () => {
  let statusChecks = 0;
  const { calls, fetchFn } = fakeStore((call) => {
    if (call.url === TOKEN_URL) return tokenReply();
    if (call.url === UPLOAD_URL) return { json: { uploadState: "IN_PROGRESS" } };
    if (call.url === STATUS_URL) {
      statusChecks++;
      if (call.method !== "GET") throw new Error(`status must be GET, got ${call.method}`);
      if (call.headers.get("authorization") !== `Bearer ${FAKE_ACCESS_TOKEN}`) {
        throw new Error("status request lacks the bearer token");
      }
      const lastAsyncUploadState = statusChecks < 3 ? "IN_PROGRESS" : "SUCCEEDED";
      return { json: { lastAsyncUploadState } };
    }
    if (call.url === PUBLISH_URL) return { json: { state: "STAGED" } };
    throw new Error(`unexpected request ${call.method} ${call.url}`);
  });
  const { delays, sleep } = fakeSleep();

  assert.equal(await publish(validEnv(), ZIP, fetchFn, sleep), "STAGED");
  assert.equal(statusChecks, 3);
  assert.deepEqual(delays, [POLL_INTERVAL_MS, POLL_INTERVAL_MS, POLL_INTERVAL_MS]);
  assert.equal(calls.filter((call) => call.url === PUBLISH_URL).length, 1);
});

test("publish fails when the upload ends in FAILED and does not publish", async () => {
  const { calls, fetchFn } = fakeStore((call) => {
    if (call.url === TOKEN_URL) return tokenReply();
    if (call.url === UPLOAD_URL) return { json: { uploadState: "FAILED" } };
    throw new Error(`unexpected request ${call.method} ${call.url}`);
  });
  await assert.rejects(publish(validEnv(), ZIP, fetchFn, fakeSleep().sleep), /FAILED/);
  assert.equal(calls.some((call) => call.url === PUBLISH_URL), false);
});

test("publish fails on a non-2xx upload response and keeps the store body in the message", async () => {
  const { fetchFn } = fakeStore((call) => {
    if (call.url === TOKEN_URL) return tokenReply();
    if (call.url === UPLOAD_URL) return { status: 403, json: { error: "forbidden-by-test" } };
    throw new Error(`unexpected request ${call.method} ${call.url}`);
  });
  await assert.rejects(publish(validEnv(), ZIP, fetchFn, fakeSleep().sleep), /HTTP 403.*forbidden-by-test/);
});

test("publish fails when the token request is refused, without echoing the response", async () => {
  const { fetchFn } = fakeStore((call) => {
    if (call.url === TOKEN_URL) return { status: 401, json: { error: "secret-detail-by-test" } };
    throw new Error(`unexpected request ${call.method} ${call.url}`);
  });
  await assert.rejects(publish(validEnv(), ZIP, fetchFn, fakeSleep().sleep), (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.match(error.message, /HTTP 401/);
    assert.doesNotMatch(error.message, /secret-detail-by-test/);
    return true;
  });
});

test("publish fails when the publish state is REJECTED", async () => {
  const { fetchFn } = fakeStore((call) => {
    if (call.url === TOKEN_URL) return tokenReply();
    if (call.url === UPLOAD_URL) return { json: { uploadState: "SUCCEEDED" } };
    if (call.url === PUBLISH_URL) return { json: { state: "REJECTED" } };
    throw new Error(`unexpected request ${call.method} ${call.url}`);
  });
  await assert.rejects(publish(validEnv(), ZIP, fetchFn, fakeSleep().sleep), /REJECTED/);
});

test("publish fails when the publish response has no state", async () => {
  const { fetchFn } = fakeStore((call) => {
    if (call.url === TOKEN_URL) return tokenReply();
    if (call.url === UPLOAD_URL) return { json: { uploadState: "SUCCEEDED" } };
    if (call.url === PUBLISH_URL) return { json: {} };
    throw new Error(`unexpected request ${call.method} ${call.url}`);
  });
  await assert.rejects(publish(validEnv(), ZIP, fetchFn, fakeSleep().sleep), /publish response has no state/);
});

test("publish gives up after 30 status checks that are still IN_PROGRESS", async () => {
  const { fetchFn } = fakeStore((call) => {
    if (call.url === TOKEN_URL) return tokenReply();
    if (call.url === UPLOAD_URL) return { json: { uploadState: "IN_PROGRESS" } };
    if (call.url === STATUS_URL) return { json: { lastAsyncUploadState: "IN_PROGRESS" } };
    throw new Error(`unexpected request ${call.method} ${call.url}`);
  });
  const { delays, sleep } = fakeSleep();
  await assert.rejects(publish(validEnv(), ZIP, fetchFn, sleep), /30 status checks/);
  assert.equal(delays.length, 30);
});
