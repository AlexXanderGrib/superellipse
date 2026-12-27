<script lang="ts">
	import { translations } from '$lib/i18n';
	import { pathData } from '../../ellipse';
	const t = $derived(translations());
	let { power, choose }: { power: number; choose: (n: number) => void } = $props();
	const presets = [0.5, 1, 2, 3, 4, 5, 10].map((n) => ({ n, path: pathData(32, 32, n, 2) }));
</script>

<div class="presets">
	{#each presets as preset, i (preset.n)}
		<button
			aria-pressed={power === preset.n}
			title={t.presetNames[i] + ' · N = ' + preset.n.toLocaleString(t.lang)}
			onclick={() => choose(preset.n)}
		>
			<span
				><svg viewBox="0 0 32 32" width="25" height="25" aria-hidden="true"
					><path d={preset.path} fill="currentColor" /></svg
				></span
			>
			{t.presetNames[i]}
		</button>
	{/each}
</div>

<style>
	.presets {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 5px;
	}
	button {
		-webkit-tap-highlight-color: transparent;
		touch-action: manipulation;
		background: none !important;
		display: grid;
		gap: 5px;
		height: auto;
		grid-template-columns: 1fr;
		font-size: 10px;
		min-width: 0;
		color: var(--muted);
		letter-spacing: -0.25px;
	}
	span {
		border: 1px solid var(--border);
		display: grid;
		place-items: center;
		border-radius: 10px;
		height: 42px;
		color: var(--icon);
	}
	@media (hover: hover) and (pointer: fine) {
		button:hover span {
			background: var(--hover);
		}
	}
	button[aria-pressed='true'] span {
		background: var(--tint);
		border-color: var(--accent);
		color: var(--accent);
		box-shadow: inset 0 0 0 0.4px var(--accent);
	}
	@media (max-width: 365px) {
		.presets {
			gap: 3px;
		}
		button {
			font-size: 9px;
		}
	}
</style>
