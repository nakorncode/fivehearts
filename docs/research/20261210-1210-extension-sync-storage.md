---
id: 20261210-1210-extension-sync-storage
created: 2026-12-10T12:10:00+07:00
work_item: 20261210-1210-browser-sync
status: current
superseded_by: none
---

# Can the browser's own sync storage carry the ratings?

## Question

Whether `chrome.storage.sync` is large enough for hearts and categories. The sync route waits on it.

## Answer

Yes for a few thousand songs, with no server, cost or sign-up. Larger libraries need another route.

## Findings

| Finding | State | Source |
|---|---|---|
| 102400 bytes in all, 8192 per item, 512 items | verified | https://developer.chrome.com/docs/extensions/reference/api/storage |
| 120 writes a minute, 1800 an hour | verified | same page |
| An item's size is its value as JSON plus its key length | verified | same page |
| With browser sync off, it behaves like local storage | verified | same page |
| Over quota, the write fails with an error | verified | same page |
| A script in the page's own world cannot use it, so a second, isolated script must relay | unverified: the page does not name the worlds | https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts |
| Unpacked copies on two devices share synced data only with the same extension id | unverified | would be settled by trying two devices |

## Sources

- https://developer.chrome.com/docs/extensions/reference/api/storage
