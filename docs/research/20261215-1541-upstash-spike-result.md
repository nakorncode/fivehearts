---
id: 20261215-1541-upstash-spike-result
created: 2026-12-15T15:41+07:00
work_item: 20261215-1439-upstash-spike
status: current
superseded_by: none
---

# Does Upstash Redis work from an extension, and does its stream survive in a service worker?

## Question

The spike `spikes/upstash` was run by the owner in a Chromium browser (user agent: Chrome 159; Brave hides its name, so the browser is not confirmed). Which of the unverified facts in `20261215-1434-realtime-single-owner-sync-store` does it settle? The decision that waits on it: P56, the store for sync.

## Answer

Upstash works as a store from an extension page: reads, writes, compare-and-set and publish all pass, and a published message arrived in 28 ms. A subscribe stream held by the service worker did not survive: the worker restarted three times, and the stream was lost once. A second run, driven by automation, kept the stream for 12 minutes with 17 of 17 pings received, but that browser had the worker attached to a debugger, which is not the owner's situation. So the sync cannot rely on a long-lived stream in the service worker. It needs a wake-up by alarm and a poll, or another holder for the stream.

## Findings

| Finding | State | Source |
|---|---|---|
| An extension page reaches `*.upstash.io` with a bearer token. CORS is no obstacle with the host permission | verified | spike report from origin `chrome-extension://jinngfdoagkpnecmjonglelapallcapb`, all four probes PASS |
| A 100 KB value round-trips unchanged (write 184 ms, read 82 ms), and so does 500 KB (write 95 ms, read 84 ms) | verified | same report |
| `EVAL` works over REST, and compare-and-set with two concurrent writers lets exactly one win. A stale version is refused, final version 2 | verified | same report |
| A message published on a channel reaches a subscribe stream held by an extension page in 28 ms | verified | same report |
| A subscribe stream held by the service worker is lost when the worker restarts. The log shows 3 worker starts, 1 restart that lost an active stream, 2 pings sent and 1 received | verified for this run | same report |
| Second run, in Playwright's Chromium (HeadlessChrome 159, headless), 12 minutes: all four probes PASS (a 500 KB round trip in 291 ms, a publish delivered in 46 ms), 17 pings sent and 17 received, 1 worker start, no lost stream | verified for this run | spike report printed by the runner on 2026-12-15 |
| The second run does not show that a stream survives in a normal browser: the worker was attached to a debugger by the automation, which commonly keeps a worker alive. This is our inference | unverified | settled by a run in the owner's Brave with no debugger attached, over 12 minutes or more |
| The command counter from `INFO stats` rose from 2 to 11 over a run that sent far more than 9 commands, so it does not count what the dashboard counts | verified for this run | runner output; only the dashboard gives the real cost |
| How long the worker lived: the run was shorter than the 10 minutes asked for (2 pings at 45 s), so the exact lifetime is not measured. It is consistent with the documented 30-second idle rule | verified for the run; the lifetime is unverified | the Chrome service worker lifecycle page, cited in the earlier record |
| Command cost of the run, and of a stream left open | unverified: the dashboard counts were not filled in | the owner reads the dashboard before and after a run |
| Removal of an idle free database | unverified | Upstash's free-tier terms, or an idle database |
| The same results in Brave | unverified | a run in Brave with its name confirmed |

## What this means for the design

- Plain polling fits the free quota: one `HMGET` a minute is about 43,200 commands a month of the 500,000.
- `chrome.alarms` can wake the worker about every 30 seconds in Chrome 120 and later (unverified here; check the alarms page before relying on it).
- A page of YouTube Music is open whenever the hearts matter, so a sync on page load, on focus and after every change, plus a poll while a tab is open, may be enough for the "near real time" the owner wants. This is our inference, not tested.
- A stream can still work in an extension page (it delivered in 28 ms), so an offscreen document or an open table page is a possible holder. Whether an offscreen document may stay open for this purpose is unverified.

## Sources

- The spike report above, from the owner's run.
- `docs/research/20261215-1434-realtime-single-owner-sync-store.md`
- https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle

## Limits of this record

- The first run was by the owner, in a browser whose name is not confirmed, and shorter than the planned 10 minutes. The second was automated and probably kept the worker alive.
- Nothing about cost, or about what happens when the database sits idle.
