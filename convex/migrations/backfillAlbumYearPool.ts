import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { upsertAlbumYearPoolRow } from "../model/albumYearPool";

/**
 * Fill the year pool (every release year) from existing userAlbums. Idempotent.
 *
 * Run repeatedly until done:
 *   npx convex run migrations/backfillAlbumYearPool:runBatch
 *   npx convex run migrations/backfillAlbumYearPool:runBatch '{"cursor":"<cursor>"}'
 */
export const runBatch = internalMutation({
	args: {
		cursor: v.optional(v.string()),
		batchSize: v.optional(v.number()),
	},
	returns: v.object({
		processed: v.number(),
		upserted: v.number(),
		done: v.boolean(),
		cursor: v.optional(v.string()),
	}),
	handler: async (ctx, args) => {
		const batchSize = Math.min(Math.max(args.batchSize ?? 100, 1), 200);
		const page = await ctx.db
			.query("userAlbums")
			.paginate({ numItems: batchSize, cursor: args.cursor ?? null });

		let upserted = 0;
		for (const userAlbum of page.page) {
			const poolId = await upsertAlbumYearPoolRow(ctx, {
				userId: userAlbum.userId,
				albumId: userAlbum.albumId,
				lastListenedAt: userAlbum.lastListenedAt,
				source: "listen",
			});
			if (poolId) upserted += 1;
		}

		return {
			processed: page.page.length,
			upserted,
			done: page.isDone,
			...(page.isDone ? {} : { cursor: page.continueCursor }),
		};
	},
});
