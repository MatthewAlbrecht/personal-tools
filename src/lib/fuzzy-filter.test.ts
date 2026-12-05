import { describe, expect, test } from "vitest";
import { fuzzyFilter, fuzzyScore } from "./fuzzy-filter";

const albums = [
	{ name: "To Pimp a Butterfly", artistName: "Kendrick Lamar" },
	{ name: "Blonde", artistName: "Frank Ocean" },
	{ name: "Björk Live", artistName: "Björk" },
	{ name: "Blue Rev", artistName: "Alvvays" },
	{ name: "Bloom", artistName: "Beach House" },
	{ name: "Rumours", artistName: "Fleetwood Mac" },
];

function names(term: string): string[] {
	return fuzzyFilter(albums, term, (a) => [a.name, a.artistName]).map(
		(a) => a.name,
	);
}

describe("fuzzyFilter", () => {
	test("an empty or blank term keeps every item in order", () => {
		expect(names("")).toEqual(albums.map((a) => a.name));
		expect(names("   ")).toEqual(albums.map((a) => a.name));
	});

	test("matches album or artist, ignoring case", () => {
		expect(names("OCEAN")).toEqual(["Blonde"]);
		expect(names("rumours")).toEqual(["Rumours"]);
	});

	test("every word must match somewhere, in any order", () => {
		expect(names("lamar butterfly")).toEqual(["To Pimp a Butterfly"]);
		expect(names("butterfly ocean")).toEqual([]);
	});

	test("ignores accents and punctuation", () => {
		expect(names("bjork")).toEqual(["Björk Live"]);
		expect(fuzzyScore("ac dc", ["AC/DC"])).not.toBeNull();
	});

	test("forgives one typo in a longer word", () => {
		expect(names("kendirck")).toEqual(["To Pimp a Butterfly"]);
		expect(names("fleetwod")).toEqual(["Rumours"]);
	});

	test("matches initials", () => {
		expect(names("tpab")).toEqual(["To Pimp a Butterfly"]);
	});

	test("matches a word's letters in order from its start", () => {
		expect(names("alvys")).toEqual(["Blue Rev"]);
	});

	test("ranks whole words over prefixes over looser matches", () => {
		expect(names("blo")).toEqual(["Blonde", "Bloom"]);
		expect(names("bloom")).toEqual(["Bloom"]);
		expect(names("blue")[0]).toBe("Blue Rev");
	});

	test("short terms don't match loosely", () => {
		expect(names("zq")).toEqual([]);
		expect(names("bx")).toEqual([]);
	});
});
