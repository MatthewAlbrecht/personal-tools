// @vitest-environment edge-runtime
/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { makeFunctionReference } from "convex/server";
import { describe, expect, test } from "vitest";
import type { Id } from "./_generated/dataModel";
import { upsertAlbumYearPoolRow } from "./model/albumYearPool";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const USER = "matt";

const backfillBatch = makeFunctionReference<
	"mutation",
	{ cursor?: string; batchSize?: number },
	{ processed: number; upserted: number; done: boolean; cursor?: string }
>("migrations/backfillAlbumYearPool:runBatch");

type PoolHit = {
	poolId: Id<"albumYearPool">;
	albumId: Id<"spotifyAlbums">;
	name: string;
	artistName: string;
};

const searchPool = makeFunctionReference<
	"query",
	{ userId: string; year: number; term: string },
	PoolHit[]
>("yearList:searchPool");

type ListResult = {
	entries: Array<{
		_id: Id<"albumYearListEntries">;
		albumId: Id<"spotifyAlbums">;
		poolId: Id<"albumYearPool">;
		name: string;
		artistName: string;
		position: number;
	}>;
	poolCount: number;
};

const list = makeFunctionReference<
	"query",
	{ userId: string; year: number },
	ListResult
>("yearList:list");

const add = makeFunctionReference<
	"mutation",
	{
		userId: string;
		year: number;
		poolId: Id<"albumYearPool">;
		afterEntryId: Id<"albumYearListEntries"> | null;
		beforeEntryId?: Id<"albumYearListEntries"> | null;
	},
	Id<"albumYearListEntries">
>("yearList:add");

const move = makeFunctionReference<
	"mutation",
	{
		userId: string;
		year: number;
		entryId: Id<"albumYearListEntries">;
		by: number;
	},
	null
>("yearList:move");

const remove = makeFunctionReference<
	"mutation",
	{ userId: string; year: number; entryId: Id<"albumYearListEntries"> },
	{
		poolId: Id<"albumYearPool">;
		afterEntryId: Id<"albumYearListEntries"> | null;
		beforeEntryId: Id<"albumYearListEntries"> | null;
	}
>("yearList:remove");

type T = ReturnType<typeof convexTest>;

async function heard(
	t: T,
	album: {
		name: string;
		artistName: string;
		releaseDate?: string;
		lastListenedAt: number;
		userId?: string;
	},
): Promise<Id<"spotifyAlbums">> {
	return await t.run(async (ctx) => {
		const albumId = await ctx.db.insert("spotifyAlbums", {
			spotifyAlbumId: `sp-${album.name}`,
			name: album.name,
			artistName: album.artistName,
			releaseDate: album.releaseDate,
			totalTracks: 10,
			rawData: "{}",
			createdAt: 0,
			updatedAt: 0,
		});
		await ctx.db.insert("userAlbums", {
			userId: album.userId ?? USER,
			albumId,
			firstListenedAt: album.lastListenedAt,
			lastListenedAt: album.lastListenedAt,
			listenCount: 1,
		});
		return albumId;
	});
}

async function backfillAll(t: T, batchSize = 2): Promise<number> {
	let cursor: string | undefined;
	let upserted = 0;
	for (;;) {
		const result = await t.mutation(backfillBatch, { cursor, batchSize });
		upserted += result.upserted;
		if (result.done) return upserted;
		cursor = result.cursor;
	}
}

async function seedPool(t: T): Promise<void> {
	await heard(t, {
		name: "Bloom",
		artistName: "Beach House",
		releaseDate: "2026-03-01",
		lastListenedAt: 100,
	});
	await heard(t, {
		name: "Glow",
		artistName: "Field Music",
		releaseDate: "2026-05-01",
		lastListenedAt: 300,
	});
	await heard(t, {
		name: "Harbour",
		artistName: "Bloom Collective",
		releaseDate: "2026",
		lastListenedAt: 200,
	});
	await heard(t, {
		name: "Old Bloom",
		artistName: "Someone",
		releaseDate: "2019-01-01",
		lastListenedAt: 400,
	});
	await backfillAll(t);
}

async function poolIdByName(t: T, name: string): Promise<Id<"albumYearPool">> {
	const hits = await t.query(searchPool, {
		userId: USER,
		year: 2026,
		term: name,
	});
	const hit = hits.find((h) => h.name === name);
	if (!hit) throw new Error(`No pool row named ${name}`);
	return hit.poolId;
}

