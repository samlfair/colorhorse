// The palettes someone has made, newest first, kept in their browser.
//
// An entry is its tile's four colors (tileColors), which every slider
// shows in, so any slider, or Swap, makes a new one. Its query is the
// palette's whole state as the URL encodes it (url-state.js), so restoring
// an entry is like opening its link. A change its tile doesn't show (the
// icon, say) updates the current entry; new colors go on top, and colors
// already in the list become the current entry where they are. Entries
// never move, so similar ones stay side by side to compare. A favorite
// stays until it's unfavorited.

import { decodeUrlState, URL_STATE_DEFAULTS } from "./url-state.js";
import { huePalette, HUE_COUNT } from "./hue-palette.js";

export const HISTORY_STORAGE_KEY = "color-horse-history";
// About 250 bytes an entry. Past it, the oldest entries that aren't
// favorites go.
export const HISTORY_LIMIT = 500;

const HEX_PATTERN = /^#[0-9a-f]{6}$/;

// A tile's colors, the palette's first and last of them, counted in from
// the darkest and lightest shades: the third, or as near as the shades go.
const TILE_SHADE_STEP = 2;

/**
 * A palette's tile: the two colors, then the hue opposite color one in a
 * dark shade and the hue opposite color two in a light one. Between them
 * they show every slider: the colors themselves (hue, lightness,
 * saturation), the spread (where color two's opposite falls), and the
 * darkest, lightest, contrast and fade (the two shades).
 *
 * @param {string} query  the palette's settings, as url-state.js encodes them
 * @returns {string[] | null}  four hex colors; null without both colors
 */
export function tileColors(query) {
	const settings = { ...URL_STATE_DEFAULTS, ...decodeUrlState(query) };
	if (!settings.colorOne || !settings.colorTwo) return null;
	const palette = huePalette(settings.colorOne, settings.colorTwo, {
		shadeCount: settings.shades,
		minChroma: settings.sat,
		minLightness: settings.dark,
		maxLightness: settings.light,
		contrast: settings.contrast,
		wheel: settings.wheel,
		gamut: settings.gamut,
		colorTwoSlot: settings.slot === "nearest" ? undefined : settings.slot,
	});
	const opposite = (hueIndex) => palette.hues[(hueIndex + HUE_COUNT / 2) % HUE_COUNT].shades;
	const step = Math.min(TILE_SHADE_STEP, settings.shades - 1);
	return [
		settings.colorOne,
		settings.colorTwo,
		opposite(palette.colorOneIndex)[step],
		opposite(palette.colorTwoIndex)[settings.shades - 1 - step],
	];
}

/** The same colors, in the same order. */
export function sameColors(colors, otherColors) {
	return colors.length === otherColors.length
		&& colors.every((hex, index) => hex.toLowerCase() === otherColors[index].toLowerCase());
}

function newEntryId() {
	return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Records the palette showing.
 *
 * @param {{id: string, colors: string[], query: string, icon: string | null}[]} entries  newest first
 * @param {string | null} currentId  the entry the palette showing belongs to
 * @param {{colors: string[], query: string, icon: string | null}} palette
 * @returns {{entries: object[], currentId: string}}
 */
export function recordPalette(entries, currentId, palette, { newId = newEntryId } = {}) {
	const current = entries.find((entry) => entry.id === currentId);
	const existing = current && sameColors(current.colors, palette.colors)
		? current
		: entries.find((entry) => sameColors(entry.colors, palette.colors));
	if (existing) {
		return {
			entries: entries.map((entry) => (entry === existing ? { ...entry, ...palette } : entry)),
			currentId: existing.id,
		};
	}
	const entry = { id: newId(), ...palette, favorite: false };
	return { entries: withinLimit([entry, ...entries]), currentId: entry.id };
}

// Drops the oldest entries that aren't favorites, down to the limit.
function withinLimit(entries) {
	let excess = entries.length - HISTORY_LIMIT;
	if (excess <= 0) return entries;
	const kept = [];
	for (let index = entries.length - 1; index >= 0; index--) {
		if (excess > 0 && !entries[index].favorite) excess--;
		else kept.push(entries[index]);
	}
	return kept.reverse();
}

/** Favorites an entry, or unfavorites it. */
export function toggleFavorite(entries, id) {
	return entries.map((entry) => (entry.id === id ? { ...entry, favorite: !entry.favorite } : entry));
}

/**
 * The stored list, keeping only well-formed entries; [] for anything else.
 * Entries from before tiles had four colors get theirs from their query.
 */
export function parseHistory(text) {
	let stored;
	try {
		stored = JSON.parse(text ?? "null");
	} catch {
		return [];
	}
	if (!Array.isArray(stored?.entries)) return [];
	return withinLimit(stored.entries
		.filter((entry) =>
			typeof entry?.id === "string"
			&& Array.isArray(entry.colors)
			&& (entry.colors.length === 2 || entry.colors.length === 4)
			&& entry.colors.every((hex) => HEX_PATTERN.test(hex))
			&& typeof entry.query === "string"
			&& (entry.icon === null || typeof entry.icon === "string"))
		.map(({ id, colors, query, icon, favorite }) => ({ id, colors: colors.length === 4 ? colors : tileColors(query), query, icon, favorite: favorite === true }))
		.filter((entry) => entry.colors));
}

export function serializeHistory(entries) {
	return JSON.stringify({ version: 1, entries });
}
