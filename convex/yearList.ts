import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAuth } from "./auth";
import { addToYearList, listYear, searchYearPool } from "./model/yearList";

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
	},
	returns: v.id("albumYearListEntries"),
	handler: async (ctx, args) => {
		requireAuth(ctx);
		return await addToYearList(ctx, args);
	},
});
