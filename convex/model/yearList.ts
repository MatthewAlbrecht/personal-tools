import { ConvexError } from "convex/values";
import { insertPosition, movePositions } from "../../src/lib/year-list-order";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/** Upper bound on a year list's length (and on any read of it). */
export const MAX_LIST_ENTRIES = 2000;
const MAX_POOL_COUNT = 5000;
const SEARCH_LIMIT = 12;
const SEARCH_SCAN = 40;
const SUGGESTION_LIMIT = 8;
/** Suggestions skip listed albums; stop scanning after this many pool rows. */
const SUGGESTION_SCAN = 500;

export type YearListEntry = {
	_id: Id<"albumYearListEntries">;
	albumId: Id<"spotifyAlbums">;
	poolId: Id<"albumYearPool">;
	name: string;
	artistName: string;
	position: number;
};

export type PoolHit = {
	poolId: Id<"albumYearPool">;
	albumId: Id<"spotifyAlbums">;
	name: string;
	artistName: string;
};

type UserYear = { userId: string; year: number };

async function readEntries(
	ctx: QueryCtx,
	{ userId, year }: UserYear,
): Promise<Doc<"albumYearListEntries">[]> {
	return await ctx.db
		.query("albumYearListEntries")
		.withIndex("by_user_year_position", (q) =>
			q.eq("userId", userId).eq("year", year),
		)
		.take(MAX_LIST_ENTRIES);
}

async function isListed(
	ctx: QueryCtx,
	{ userId, year }: UserYear,
	albumId: Id<"spotifyAlbums">,
): Promise<boolean> {
	const entry = await ctx.db
		.query("albumYearListEntries")
		.withIndex("by_user_year_album", (q) =>
			q.eq("userId", userId).eq("year", year).eq("albumId", albumId),
		)
		.first();
	return entry !== null;
}

function toHit(row: Doc<"albumYearPool">): PoolHit {
	return {
		poolId: row._id,
		albumId: row.albumId,
		name: row.name,
		artistName: row.artistName,
	};
}

export async function listYear(
	ctx: QueryCtx,
	args: UserYear,
): Promise<{ entries: YearListEntry[]; poolCount: number }> {
	const rows = await readEntries(ctx, args);
	const entries: YearListEntry[] = [];
	for (const row of rows) {
		const pool = await ctx.db.get(row.poolId);
		entries.push({
			_id: row._id,
			albumId: row.albumId,
			poolId: row.poolId,
			name: pool?.name ?? "Unknown album",
			artistName: pool?.artistName ?? "",
			position: row.position,
		});
	}
	const pool = await ctx.db
		.query("albumYearPool")
		.withIndex("by_user_year_album", (q) =>
			q.eq("userId", args.userId).eq("year", args.year),
		)
		.take(MAX_POOL_COUNT);
	return { entries, poolCount: pool.length };
}

/**
 * Pool albums not on the list: matches for a term, else the most recently
 * heard.
 */
export async function searchYearPool(
	ctx: QueryCtx,
	args: UserYear & { term: string },
): Promise<PoolHit[]> {
	const term = args.term.trim();
	const hits: PoolHit[] = [];

	if (term === "") {
		let scanned = 0;
		for await (const row of ctx.db
			.query("albumYearPool")
			.withIndex("by_user_year_lastListenedAt", (q) =>
				q.eq("userId", args.userId).eq("year", args.year),
			)
			.order("desc")) {
			scanned += 1;
			if (!(await isListed(ctx, args, row.albumId))) hits.push(toHit(row));
			if (hits.length >= SUGGESTION_LIMIT || scanned >= SUGGESTION_SCAN) break;
		}
		return hits;
	}

	const rows = await ctx.db
		.query("albumYearPool")
		.withSearchIndex("search_text", (q) =>
			q
				.search("searchText", term)
				.eq("userId", args.userId)
				.eq("year", args.year),
		)
		.take(SEARCH_SCAN);
	for (const row of rows) {
		if (await isListed(ctx, args, row.albumId)) continue;
		hits.push(toHit(row));
		if (hits.length >= SEARCH_LIMIT) break;
	}
	return hits;
}

/**
 * Puts a pool album on the list right after `afterEntryId`. When that's null it
 * goes right before `beforeEntryId` if given (undoing a remove of the top
 * row), else at the end. Refuses an album already on the list.
 */
