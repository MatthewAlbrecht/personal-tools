# 03: New listens join the pool; seed the M&F-only albums

**What to build:** Any album Matt listens to from now on joins its release year's pool, through every path that records a listen (Spotify sync, listen rebuild, listen repair, manual add). An internal seed mutation adds albums heard only in M&F (creating the `spotifyAlbums` row when missing). A seed file with the 16 M&F-only 2026 albums is committed for Matt to run once.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Every `userAlbums` insert/listen-time update path calls the pool helper; convex-test proves a recorded listen of a 2026 album shows up in `yearList.searchPool`
- [ ] Albums without a release date never join a pool
- [ ] Internal seed mutation (idempotent) upserts `spotifyAlbums` via the existing helper and adds `seed` pool rows; covered by a convex-test
- [ ] Seed data for the 16 M&F-only 2026 albums committed, with the command to run it listed for Matt
- [ ] `pnpm typecheck`, `pnpm check`, the new tests pass
