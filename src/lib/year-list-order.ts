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
