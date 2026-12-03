import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAuth } from "./auth";
import {
	addToYearList,
	listYear,
	moveOnYearList,
	removeFromYearList,
	searchYearPool,
} from "./model/yearList";

const poolHit = v.object({
	poolId: v.id("albumYearPool"),
	albumId: v.id("spotifyAlbums"),
	name: v.string(),
	artistName: v.string(),
});

export const list = query({
	args: { userId: v.string(), year: v.number() },
	returns: v.object({
		entries: v.array(
			v.object({
				_id: v.id("albumYearListEntries"),
				albumId: v.id("spotifyAlbums"),
				poolId: v.id("albumYearPool"),
				name: v.string(),
				artistName: v.string(),
				position: v.number(),
			}),
		),
		poolCount: v.number(),
	}),
	handler: async (ctx, args) => {
		requireAuth(ctx);
		return await listYear(ctx, args);
	},
});

export const searchPool = query({
	args: { userId: v.string(), year: v.number(), term: v.string() },
	returns: v.array(poolHit),
	handler: async (ctx, args) => {
		requireAuth(ctx);
		return await searchYearPool(ctx, args);
	},
});

export const add = mutation({
	args: {
		userId: v.string(),
		year: v.number(),
		poolId: v.id("albumYearPool"),
		afterEntryId: v.union(v.id("albumYearListEntries"), v.null()),
		// Used only when afterEntryId is null: insert right before this row.
		beforeEntryId: v.optional(v.union(v.id("albumYearListEntries"), v.null())),
	},
	returns: v.id("albumYearListEntries"),
	handler: async (ctx, args) => {
		requireAuth(ctx);
		return await addToYearList(ctx, args);
	},
});

export const move = mutation({
	args: {
		userId: v.string(),
		year: v.number(),
		entryId: v.id("albumYearListEntries"),
		by: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		requireAuth(ctx);
		await moveOnYearList(ctx, args);
		return null;
	},
});

export const remove = mutation({
	args: {
		userId: v.string(),
		year: v.number(),
		entryId: v.id("albumYearListEntries"),
	},
	returns: v.object({
		poolId: v.id("albumYearPool"),
		afterEntryId: v.union(v.id("albumYearListEntries"), v.null()),
		beforeEntryId: v.union(v.id("albumYearListEntries"), v.null()),
	}),
	handler: async (ctx, args) => {
		requireAuth(ctx);
		return await removeFromYearList(ctx, args);
	},
});