describe("backfill", () => {
	test("fills the pool of every year from listened albums, once", async () => {
		const t = convexTest(schema, modules);
		await seedPool(t);
		await heard(t, {
			name: "No Date",
			artistName: "Nobody",
			lastListenedAt: 1,
		});
		await backfillAll(t);
		await backfillAll(t);

		const pool2026 = await t.query(list, { userId: USER, year: 2026 });
		const pool2019 = await t.query(list, { userId: USER, year: 2019 });
		expect(pool2026.poolCount).toBe(3);
		expect(pool2019.poolCount).toBe(1);
	});
});

describe("searchPool", () => {
	test("an empty term suggests the most recently heard albums", async () => {
		const t = convexTest(schema, modules);
		await seedPool(t);
		const hits = await t.query(searchPool, {
			userId: USER,
			year: 2026,
			term: "  ",
		});
		expect(hits.map((h) => h.name)).toEqual(["Glow", "Harbour", "Bloom"]);
	});

	test("a term matches album or artist within the year", async () => {
		const t = convexTest(schema, modules);
		await seedPool(t);
		const hits = await t.query(searchPool, {
			userId: USER,
			year: 2026,
			term: "bloom",
		});
		expect(hits.map((h) => h.name).sort()).toEqual(["Bloom", "Harbour"]);
	});

	test("leaves out albums already on the list", async () => {
		const t = convexTest(schema, modules);
		await seedPool(t);
		const bloom = await poolIdByName(t, "Bloom");
		await t.mutation(add, {
			userId: USER,
			year: 2026,
			poolId: bloom,
			afterEntryId: null,
		});

		const searched = await t.query(searchPool, {
			userId: USER,
			year: 2026,
			term: "bloom",
		});
		expect(searched.map((h) => h.name)).toEqual(["Harbour"]);
		const suggested = await t.query(searchPool, {
			userId: USER,
			year: 2026,
			term: "",
		});
		expect(suggested.map((h) => h.name)).toEqual(["Glow", "Harbour"]);
	});

	test("never shows another user's pool", async () => {
		const t = convexTest(schema, modules);
		await heard(t, {
			name: "Theirs",
			artistName: "Them",
			releaseDate: "2026-01-01",
			lastListenedAt: 1,
			userId: "someone-else",
		});
		await backfillAll(t);
		const hits = await t.query(searchPool, {
			userId: USER,
			year: 2026,
			term: "theirs",
		});
		expect(hits).toEqual([]);
	});
});

describe("add and list", () => {
	test("adds at the end when nothing is selected, in order", async () => {
		const t = convexTest(schema, modules);
		await seedPool(t);
		for (const name of ["Glow", "Bloom", "Harbour"]) {
			await t.mutation(add, {
				userId: USER,
				year: 2026,
				poolId: await poolIdByName(t, name),
				afterEntryId: null,
			});
		}
		const result = await t.query(list, { userId: USER, year: 2026 });
		expect(result.entries.map((e) => [e.name, e.artistName])).toEqual([
			["Glow", "Field Music"],
			["Bloom", "Beach House"],
			["Harbour", "Bloom Collective"],
		]);
	});

	test("adds right after the given entry", async () => {
		const t = convexTest(schema, modules);
		await seedPool(t);
		const first = await t.mutation(add, {
			userId: USER,
			year: 2026,
			poolId: await poolIdByName(t, "Glow"),
			afterEntryId: null,
		});
		await t.mutation(add, {
			userId: USER,
			year: 2026,
			poolId: await poolIdByName(t, "Bloom"),
			afterEntryId: null,
		});
		const added = await t.mutation(add, {
			userId: USER,
			year: 2026,
			poolId: await poolIdByName(t, "Harbour"),
			afterEntryId: first,
		});

		const result = await t.query(list, { userId: USER, year: 2026 });
		expect(result.entries.map((e) => e.name)).toEqual([
			"Glow",
			"Harbour",
			"Bloom",
		]);
		expect(result.entries[1]?._id).toBe(added);
	});

	test("refuses an album already on the list", async () => {
		const t = convexTest(schema, modules);
		await seedPool(t);
		const glow = await poolIdByName(t, "Glow");
		await t.mutation(add, {
			userId: USER,
			year: 2026,
			poolId: glow,
			afterEntryId: null,
		});
		await expect(
			t.mutation(add, {
				userId: USER,
				year: 2026,
				poolId: glow,
				afterEntryId: null,
			}),
		).rejects.toThrow(/already on/);
	});

	test("refuses a pool row from another year", async () => {
		const t = convexTest(schema, modules);
		await seedPool(t);
		const glow = await poolIdByName(t, "Glow");
		await expect(
			t.mutation(add, {
				userId: USER,
				year: 2019,
				poolId: glow,
				afterEntryId: null,
			}),
		).rejects.toThrow();
	});
});

