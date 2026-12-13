<script lang="ts">
	import { pathData } from '../../ellipse';
	let { power, choose }: { power: number; choose: (n: number) => void } = $props();
	const presets = [
		{ name: 'Star', n: 0.5 },
		{ name: 'Diamond', n: 1 },
		{ name: 'Circle', n: 2 },
		{ name: 'Soft', n: 3 },
		{ name: 'Squircle', n: 4 },
		{ name: 'Round', n: 5 },
		{ name: 'Boxy', n: 10 }
	].map((item) => ({ ...item, path: pathData(32, 32, item.n, 2) }));
</script>

<div class="presets">
	{#each presets as preset (preset.n)}
		<button
			aria-pressed={power === preset.n}
			title={preset.name + ' · N = ' + preset.n}
			onclick={() => choose(preset.n)}
		>
			<span
				><svg viewBox="0 0 32 32" width="25" height="25" aria-hidden="true"
					><path d={preset.path} fill="currentColor" /></svg
				></span
			>
			{preset.name}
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
