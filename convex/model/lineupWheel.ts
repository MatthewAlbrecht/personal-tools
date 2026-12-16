import { ConvexError } from "convex/values";
import { INITIAL_RESULTS, LINEUP } from "../../src/lib/lineup-wheel/lineup";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

// The single-user app has one shared wheel across all devices.
export async function getWheel(ctx: QueryCtx): Promise<Doc<"lineupWheel">> {
	const wheel = await ctx.db
		.query("lineupWheel")
		.withIndex("by_creation_time")
		.unique();
	if (!wheel) throw new ConvexError("Wheel has not been initialized");
	return wheel;
}

export async function seedWheel(ctx: MutationCtx): Promise<null> {
	if (await ctx.db.query("lineupWheel").withIndex("by_creation_time").unique())
		return null;
	const excluded = INITIAL_RESULTS.map(({ name }) => name);
	await ctx.db.insert("lineupWheel", {
		excluded,
		series: 0,
		count: excluded.length,
	});
	for (const result of INITIAL_RESULTS) {
		await ctx.db.insert("lineupSpins", { ...result, series: 0 });
	}
	return null;
}

function checkArtist(name: string): void {
	if (!LINEUP.some((artist) => artist.name === name))
		throw new ConvexError("Unknown artist");
}

export async function recordSpin(
	ctx: MutationCtx,
	name: string,
): Promise<null> {
	checkArtist(name);
	const wheel = await getWheel(ctx);
	if (wheel.excluded.includes(name))
		throw new ConvexError("Artist already removed");
	await ctx.db.insert("lineupSpins", {
		name,
		series: wheel.series,
		at: Date.now(),
	});
	await ctx.db.patch("lineupWheel", wheel._id, { count: wheel.count + 1 });
	return null;
}

export async function setIncluded(
	ctx: MutationCtx,
	name: string,
	included: boolean,
): Promise<null> {
	checkArtist(name);
	const wheel = await getWheel(ctx);
	const excluded = new Set(wheel.excluded);
	if (included) excluded.delete(name);
	else excluded.add(name);
	await ctx.db.patch("lineupWheel", wheel._id, { excluded: [...excluded] });
	return null;
}