async function listOf(
	t: T,
	names: string[],
): Promise<Record<string, Id<"albumYearListEntries">>> {
	const ids: Record<string, Id<"albumYearListEntries">> = {};
	for (const name of names) {
		await heard(t, {
			name,
			artistName: "Artist",
			releaseDate: "2026-01-01",
			lastListenedAt: 1,
		});
	}
	await backfillAll(t);
	for (const name of names) {
		ids[name] = await t.mutation(add, {
			userId: USER,
			year: 2026,
			poolId: await poolIdByName(t, name),
			afterEntryId: null,
		});
	}
	return ids;
}

async function names(t: T): Promise<string[]> {
	const result = await t.query(list, { userId: USER, year: 2026 });
	return result.entries.map((e) => e.name);
}

const LETTERS = "ABCDEFGHIJKL".split("");

describe("move", () => {
	test("moves a row up and down one place", async () => {
		const t = convexTest(schema, modules);
		const ids = await listOf(t, ["A", "B", "C"]);
		await t.mutation(move, {
			userId: USER,
			year: 2026,
			entryId: ids.C as Id<"albumYearListEntries">,
			by: -1,
		});
		expect(await names(t)).toEqual(["A", "C", "B"]);
		await t.mutation(move, {
			userId: USER,
			year: 2026,
			entryId: ids.A as Id<"albumYearListEntries">,
			by: 1,
		});
		expect(await names(t)).toEqual(["C", "A", "B"]);
	});

	test("moves ten places and clamps at both ends", async () => {
		const t = convexTest(schema, modules);
		const ids = await listOf(t, LETTERS);
		await t.mutation(move, {
			userId: USER,
			year: 2026,
			entryId: ids.A as Id<"albumYearListEntries">,
			by: 10,
		});
		expect(await names(t)).toEqual("BCDEFGHIJKAL".split(""));
		await t.mutation(move, {
			userId: USER,
			year: 2026,
			entryId: ids.A as Id<"albumYearListEntries">,
			by: 10,
		});
		expect(await names(t)).toEqual("BCDEFGHIJKLA".split(""));
		await t.mutation(move, {
			userId: USER,
			year: 2026,
			entryId: ids.F as Id<"albumYearListEntries">,
			by: -10,
		});
		expect(await names(t)).toEqual("FBCDEGHIJKLA".split(""));
	});

	test("refuses a zero, fractional or huge step", async () => {
		const t = convexTest(schema, modules);
		const ids = await listOf(t, ["A", "B"]);
		const entryId = ids.A as Id<"albumYearListEntries">;
		for (const by of [0, 1.5, 5000]) {
			await expect(
				t.mutation(move, { userId: USER, year: 2026, entryId, by }),
			).rejects.toThrow();
		}
	});

	test("refuses another user's entry", async () => {
		const t = convexTest(schema, modules);
		const ids = await listOf(t, ["A", "B"]);
		await expect(
			t.mutation(move, {
				userId: "someone-else",
				year: 2026,
				entryId: ids.B as Id<"albumYearListEntries">,
				by: -1,
			}),
		).rejects.toThrow();
	});
});

