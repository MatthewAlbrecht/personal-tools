import { describe, expect, it } from "vitest";
import {
	finishZoomScale,
	nextSpinRotation,
	sliceAtPointer,
	sliceColorIndex,
} from "./wheel";

describe("sliceAtPointer", () => {
	it("picks the first slice before the wheel turns", () => {
		expect(sliceAtPointer(0, 4)).toBe(0);
	});

	it("brings earlier wheel angles under the pointer as the wheel turns clockwise", () => {
		// Turning 10° clockwise puts wheel angle 350° (the last of 4 slices) under the pointer.
		expect(sliceAtPointer(10, 4)).toBe(3);
		expect(sliceAtPointer(100, 4)).toBe(2);
		expect(sliceAtPointer(190, 4)).toBe(1);
		expect(sliceAtPointer(280, 4)).toBe(0);
	});

	it("ignores whole turns", () => {
		expect(sliceAtPointer(10 + 360 * 7, 4)).toBe(3);
	});

	it("handles 75 slices", () => {
		const sliceAngle = 360 / 75;
		// Wheel angle for the middle of slice 40 brought under the pointer.
		const rotation = -(40.5 * sliceAngle) + 360 * 6;
		expect(sliceAtPointer(rotation, 75)).toBe(40);
	});

	it("rejects an empty wheel", () => {
		expect(() => sliceAtPointer(0, 0)).toThrow();
	});
});

describe("nextSpinRotation", () => {
	it("spins forward at least five full turns", () => {
		for (const r of [0, 0.5, 0.999]) {
			const next = nextSpinRotation(100, 75, () => r);
			expect(next - 100).toBeGreaterThanOrEqual(5 * 360);
			expect(next - 100).toBeLessThan(9 * 360);
		}
	});

	it("lands inside a slice, never on the seam between two", () => {
		const sliceAngle = 360 / 75;
		for (const r of [0, 0.001, 0.25, 0.5, 0.75, 0.999]) {
			const next = nextSpinRotation(123.4, 75, () => r);
			const angleUnderPointer = (((-next % 360) + 360) % 360) / sliceAngle;
			const withinSlice = angleUnderPointer - Math.floor(angleUnderPointer);
			expect(withinSlice).toBeGreaterThanOrEqual(0.2 - 1e-9);
			expect(withinSlice).toBeLessThanOrEqual(0.8 + 1e-9);
		}
	});

	it("can land on every slice", () => {
		const landed = new Set<number>();
		for (let i = 0; i < 4; i++) {
			const next = nextSpinRotation(0, 4, () => (i + 0.5) / 4);
			landed.add(sliceAtPointer(next, 4));
		}
		expect(landed.size).toBe(4);
	});
});

describe("sliceColorIndex", () => {
	it("cycles colors", () => {
		expect([0, 1, 2, 3, 4].map((i) => sliceColorIndex(i, 6, 4))).toEqual([
			0, 1, 2, 3, 0,
		]);
	});

	it("never gives the wrap-around neighbours the same color", () => {
		for (let n = 2; n <= 80; n++) {
			const colors = Array.from({ length: n }, (_, i) =>
				sliceColorIndex(i, n, 4),
			);
			for (let i = 0; i < n; i++) {
				expect(colors[i]).not.toBe(colors[(i + 1) % n]);
			}
		}
	});
});

describe("finishZoomScale", () => {
	it("doesn't zoom a wheel with big slices", () => {
		expect(finishZoomScale(1)).toBe(1);
		expect(finishZoomScale(10)).toBe(1);
	});

	it("zooms in more as slices get thinner", () => {
		expect(finishZoomScale(20)).toBeGreaterThan(1);
		expect(finishZoomScale(40)).toBeGreaterThan(finishZoomScale(20));
	});

	it("caps the zoom so the pointer keeps context", () => {
		expect(finishZoomScale(75)).toBe(2.5);
		expect(finishZoomScale(500)).toBe(2.5);
	});
});
