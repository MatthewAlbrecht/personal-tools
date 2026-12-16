import {
	customMutation,
	customQuery,
} from "convex-helpers/server/customFunctions";
import {
	paginationOptsValidator,
	paginationResultValidator,
} from "convex/server";
import { ConvexError, v } from "convex/values";
import { verifySessionCookie } from "../src/lib/session-cookie";
import { internalMutation, mutation, query } from "./_generated/server";
import {
	getWheel,
	recordSpin,
	seedWheel,
	setIncluded as updateIncluded,
} from "./model/lineupWheel";

const wheelAuth = {
	args: { token: v.string() },
	async input(_ctx: unknown, { token }: { token: string }) {
		const secret = process.env.CONVEX_SERVER_SECRET;
		const session = secret && (await verifySessionCookie(token, secret));
		if (!session || session.username !== "lineup-wheel")
			throw new ConvexError("Unauthorized");
		return { ctx: {}, args: {} };
	},
};
const wheelQuery = customQuery(query, wheelAuth);
const wheelMutation = customMutation(mutation, wheelAuth);

export const seed = internalMutation({
	args: {},
	returns: v.null(),
	handler: seedWheel,
});

export const state = wheelQuery({
	args: {},
	returns: v.object({ excluded: v.array(v.string()), count: v.number() }),
	handler: async (ctx) => {
		const { excluded, count } = await getWheel(ctx);
		return { excluded, count };
	},
});

export const results = wheelQuery({
	args: { paginationOpts: paginationOptsValidator },
	returns: paginationResultValidator(
		v.object({
			_id: v.id("lineupSpins"),
			_creationTime: v.number(),
			series: v.number(),
			name: v.string(),
			at: v.union(v.number(), v.null()),
		}),
	),
	handler: async (ctx, { paginationOpts }) => {
		const { series } = await getWheel(ctx);
		return await ctx.db
			.query("lineupSpins")
			.withIndex("by_series", (q) => q.eq("series", series))
			.order("desc")
			.paginate(paginationOpts);
	},
});

export const record = wheelMutation({
	args: { name: v.string() },
	returns: v.null(),
	handler: async (ctx, { name }) => await recordSpin(ctx, name),
});

export const setIncluded = wheelMutation({
	args: { name: v.string(), included: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { name, included }) =>
		await updateIncluded(ctx, name, included),
});

export const restoreAll = wheelMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const wheel = await getWheel(ctx);
		await ctx.db.patch("lineupWheel", wheel._id, { excluded: [] });
		return null;
	},
});

export const clear = wheelMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const wheel = await getWheel(ctx);
		// Archive the previous results without touching the active lineup.
		await ctx.db.patch("lineupWheel", wheel._id, {
			series: wheel.series + 1,
			count: 0,
		});
		return null;
	},
});