describe("remove", () => {
	test("removes a row and says what was above it", async () => {
		const t = convexTest(schema, modules);
		const ids = await listOf(t, ["A", "B", "C"]);
		const removed = await t.mutation(remove, {
			userId: USER,
			year: 2026,
			entryId: ids.B as Id<"albumYearListEntries">,
		});
		expect(await names(t)).toEqual(["A", "C"]);
		expect(removed.afterEntryId).toBe(ids.A);
		expect(removed.beforeEntryId).toBe(ids.C);
		expect(removed.poolId).toBe(await poolIdByName(t, "B"));
	});

	test("re-adding after the returned entry restores the old place", async () => {
		const t = convexTest(schema, modules);
		const ids = await listOf(t, ["A", "B", "C"]);
		for (const name of ["A", "B", "C"]) {
			const removed = await t.mutation(remove, {
				userId: USER,
				year: 2026,
				entryId: ids[name] as Id<"albumYearListEntries">,
			});
			await t.mutation(add, { userId: USER, year: 2026, ...removed });
			expect(await names(t)).toEqual(["A", "B", "C"]);
			const after = await t.query(list, { userId: USER, year: 2026 });
			for (const entry of after.entries) ids[entry.name] = entry._id;
		}
	});

	test("undo falls back to the row below when the row above was also removed", async () => {
		const t = convexTest(schema, modules);
		const ids = await listOf(t, ["A", "B", "C", "D"]);
		const removedC = await t.mutation(remove, {
			userId: USER,
			year: 2026,
			entryId: ids.C as Id<"albumYearListEntries">,
		});
		await t.mutation(remove, {
			userId: USER,
			year: 2026,
			entryId: ids.B as Id<"albumYearListEntries">,
		});
		await t.mutation(add, { userId: USER, year: 2026, ...removedC });
		expect(await names(t)).toEqual(["A", "C", "D"]);
	});

	test("an ordinary add after a row that's gone is refused", async () => {
		const t = convexTest(schema, modules);
		const ids = await listOf(t, ["A", "B"]);
		const removed = await t.mutation(remove, {
			userId: USER,
			year: 2026,
			entryId: ids.B as Id<"albumYearListEntries">,
		});
		await expect(
			t.mutation(add, {
				userId: USER,
				year: 2026,
				poolId: removed.poolId,
				afterEntryId: ids.B as Id<"albumYearListEntries">,
			}),
		).rejects.toThrow("isn't on this list");
	});
});

describe("upsertAlbumYearPoolRow", () => {
	test("keeps the latest listen time and turns a seed row into a listen row", async () => {
		const t = convexTest(schema, modules);
		await seedPool(t);
		const glow = await poolIdByName(t, "Glow");
		await t.run(async (ctx) => {
			const albumId = await ctx.db.insert("spotifyAlbums", {
				spotifyAlbumId: "sp-seeded",
				name: "Seeded",
				artistName: "Only In M&F",
				releaseDate: "2026-02-02",
				totalTracks: 8,
				createdAt: 0,
				updatedAt: 0,
			});
			await upsertAlbumYearPoolRow(ctx, {
				userId: USER,
				albumId,
				lastListenedAt: 50,
				source: "seed",
			});
			// An older listen must not pull Glow back down the suggestions.
			const glowRow = await ctx.db.get(glow);
			if (glowRow) {
				await upsertAlbumYearPoolRow(ctx, {
					userId: USER,
					albumId: glowRow.albumId,
					lastListenedAt: 1,
					source: "listen",
				});
			}
			await upsertAlbumYearPoolRow(ctx, {
				userId: USER,
				albumId,
				lastListenedAt: 500,
				source: "listen",
			});
		});

		const suggested = await t.query(searchPool, {
			userId: USER,
			year: 2026,
			term: "",
		});
		expect(suggested.map((h) => h.name)).toEqual([
			"Seeded",
			"Glow",
			"Harbour",
			"Bloom",
		]);
		const row = await t.run(async (ctx) =>
			ctx.db.get(suggested[0]?.poolId as Id<"albumYearPool">),
		);
		expect(row?.source).toBe("listen");
	});
});

const recordAlbumListen = makeFunctionReference<
	"mutation",
	{
		userId: string;
		albumId: Id<"spotifyAlbums">;
		trackIds: string[];
		earliestPlayedAt: number;
		latestPlayedAt: number;
		source: string;
	},
	{ recorded: boolean; reason?: string }
>("spotify:recordAlbumListen");

describe("new listens join the pool", () => {
	test("a recorded listen of a 2026 album shows up in the pool", async () => {
		const t = convexTest(schema, modules);
		const albumId = await t.run(async (ctx) =>
			ctx.db.insert("spotifyAlbums", {
				spotifyAlbumId: "sp-fresh",
				name: "Fresh Out",
				artistName: "New Band",
				releaseDate: "2026-11-20",
				totalTracks: 9,
				createdAt: 0,
				updatedAt: 0,
			}),
		);

		await t.mutation(recordAlbumListen, {
			userId: USER,
			albumId,
			trackIds: [],
			earliestPlayedAt: 1_000,
			latestPlayedAt: 2_000,
			source: "sync",
		});

		const hits = await t.query(searchPool, {
			userId: USER,
			year: 2026,
			term: "fresh",
		});
		expect(hits.map((h) => h.name)).toEqual(["Fresh Out"]);
	});

	test("an album with no release date never joins a pool", async () => {
		const t = convexTest(schema, modules);
		const albumId = await t.run(async (ctx) =>
			ctx.db.insert("spotifyAlbums", {
				spotifyAlbumId: "sp-undated",
				name: "Undated",
				artistName: "Nobody Knows",
				totalTracks: 9,
				createdAt: 0,
				updatedAt: 0,
			}),
		);

		await t.mutation(recordAlbumListen, {
			userId: USER,
			albumId,
			trackIds: [],
			earliestPlayedAt: 1_000,
			latestPlayedAt: 2_000,
			source: "sync",
		});

		const poolRows = await t.run(async (ctx) =>
			ctx.db
				.query("albumYearPool")
				.withIndex("by_user_year_album", (q) => q.eq("userId", USER))
				.take(10),
		);
		expect(poolRows).toEqual([]);
	});
});

