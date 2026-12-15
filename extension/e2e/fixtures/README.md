# Test fixtures

`cert.pem` and `key.pem` are a test-only self-signed certificate for `fake-db.upstash.io`, used by the fake
Upstash server in `../fake-upstash.ts` during the end-to-end sync tests. They hold no secret: the key protects
nothing, it is served only on 127.0.0.1 for the length of a test run, and it must never be used for anything else.
