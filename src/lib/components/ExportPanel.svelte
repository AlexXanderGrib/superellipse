<script lang="ts">
	import { translations } from '$lib/i18n';
	import Download from '@lucide/svelte/icons/download';
	import Copy from '@lucide/svelte/icons/copy';
	import Code from '@lucide/svelte/icons/code-xml';
	import X from '@lucide/svelte/icons/x';
	import { formats, snippet, nameOf, clipExample, type Format } from '../../svg';
	import { download, png } from '../../save';
	import type { Shape } from '../../routes/schema';

	const t = $derived(translations());
	let {
		shape,
		change,
		notify
	}: { shape: Shape; change: (patch: Partial<Shape>) => void; notify: (msg: string) => void } =
		$props();
	let format = $state<Format>('SVG');
	let scale = $state(1);
	let job = $state<'copy' | 'save' | null>(null);
	const formatName = $derived(t.formatName(format));
	const busy = $derived(job !== null);
	let dialog: HTMLDialogElement;
	let showCode = $state(false);
	const code = $derived(snippet(shape, format));
	const extensions = {
		SVG: 'svg',
		'SVG path': 'txt',
		'Clip path': 'svg',
		CSS: 'css',
		React: 'jsx',
		Svelte: 'svelte',
		PNG: 'png'
	};
	async function copy() {
		if (busy) return;
		job = 'copy';
		const kind = format;
		let encodingFailed = false;
		try {
			if (kind === 'PNG') {
				if (!navigator.clipboard?.write || !window.ClipboardItem)
					throw new Error('Clipboard unavailable');
				// Keep clipboard.write in the click handler for browsers requiring user activation.
				const image = png(shape, scale).catch((error) => {
					encodingFailed = true;
					throw error;
				});
				const write = navigator.clipboard.write([new ClipboardItem({ 'image/png': image })]);
				const [encoded, copied] = await Promise.allSettled([image, write]);
				if (encoded.status === 'rejected' || copied.status === 'rejected')
					throw new Error('Copy failed');
			} else await navigator.clipboard.writeText(code);
			notify(t.copied(t.formatName(kind)));
		} catch {
			notify(encodingFailed ? t.pngError : t.clipboardError);
		} finally {
			job = null;
		}
	}
	async function save() {
		if (busy) return;
		job = 'save';
		const filename =
			nameOf(shape) + (format === 'Clip path' ? '-clip' : '') + '.' + extensions[format];
		try {
			const blob =
				format === 'PNG'
					? await png(shape, scale)
					: new Blob([code], {
							type: extensions[format] === 'svg' ? 'image/svg+xml' : 'text/plain'
						});
			download(blob, filename);
		} catch {
			notify(t.exportError);
		} finally {
			job = null;
		}
	}
	function key(event: KeyboardEvent) {
		if ((event.ctrlKey || event.metaKey) && ['s', 'ы'].includes(event.key)) {
			event.preventDefault();
			if (!busy && !document.querySelector('dialog[open]')) save();
		}
	}
</script>

<svelte:window onkeydown={key} />
<section>
	<div class="row heading">
		<h2>{t.export}</h2>
		{#if format !== 'PNG'}<button
				class="plain"
				onclick={() => {
					showCode = true;
					dialog.showModal();
				}}><Code />{t.viewCode}</button
			>{/if}
	</div>
	<div class="choices">
		<label
			>{t.format}
			<select bind:value={format}
				>{#each formats as kind (kind)}<option value={kind}>{t.formatName(kind)}</option
					>{/each}</select
			>
		</label>
		{#if format === 'PNG'}
			<label
				>{t.scale}<select bind:value={scale}
					>{#each [1, 2, 3, 4] as factor (factor)}<option value={factor}>{factor}×</option
						>{/each}</select
				></label
			>
		{:else}
			<label
				>{t.precision}<select
					value={shape.precision}
					onchange={(e) => change({ precision: Number(e.currentTarget.value) })}
					>{#each [1, 2, 3, 4, 5] as digits (digits)}<option value={digits}
							>{t.decimals(digits)}</option
						>{/each}</select
				></label
			>
		{/if}
	</div>
	{#if format === 'PNG'}<p>
			{shape.width * scale} × {shape.height * scale} px · {t.transparent}
		</p>
	{:else if format === 'CSS'}<p>{t.cssHelp}</p>
	{:else if format === 'Clip path'}<p>
			{t.clipHelp} <code>{clipExample(shape)}</code>
		</p>
	{:else if format === 'SVG path'}<p>
			{t.pathHelp(shape.width, shape.height)}
		</p>{/if}
	<div class="row actions">
		<button class="primary wide" disabled={busy} title={t.download + ' (Ctrl / ⌘ S)'} onclick={save}
			><Download />{job === 'save' ? t.exporting : t.download + ' ' + formatName}</button
		>
		<button
			class="secondary"
			disabled={busy}
			title={t.copy + ' ' + formatName}
			aria-label={t.copy + ' ' + formatName}
			onclick={copy}><Copy /></button
		>
	</div>
</section>
<dialog bind:this={dialog} aria-label={t.exportCode} onclose={() => (showCode = false)}>
	<div class="row heading">
		<h2>{t.codeHeading(formatName)}</h2>
		<button aria-label={t.close} onclick={() => dialog.close()}><X /></button>
	</div>
	<textarea
		readonly
		aria-label={t.code}
		value={showCode ? code : ''}
		onfocus={(e) => e.currentTarget.select()}
	></textarea>
	<button
		class="primary wide"
		onclick={() => {
			copy();
			dialog.close();
		}}><Copy />{t.copy} {formatName}</button
	>
</dialog>

<style>
	.heading .plain {
		min-width: 112px;
		justify-content: flex-start;
	}
	section {
		margin-top: auto;
	}
	p {
		overflow-wrap: anywhere;
	}
	.choices {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	label {
		display: grid;
		gap: 8px;
		min-width: 0;
	}
	.actions {
		margin-top: 16px;
	}
	.secondary {
		height: 44px;
		width: 46px;
		border: 1px solid var(--border);
		flex-shrink: 0;
	}
	textarea {
		display: block;
		width: 100%;
		height: 40svh;
		font: 12px/1.6 monospace;
		resize: vertical;
		overflow-wrap: anywhere;
		border: 1px solid var(--border);
		padding: 12px;
		background: var(--canvas);
		color: var(--ink);
		border-radius: 8px;
		margin-bottom: 16px;
	}
	dialog {
		width: min(640px, 92vw);
	}
</style>
