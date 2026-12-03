import { describe, expect, test } from "vitest";
import { insertPosition } from "./year-list-order";

describe("insertPosition", () => {
	test("an empty list starts at 1", () => {
		expect(insertPosition([], 0)).toEqual({ position: 1, renumber: null });
	});

	test("between two rows takes their midpoint", () => {
		expect(insertPosition([1, 2, 4], 2)).toEqual({
			position: 3,
			renumber: null,
		});
	});

	test("at the start goes one below the first row", () => {
		expect(insertPosition([3, 5], 0)).toEqual({ position: 2, renumber: null });
	});

	test("at the end goes one above the last row", () => {
		expect(insertPosition([1, 2.5], 2)).toEqual({
			position: 3.5,
			renumber: null,
		});
	});

	test("renumbers the list 1..n when the gap is too small to split", () => {
		// renumber lines up with the input: the new position for each existing row.
		expect(insertPosition([1, 1.0000001, 2], 1)).toEqual({
			position: 2,
			renumber: [1, 3, 4],
		});
	});

	test("keeps splitting while the gap is still comfortable", () => {
		expect(insertPosition([1, 1.001], 1).renumber).toBeNull();
	});
});
