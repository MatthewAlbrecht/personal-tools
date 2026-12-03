# 02: Reorder with Option+arrows, remove with undo

**What to build:** On the year list, ↑/↓ selects rows, Option+↑/↓ moves the selected album one place, Shift+Option+↑/↓ moves it ten, all instantly (optimistic) and saved. The selected row stays in view. Backspace/Delete (or a row button) removes the selected album, with an Undo toast that puts it back where it was. Shortcut hints show on the page.

**Blocked by:** 01

**Status:** done

- [x] Pure ordering module gains tested move (by 1, by 10, clamped at both ends)
- [x] `yearList.move` and `yearList.remove` with validators; convex-tests cover moves and clamping and removal
- [x] Optimistic updates on `yearList.list` for move, add and remove; rapid presses don't snap back
- [x] Selection follows the moved row and scrolls it into view; Escape clears selection
- [x] Undo after remove restores the album at its old place
- [x] Kbd hints for the shortcuts
- [x] `pnpm typecheck`, Biome on the changed files, the new tests pass (`pnpm check` still fails repo-wide on files this ticket didn't touch, as before it)

## Notes from the build

- **Pure module** `src/lib/year-list-order.ts`: `movePositions(entries /* {id, position}, sorted asc */, id, by) => {id, position}[]`, only the changed rows, in list order. The target clamps to the ends; positions rotate among the rows passed (the moved row takes the target's position, each passed row shifts one slot back), so no position is ever split. An edge no-op or an unknown id returns `[]`. The server and the client's optimistic update both call it.
- **Convex**: `yearList.move({ userId, year, entryId, by })` returns null; `by` must be a nonzero integer within ±`MAX_MOVE_STEP` (1000). `yearList.remove({ userId, year, entryId })` returns `{ poolId, afterEntryId, beforeEntryId }`. Both take `userId` + `year` like the rest of the module (the optimistic updates need the list query's args) and refuse an entry from another user or year.
- **`add` gained optional `beforeEntryId`**, used only when `afterEntryId` is null. The convex-test for remove + re-add caught that undoing a remove of the *top* row (`afterEntryId: null`) put it at the end; undo now passes both neighbours.
- **Client** (`year-list-view.tsx`): optimistic updates on `yearList.list` for move (re-sorts by the `movePositions` result), remove and add (add now honours `beforeEntryId`). Every press calls the mutation straight away and the optimistic layer stacks them, so three quick ⌥↑ land three places up with no snap back. Moves and removes on a still-optimistic row are ignored. The window key handler re-attaches each render so it always reads the current list.
- **Remove**: Backspace/Delete or the row's × button (shown on hover, focus and selection). Selection goes to the row that took its place, or the one above when it was last. Toast "Removed <album>" (artist as description) with Undo, which re-adds through `handleAdd` at the old neighbours and selects it.
- **Double Enter**: each add in flight is kept by its optimistic id; an add whose selection is still an optimistic row awaits that add's real id and goes right after it.
- **Header**: hints for ⌥↑↓ Move, ⇧⌥ ×10, ⌫ Remove. The header now wraps, so the hints sit on a line under "2026 list" instead of squeezing the title onto two lines.
- **Browser proof (dev, Chromium, session cookie as in 01)**: row 5 + ⌥↑ ×3 fast → row 2 immediately, still row 2 after reload; ⇧⌥↓ → row 12 of 13 (moved 10); Backspace removed it and selected the row below; Undo put it back at row 12 with the list order identical; removing and undoing the top row kept it on top; double Enter after row 2 added two albums at rows 3 and 4. Those two were removed again; dev's 2026 list is back to its 13 test rows (in a shuffled order).
