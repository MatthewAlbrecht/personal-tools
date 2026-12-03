# 01: Year list page: search the pool, add albums, see them ranked

**What to build:** Matt opens "2026 list" under My Albums and sees an empty list with an add box. Typing searches the 2026 pool on the server; Enter adds the highlighted album, which lands below the selected row (or at the end) and becomes selected. Rows show rank, album and artist. An empty add box suggests recently heard pool albums not on the list. The pool is filled by an internal backfill from existing listens. The list and pool counts show in the header.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] `albumYearPool` and `albumYearListEntries` tables with the indexes and search index from the spec
- [x] Pure ordering module in `src/lib/` with tested insert positioning (midpoint, ends, renumber on tiny gaps)
- [x] Internal paginated backfill fills the pool from existing `userAlbums` (all years), idempotent; covered by a convex-test
- [x] `yearList.list`, `yearList.searchPool`, `yearList.add` with `args` and `returns` validators and bounded reads; convex-tests cover duplicate refusal, search excludes listed albums, empty-term suggestions, insert-after placement
- [x] Page at `/albums/list/[year]` with nav item "2026 list"; add box (cmdk) with debounced search, ↑/↓ through results, Enter to add, `/` to focus, Escape to clear and leave
- [x] Rows show rank, album, artist only; light and dark both look right
- [x] `pnpm typecheck`, `pnpm check`, the new tests pass

## Notes from the build

- **Pure ordering module** `src/lib/year-list-order.ts`: `insertPosition(positions /* sorted asc */, index) => { position, renumber }`. Midpoint of neighbours; first − 1 at the start; last + 1 at the end; 1 for an empty list. When the gap is under 1e-6 it returns `renumber`: the new position of every existing entry, in input order (1..n with a hole at `index`), and `position = index + 1`. Ticket 02 adds `move` beside it; tests are in `src/lib/year-list-order.test.ts`.
- **Convex** (`convex/yearList.ts`, thin; logic in `convex/model/yearList.ts`): `list`, `searchPool`, `add`, all taking `userId` + `year`. `add` throws `ConvexError` on a duplicate, a pool row from another user/year, or an `afterEntryId` not on the list. The list's reads are bounded by `MAX_LIST_ENTRIES` (2000), exported from the model for 02's move/remove.
- **Pool helper** (`convex/model/albumYearPool.ts`): `upsertAlbumYearPoolRow(ctx, { userId, albumId, lastListenedAt, source })` returns the pool id, or null when the album has no release year. It reads the album once and keeps the max `lastListenedAt`; a seed row seen in a listen becomes `listen`. Ticket 03 calls it from the listen paths. `releaseYearOf` and `poolSearchText` are exported too (the seed mutation can reuse them).
- **Backfill** `migrations/backfillAlbumYearPool:runBatch({ cursor?, batchSize? })` returns `{ processed, upserted, done, cursor? }`. Run it repeatedly, passing `cursor`, until `done`. It's idempotent and registered as internal in `public-surface-lockdown.test.ts`. On dev it filled 378 rows (171 in 2026). Prod: not run (Matt's call).
- **Client**: `src/app/albums/_components/year-list-view.tsx`. `add` already has an optimistic update that uses `insertPosition`. Selection is held by entry id; the add box's highlight is controlled so it falls back to the first result. Held search results are filtered against the list on the client too, because stale held results once offered an album that was already listed. For 02: if Enter is pressed again before the previous add returns, the new album goes to the end, because the selection is still the optimistic row.
- `/albums/list` skips the layout's "Connect Spotify" gate (it needs no live token).
- `cmdk` was added with `pnpm dlx shadcn@latest add command` (dialog.tsx overwrite declined). The CLI wrote `import { cn } from "cn"`; I changed it to `~/lib/utils`, the one hand edit.
- **Browser proof (dev)**: `pnpm dev` on 1333. Logged in by minting the `session` cookie the way `src/lib/session-cookie.ts` does (HMAC-SHA256 of `base64url("moose:<ms>")` with `SESSION_SECRET` from `.env.local`) and adding it to a Playwright Chromium context. Drove `/`, the empty-box suggestions, typing + ↓ + Enter, Escape, ↑↑, then an insert after the selected row. Dev's 2026 list now holds 13 test entries; 02's remove can clear them.
