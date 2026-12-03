# Spec: Year list (rank 2026 one album at a time)

Status: ready-for-agent

## Problem Statement

Matt has heard about 350 albums released in 2026, split across Music and Friendship (M&F) and personal tools. The Rankings page in personal tools ranks albums inside 15 tiers, and a combined 2026 ranking exists only as a doc and a printed PDF. He wants one plain, ordered 2026 list he builds by hand: add albums one at a time as he decides on them, put each in its place, and work toward a full order. He does not want to start from a dump of all ~350, and he does not want tiers, scores or types in the way.

## Solution

A new page under My Albums, the **Year list** for a year (2026 to start). It shows the albums Matt has added, in order, as rows of rank, album and artist. An add box searches the **year pool**, every album released that year that Matt has heard, and adds the pick straight into the list. Keyboard shortcuts match the Rankings board: arrows select a row, Option+arrow moves it. Nothing loads the whole pool: search runs on the server and returns a handful of matches.

The year pool is:

- every album in personal tools that Matt has listened to (a `userAlbums` row) whose release date falls in that year, kept current as new listens arrive; plus
- a one-time seed of the 2026 albums Matt heard only in M&F (16 albums), so the pool covers the full combined list.

## User Stories

1. As Matt, I want a "2026 list" page under My Albums, so that I can build my year-end ranking in one place.
2. As Matt, I want the list to start empty, so that I add albums deliberately rather than sorting 350 at once.
3. As Matt, I want each row to show only rank, album and artist, so that nothing distracts from ordering.
4. As Matt, I want to type part of an album or artist name and see matching albums from the 2026 pool, so that I can add one quickly.
5. As Matt, I want search results to leave out albums already on the list, so that I never add a duplicate.
6. As Matt, I want to press Enter to add the highlighted result, so that adding never needs the mouse.
7. As Matt, I want arrow keys to move through search results, so that I can pick the right one of several matches.
8. As Matt, I want an empty add box to suggest the pool albums I heard most recently that aren't on the list, so that the albums fresh in my mind are one keystroke away.
9. As Matt, I want a new album to land directly below the row I have selected (or at the bottom when none is), so that I can drop it near where it belongs.
10. As Matt, I want the album I just added to become the selected row, so that I can move it into place right away.
11. As Matt, I want a keyboard shortcut (`/`) to focus the add box, so that I can add without reaching for the mouse.
12. As Matt, I want Escape in the add box to clear it and return focus to the list, so that I can go straight back to ordering.
13. As Matt, I want ↑/↓ to select rows, so that I can move through the list like on the Rankings board.
14. As Matt, I want Option+↑/↓ to move the selected album up or down one place, so that reordering works like on the Rankings board.
15. As Matt, I want Shift+Option+↑/↓ to move the selected album ten places, so that long moves don't take dozens of presses.
16. As Matt, I want moves to show instantly, so that rapid Option presses never stutter or snap back.
17. As Matt, I want the selected row to stay in view as it moves, so that I never lose it off-screen.
18. As Matt, I want rank numbers to update as albums move, so that I always see the current order.
19. As Matt, I want to remove an album from the list (Backspace/Delete on the selected row, or a row button), so that I can undo a wrong add.
20. As Matt, I want an Undo on removal, so that a slip of the key doesn't lose a placement.
21. As Matt, I want the list to save as I go, so that I can close the tab and pick up later.
22. As Matt, I want the on-screen shortcut hints, so that I can remember the keys.
23. As Matt, I want albums I listen to from now on that were released in 2026 to show up in the pool automatically, so that the pool never goes stale.
24. As Matt, I want the 2026 albums I heard only in M&F in the pool too, so that the pool matches the combined list.
25. As Matt, I want the page to look right in light and dark, so that it fits the rest of personal tools.
26. As Matt, I want a count of how many albums are on the list and how many are in the pool, so that I can see how far I am toward the end.

## Implementation Decisions

