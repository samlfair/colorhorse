<script>
	import { hexToOklch } from "$lib/oklch.js";

	// One palette in the history: its two colors side by side, over a strip
	// of the dark and light shades history.js's tileColors picks, with a
	// star in the corner if it's a favorite.
	let {
		// [color one, color two, dark shade, light shade]
		colors,
		favorite = false,
		// The palette showing.
		current = false,
		onclick,
	} = $props();

	const WIDTH = 150;
	const HEIGHT = 100;
	// The two colors' height; the shades' strip takes the rest.
	const TOP = 68;

	// The star, in the bottom-right corner: Radix Icons' outline star (15
	// across, MIT License), a single line, dark or white, whichever shows
	// on the light shade behind it.
	const STAR_PATH = "M7.22271 0.665773C7.32528 0.419686 7.67484 0.419669 7.77739 0.665773L9.41314 4.60034C9.4563 4.70405 9.55412 4.77481 9.66607 4.78394L13.9141 5.12476C14.1799 5.14619 14.2874 5.47752 14.085 5.65112L13.8555 5.84644L10.8487 8.42358C10.7636 8.49661 10.7263 8.61137 10.752 8.72046L11.6709 12.572L11.7413 12.866C11.7953 13.093 11.5857 13.2787 11.3799 13.2283L11.293 13.1912L11.0352 13.033L7.6563 10.9705C7.56036 10.9119 7.43975 10.9119 7.3438 10.9705L3.70708 13.1912L3.62017 13.2283C3.41445 13.2787 3.20484 13.093 3.25884 12.866L3.32818 12.572L4.2481 8.72046C4.2674 8.63858 4.25134 8.55322 4.20611 8.48511L4.15142 8.42358L0.91509 5.65112C0.712634 5.47752 0.820148 5.14618 1.08599 5.12476L1.38677 5.10034L5.33403 4.78394C5.41796 4.77708 5.49411 4.73573 5.54497 4.67163L5.58696 4.60034L7.22271 0.665773ZM6.50982 4.98413C6.34606 5.37782 6.00173 5.66244 5.59282 5.75366L5.41314 5.78101L2.84282 5.98608L4.80181 7.66382L4.93071 7.79077C5.16843 8.05995 5.28398 8.41668 5.25005 8.77417L5.22075 8.95288L4.62212 11.4597L6.82232 10.1169L6.98345 10.0339C7.31289 9.89117 7.68721 9.89116 8.01665 10.0339L8.17778 10.1169L10.377 11.4597L9.77935 8.95288C9.66641 8.47881 9.82817 7.98087 10.1983 7.66382L12.1563 5.98608L9.58696 5.78101C9.16189 5.74693 8.78445 5.50702 8.57134 5.14624L8.49028 4.98413L7.50005 2.60327L6.50982 4.98413Z";
	const STAR_SIZE = 20;
	const STAR_INSET = 5;
	const STAR_PLACEMENT = `translate(${WIDTH - STAR_INSET - STAR_SIZE} ${HEIGHT - STAR_INSET - STAR_SIZE}) scale(${STAR_SIZE / 15})`;

	let starColor = $derived(hexToOklch(colors[3]).L > 0.6 ? "rgb(0 0 0 / 0.7)" : "#ffffff");

	let label = $derived(`${colors[0]} and ${colors[1]}${favorite ? ", a favorite" : ""}`);
</script>

<button
	type="button"
	class="history-tile"
	aria-label={label}
	aria-current={current ? "true" : undefined}
	title={label}
	{onclick}
>
	<svg
		viewBox="0 0 {WIDTH} {HEIGHT}"
		aria-hidden="true"
	>
		<rect
			width={WIDTH / 2}
			height={TOP}
			fill={colors[0]}
		/>
		<rect
			x={WIDTH / 2}
			width={WIDTH / 2}
			height={TOP}
			fill={colors[1]}
		/>
		<rect
			y={TOP}
			width={WIDTH / 2}
			height={HEIGHT - TOP}
			fill={colors[2]}
		/>
		<rect
			x={WIDTH / 2}
			y={TOP}
			width={WIDTH / 2}
			height={HEIGHT - TOP}
			fill={colors[3]}
		/>
		{#if favorite}
			<path
				d={STAR_PATH}
				transform={STAR_PLACEMENT}
				fill={starColor}
			/>
		{/if}
	</svg>
</button>

<style>
	.history-tile {
		display: block;
		width: 100%;
		padding: 0;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: none;
		cursor: pointer;
		transition: filter 0.6s ease;

		&:hover {
			border-color: var(--ring);
		}

		&[aria-current] {
			outline: 2px solid var(--ring);
			outline-offset: 2px;
		}
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
