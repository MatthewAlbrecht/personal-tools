import { expect, test } from "vitest";
import { INITIAL_RESULTS, LINEUP } from "../../app/lineup-wheel/_utils/lineup";

test("previous picks stay in Results and can all be put back on the wheel", () => {
	const names = LINEUP.map(({ name }) => name);
	expect(new Set(names).size).toBe(75);
	const previous = INITIAL_RESULTS.map(({ name }) => name);
	expect(new Set(previous).size).toBe(14);
	expect(previous).toHaveLength(14);
	expect(names.filter((name) => !previous.includes(name))).toHaveLength(61);
	expect(INITIAL_RESULTS.every(({ at }) => at === null)).toBe(true);
});
