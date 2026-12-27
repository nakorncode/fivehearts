---
name: ytm-album-discography-search
description: Build a complete, date-sorted list of every album, EP and single by an artist, group, unit or franchise, with clickable YouTube Music links. Use this whenever the user asks for a discography, all albums or singles of a group or franchise (for example Love Live! Nijigasaki or any idol group, band or voice actor), a release list sorted by date, or links to someone's releases on YouTube Music, even if they only say "list all their songs" or "what singles did they put out". Also use it when the user writes /ytm-album-discography-search.
---

# Album and single discography search

Produce a chat list of every album, EP and single for the requested artist, group, unit or franchise, sorted by release date from oldest to newest, with a clickable YouTube Music link for each item. Do not write an output file unless the user asks for one.

## Steps

1. **Pin the scope.** Name the artist or franchise exactly as the user wrote it. Decide whether to include units, subgroups and solo members. The default is to include them and mark each row with its group or unit. If the scope is unclear, say which reading you took in the final message.

2. **Read the YouTube Music catalog first.** `scripts/ytm_releases.py` reads the public catalog and returns real release links, so it is both the main link source and a completeness check. Run `artists` for the group and for every unit, subgroup and solo member (include former and replacement voice actors, who have separate channels), then `releases` with all the channel ids, keeping only the official channels. Releases credited to someone else are missing from these pages, so run `albums "<title>"` for every row from step 3 that has no link yet. Soundtracks sit under the composer, and tie-ups under "Various Artists" or the collaboration's own name. Disc-only bonus songs are often gathered into later compilation releases, so run `tracks` on those to map them.

3. **Collect the list from the web.** Search for the discography on Wikipedia (English and Japanese) and on the official site or label page. Use WebSearch in standard mode first, and use extended mode only when the standard results are thin or conflicting. Send independent searches in one turn. Delegate page reading to a `researcher` agent when the source is long, because a long Wikipedia page may need more than one read. Also read the release list on a fan wiki (for Love Live!, `wiki.schoolidol.net`, "List of <group> releases"): encyclopedias often leave out compilations, instrumental albums and collaborations. A fan wiki can be months out of date, so take newer releases from the catalog and the official news.

   Before going on, compare the two lists category by category: group albums and singles, unit releases, solo releases, soundtracks, compilations, instrumental albums, disc bonus CDs, digital-only releases and collaborations. Account for every item that appears on only one side.

4. **Check the dates.** Confirm each release date against a second source, such as the label page, an official release page or a press release. When only one source gives a date, mark that row as unverified. Keep the date precision you actually have: write `YYYY-MM` when only the month is known, and write `TBA` or `unknown` when no date exists.

5. **Find the YouTube Music links.** Use only links you actually saw in the script output, search results or page results. The catalog gives only the year, so dates still come from step 3. Album pages look like `https://music.youtube.com/browse/MPREb_...`, and singles and EPs often use `https://music.youtube.com/playlist?list=...`. If you cannot find a real page, fall back to a search link: `https://music.youtube.com/search?q=<artist> <title>`, with spaces written as `+` and punctuation removed. Label every search link as a search link in the answer. Never invent an ID.

6. **Sort and format.** Sort by release date, oldest first. Undated rows go last. Write each row as:

   `N. YYYY-MM-DD · <type> · [<title>](<url>) · <group or artist>`

   Use the types Album, EP, Single, or Soundtrack. Keep titles in English as the source gives them, and add the Japanese title in brackets only when you verified it.

7. **Report what is unverified.** End with a short section listing rows whose date, group, type or link you could not confirm, and any sources you could not reach. Say plainly whether the list is complete, and do not claim completeness unless you checked every page of the source.

## Output rules

- Reply to the user in Thai. Keep the skill's own instructions, file names and identifiers in English.
- Keep the list in the chat. Do not create a file for it.
- Use at most one emoji per heading, and none inside links, dates or titles.
- End the reply with the user's next-actions menu when the user's standing instructions ask for one.