export async function addToYearList(
	ctx: MutationCtx,
	args: UserYear & {
		poolId: Id<"albumYearPool">;
		afterEntryId: Id<"albumYearListEntries"> | null;
		beforeEntryId?: Id<"albumYearListEntries"> | null;
	},
): Promise<Id<"albumYearListEntries">> {
	const pool = await ctx.db.get(args.poolId);
	if (!pool || pool.userId !== args.userId || pool.year !== args.year) {
		throw new ConvexError("That album isn't in this year's pool");
	}
	if (await isListed(ctx, args, pool.albumId)) {
		throw new ConvexError("That album is already on the list");
	}

	const entries = await readEntries(ctx, args);
	if (entries.length >= MAX_LIST_ENTRIES) {
		throw new ConvexError("The list is full");
	}
	// The row above wins; if it's gone (removed since), the row below; if both
	// are gone, the end. Undo after several removes relies on this fallback.
	let index = entries.length;
	const afterIndex =
		args.afterEntryId === null
			? -1
			: entries.findIndex((e) => e._id === args.afterEntryId);
	const beforeIndex = args.beforeEntryId
		? entries.findIndex((e) => e._id === args.beforeEntryId)
		: -1;
	if (afterIndex !== -1) {
		index = afterIndex + 1;
	} else if (args.afterEntryId !== null && !args.beforeEntryId) {
		// An ordinary add (no row below given) never falls back silently.
		throw new ConvexError("The selected row isn't on this list");
	} else if (beforeIndex !== -1) {
		index = beforeIndex;
	}

	const { position, renumber } = insertPosition(
		entries.map((e) => e.position),
		index,
	);
	if (renumber) {
		for (const [i, entry] of entries.entries()) {
			const next = renumber[i];
			if (next !== undefined && next !== entry.position) {
				await ctx.db.patch(entry._id, { position: next });
			}
		}
	}

	return await ctx.db.insert("albumYearListEntries", {
		userId: args.userId,
		year: args.year,
		poolId: pool._id,
		albumId: pool.albumId,
		position,
	});
}

/** Largest step one `move` call takes either way. */
export const MAX_MOVE_STEP = 1000;

async function ownEntry(
	ctx: QueryCtx,
	args: UserYear & { entryId: Id<"albumYearListEntries"> },
): Promise<Doc<"albumYearListEntries">> {
	const entry = await ctx.db.get(args.entryId);
	if (!entry || entry.userId !== args.userId || entry.year !== args.year) {
		throw new ConvexError("That row isn't on this list");
	}
	return entry;
}

/**
 * Moves an entry `by` places (negative = up), clamped to the list's ends.
 * Positions rotate among the rows passed (see `movePositions`).
 */
export async function moveOnYearList(
	ctx: MutationCtx,
	args: UserYear & { entryId: Id<"albumYearListEntries">; by: number },
): Promise<void> {
	if (
		!Number.isInteger(args.by) ||
		args.by === 0 ||
		Math.abs(args.by) > MAX_MOVE_STEP
	) {
		throw new ConvexError(
			`Move by a whole number of places, 1 to ${MAX_MOVE_STEP}`,
		);
	}
	await ownEntry(ctx, args);
	const entries = await readEntries(ctx, args);
	const changes = movePositions(
		entries.map((e) => ({ id: e._id, position: e.position })),
		args.entryId,
		args.by,
	);
	for (const change of changes) {
		await ctx.db.patch(change.id, { position: change.position });
	}
}

/**
 * Takes an entry off the list. Returns what `addToYearList` needs to put it
 * back in the same place: its pool row and the entries that were above and
 * below it.
 */
export async function removeFromYearList(
	ctx: MutationCtx,
	args: UserYear & { entryId: Id<"albumYearListEntries"> },
): Promise<{
	poolId: Id<"albumYearPool">;
	afterEntryId: Id<"albumYearListEntries"> | null;
	beforeEntryId: Id<"albumYearListEntries"> | null;
}> {
	const entry = await ownEntry(ctx, args);
	const above = await ctx.db
		.query("albumYearListEntries")
		.withIndex("by_user_year_position", (q) =>
			q
				.eq("userId", args.userId)
				.eq("year", args.year)
				.lt("position", entry.position),
		)
		.order("desc")
		.first();
	const below = await ctx.db
		.query("albumYearListEntries")
		.withIndex("by_user_year_position", (q) =>
			q
				.eq("userId", args.userId)
				.eq("year", args.year)
				.gt("position", entry.position),
		)
		.first();
	await ctx.db.delete(entry._id);
	return {
		poolId: entry.poolId,
		afterEntryId: above?._id ?? null,
		beforeEntryId: below?._id ?? null,
	};
}