- **New tables.**
  - `albumYearPool`: one row per (user, release year, album). Holds `userId`, `year`, `albumId`, the album's `name` and `artistName` copied in, a `searchText` (name + artist), `lastListenedAt` and `source` (`listen` | `seed`). Indexes: by user+year+album (uniqueness), by user+year+lastListenedAt (suggestions). A search index on `searchText` filtered by `userId` and `year`. Copying name and artist in keeps every read off `spotifyAlbums`, whose `rawData` is large.
  - `albumYearListEntries`: one row per album on a year list. `userId`, `year`, `poolId`, `albumId`, `position` (float). Indexes: by user+year+position, by user+year+album.
- **Pool upkeep.** One model helper adds or refreshes an album's pool row from its `spotifyAlbums` release date. It is called wherever a `userAlbums` row is inserted or its listen time updated (the Spotify listen record, listen rebuild, listen repair, manual add), so new listens join the pool. An internal, paginated backfill fills the pool from existing `userAlbums`, every year. An internal seed mutation takes album metadata (Spotify id, name, artist, image, release date, track count), upserts the `spotifyAlbums` row through the existing upsert helper, and adds a `seed` pool row. Both are run once on prod by Matt (or with his go-ahead).
- **Public functions** (all take `userId` like the rest of the albums feature, with `args` and `returns` validators):
  - `yearList.list({ userId, year })` → ordered entries with `_id`, `albumId`, `name`, `artistName`, `position`, plus `poolCount`. Bounded `take`.
  - `yearList.searchPool({ userId, year, term })` → at most 12 pool albums not on the list. Empty term → the 8 most recently heard pool albums not on the list.
  - `yearList.add({ userId, year, poolId, afterEntryId })` → inserts after `afterEntryId` (or at the end), returns the new entry id. Refuses a duplicate.
  - `yearList.move({ entryId, by })` → moves an entry `by` places (negative = up), clamped to the list.
  - `yearList.remove({ entryId })` → deletes the entry.
- **Ordering math** lives in a pure module in `src/lib/` (no Convex, no React), used by the mutations and by the client's optimistic updates, so both agree:
  - a move rotates positions among the entries it passes, so nothing ever runs out of precision;
  - an insert takes the midpoint of its neighbours, or renumbers the list when the gap gets too small.
- **Client.** A new route under `/albums` with a nav item in My Albums. Moves and adds use Convex optimistic updates on `yearList.list`. The keyboard handler follows the Rankings board: a window keydown listener that ignores typing in inputs. The add box is the shadcn Command (cmdk) list with a debounced search term.
- **Year.** The route takes the year in the path; the nav item points at 2026.

## Testing Decisions

- Test external behaviour only: what a function returns or what the list reads back after a call, never which rows were patched.
- One seam per layer:
  - **Pure ordering module**: Vitest unit tests for move (by 1, by 10, clamped at both ends) and insert (between, at end, at start, renumbering when the gap is tiny).
  - **Convex functions**: `convex-test` with `// @vitest-environment edge-runtime`, following the existing `convex/*.test.ts` setup (for example `convex/launch-layout.test.ts`). Cover add/list/move/remove/search, duplicate refusal, exclusion of listed albums from search, suggestions for an empty term, pool upkeep from a recorded listen, backfill and seed.
- The page itself is proved by running the app against the dev deployment and driving it: add, move with Option, remove and undo.

## Out of Scope

- Tiers, scores, release types, covers, or any change to the 1–15 ratings on the Rankings board.
- Writing anything to M&F, or reading M&F at runtime. The seed is a one-time import from data already pulled.
- Drag-and-drop reordering (keyboard only, plus a row remove button).
- Sharing or exporting the list.
- More than one list per year.

## Further Notes

- The combined-ranking doc and PDF stay as they are; the year list starts empty by design.
- Convex prod deploys are manual in this repo (not part of the Vercel build), so the backfill, seed and Convex deploy are listed for Matt.
