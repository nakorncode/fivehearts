---
id: 20261215-1614-cloud-save-sync
status: in-force
superseded_by: none
created: 2026-12-15T16:14+07:00
work_item: 20261215-1614-cloud-save-sync
---

# Sync works like a cloud save: opt-in, to the owner's own Upstash database, on a delay, with a choice when two devices disagree

## Decision

- **Store:** the owner's own free Upstash Redis database, reached by its REST API. The owner pastes the REST URL and token into the extension's options page. Off until both are saved.
- **What syncs:** the ratings library (hearts, categories, loved and changed dates) and the settings. Song details stay on each device (P42). Play counts stay on each device in this first version.
- **Shape:** one hash under one key. Field `v` is a whole-number version, `d` the data as JSON, `t` the upload time, `by` the device name. A write is a compare-and-set through `EVAL`, as the spike proved.
- **When it syncs, with no stream and no alarm:**
  - Pull once when a YouTube Music page opens, and again when the tab regains focus after 5 minutes or more.
  - Push 30 seconds after the last change, and at once when the tab is hidden or closed.
  - A "Sync now" button in the menu does both.
- **Who talks to Upstash:** only the extension's service worker. The page asks it through a small relay content script. The token never enters the page, where YouTube's scripts could read it.
- **Conflict:** each device remembers the version it last synced (its base) and whether it has changes since.
  - Cloud is newer and this device has no changes: take the cloud silently.
  - This device has changes and the cloud is unchanged: push.
  - Both changed: show a dialog with the song counts and the time and device of the cloud copy, and three buttons: **Merge** (keep this device's hearts and add what only the cloud has, the existing import merge), **Use cloud** and **Keep this device**. Nothing is overwritten before the owner chooses. The push that follows uses the compare-and-set, so a third device cannot be overwritten either.
- **Export and import stay** as the backup the owner keeps (restated from the earlier sync decision).
- **No realtime.** A change on one computer shows on another at its next page open or focus.

## Why

- The owner asked for something simple that works, like a game's cloud save, with a delay and a choice on conflict, not instant sync (2026-12-15).
- The spike (`docs/research/20261215-1541-upstash-spike-result.md`) proved reads, writes, compare-and-set and CORS from an extension. A stream in a service worker did not survive in the owner's browser, so push-and-poll on events replaces it.
- Cost: a pull is 1 command (`HGET` of the version) and 1 more only when the cloud changed; a push is 1 `EVAL`. At 50 page opens a day, each with a handful of pushes, that is about 10,000 commands a month of the 500,000 free (estimate, not measured). The 30-second delay keeps a burst of changes to one push.
- The token sits in the extension's own storage and is read only by the service worker. A field in the page's menu would be readable by the page.
- Rejected: Firebase, Supabase, Drive and the gist. Each needs more setup, an account flow, or has no safe overwrite check (see the research records). Rejected: a three-way merge by timestamps, because older hearts have no change date; the owner chooses instead.

## Consequences

- The manifest gains the `storage` permission, host permission for `https://*.upstash.io/*`, a service worker, a relay content script in the isolated world and an options page. The Chrome Web Store text must say that data goes to a database the user owns, and only when they turn it on.
- `docs/GOAL.md` says sync goes "through the user's own browser account". That is no longer the plan and must be reworded in the same work.
- A rating deleted on one device returns after a **Merge**, because the merge only adds. To spread a deletion the owner picks **Use cloud** or **Keep this device**.
- The first version syncs no play counts and no song details. Adding them needs its own work.
- The removed browser sync (`e5ac734`, `d7c0122` in the history) holds a bridge and relay to start from.
- The token is a full-access secret of the owner's database. It is never logged, exported or committed. The spike's `spikes/upstash/lib.js` is the starting point of the client and is deleted once the client is in `extension/src`.
