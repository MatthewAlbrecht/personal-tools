# 03: New listens join the pool; seed the M&F-only albums

**What to build:** Any album Matt listens to from now on joins its release year's pool, through every path that records a listen (Spotify sync, listen rebuild, listen repair, manual add). An internal seed mutation adds albums heard only in M&F (creating the `spotifyAlbums` row when missing). A seed file with the 16 M&F-only 2026 albums is committed for Matt to run once.

**Blocked by:** 01

**Status:** done

- [x] Every `userAlbums` insert/listen-time update path calls the pool helper; convex-test proves a recorded listen of a 2026 album shows up in `yearList.searchPool`
- [x] Albums without a release date never join a pool
- [x] Internal seed mutation (idempotent) upserts `spotifyAlbums` via the existing helper and adds `seed` pool rows; covered by a convex-test
- [x] Seed data for the 16 M&F-only 2026 albums committed, with the command to run it listed for Matt
- [x] `pnpm typecheck`, Biome on the changed files, the new tests pass (`pnpm check` still fails repo-wide, and `convex/spotify.ts` keeps its 9 Biome errors from before this ticket)

## Notes from the build

- **Listen paths** call `upsertAlbumYearPoolRow(..., source: "listen")` right after `syncListenFilterFieldsForUserAlbum`: `spotify.recordAlbumListen` (the sync), `recalcUserAlbumListenStats` in `spotify.ts` (listen moves between albums), `spotifyListenRepair.applyRepairCandidates`, and `recordManualListenForAlbum` in `_utils/manualAlbum.ts` (every manual add). Those are the only `userAlbums` inserts and listen-time raises. Deleting a listen only lowers the time and is left alone: the pool keeps the latest time.
- **Seed** `migrations/seedAlbumYearPool:run({ userId, albums })` (internal, in the lockdown list) returns `{ created, existing, pooled }`. An album already in `spotifyAlbums` is used as it is; only a missing one goes through `upsertSpotifyAlbumRecord`, whose patch path would overwrite `genres` and the rest. Seed rows get `lastListenedAt: 0`, so they sit below every real listen in the empty-box suggestions; a later listen lifts the row and makes it `listen`.
- **Tests** (`convex/year-list.test.ts`): a `spotify:recordAlbumListen` of a 2026 album appears in `searchPool`; an undated album gets no pool row; seed creates a missing album, reuses an existing one with its genres and track count intact, ranks below a real listen, and a second run changes nothing.
- **Checks**: `pnpm typecheck` passes; Biome clean on the new and changed files except `convex/spotify.ts`'s 9 errors from before this ticket (same count on the base commit); `vitest run` year-list + lockdown 53/53; the node:test `*-source.test.ts` files fail the same 2 tests with and without this change; `npx convex dev --once` deployed.
- **Dev seed**: first run `{ created: 5, existing: 11, pooled: 16 }`, second run `{ created: 0, existing: 16, pooled: 16 }`. Moose's 2026 pool went from 171 to 187.

## For Matt: prod, after a prod Convex deploy

Deploy first (`npx convex deploy`, your call), so the tables and functions exist. Then, from the repo root:

1. Backfill the pool from every existing `userAlbums` row, looping until `done` (needs `jq`):

   ```sh
   cursor=""; while :; do args='{}'; [ -n "$cursor" ] && args="{\"cursor\":\"$cursor\"}"; out=$(npx convex run --prod migrations/backfillAlbumYearPool:runBatch "$args") || break; echo "$out"; [ "$(echo "$out" | jq -r .done)" = true ] && break; cursor=$(echo "$out" | jq -r .cursor); done
   ```

2. Seed the 16 M&F-only 2026 albums:

   ```sh
   npx convex run --prod migrations/seedAlbumYearPool:run "$(cat .scratch/year-list/seed-2026-maf-only.json)"
   ```

Both are idempotent, so a rerun is safe. The order doesn't matter either: a backfilled listen and a seed row for the same album merge into one `listen` row.
