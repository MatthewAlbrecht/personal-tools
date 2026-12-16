// @vitest-environment edge-runtime
/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { signSessionCookie } from "../src/lib/session-cookie";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const secret = "test-server-secret-only";
afterEach(() => vi.unstubAllEnvs());

test("reload keeps spins, exclusions, restores and cleared history independent", async () => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	const t = convexTest(schema, modules);
	const auth = { token: await signSessionCookie("lineup-wheel", secret) };
	const wheel = api.lineupWheel;
	const history = { ...auth, paginationOpts: { numItems: 50, cursor: null } };
	await t.mutation(internal.lineupWheel.seed, {});
	const initial = await t.query(wheel.state, auth);
	expect(initial.count).toBe(21);
	expect(new Set(initial.excluded).size).toBe(21);
	const earlier = (await t.query(wheel.results, history)).page;
	expect(earlier.map((row) => row.name)).toEqual(
		[...initial.excluded].reverse(),
	);
	expect(earlier.every((row) => row.at === null)).toBe(true);

	const pick = { ...auth, name: "After" };
	await t.mutation(wheel.record, pick);
	await t.mutation(wheel.record, pick);
	expect((await t.query(wheel.state, auth)).excluded).not.toContain("After");
	await t.mutation(wheel.setIncluded, { ...pick, included: false });
	await t.mutation(internal.lineupWheel.seed, {});
	expect((await t.query(wheel.state, auth)).excluded).toContain("After");
	await expect(t.mutation(wheel.record, pick)).rejects.toThrow();
	const rows = (await t.query(wheel.results, history)).page;
	expect(rows).toHaveLength(23);
	expect(rows[0]).toMatchObject({ name: "After", at: expect.any(Number) });
	await t.mutation(wheel.setIncluded, { ...pick, included: true });
	expect((await t.query(wheel.state, auth)).excluded).toEqual(initial.excluded);
	await t.mutation(wheel.restoreAll, auth);
	expect(await t.query(wheel.state, auth)).toEqual({ count: 23, excluded: [] });
	await t.mutation(wheel.setIncluded, { ...pick, included: false });
	await t.mutation(wheel.clear, auth);
	await t.mutation(internal.lineupWheel.seed, {});
	expect(await t.query(wheel.state, auth)).toEqual({
		count: 0,
		excluded: ["After"],
	});
	expect((await t.query(wheel.results, history)).page).toEqual([]);
});

test("rejects invalid access and unknown artists", async () => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	const t = convexTest(schema, modules);
	await t.mutation(internal.lineupWheel.seed, {});
	await expect(
		t.query(api.lineupWheel.state, { token: "bad" }),
	).rejects.toThrow("Unauthorized");
	await expect(
		t.mutation(api.lineupWheel.record, { token: "bad", name: "After" }),
	).rejects.toThrow("Unauthorized");
	const token = await signSessionCookie("lineup-wheel", secret);
	await expect(
		t.mutation(api.lineupWheel.record, { token, name: "Unknown" }),
	).rejects.toThrow("Unknown");
});
