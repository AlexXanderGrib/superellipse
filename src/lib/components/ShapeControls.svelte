<script lang="ts">
	import { onMount } from 'svelte';
	import Link from '@lucide/svelte/icons/link-2';
	import Unlink from '@lucide/svelte/icons/unlink-2';
	import Reset from '@lucide/svelte/icons/rotate-ccw';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import ImagePlus from '@lucide/svelte/icons/image-plus';
	import X from '@lucide/svelte/icons/x';
	import ShapePresets from './ShapePresets.svelte';
	import {
		defaults,
		settings,
		SIZE_MIN,
		SIZE_MAX,
		N_MIN,
		N_MAX,
		type Shape,
		type Settings
	} from '../../routes/schema';
	import { upload } from '../../save';

	let {
		shape,
		change,
		notify
	}: {
		shape: Shape;
		change: (patch: Partial<Shape>, group?: string) => void;
		notify: (msg: string) => void;
	} = $props();
	let ratio = $state<number | null>(null);
	let saved = $state<{ name: string; value: Settings }[]>([]);
	let dialog: HTMLDialogElement;
	let name = $state('');
	let loading = $state(false);
	const storageKey = 'superellipse:presets';
	onMount(() => {
		try {
			const stored = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
			if (Array.isArray(stored))
				for (const item of stored) {
					const value = settings(item?.value);
					if (value && typeof item.name === 'string') saved.push({ name: item.name, value });
				}
		} catch {
			notify('Saved presets could not be loaded');
		}
	});
	function persist(next: typeof saved) {
		try {
			localStorage.setItem(storageKey, JSON.stringify(next));
			saved = next;
			return true;
		} catch {
			notify('Preset storage is unavailable');
			return false;
		}
	}
	function save() {
		if (!name.trim()) return;
		if (persist([...saved, { name: name.trim(), value: settings(shape)! }])) {
			name = '';
			dialog.close();
			notify('Preset saved');
		}
	}
	function update(key: 'width' | 'height' | 'power' | 'weight', field: HTMLInputElement) {
		if (!field.validity.valid) return;
		const value = field.valueAsNumber;
		const patch: Partial<Shape> = { [key]: value };
		if (ratio && (key === 'width' || key === 'height')) {
			patch.width = key === 'width' ? value : Math.round(value * ratio);
			patch.height = key === 'height' ? value : Math.round(value / ratio);
			if (!settings({ ...shape, ...patch })) {
				notify('Locked dimensions must both be between ' + SIZE_MIN + ' and ' + SIZE_MAX + ' px');
				return;
			}
		}
		change(patch, key);
	}
	async function load(file?: File) {
		if (!file || loading) return;
		loading = true;
		try {
			change({ image: await upload(file), transparent: false });
		} catch {
			notify('Choose a valid PNG, JPEG, WebP or AVIF image');
		} finally {
			loading = false;
		}
	}
	function color(key: 'fill' | 'stroke', value: string) {
		if (/^[0-9a-f]{6}$/i.test(value)) value = '#' + value;
		if (/^#[0-9a-f]{6}$/i.test(value))
			change(
				key === 'fill'
					? { fill: value.toUpperCase(), transparent: false, image: undefined }
					: { stroke: value.toUpperCase(), weight: shape.weight || 1 },
				key
			);
	}
</script>

<section>
	<div class="row heading">
		<h2>Shape</h2>
		<button class="plain" title="Saved presets" onclick={() => dialog.showModal()}
			><Bookmark />Presets</button
		>
		<button
			aria-label="Reset settings"
			title="Reset settings"
			onclick={() => {
				ratio = null;
				change({ ...defaults, image: undefined });
			}}><Reset /></button
		>
	</div>
	<ShapePresets power={shape.power} choose={(power) => change({ power })} />
	<div class="row power">
		<label for="power">Power <span class="muted">(N)</span></label>
		<input
			id="power"
			class="numeric"
			type="number"
			min={N_MIN}
			max={N_MAX}
			step=".01"
			required
			value={shape.power}
			oninput={(e) => update('power', e.currentTarget)}
			onblur={(e) => (e.currentTarget.value = String(shape.power))}
		/>
	</div>
	<input
		type="range"
		min={N_MIN}
		max={N_MAX}
		step=".01"
		value={shape.power}
		aria-label="Adjust power"
		style:--progress={((shape.power - N_MIN) / (N_MAX - N_MIN)) * 100 + '%'}
		oninput={(e) => update('power', e.currentTarget)}
	/>
	<div class="dimensions">
		{#each ['width', 'height'] as key (key)}
			{@const field = key === 'width' ? 'width' : 'height'}
			{#if key === 'height'}
				<button
					aria-pressed={ratio !== null}
					aria-label="Lock aspect ratio"
					title="Lock aspect ratio"
					onclick={() => (ratio = ratio ? null : shape.width / shape.height)}
				>
					{#if ratio}<Link />{:else}<Unlink />{/if}
				</button>
			{/if}
			<label
				>{field === 'width' ? 'Width' : 'Height'}
				<span class="field"
					><input
						type="number"
						aria-label={field === 'width' ? 'Width' : 'Height'}
						min={SIZE_MIN}
						max={SIZE_MAX}
						required
						value={shape[field]}
						oninput={(e) => update(field, e.currentTarget)}
						onblur={(e) => (e.currentTarget.value = String(shape[field]))}
					/>px</span
				>
			</label>
		{/each}
	</div>
</section>

<section>
	<h2>Appearance</h2>
	{#each ['fill', 'stroke'] as type (type)}
		{@const key = type === 'fill' ? 'fill' : 'stroke'}
		{@const label = type === 'fill' ? 'Fill' : 'Stroke'}
		<div class="paint">
			<label for={type}>{label}</label>
			<div class="field">
				<input
					type="color"
					aria-label={label + ' color'}
					value={shape[key]}
					oninput={(e) => color(key, e.currentTarget.value)}
				/>
				<input
					id={type}
					type="text"
					value={shape[key]}
					maxlength="7"
					oninput={(e) => color(key, e.currentTarget.value)}
					onblur={(e) => (e.currentTarget.value = shape[key])}
				/>
			</div>
			{#if key === 'fill'}
				<label class="check"
					><input
						type="checkbox"
						aria-label="No fill"
						checked={shape.transparent}
						onchange={(e) => change({ transparent: e.currentTarget.checked, image: undefined })}
					/>None</label
				>
			{:else}
				<label class="field"
					><input
						type="number"
						aria-label="Stroke width"
						value={shape.weight}
						min="0"
						max="12"
						required
						oninput={(e) => update('weight', e.currentTarget)}
						onblur={(e) => (e.currentTarget.value = String(shape.weight))}
					/>px</label
				>
			{/if}
		</div>
	{/each}
	<div class="row upload">
		<input
			hidden
			type="file"
			id="image"
			accept="image/png,image/jpeg,image/webp,image/avif"
			onchange={(e) => {
				load(e.currentTarget.files?.[0]);
				e.currentTarget.value = '';
			}}
		/>
		<button
			class="wide"
			disabled={loading}
			onclick={() => document.getElementById('image')?.click()}
			ondragover={(e) => e.preventDefault()}
			ondrop={(e) => {
				e.preventDefault();
				load(e.dataTransfer?.files[0]);
			}}
		>
			<ImagePlus />{loading ? 'Processing…' : shape.image ? 'Replace image' : 'Upload image'}
		</button>
		{#if shape.image}<button
				title="Remove image"
				aria-label="Remove image"
				onclick={() => change({ image: undefined })}><X /></button
			>{/if}
	</div>
</section>

<dialog bind:this={dialog} aria-label="Saved presets">
	<div class="row heading">
		<h2>Saved presets</h2>
		<button aria-label="Close" onclick={() => dialog.close()}><X /></button>
	</div>
	<form
		onsubmit={(e) => {
			e.preventDefault();
			save();
		}}
	>
		<input
			type="text"
			class="field"
			placeholder="Preset name"
			aria-label="Preset name"
			maxlength="40"
			bind:value={name}
		/>
		<button class="primary" disabled={!name.trim()}>Save</button>
	</form>
	<p>Presets save shape and style settings on this device. Images stay out of presets.</p>
	{#each saved as preset, i (preset)}
		<div class="row">
			<button
				class="plain wide"
				onclick={() => {
					change({ ...preset.value, image: undefined });
					ratio = null;
					dialog.close();
				}}>{preset.name}</button
			>
			<button
				aria-label={'Delete ' + preset.name}
				onclick={() => persist(saved.filter((_, index) => index !== i))}><X /></button
			>
		</div>
	{/each}
</dialog>

<style>
	.power {
		margin: 20px 0 5px;
	}
	.numeric {
		margin-left: auto;
		width: 76px;
		text-align: center;
		border-radius: 8px;
		height: 32px;
		background: var(--paper);
		border: 1px solid var(--border);
	}
	input:invalid {
		color: #dc4554;
	}
	input[type='range'] {
		appearance: none;
		display: block;
		width: 100%;
		height: 22px;
		background: linear-gradient(
				to right,
				var(--accent) var(--progress),
				var(--border) var(--progress)
			)
			no-repeat center / 100% 5px;
		cursor: pointer;
		margin: 0;
	}
	input[type='range']::-webkit-slider-thumb {
		appearance: none;
		background: var(--paper);
		border-radius: 100%;
		width: 17px;
		height: 17px;
		border: 2px solid var(--accent);
		box-shadow: 0 1px 3px #152b5026;
	}
	input[type='range']::-moz-range-thumb {
		background: var(--paper);
		border-radius: 100%;
		width: 14px;
		height: 14px;
		border: 2px solid var(--accent);
	}
	.dimensions {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		gap: 7px;
		align-items: end;
		margin-top: 18px;
	}
	.dimensions label {
		display: grid;
		gap: 8px;
		min-width: 0;
	}
	.dimensions button {
		height: 38px;
	}
	.paint {
		display: grid;
		grid-template-columns: 60px 1fr 84px;
		gap: 12px;
		align-items: center;
		margin-top: 14px;
	}
	.check {
		display: flex;
		gap: 7px;
		align-items: center;
		cursor: pointer;
		justify-content: center;
	}
	.check input {
		width: 15px;
		height: 15px;
		margin: 0;
		accent-color: var(--accent);
	}
	input[type='color'] {
		height: 21px;
		width: 21px;
		flex-shrink: 0;
		border: 0;
		padding: 0;
		cursor: pointer;
		border-radius: 5px;
		overflow: hidden;
	}
	input[type='color']::-webkit-color-swatch-wrapper {
		padding: 0;
	}
	input[type='color']::-webkit-color-swatch {
		border: 1px solid #0001;
		border-radius: 5px;
	}
	.upload {
		margin-top: 16px;
	}
	.upload .wide {
		border: 1px dashed var(--line);
		height: 42px;
		color: var(--muted);
	}
	form {
		display: flex;
		gap: 8px;
	}
	form input {
		flex: 1;
	}
	dialog .wide {
		overflow: hidden;
		text-overflow: ellipsis;
		display: block;
		text-align: left;
	}
	@media (max-width: 365px) {
		.paint {
			grid-template-columns: 48px minmax(0, 1fr) 68px;
			gap: 8px;
		}
	}
	@media (max-height: 780px) and (min-width: 741px) {
		.power {
			margin: 12px 0 2px;
		}
		.dimensions {
			margin-top: 10px;
		}
		.paint,
		.upload {
			margin-top: 10px;
		}
	}
</style>
