<script lang="ts">
	import { translations } from '$lib/i18n';
	import { untrack } from 'svelte';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import Grid from '@lucide/svelte/icons/grid-2x2';
	import SquareDashed from '@lucide/svelte/icons/square-dashed';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import Maximize from '@lucide/svelte/icons/maximize';
	import type { Shape } from '../../routes/schema';
	import { svgSize, fillFor, pathFor } from '../../svg';

	const t = $derived(translations());
	let { shape, animatePower }: { shape: Shape; animatePower: boolean } = $props();
	let grid = $state(true);
	let outline = $state(false);
	let zoom = $state(1);
	const power = new Tween(
		untrack(() => shape.power),
		{ easing: cubicOut }
	);
	$effect.pre(() => {
		power.set(shape.power, { duration: animatePower && !prefersReducedMotion.current ? 150 : 0 });
	});
	const exportPath = $derived(pathFor(shape));
	const path = $derived(
		!animatePower || power.current === shape.power
			? exportPath
			: pathFor({ ...shape, power: power.current })
	);
	const size = $derived(svgSize(shape, exportPath));
	let offset = $state({ x: 0, y: 0 });
	let drag = $state<{ x: number; y: number }>();
	function reset() {
		zoom = 1;
		offset = { x: 0, y: 0 };
	}
	function changeZoom(delta: number) {
		zoom = Math.max(0.25, Math.min(4, zoom + delta));
		if (zoom <= 1) offset = { x: 0, y: 0 };
	}
	function key(event: KeyboardEvent) {
		if (
			event.ctrlKey ||
			event.metaKey ||
			document.querySelector('dialog[open]') ||
			event.target instanceof HTMLInputElement ||
			event.target instanceof HTMLSelectElement
		)
			return;
		if (['+', '='].includes(event.key)) changeZoom(0.25);
		if (event.key === '-') changeZoom(-0.25);
		if (event.key === '0') reset();
	}
</script>

