import { describe, expect, test } from "vitest";
import { insertPosition, movePositions } from "./year-list-order";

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

describe("movePositions", () => {
	const list = [
		{ id: "a", position: 1 },
		{ id: "b", position: 2 },
		{ id: "c", position: 3.5 },
		{ id: "d", position: 7 },
	];

	test("up one swaps positions with the row above", () => {
		expect(movePositions(list, "c", -1)).toEqual([
			{ id: "b", position: 3.5 },
			{ id: "c", position: 2 },
		]);
	});

	test("down one swaps positions with the row below", () => {
		expect(movePositions(list, "b", 1)).toEqual([
			{ id: "b", position: 3.5 },
			{ id: "c", position: 2 },
		]);
	});

	test("down several takes the target's place and shifts the rows passed up", () => {
		expect(movePositions(list, "a", 2)).toEqual([
			{ id: "a", position: 3.5 },
			{ id: "b", position: 1 },
			{ id: "c", position: 2 },
		]);
	});

	test("up ten clamps at the top", () => {
		expect(movePositions(list, "c", -10)).toEqual([
			{ id: "a", position: 2 },
			{ id: "b", position: 3.5 },
			{ id: "c", position: 1 },
		]);
	});

	test("down ten clamps at the bottom", () => {
		expect(movePositions(list, "b", 10)).toEqual([
			{ id: "b", position: 7 },
			{ id: "c", position: 2 },
			{ id: "d", position: 3.5 },
		]);
	});

	test("already at the edge changes nothing", () => {
		expect(movePositions(list, "a", -1)).toEqual([]);
		expect(movePositions(list, "d", 10)).toEqual([]);
	});

	test("an id not on the list changes nothing", () => {
		expect(movePositions(list, "zz", 1)).toEqual([]);
	});
});
