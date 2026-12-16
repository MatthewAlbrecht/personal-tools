/**
 * Geometry for a spinning prize wheel.
 *
 * Slice `i` of `n` covers wheel angles `[i * 360/n, (i + 1) * 360/n)`, measured
 * clockwise from the pointer, which sits at 3 o'clock. Rotating the wheel by
 * `rotation` degrees clockwise brings wheel angle `-rotation` under the pointer.
 */

/** Index of the slice under the pointer once the wheel has turned `rotation` degrees. */
export function sliceAtPointer(rotation: number, sliceCount: number): number {
	if (sliceCount <= 0) {
		throw new Error("A wheel needs at least one slice");
	}
	const sliceAngle = 360 / sliceCount;
	const angleUnderPointer = mod(-rotation, 360);
	return Math.min(Math.floor(angleUnderPointer / sliceAngle), sliceCount - 1);
}

/**
 * The rotation to spin to from `current`: several full turns, stopping on a
 * random slice. It lands 20–80% of the way across that slice so the pointer is
 * never ambiguous on a seam. `random` returns values in `[0, 1)`.
 */
export function nextSpinRotation(
	current: number,
	sliceCount: number,
	random: () => number = Math.random,
): number {
	const sliceAngle = 360 / Math.max(sliceCount, 1);
	const fullTurns = 5 + Math.floor(random() * 3);
	const slice = Math.floor(random() * sliceCount);
	const landingAngle = (slice + 0.2 + random() * 0.6) * sliceAngle;
	// Bringing wheel angle `landingAngle` under the pointer needs rotation ≡ -landingAngle.
	const extra = mod(-landingAngle - current, 360);
	return current + fullTurns * 360 + extra;
}

/**
 * Index into `colorCount` colors for slice `index`, avoiding two neighbours of
 * the same color where the last slice wraps round to meet the first.
 */
export function sliceColorIndex(
	index: number,
	sliceCount: number,
	colorCount: number,
): number {
	const color = index % colorCount;
	const isLast = index === sliceCount - 1;
	// The previous slice is `colorCount - 1`, so with 3+ colors `1` clashes with neither.
	if (isLast && sliceCount > 1 && color === 0 && colorCount >= 3) {
		return 1;
	}
	return color;
}

function mod(value: number, divisor: number): number {
	return ((value % divisor) + divisor) % divisor;
}

/**
 * How far to zoom toward the pointer for the last few slices of a spin. Big
 * slices are readable already; thin ones get magnified, up to a cap that still
 * leaves the neighbouring slices in view.
 */
export function finishZoomScale(sliceCount: number): number {
	if (sliceCount <= 10) return 1;
	return Math.min(2.5, 1 + (sliceCount - 10) / 40);
}
