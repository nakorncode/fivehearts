---
id: 20261208-1502-extension-or-native
created: 2026-12-08T15:02:00+07:00
work_item: none
status: current
superseded_by: none
---

# Should fivehearts stay a native app or become a YouTube Music web extension?

## Question

Should the player stay a native Rust desktop app, or become a browser extension or userscript that changes
the YouTube Music web page to add hearts, categories, sorting and filtering, while YouTube keeps its own
features (Home, Explore, Mix for you, autoplay)? The decision waiting on it: which architecture the
remaining roadmap rows (R12 to R16) are built on.

## Answer

Neither option meets every goal, so the choice depends on which goal counts more.

The native app keeps memory low and gives the owner a player they control. It cannot offer YouTube's
personalised Home, Explore or mixes without a signed-in account, and the Rust client has no call for them.

The extension keeps every YouTube feature and is much smaller to build. It runs in the same web page the
owner complained about, so memory does not fall.

No policy found so far explicitly bans changing how YouTube Music looks. The YouTube terms restrict
automated access and modification. That needs a full English reading before either path adds account access.

Options:

- **Native app (current).** About 55 MB for the app and mpv while idle in the library view, measured in
  this session. About 100 MB while playing, measured in the R4 run and not recorded in a research file.
  Personalised recommendations need a signed-in cookie. rustypipe accepts one, but it has no home, explore
  or mix call, so those requests would be written by hand.
- **Extension or userscript.** Keeps YouTube's recommendations, Mix for you, autoplay and history as YouTube
  serves them, and adds hearts, categories, sorting and filters in the page. Memory is that of the YouTube
  Music tab. The only figure is 394 MB for a clean signed-out Edge app window, measured earlier. A normal
  tab has not been measured.
- **Hybrid, later.** A userscript for the interface now, with the native player kept as an option if memory
  becomes the priority.

Lean: for the goals as stated (keep YouTube's features, add hearts and sorting), the extension or userscript
fits better and costs less. If the memory complaint is still the main reason, the native app is the path.
The one measurement that would narrow this is the memory of a YouTube Music tab with a userscript running.

## Findings

| Finding | State | Source |
|---|---|---|
| A clean signed-out Edge app window with YouTube Music uses 393.9 MB steady | verified | [20261208-1131-signed-out-playback.md](20261208-1131-signed-out-playback.md), spike `measure.ps1 -Target edge` |
| mpv uses 41 to 70 MB private memory while playing | verified | [20261208-1131-signed-out-playback.md](20261208-1131-signed-out-playback.md) |
| The native app and mpv together use 54.7 MB in the idle library view | verified | `scripts/measure.ps1 -Library`, this session |
| The native app and mpv use about 100 MB while playing | unverified | R4 run, not recorded in a file; measure again with `scripts/measure.ps1 -PlayFirst` |
| rustypipe 0.11.4 has no home, explore or mix browse call | verified | Read-only survey of `src/client/` in the crate source; no `FEmusic_home`, `FEexplore` or mix call found |
| rustypipe's personal calls need authentication cookies: history, saved artists, albums, tracks and playlists, liked tracks | verified | `music_userdata.rs` lines 21 to 137 in rustypipe 0.11.4 |
| rustypipe accepts a signed-in cookie | verified | `client/mod.rs` lines 1608 to 1668 (`user_auth_set_cookie`, `user_auth_set_cookie_txt`) |
| Personalised Home, Explore, custom mix, likes and history depend on a signed-in account | verified for the wording; the signed-out experience is unverified | [YouTube Music Help: customize](https://support.google.com/youtubemusic/answer/6313542?hl=en) and [custom radio](https://support.google.com/youtubemusic/answer/15165061?hl=en). To settle: compare Home and Explore in a signed-out private window |
| YouTube Music has only like and dislike; no 1 to 5 rating | verified for like and dislike; the absence of other ratings is unverified | [YouTube Music Help: customize](https://support.google.com/youtubemusic/answer/6313542?hl=en). To settle: the YouTube Data API reference and the settings page |
| YouTube Music has no official desktop app; the supported desktop option is the installable Chrome web app | verified for the Help statement; the list of browsers was seen only in a search snippet | [Use YouTube Music on other apps and devices](https://support.google.com/youtubemusic/answer/9231765?hl=en) |
| Edge Add-ons policy: clause 1.1.8 covers browser settings only, and clause 1.1.1 requires a single narrow purpose; no ban on changing a page or blocking ads | verified (quoted from the fetched page) | [Microsoft Edge Add-ons policies](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies) |
| Chrome Web Store policy: no clause found that bans changing a site's look or blocking ads; single purpose and narrow permissions apply | unverified: read from a summarised fetch, not verbatim. To settle: read the full policy page | [Chrome Web Store program policies](https://developer.chrome.com/docs/webstore/program-policies/policies) |
| An explicit ban on ad blocking in either store | unverified; none found. To settle: the full current policy texts or store support | — |
| YouTube terms restrict automated access (robots, scrapers), modifying the service, and interfering with it | verified in the Thai text only; the English wording is unverified. To settle: the English terms | [YouTube Terms](https://www.youtube.com/t/terms) |
| No explicit YouTube term bans third-party interface changes | unverified; based on absence, and the API Services terms were not checked | [YouTube Terms](https://www.youtube.com/t/terms) |
| A content script for `https://music.youtube.com/*` needs only a `content_scripts` match, with no host permission | verified | [Declare permissions](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions) |
| An isolated-world content script cannot read the page's JavaScript variables; the MAIN world can, under the page's CSP | verified for isolated world; MAIN world partly verified | [Content scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts) |
| YouTube Music is a single-page app, so the interface must watch for DOM changes | unverified; general knowledge. To settle: a prototype | — |
| Store policies do not bind local userscripts | unverified. Greasy Fork rules were seen only in search snippets. To settle: read the English code rules | [Greasy Fork code rules](https://greasyfork.org/help/code-rules) |

## Sources

- [Chrome Web Store program policies](https://developer.chrome.com/docs/webstore/program-policies/policies)
- [Microsoft Edge Add-ons policies](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies)
- [YouTube Terms](https://www.youtube.com/t/terms)
- [Declare permissions (Chrome extensions)](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions)
- [Content scripts (Chrome extensions)](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)
- [YouTube Music Help: customize](https://support.google.com/youtubemusic/answer/6313542?hl=en)
- [YouTube Music Help: custom radio](https://support.google.com/youtubemusic/answer/15165061?hl=en)
- [YouTube Music Help: other apps and devices](https://support.google.com/youtubemusic/answer/9231765?hl=en)
- [Greasy Fork code rules](https://greasyfork.org/help/code-rules)
- rustypipe 0.11.4 source, `src/client/` and `music_userdata.rs`
- [20261208-1131-signed-out-playback.md](20261208-1131-signed-out-playback.md) for the Edge and mpv memory figures
