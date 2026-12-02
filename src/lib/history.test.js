import { describe, it, expect } from "vitest";
import { recordPalette, toggleFavorite, parseHistory, serializeHistory, sameColors, tileColors, HISTORY_LIMIT } from "./history.js";
import { encodeUrlState, URL_STATE_DEFAULTS } from "./url-state.js";
import { huePalette, HUE_COUNT } from "./hue-palette.js";

describe("history", () => {
	it("all assertions pass", () => {
		let passed = 0;
		let failed = 0;

		function assert(condition, message) {
			if (condition) {
				passed++;
			} else {
				failed++;
				console.error(`FAIL: ${message}`);
			}
		}

		let nextId = 0;
		const newId = () => `e${nextId++}`;
		const record = (state, colors, query = colors.join("+"), icon = null) =>
			recordPalette(state.entries, state.currentId, { colors, query, icon }, { newId });
		const ids = (state) => state.entries.map((entry) => entry.id).join(",");

		// Colors match in order, ignoring case.
		{
			assert(sameColors(["#aaaaaa", "#bbbbbb"], ["#AAAAAA", "#bbbbbb"]), "the same colors match, in any case");
			assert(!sameColors(["#aaaaaa", "#bbbbbb"], ["#bbbbbb", "#aaaaaa"]), "swapped colors don't match");
			assert(!sameColors(["#aaaaaa", "#bbbbbb"], ["#aaaaaa", "#cccccc"]), "colors sharing one don't match");
		}

		// New colors go on top; a change that keeps both updates the current entry.
		{
			nextId = 0;
			let state = { entries: [], currentId: null };
			state = record(state, ["#111111", "#222222"]);
			state = record(state, ["#333333", "#444444"]);
			assert(ids(state) === "e1,e0" && state.currentId === "e1", `new pairs go on top, got ${ids(state)}`);

			state = record(state, ["#333333", "#444444"], "more shades");
			assert(ids(state) === "e1,e0" && state.entries[0].query === "more shades", "a change that keeps both colors updates the current entry in place");

			state = record(state, ["#444444", "#333333"], "swapped");
			assert(ids(state) === "e2,e1,e0" && state.entries[0].colors[0] === "#444444", `Swap makes a new entry, got ${ids(state)}`);
		}

		// Colors already in the list become the current entry, where they are.
		{
			nextId = 0;
			let state = { entries: [], currentId: null };
			state = record(state, ["#111111", "#222222"]);
			state = record(state, ["#333333", "#444444"]);
			state = record(state, ["#555555", "#666666"]);
			state = record(state, ["#111111", "#222222"], "again", "rabbit");
			assert(ids(state) === "e2,e1,e0" && state.currentId === "e0", `repeated colors stay in place and become current, got ${ids(state)}`);
			assert(state.entries[2].query === "again" && state.entries[2].icon === "rabbit", "the entry takes the new query and icon");

			// A palette restored from an older entry is recorded as that entry, where it is.
			state = record({ entries: state.entries, currentId: "e1" }, ["#333333", "#444444"], "restored");
			assert(ids(state) === "e2,e1,e0" && state.currentId === "e1" && state.entries[1].query === "restored", "restoring an entry neither moves nor repeats it");
		}

		// Favorites: toggled on and off, kept through changes and storage.
		{
			nextId = 0;
			let state = { entries: [], currentId: null };
			state = record(state, ["#111111", "#222222"]);
			assert(state.entries[0].favorite === false, "a new entry isn't a favorite");
			state.entries = toggleFavorite(state.entries, "e0");
			assert(state.entries[0].favorite === true, "toggling favorites it");
			state = record(state, ["#111111", "#222222"], "with an icon", "rabbit");
			assert(state.entries[0].favorite === true, "a change to it keeps it a favorite");
			state.entries = toggleFavorite(state.entries, "e0");
			assert(state.entries[0].favorite === false, "toggling again unfavorites it");
		}

		// The list stops at its limit, dropping the oldest entries that aren't favorites.
		{
			nextId = 0;
			let state = { entries: [], currentId: null };
			const hex = (index) => `#${index.toString(16).padStart(6, "0")}`;
			state = record(state, [hex(0), "#ffffff"]);
			state.entries = toggleFavorite(state.entries, "e0");
			for (let index = 1; index < HISTORY_LIMIT + 5; index++) state = record(state, [hex(index), "#ffffff"]);
			assert(state.entries.length === HISTORY_LIMIT, `the list keeps ${HISTORY_LIMIT}, got ${state.entries.length}`);
			assert(state.entries.at(-1).id === "e0", "the oldest entry, a favorite, stays");
			assert(state.entries.at(-2).colors[0] === hex(6), `the oldest others go, got ${state.entries.at(-2).colors[0]}`);
		}

		// A tile: the two colors, then the hue opposite color one in its third-darkest
		// shade and the hue opposite color two in its third-lightest.
		{
			const settings = { ...URL_STATE_DEFAULTS, colorOne: "#4da3ff", colorTwo: "#ff6b4d" };
			const query = encodeUrlState(settings);
			const palette = huePalette("#4da3ff", "#ff6b4d");
			const opposite = (index) => palette.hues[(index + HUE_COUNT / 2) % HUE_COUNT].shades;
			const tile = tileColors(query);
			assert(tile.length === 4 && tile[0] === "#4da3ff" && tile[1] === "#ff6b4d", "a tile starts with the two colors");
			assert(tile[2] === opposite(palette.colorOneIndex)[2], "then color one's opposite in its third-darkest shade");
			assert(tile[3] === opposite(palette.colorTwoIndex)[7], "then color two's opposite in its third-lightest shade");

			const changed = (overrides) => tileColors(encodeUrlState({ ...settings, ...overrides }));
			assert(changed({ dark: 0.3 })[2] !== tile[2], "the darkest shade shows in the dark color");
			assert(changed({ light: 0.8 })[3] !== tile[3], "the lightest shade shows in the light color");
			assert(changed({ sat: 0.8 })[2] !== tile[2] || changed({ sat: 0.8 })[3] !== tile[3], "the fade shows");
			assert(changed({ contrast: 0.8 }).join() !== tile.join(), "the contrast shows");
			assert(changed({ slot: 3 })[3] !== tile[3], "the spread shows in color two's opposite");

			const fewShades = changed({ shades: 4 });
			const fewPalette = huePalette("#4da3ff", "#ff6b4d", { shadeCount: 4 });
			const fewOpposite = (index) => fewPalette.hues[(index + HUE_COUNT / 2) % HUE_COUNT].shades;
			assert(fewShades[2] === fewOpposite(fewPalette.colorOneIndex)[2] && fewShades[3] === fewOpposite(fewPalette.colorTwoIndex)[1], "with 4 shades, still the third from each end");
			assert(tileColors("") === null, "a query without colors has no tile");
		}

		// Storage round-trips, and anything malformed is dropped rather than trusted.
		{
			const entries = [{ id: "a", colors: ["#111111", "#222222", "#333333", "#444444"], query: "a=111111&b=222222", icon: "rabbit", favorite: true }];
			assert(JSON.stringify(parseHistory(serializeHistory(entries))) === JSON.stringify(entries), "entries survive storage");
			assert(parseHistory(null).length === 0, "nothing stored gives an empty list");
			assert(parseHistory("not json").length === 0, "unreadable storage gives an empty list");
			assert(parseHistory('{"entries": 3}').length === 0, "a wrong shape gives an empty list");
			const mixed = parseHistory(JSON.stringify({ entries: [
				entries[0],
				{ id: "b", colors: ["#111111"], query: "", icon: null },
				{ id: "c", colors: ["red", "#222222"], query: "", icon: null },
				{ id: "d", colors: ["#111111", "#222222"], query: 5, icon: null },
				{ id: "e", colors: ["#111111", "#222222", "#333333", "#444444"], query: "", icon: null, extra: "<script>" },
			] }));
			assert(mixed.map((entry) => entry.id).join(",") === "a,e", `only well-formed entries are kept, got ${mixed.map((entry) => entry.id)}`);
			assert(!("extra" in mixed[1]), "unknown fields are dropped");

			// Entries from before tiles had four colors get theirs from their query.
			const query = encodeUrlState({ ...URL_STATE_DEFAULTS, colorOne: "#4da3ff", colorTwo: "#ff6b4d" });
			const legacy = parseHistory(JSON.stringify({ entries: [
				{ id: "old", colors: ["#4da3ff", "#ff6b4d"], query, icon: null },
				{ id: "broken", colors: ["#4da3ff", "#ff6b4d"], query: "", icon: null },
			] }));
			assert(legacy.length === 1 && legacy[0].colors.join() === tileColors(query).join(), "an old two-color entry gets its tile from its query");
			assert(legacy[0].favorite === false, "an entry stored without a favorite isn't one");
		}

		console.log(`history: ${passed} passed, ${failed} failed`);
		expect(failed).toBe(0);
	});
});
