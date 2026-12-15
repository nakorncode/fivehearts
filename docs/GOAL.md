# Goal

## Aim

A small browser extension for YouTube Music that does one thing: keeps 1-5 heart ratings for songs, in
several categories, and plays songs chosen by those hearts. YouTube Music's own features keep working.

## For whom

The owner, who uses it every day, and other YouTube Music listeners of any genre. They rate songs by
how much they like them, change a rating whenever their taste changes, and play songs by it.

## Kind

Browser extension only, for Chrome and Edge, published to the Chrome Web Store.

## In scope

- Hearts from 1 to 5 on the player bar and on songs in the page's lists: 1 is "liked a little", 5 is
  "could play it on repeat".
- `overall` hearts, the default, plus categories the user creates, renames and deletes. The active
  category decides which hearts the whole page shows.
- A floating logo button on the page with a small menu for categories, the song table and backup.
- A song table, opened from the menu, that lists the rated songs with their hearts. A click on a column
  header sorts by that column, and a second click reverses it. The table filters by category and by a
  lowest and a highest number of hearts. Play selected and play all matching follow the table's sort
  order; play all matching, shuffled plays the same songs in random order. Songs play at once in
  YouTube Music's own queue.
- Ratings and settings stored on the user's device, with a file export and import, and an optional
  cloud save to a database the user owns (their own Upstash Redis). It is off until the user saves the
  database's address and token, it saves a short while after a change and when a page opens, and it asks
  the user which copy to keep when two devices changed.

## Out of scope

- Compact views of the player, extra song columns, links to other sites, and answering the
  "still listening?" dialog.
- Blocking ads.
- Unlocking or getting around Premium features.
- A recommendation system of its own.
- Desktop and mobile apps, including the earlier native player.

## Constraints

- No server of its own and no running cost. Core features work without any outside service.
- Uses only what YouTube Music itself provides to the page.
- YouTube Music can change at any time and break features; the owner updates the extension when it does.
- Publishing requires meeting the Chrome Web Store policies. YouTube's Terms of Service may restrict
  changing or automatically reading its pages.
