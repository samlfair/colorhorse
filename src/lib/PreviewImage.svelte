<script>
	import LogoMark from "$lib/LogoMark.svelte";

	// The palette's logo at 520, centred on its surface color in a 1200 x
	// 630 image, the usual size for a link preview. The logo's background
	// and the surface follow dark mode.
	let {
		colors,
		label = "Link preview image",
		// A banner of any width: give it a width and height in CSS, and the
		// logo, sized by the height, stays centred while the surface fills
		// the width.
		banner = false,
		// Beside a heading that already names it: hidden from screen readers.
		decorative = false,
	} = $props();

	const IMAGE_WIDTH = 1200;
	const IMAGE_HEIGHT = 630;
	const LOGO_SIZE = 520;
	// As a banner, the viewBox is the square around the logo, and the
	// surface runs on past it, into whatever width the box has to spare
	// (outside the viewBox, but inside the box, the SVG still draws).
	const BANNER_X = (IMAGE_WIDTH - IMAGE_HEIGHT) / 2;
	const BANNER_OVERHANG = 100 * IMAGE_WIDTH;

	let viewBox = $derived(banner ? `${BANNER_X} 0 ${IMAGE_HEIGHT} ${IMAGE_HEIGHT}` : `0 0 ${IMAGE_WIDTH} ${IMAGE_HEIGHT}`);

	let logoColors = $derived.by(() => {
		const { ogSurface, ogSurfaceDark, ...regionColors } = colors;
		return regionColors;
	});
</script>

<svg
	class="preview-image"
	{viewBox}
	width={banner ? IMAGE_HEIGHT : IMAGE_WIDTH}
	height={IMAGE_HEIGHT}
	role={decorative ? undefined : "img"}
	aria-label={decorative ? undefined : label}
	aria-hidden={decorative ? "true" : undefined}
>
	<rect
		x={banner ? -BANNER_OVERHANG : 0}
		width={banner ? IMAGE_WIDTH + 2 * BANNER_OVERHANG : IMAGE_WIDTH}
		height={IMAGE_HEIGHT}
		fill={colors.ogSurface}
		style:fill={colors.ogSurfaceDark ? `light-dark(${colors.ogSurface}, ${colors.ogSurfaceDark})` : undefined}
	/>
	<g transform="translate({(IMAGE_WIDTH - LOGO_SIZE) / 2} {(IMAGE_HEIGHT - LOGO_SIZE) / 2})">
		<LogoMark
			{...logoColors}
			size={LOGO_SIZE}
			square
			decorative
		/>
	</g>
</svg>


<style>
	.preview-image {
		display: block;
		width: 100%;
		max-width: 1200px;
		height: auto;
		border-radius: 8px;
	}
</style>
