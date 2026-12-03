import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { upsertSpotifyAlbumRecord } from "../_utils/upsertSpotifyAlbumRecord";
import { upsertAlbumYearPoolRow } from "../model/albumYearPool";

/**
 * A seed row's listen time. Zero keeps seeded albums below every real listen
 * in the "heard lately" suggestions; a later listen lifts it (the pool keeps
 * the latest time) and turns the row into a listen row.
 */
const SEED_LISTENED_AT = 0;

/**
 * Add albums heard only in Music and Friendship to the user's year pools.
 * An album already in spotifyAlbums is used as it is (re-upserting it would
 * overwrite its genres and other data); a missing one is created. Idempotent.
 *
 *   npx convex run migrations/seedAlbumYearPool:run "$(cat .scratch/year-list/seed-2026-maf-only.json)"
 */
export const run = internalMutation({
	args: {
		userId: v.string(),
		albums: v.array(
			v.object({
				spotifyAlbumId: v.string(),
				name: v.string(),
				artistName: v.string(),
				imageUrl: v.optional(v.string()),
				releaseDate: v.optional(v.string()),
				totalTracks: v.number(),
			}),
		),
	},
	returns: v.object({
		created: v.number(),
		existing: v.number(),
		pooled: v.number(),
	}),
	handler: async (ctx, args) => {
		let created = 0;
		let existing = 0;
		let pooled = 0;

		for (const album of args.albums) {
			const found = await ctx.db
				.query("spotifyAlbums")
				.withIndex("by_spotifyAlbumId", (q) =>
					q.eq("spotifyAlbumId", album.spotifyAlbumId),
				)
				.first();

			let albumId = found?._id;
			if (albumId) {
				existing += 1;
			} else {
				albumId = await upsertSpotifyAlbumRecord(ctx, album);
				created += 1;
			}

			const poolId = await upsertAlbumYearPoolRow(ctx, {
				userId: args.userId,
				albumId,
				lastListenedAt: SEED_LISTENED_AT,
				source: "seed",
			});
			if (poolId) pooled += 1;
		}

		return { created, existing, pooled };
	},
});
