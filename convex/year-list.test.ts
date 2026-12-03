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
	},
	Id<"albumYearListEntries">
>("yearList:add");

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
