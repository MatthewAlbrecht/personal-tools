// Ordering math for a year list. Pure (no Convex, no React) so the Convex
// mutations and the client's optimistic updates compute the same positions.

/** Below this gap a midpoint is no longer trusted, and the list renumbers. */
const MIN_GAP = 1e-6;

export type InsertResult = {
	/** Position for the new entry. */
	position: number;
	/**
	 * Null when no existing entry moves. Otherwise the new position of every
	 * existing entry, in the same order as the `positions` passed in.
	 */
	renumber: number[] | null;
};

/**
 * Where a new entry goes so it lands at `index` (0 = first, `positions.length`
 * = last) among entries whose positions are `positions`, sorted ascending.
 */
export function insertPosition(
	positions: number[],
	index: number,
): InsertResult {
	const before = positions[index - 1];
	const after = positions[index];
	if (before === undefined && after === undefined) {
		return { position: 1, renumber: null };
	}
	if (before === undefined) {
		return { position: (after as number) - 1, renumber: null };
	}
	if (after === undefined) {
		return { position: before + 1, renumber: null };
	}
	if (after - before < MIN_GAP) {
		return {
			position: index + 1,
			renumber: positions.map((_, i) => (i < index ? i + 1 : i + 2)),
		};
	}
	return { position: (before + after) / 2, renumber: null };
}

export type Placed<Id extends string> = { id: Id; position: number };

/**
 * Moves entry `id` by `by` places (negative = up) among `entries`, sorted by
 * position ascending. The target clamps to the list's ends. Positions rotate
 * among the rows passed: the moved row takes the target's position and each
 * row it passes shifts one slot toward where it came from, so no position is
 * ever split. Returns only the rows whose position changed, in list order.
 */
export function movePositions<Id extends string>(
	entries: Placed<Id>[],
	id: Id,
	by: number,
): Placed<Id>[] {
	const from = entries.findIndex((e) => e.id === id);
	if (from === -1) return [];
	const to = Math.min(Math.max(from + by, 0), entries.length - 1);
	if (to === from) return [];
	const changed: Placed<Id>[] = [];
	const lo = Math.min(from, to);
	const hi = Math.max(from, to);
	for (let k = lo; k <= hi; k++) {
		const entry = entries[k] as Placed<Id>;
		let source: number;
		if (k === from) source = to;
		else source = to < from ? k + 1 : k - 1;
		changed.push({
			id: entry.id,
			position: (entries[source] as Placed<Id>).position,
		});
	}
	return changed;
}
