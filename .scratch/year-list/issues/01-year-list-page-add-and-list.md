# 01: Year list page: search the pool, add albums, see them ranked

**What to build:** Matt opens "2026 list" under My Albums and sees an empty list with an add box. Typing searches the 2026 pool on the server; Enter adds the highlighted album, which lands below the selected row (or at the end) and becomes selected. Rows show rank, album and artist. An empty add box suggests recently heard pool albums not on the list. The pool is filled by an internal backfill from existing listens. The list and pool counts show in the header.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `albumYearPool` and `albumYearListEntries` tables with the indexes and search index from the spec
- [ ] Pure ordering module in `src/lib/` with tested insert positioning (midpoint, ends, renumber on tiny gaps)
- [ ] Internal paginated backfill fills the pool from existing `userAlbums` (all years), idempotent; covered by a convex-test
- [ ] `yearList.list`, `yearList.searchPool`, `yearList.add` with `args` and `returns` validators and bounded reads; convex-tests cover duplicate refusal, search excludes listed albums, empty-term suggestions, insert-after placement
- [ ] Page at `/albums/list/[year]` with nav item "2026 list"; add box (cmdk) with debounced search, ↑/↓ through results, Enter to add, `/` to focus, Escape to clear and leave
- [ ] Rows show rank, album, artist only; light and dark both look right
- [ ] `pnpm typecheck`, `pnpm check`, the new tests pass
