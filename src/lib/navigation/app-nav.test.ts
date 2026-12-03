import assert from "node:assert/strict";
import test from "node:test";
import { APP_NAV_GROUPS, isNavItemActive } from "./app-nav";

test("My Albums peers are Listens, Rankings, 2026 list, Queue, Library", () => {
	const group = APP_NAV_GROUPS.find((g) => g.id === "my-albums");
	assert.ok(group);
	assert.deepEqual(
		group.items.map((i) => i.label),
		["Listens", "Rankings", "2026 list", "Queue", "Library"],
	);
});

test("Music group is misc tools only", () => {
	const music = APP_NAV_GROUPS.find((g) => g.id === "music");
	assert.ok(music);
	assert.deepEqual(
		music.items.map((i) => i.label),
		["Funnel", "Lyrics", "Playlists"],
	);
});

test("Shows and demotions live under More", () => {
	const more = APP_NAV_GROUPS.find((g) => g.id === "more");
	assert.ok(more);
	const labels = more.items.map((i) => i.label);
	assert.ok(labels.includes("Shows"));
	assert.ok(labels.includes("Tracks"));
	assert.ok(labels.includes("Enrichment"));
	assert.ok(labels.includes("Categorize tracks"));
	assert.ok(labels.includes("Rob's Top 50"));
	assert.ok(!labels.includes("For Later"));
	assert.ok(more.defaultCollapsed);
});

test("album view active states do not bleed across peers", () => {
	const group = APP_NAV_GROUPS.find((g) => g.id === "my-albums");
	assert.ok(group);
	const listens = group.items.find((i) => i.id === "listens");
	const rankings = group.items.find((i) => i.id === "rankings");
	const queue = group.items.find((i) => i.id === "queue");
	const library = group.items.find((i) => i.id === "library");
	assert.ok(listens && rankings && queue && library);

	assert.equal(isNavItemActive("/albums/recent", listens), true);
	assert.equal(isNavItemActive("/albums/rated", listens), false);
	assert.equal(isNavItemActive("/albums/up-next", queue), true);
	assert.equal(isNavItemActive("/albums/library", library), true);
	assert.equal(isNavItemActive("/albums/details/abc", library), true);
	assert.equal(isNavItemActive("/albums/details/abc", listens), false);
});

test("Yu-Gi-Oh is its own section with Decks and Settings", () => {
	const more = APP_NAV_GROUPS.find((g) => g.id === "more");
	assert.ok(more);
	assert.ok(!more.items.some((i) => i.id === "yugioh"));

	const group = APP_NAV_GROUPS.find((g) => g.id === "yugioh");
	assert.ok(group);
	assert.equal(group.label, "Yu-Gi-Oh");
	assert.deepEqual(
		group.items.map((i) => i.label),
		["Decks", "Settings"],
	);
});

test("Yu-Gi-Oh Decks stays active on Deck pages, not on Settings", () => {
	const group = APP_NAV_GROUPS.find((g) => g.id === "yugioh");
	assert.ok(group);
	const decks = group.items.find((i) => i.id === "yugioh-decks");
	const settings = group.items.find((i) => i.id === "yugioh-settings");
	assert.ok(decks && settings);

	assert.equal(isNavItemActive("/yugioh", decks), true);
	assert.equal(isNavItemActive("/yugioh/decks/abc", decks), true);
	assert.equal(isNavItemActive("/yugioh/decks/abc/listings", decks), true);
	assert.equal(isNavItemActive("/yugioh/settings", decks), false);
	assert.equal(isNavItemActive("/yugioh/settings", settings), true);
	assert.equal(isNavItemActive("/yugioh", settings), false);
});

test("The Henry is its own section, after Yu-Gi-Oh", () => {
	const ids = APP_NAV_GROUPS.map((g) => g.id);
	assert.equal(ids.indexOf("henry"), ids.indexOf("yugioh") + 1);
	const group = APP_NAV_GROUPS.find((g) => g.id === "henry");
	assert.ok(group);
	assert.equal(group.label, "The Henry");
	const [units] = group.items;
	assert.ok(units);
	assert.equal(units.href, "/henry");
	assert.equal(isNavItemActive("/henry", units), true);
});
