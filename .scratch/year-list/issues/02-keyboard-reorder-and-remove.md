# 02: Reorder with Option+arrows, remove with undo

**What to build:** On the year list, ↑/↓ selects rows, Option+↑/↓ moves the selected album one place, Shift+Option+↑/↓ moves it ten, all instantly (optimistic) and saved. The selected row stays in view. Backspace/Delete (or a row button) removes the selected album, with an Undo toast that puts it back where it was. Shortcut hints show on the page.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Pure ordering module gains tested move (by 1, by 10, clamped at both ends)
- [ ] `yearList.move` and `yearList.remove` with validators; convex-tests cover moves and clamping and removal
- [ ] Optimistic updates on `yearList.list` for move, add and remove; rapid presses don't snap back
- [ ] Selection follows the moved row and scrolls it into view; Escape clears selection
- [ ] Undo after remove restores the album at its old place
- [ ] Kbd hints for the shortcuts
- [ ] `pnpm typecheck`, `pnpm check`, the new tests pass
