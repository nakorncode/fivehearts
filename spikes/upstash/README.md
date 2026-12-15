# Upstash spike

A throwaway extension that tests whether Upstash Redis can carry the sync of P56. It is not part of `extension/`
and has no build. Work file: `docs/work/20261215-1439-upstash-spike.md`. Research:
`docs/research/20261215-1434-realtime-single-owner-sync-store.md`.

Delete this folder, or promote the client, once P56 is decided.

## What it answers

1. Does an extension page reach Upstash (CORS and host permission)?
2. Does a 100 KB and a 500 KB value make a round trip unchanged?
3. Does a compare-and-set through `EVAL` work, so that two devices cannot overwrite each other?
4. Does a message published from one place reach a subscribe stream, and how fast?
5. Does the stream survive in an MV3 service worker over ten minutes or more?
6. How many commands does all of that cost? (read from the Upstash dashboard)

## Steps for the owner

1. Sign in at https://console.upstash.com and create a Redis database. Pick the free plan and the region nearest
   to you. Do not add a card.
2. Open the database, find the REST section and copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
   Keep them out of chat and out of the repository.
3. Note the command count on the dashboard before you start.
4. In Brave, open `brave://extensions`, turn on Developer mode, choose Load unpacked and pick this folder
   (`spikes/upstash`). Pin the extension and click its icon: it opens the spike page.
5. Paste the URL and token, press Save, then Run probes. All four lines should say PASS.
6. For the stream test: press Start listener in service worker, then Start pings every 45 s. Leave the page tab
   open for at least 10 minutes without touching the browser. Press Refresh log. The pings sent and received
   should match.
7. Press Stop everything, then Build report, and copy the text of the report. Fill in the command counts from the
   dashboard. The report holds neither the URL nor the token.
8. Repeat steps 4 to 7 in Chrome if you can, and tell me which browser each result came from.
9. When done, remove the extension and delete the database, or keep it for the next step.

## Reading the results

- A probe that fails with `Failed to fetch` points at CORS or the host permission.
- A `compare-and-set` failure with an error about `EVAL` means the REST API refuses scripts. Say so, and the
  approach changes to a version check with a transaction.
- Missing pings with a "worker started" entry later in the log mean the service worker stopped and the stream
  died with it. The stream state lives only in the worker's memory and is not reopened on its own: the entry says
  "a listener was active before: its stream is lost", and pings stay missing until you press Start listener in
  service worker again. Then the sync must poll, or hold the stream in an offscreen document.
- A "stream ended" or "stream error" entry means the server or network closed the stream while the worker lived.
  "stream stopped by owner" comes from Stop everything and is not a failure.
- Pings come from this page's timer. If the tab sits in the background the browser may slow the timer, so a
  ping can arrive later than 45 s; that is not a stream failure.
- Clear log empties the worker log and the ping count; do it before a fresh run.
