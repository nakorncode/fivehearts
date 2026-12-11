---
id: 02
status: done
blocked_by: [01]
owns: [extension/src/menu.ts, extension/test/menu.test.ts]
---

# Menu labels, Between and Exactly tabs, chip

## Goal

In the menu module:

1. The browse entry reads "Play by hearts ›" and the back button reads "‹ Back". Class names stay.
2. A display-name function returns "Overall" for the default category and the name itself otherwise. Use it
   for the text of each category pick and each category option. Option values stay the real names.
3. Two tab buttons, "Between" and "Exactly", with aria-pressed, sit above the range fields (class
   fivehearts-mode). Between shows the Lowest and Highest fields, with Lowest 1 and Highest 5 by default.
   Exactly shows one field labelled "Hearts" (class fivehearts-exact, values 1 to 5, default 5). In Exactly
   mode the count and the play calls pass the same value as lowest and highest.
4. The sort select starts on the value "shuffle".
5. A span with class fivehearts-chip sits between the current hearts and the logo. Its text is the display
   name of the active category, and it updates whenever the active category changes.

## Approach

Read extension/src/menu.ts first. Keep the host interface and the existing behaviour. Build the mode state
as one variable that the tab buttons change and that the refresh function reads. Test with the jsdom setup
that extension/test/categories.test.ts uses, with a host stub that records the count and play arguments.

## Acceptance

- [x] test/menu.test.ts asserts: the browse entry and back button texts; "Overall" as the pick and option text
      with the value "overall"; the Between default passing 1 and 5; Exactly with 3 passing 3 and 3; the sort
      select starting on "shuffle"; the chip text "Overall" and then the name of a created category.
- [x] `npm --prefix extension run check` passes.

## Notes

The e2e test is updated in task 03.
