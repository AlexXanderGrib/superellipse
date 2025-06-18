<script lang="ts">
	import { generate } from '../ellipse';
	import { copy, download } from '../save';
	import { draw, drawClipPath } from '../svg';
	import { derived, writable } from 'svelte/store';
	import { Input } from '$lib/components/ui/input';
	import { Card, CardHeader, CardTitle } from '$lib/components/ui/card';
	import CardContent from '$lib/components/ui/card/card-content.svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import ClipboardCopyIcon from '@lucide/svelte/icons/clipboard-copy';

	const defaults = { width: 512, height: 512, power: 5 };
	const formData = writable({ ...defaults });

	const points = derived(formData, (v) => generate(v.width, v.height, v.power));
	const display = derived([formData, points], ([v, points]) => draw(v.width, v.height, points));

	const files = derived([formData, points], ([v, points]) => [
		{
			mime: 'image/svg+xml',
			name: `superellipse-${v.width}x${v.height}-${v.power}.svg`,
			description: 'Download as SVG',
			content: () => draw(v.width, v.height, points)
		},
		{
			mime: 'image/svg+xml',
			name: `superellipse-clip-path-${v.width}x${v.height}-${v.power}.svg`,
			description: 'CSS clip path SVG mask',
			content: () => drawClipPath(v.width, v.height, points)
		}
	]);
</script>

<div class="px-2 py-6">
	<Card class="max-w-xl mx-auto">
		<CardContent>
			<div class="svg-container max-w-lg pb-2">
				{@html $display}
			</div>

			<form class="flex flex-col gap-2 items-stretch">
				<div>
					<label for="power">Power (N)</label>
					<Input
						id="power"
						bind:value={$formData.power}
						type="number"
						min="0.01"
						max="10"
						step="0.01"
						list="power-suggestions"
					/>
					<input
						bind:value={$formData.power}
						type="range"
						min="0.01"
						max="10"
						step="0.01"
						list="power-suggestions"
						class="w-full"
					/>
					<datalist id="power-suggestions">
						<option value="0.5">Star</option>
						<option value="1">Diamond</option>
						<option value="2">Circle</option>
						<option value="3"></option>
						<option value="4"></option>
						<option value="5"></option>
						<option value="6"></option>
						<option value="7"></option>
						<option value="8"></option>
						<option value="9"></option>
						<option value="10"></option>
					</datalist>
				</div>

				<div class="flex gap-2">
					<div class="flex-1">
						<label for="width">Width</label>
						<Input
							id="width"
							bind:value={$formData.width}
							type="number"
							min="16"
							max="2048"
							step="1"
						/>
					</div>
					<div class="flex-1">
						<label for="height">Height</label>
						<Input
							id="height"
							bind:value={$formData.height}
							type="number"
							min="16"
							max="2048"
							step="1"
						/>
					</div>
				</div>

				<section>
					<h3>Files</h3>
					<div class="flex flex-col gap-2">
						{#each $files as file (file.name)}
							<div class="border flex gap-1 rounded-lg p-2">
								<div class="flex flex-col w-full">
									<h3 class="font-bold leading-5">{file.name}</h3>
									<span class="text-sm text-muted-foreground leading-4">{file.description}</span>
								</div>
								<Button
									variant="outline"
									size="icon"
									type="button"
									onclick={() => copy(file.content())}
									title="Copy to clipboard"
								>
								<div class="sr-only">Copy to clipboard</div>
									<ClipboardCopyIcon />
								</Button>
								<Button
									size="icon"
									type="button"
									onclick={() =>
										download(file.content(), {
											mimeType: file.mime,
											filename: file.name
										})}
										title="Download {file.name}"
								>
								<div class="sr-only">Download {file.name}</div>

									<DownloadIcon />
								</Button>
							</div>
						{/each}
					</div>
				</section>

				<!-- <fieldset>
				<legend>SVG</legend>
				<button
					type="button"
					on:click={() =>
						download($display, {
							mimeType: 'image/svg+xml',
							filename: `superellipse-${width}x${height}.svg`
						})}>Download</button
				>
				<button type="button" on:click={() => copy(display)}>Copy</button>
			</fieldset>

			<fieldset>
				<legend>SVG Clip Path</legend>
				<button
					on:click={() =>
						download(drawClipPath(width, height, points), {
							mimeType: 'image/svg+xml',
							filename: `superellipse-${width}x${height}.svg`
						})}>Download</button
				>
				<button on:click={() => copy(drawClipPath(width, height, points))}>Copy</button>
			</fieldset>

			 -->

				<Button
					type="button"
					variant="secondary"
					onclick={() => {
						$formData = { ...defaults };
					}}>Reset</Button
				>
			</form>
		</CardContent>
	</Card>
</div>

<style lang="postcss">
	@reference "tailwindcss";

	:global(.svg-container svg) {
		margin: 0 auto;
		max-width: 100%;
		max-height: 512px;
	}

	:global(.svg-container path) {
		fill: var(--color-primary);
	}
</style>