type SeedAlbum = {
	spotifyAlbumId: string;
	name: string;
	artistName: string;
	imageUrl?: string;
	releaseDate?: string;
	totalTracks: number;
};

const seedRun = makeFunctionReference<
	"mutation",
	{ userId: string; albums: SeedAlbum[] },
	{ created: number; existing: number; pooled: number }
>("migrations/seedAlbumYearPool:run");

describe("seed M&F-only albums", () => {
	const missing: SeedAlbum = {
		spotifyAlbumId: "sp-maf-only",
		name: "Heard In M&F",
		artistName: "Friends Band",
		imageUrl: "https://i.scdn.co/image/x",
		releaseDate: "2026-06-05",
		totalTracks: 11,
	};
	const known: SeedAlbum = {
		spotifyAlbumId: "sp-known",
		name: "Seed Name Differs",
		artistName: "Known Artist",
		releaseDate: "2026-04-01",
		totalTracks: 3,
	};

	async function insertKnown(t: ReturnType<typeof convexTest>) {
		return await t.run(async (ctx) =>
			ctx.db.insert("spotifyAlbums", {
				spotifyAlbumId: "sp-known",
				name: "Already Here",
				artistName: "Known Artist",
				releaseDate: "2026-04-01",
				totalTracks: 10,
				genres: ["shoegaze"],
				createdAt: 0,
				updatedAt: 0,
			}),
		);
	}

	test("creates a missing album, reuses an existing one, pools both", async () => {
		const t = convexTest(schema, modules);
		const knownId = await insertKnown(t);

		const result = await t.mutation(seedRun, {
			userId: USER,
			albums: [missing, known],
		});
		expect(result).toEqual({ created: 1, existing: 1, pooled: 2 });

		const hits = await t.query(searchPool, {
			userId: USER,
			year: 2026,
			term: "",
		});
		expect(hits.map((h) => h.name).sort()).toEqual([
			"Already Here",
			"Heard In M&F",
		]);

		const knownAlbum = await t.run(async (ctx) => ctx.db.get(knownId));
		expect(knownAlbum?.genres).toEqual(["shoegaze"]);
		expect(knownAlbum?.totalTracks).toBe(10);
	});

	test("ranks below every real listen in the suggestions", async () => {
		const t = convexTest(schema, modules);
		const listenedId = await t.run(async (ctx) =>
			ctx.db.insert("spotifyAlbums", {
				spotifyAlbumId: "sp-listened",
				name: "Listened Long Ago",
				artistName: "Old Band",
				releaseDate: "2026-01-10",
				totalTracks: 9,
				createdAt: 0,
				updatedAt: 0,
			}),
		);
		await t.mutation(recordAlbumListen, {
			userId: USER,
			albumId: listenedId,
			trackIds: [],
			earliestPlayedAt: 1,
			latestPlayedAt: 2,
			source: "sync",
		});
		await t.mutation(seedRun, { userId: USER, albums: [missing] });

		const hits = await t.query(searchPool, {
			userId: USER,
			year: 2026,
			term: "",
		});
		expect(hits.map((h) => h.name)).toEqual([
			"Listened Long Ago",
			"Heard In M&F",
		]);
	});

	test("running twice changes nothing", async () => {
		const t = convexTest(schema, modules);
		await insertKnown(t);
		await t.mutation(seedRun, { userId: USER, albums: [missing, known] });
		const snapshot = async () =>
			await t.run(async (ctx) => ({
				albums: (await ctx.db.query("spotifyAlbums").take(50)).map(
					({ _id, name, genres, updatedAt }) => ({
						_id,
						name,
						genres,
						updatedAt,
					}),
				),
				pool: await ctx.db.query("albumYearPool").take(50),
			}));
		const before = await snapshot();

		const again = await t.mutation(seedRun, {
			userId: USER,
			albums: [missing, known],
		});
		expect(again).toEqual({ created: 0, existing: 2, pooled: 2 });
		expect(await snapshot()).toEqual(before);
	});
});
