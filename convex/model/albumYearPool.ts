import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export type AlbumYearPoolSource = "listen" | "seed";

/** Release year from a Spotify release date ("2026", "2026-03", "2026-03-01"). */
export function releaseYearOf(releaseDate: string | undefined): number | null {
	const match = releaseDate?.match(/^(\d{4})/);
	return match ? Number(match[1]) : null;
}

export function poolSearchText(name: string, artistName: string): string {
	return `${name} ${artistName}`.toLowerCase();
}

/**
 * Adds an album to the user's year pool for its release year, or refreshes the
 * row that's there: name and artist follow the album, lastListenedAt keeps the
 * latest, and a seed row seen in a listen becomes a listen row. Skips albums
 * with no release year. Returns the pool row id, or null when skipped.
 */
export async function upsertAlbumYearPoolRow(
	ctx: MutationCtx,
	args: {
		userId: string;
		albumId: Id<"spotifyAlbums">;
		lastListenedAt: number;
		source: AlbumYearPoolSource;
	},
): Promise<Id<"albumYearPool"> | null> {
	const album = await ctx.db.get(args.albumId);
	if (!album) return null;
	const year = releaseYearOf(album.releaseDate);
	if (year === null) return null;

	const fields = {
		name: album.name,
		artistName: album.artistName,
		searchText: poolSearchText(album.name, album.artistName),
	};
	const existing = await ctx.db
		.query("albumYearPool")
		.withIndex("by_user_year_album", (q) =>
			q.eq("userId", args.userId).eq("year", year).eq("albumId", args.albumId),
		)
		.unique();

	if (existing) {
		await ctx.db.patch(existing._id, {
			...fields,
			lastListenedAt: Math.max(existing.lastListenedAt, args.lastListenedAt),
			source:
				existing.source === "listen" || args.source === "listen"
					? "listen"
					: "seed",
		});
		return existing._id;
	}

	return await ctx.db.insert("albumYearPool", {
		userId: args.userId,
		year,
		albumId: args.albumId,
		...fields,
		lastListenedAt: args.lastListenedAt,
		source: args.source,
	});
}