<svelte:window onkeydown={key} />
<section class="stage" class:grid aria-label={t.preview}>
	<div
		class="surface"
		class:pan={zoom > 1}
		role="presentation"
		onpointerdown={(e) => {
			if (zoom > 1) {
				e.currentTarget.setPointerCapture(e.pointerId);
				drag = { x: e.clientX - offset.x, y: e.clientY - offset.y };
			}
		}}
		onpointermove={(e) => {
			if (drag) offset = { x: e.clientX - drag.x, y: e.clientY - drag.y };
		}}
		onlostpointercapture={() => (drag = undefined)}
	>
		<svg
			style:--zoom={zoom}
			viewBox={'0 0 ' + shape.width + ' ' + shape.height}
			style:transform={'translate(' + offset.x + 'px,' + offset.y + 'px)'}
			role="img"
			aria-label={t.curve + ' ' + shape.power.toLocaleString(t.lang)}
		>
			{#if shape.image}
				<defs><clipPath id="preview-mask"><path d={path} /></clipPath></defs>
				<image
					width={shape.width}
					height={shape.height}
					href={shape.image}
					clip-path="url(#preview-mask)"
					preserveAspectRatio="xMidYMid slice"
				/>
			{/if}
			<path
				d={path}
				fill={fillFor(shape)}
				stroke={shape.stroke}
				stroke-width={shape.weight}
				stroke-linejoin="round"
			/>
			{#if outline}
				<rect
					width="100%"
					height="100%"
					fill="none"
					stroke="var(--ink)"
					stroke-width="1"
					vector-effect="non-scaling-stroke"
					stroke-dasharray="5 5"
				/>
				<ellipse
					cx="50%"
					cy="50%"
					rx="50%"
					ry="50%"
					fill="none"
					stroke="var(--ink)"
					stroke-width="1"
					vector-effect="non-scaling-stroke"
					stroke-dasharray="5 5"
				/>
			{/if}
		</svg>
	</div>
	<div class="floating layers">
		<button
			title={t.checkerboard}
			aria-label={t.checkerboard}
			aria-pressed={grid}
			onclick={() => (grid = !grid)}><Grid /></button
		>
		<button
			title={t.outlines}
			aria-label={t.outlines}
			aria-pressed={outline}
			onclick={() => (outline = !outline)}><SquareDashed /></button
		>
	</div>
	<div class="floating zoom">
		<button
			title={t.zoomOut + ' (−)'}
			aria-label={t.zoomOut}
			disabled={zoom <= 0.25}
			onclick={() => changeZoom(-0.25)}><Minus /></button
		>
		<button class="percent" title={t.resetZoom} onclick={reset}>{Math.round(zoom * 100)}%</button>
		<button
			title={t.zoomIn + ' (+)'}
			aria-label={t.zoomIn}
			disabled={zoom >= 4}
			onclick={() => changeZoom(0.25)}><Plus /></button
		>
		<span class="divider"></span>
		<button title={t.fit + ' (0)'} aria-label={t.fit} onclick={reset}><Maximize /></button>
	</div>
	<div class="floating stats">
		{shape.width} × {shape.height} px <span class="divider"></span> SVG · {(
			size / (size > 1e6 ? 1e6 : 1000)
		).toLocaleString(t.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
		{size > 1e6 ? 'MB' : 'KB'}
	</div>
</section>

<style>
	.stage {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		background: var(--canvas);
		--edge: 24px;
		min-height: 0;
	}
	.grid {
		background-image: conic-gradient(
			var(--tile) 25%,
			transparent 0 50%,
			var(--tile) 0 75%,
			transparent 0
		);
		background-size: 32px 32px;
		background-position: center;
	}
	.surface {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		grid-template-columns: 100%;
		grid-template-rows: 100%;
	}
	.pan {
		cursor: grab;
		touch-action: none;
	}
	.pan:active {
		cursor: grabbing;
	}
	:global(html[data-loading-shape]) .surface svg {
		visibility: hidden;
	}
	.surface svg {
		width: calc(76% * var(--zoom));
		height: calc(74% * var(--zoom));
		overflow: visible;
		pointer-events: none;
		flex: none;
	}
	.floating {
		display: flex;
		align-items: center;
		position: absolute;
		gap: 2px;
		border-radius: 11px;
		padding: 4px;
		background: var(--paper);
		border: 1px solid var(--border);
		box-shadow:
			0 2px 6px #202f4d0a,
			0 1px 2px #202f4d05;
	}
	.layers {
		left: var(--edge);
		top: var(--edge);
	}
	.zoom {
		right: var(--edge);
		bottom: var(--edge);
	}
	.percent {
		font-size: 13px;
		width: 55px;
		font-weight: 550;
		font-variant-numeric: tabular-nums;
	}
	.stats {
		left: var(--edge);
		bottom: var(--edge);
		color: var(--muted);
		font-size: 12px;
		gap: 12px;
		font-weight: 500;
		height: 42px;
		padding: 0 14px;
	}
	.zoom .divider {
		margin: 0 4px;
	}
	@media (max-width: 900px) {
		.stage {
			--edge: 12px;
		}
		.stats {
			height: 32px;
			gap: 6px;
			padding: 0 8px;
			font-size: 11px;
		}
	}
	@media (max-width: 740px) {
		.stage {
			/* Keep the controls in place when the mobile browser chrome resizes. */
			height: clamp(290px, 95vw, 460px);
		}
		.floating button {
			height: 36px;
			min-width: 36px;
		}
		.percent {
			width: 44px;
		}
		.stats {
			top: var(--edge);
			bottom: auto;
			left: auto;
			right: var(--edge);
			height: 38px;
		}
		.surface svg {
			/* Reserve space for both toolbars without scaling the pan gestures. */
			width: calc(70% * var(--zoom));
			height: calc((100% - 132px) * var(--zoom));
		}
	}
	@media (max-width: 740px) and (orientation: landscape) {
		.stage {
			height: 290px;
		}
	}
</style>
