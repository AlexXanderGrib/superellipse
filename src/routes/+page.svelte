<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Undo from '@lucide/svelte/icons/undo-2';
	import Redo from '@lucide/svelte/icons/redo-2';
	import Sun from '@lucide/svelte/icons/sun';
	import Moon from '@lucide/svelte/icons/moon';
	import Link from '@lucide/svelte/icons/link';
	import ShapeControls from '$lib/components/ShapeControls.svelte';
	import ShapePreview from '$lib/components/ShapePreview.svelte';
	import ExportPanel from '$lib/components/ExportPanel.svelte';
	import { defaults, settings, shareURL, readURL, type Shape } from './schema';

	let shape = $state.raw<Shape>(defaults);
	let past = $state.raw<Shape[]>([]);
	let future = $state.raw<Shape[]>([]);
	let group: string | undefined;
	let lastEdit = 0;
	let dark = $state(false);
	let animatePower = $state(false);
	let message = $state('');
	let timer: ReturnType<typeof setTimeout>;
	let linkDialog: HTMLDialogElement;
	let link = $state('');
	function notify(text: string) {
		clearTimeout(timer);
		message = text;
		timer = setTimeout(() => (message = ''), 3200);
	}
	function change(patch: Partial<Shape>, key?: string) {
		const next = { ...shape, ...patch };
		if (
			!settings(next) ||
			Object.keys(patch).every((k) => shape[k as keyof Shape] === next[k as keyof Shape])
		)
			return;
		const now = Date.now();
		if (!key || group !== key || now - lastEdit > 600) past = [...past.slice(-49), shape];
		animatePower = key !== 'power';
		group = key;
		lastEdit = now;
		future = [];
		shape = next;
	}
	function navigate(redo = false) {
		const from = redo ? future : past;
		if (!from.length) return;
		if (redo) {
			past = [...past, shape];
			future = from.slice(0, -1);
		} else {
			future = [...future, shape];
			past = from.slice(0, -1);
		}
		animatePower = true;
		group = undefined;
		shape = from[from.length - 1];
	}
	function key(event: KeyboardEvent) {
		if (
			!(event.metaKey || event.ctrlKey) ||
			document.querySelector('dialog[open]') ||
			(event.target instanceof HTMLInputElement && ['text', 'number'].includes(event.target.type))
		)
			return;
		if (['z', 'y'].includes(event.key.toLowerCase())) {
			event.preventDefault();
			navigate(event.shiftKey || event.key.toLowerCase() === 'y');
		}
	}
	async function share() {
		link = shareURL(new URL(location.href), shape);
		try {
			await navigator.clipboard.writeText(link);
			notify(shape.image ? 'Link copied without the local image' : 'Link copied to clipboard');
		} catch {
			linkDialog.showModal();
		}
	}
	function theme() {
		dark = document.documentElement.classList.toggle('dark');
		document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = dark
			? '#191c23'
			: '#ffffff';
		try {
			localStorage.setItem('superellipse:theme', dark ? 'dark' : 'light');
		} catch {
			notify('Theme changed for this session');
		}
	}
	onMount(() => {
		dark = document.documentElement.classList.contains('dark');
		if (location.search) {
			shape = readURL(new URL(location.href));
			tick().then(() => delete document.documentElement.dataset.loadingShape);
		}
		return () => clearTimeout(timer);
	});
</script>

<svelte:window onkeydown={key} />
<div class="editor">
	<header>
		<img src="/favicon.svg" width="34" height="34" alt="" />
		<h1>Superellipse</h1>
		<button
			title="Undo (Ctrl / ⌘ Z)"
			aria-label="Undo"
			disabled={!past.length}
			onclick={() => navigate()}><Undo /></button
		>
		<button
			title="Redo (Ctrl / ⌘ Shift Z)"
			aria-label="Redo"
			disabled={!future.length}
			onclick={() => navigate(true)}><Redo /></button
		>
		<span class="divider"></span>
		<button title="Toggle theme" aria-label="Dark mode" aria-pressed={dark} onclick={theme}>
			{#if dark}<Sun />{:else}<Moon />{/if}
		</button>
		<button class="share" title="Copy a shareable link" onclick={share}><Link />Share</button>
	</header>
	<main>
		<ShapePreview {shape} {animatePower} />
		<aside aria-label="Editor controls">
			<ShapeControls {shape} {change} {notify} />
			<ExportPanel {shape} {change} {notify} />
		</aside>
	</main>
	<div class="notice" role="status">{message}</div>
	<dialog bind:this={linkDialog} aria-label="Share settings">
		<h2>Share settings</h2>
		<p>Copy this link to share your settings. Uploaded images stay on your device.</p>
		<input
			type="text"
			readonly
			value={link}
			aria-label="Share link"
			class="field"
			onfocus={(e) => e.currentTarget.select()}
		/>
		<button class="primary wide" onclick={() => linkDialog.close()}>Done</button>
	</dialog>
</div>

<style>
	.editor {
		height: 100dvh;
		display: flex;
		flex-direction: column;
		background: var(--paper);
		color: var(--ink);
	}
	header {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 0 26px;
		height: 68px;
		flex-shrink: 0;
		border-bottom: 1px solid var(--border);
	}
	h1 {
		font-size: 20px;
		letter-spacing: -0.8px;
		font-weight: 690;
		margin: 0 auto 0 4px;
	}
	header .divider {
		margin: 0 9px;
	}
	.share {
		margin-left: 10px;
		border: 1px solid var(--border);
		padding: 0 14px;
		height: 36px;
		font-weight: 580;
		box-shadow: 0 1px 2px #141c2809;
	}
	main {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 382px;
		flex: 1;
		min-height: 0;
	}
	aside {
		display: flex;
		flex-direction: column;
		overflow: auto;
		border-left: 1px solid var(--border);
		scrollbar-width: thin;
	}
	.notice:not(:empty) {
		position: fixed;
		bottom: 24px;
		left: 50%;
		transform: translateX(-50%);
		border-radius: 10px;
		padding: 13px 20px;
		box-shadow: 0 3px 20px #0001;
		background: var(--ink);
		color: var(--paper);
		font-weight: 550;
		z-index: 2;
		text-align: center;
	}
	dialog .wide {
		margin-top: 16px;
	}
	@media (max-width: 1000px) {
		main {
			grid-template-columns: minmax(0, 1fr) 352px;
		}
	}
	@media (max-width: 740px) {
		.editor {
			display: block;
			height: auto;
		}
		main {
			display: block;
		}
		aside {
			border: 0;
			border-top: 1px solid var(--border);
			overflow: visible;
		}
		header {
			height: 58px;
			padding: 0 12px;
			gap: 2px;
		}
		header button {
			min-width: 36px;
			height: 36px;
		}
		h1 {
			font-size: 17px;
		}
		header img {
			width: 28px;
			height: 28px;
		}
		header .divider {
			margin: 0 3px;
		}
		.share {
			margin-left: 3px;
			padding: 0 9px;
		}
		.notice:not(:empty) {
			width: max-content;
			max-width: 90%;
		}
	}
	@media (max-width: 380px) {
		header .divider,
		.share :global(svg) {
			display: none;
		}
		header button {
			min-width: 32px;
		}
	}
	@media (max-height: 780px) and (min-width: 741px) {
		header {
			height: 56px;
		}
	}
</style>
