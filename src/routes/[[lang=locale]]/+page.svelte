<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Undo from '@lucide/svelte/icons/undo-2';
	import Redo from '@lucide/svelte/icons/redo-2';
	import Sun from '@lucide/svelte/icons/sun';
	import Moon from '@lucide/svelte/icons/moon';
	import Globe from '@lucide/svelte/icons/globe';
	import Link from '@lucide/svelte/icons/link';
	import ShapeControls from '$lib/components/ShapeControls.svelte';
	import ShapePreview from '$lib/components/ShapePreview.svelte';
	import ExportPanel from '$lib/components/ExportPanel.svelte';
	import { defaults, settings, sharePath, shareURL, readURL, type Shape } from '../schema';
	import { translations } from '$lib/i18n';
	import Guide from '$lib/components/Guide.svelte';

	let shape = $state.raw<Shape>(defaults);
	const t = $derived(translations());
	const russian = $derived(t.lang === 'ru');
	const origin = 'https://superellipse.xxhax.com';
	const canonical = $derived(origin + (russian ? '/ru/' : '/'));
	const alternate = $derived(russian ? '/' : '/ru/');
	const language = $derived(russian ? 'English' : 'Русский');
	const target = $derived(russian ? 'en' : 'ru');
	const languageLink = $derived(shape === defaults ? alternate : sharePath(alternate, shape));

	$effect(() => {
		document.documentElement.lang = t.lang;
	});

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
		const shortcut = event.key.toLowerCase();
		if (['z', 'y', 'я', 'н'].includes(shortcut)) {
			event.preventDefault();
			navigate(event.shiftKey || shortcut === 'y' || shortcut === 'н');
		}
	}
	async function share() {
		link = shareURL(new URL(location.href), shape);
		try {
			await navigator.clipboard.writeText(link);
			notify(shape.image ? t.copiedWithoutImage : t.copiedLink);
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
			notify(t.sessionTheme);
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

<svelte:head>
	<title>{t.title}</title>
	<meta name="description" content={t.description} />
	<link rel="canonical" href={canonical} />
	<link rel="alternate" hreflang="en" href={origin + '/'} />
	<link rel="alternate" hreflang="ru" href={origin + '/ru/'} />
	<link rel="alternate" hreflang="x-default" href={origin + '/'} />
	<link rel="manifest" href={russian ? '/manifest.ru.json' : '/manifest.json'} />
	<meta property="og:title" content={t.title} />
	<meta property="og:description" content={t.description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:type" content="website" />
	<meta property="og:image" content={origin + '/icon-512x512.png'} />
</svelte:head>

<svelte:window onkeydown={key} />
<div class="editor">
	<header>
		<img src="/favicon.svg" width="34" height="34" alt="" />
		<h1>{t.brand}</h1>
		<button
			title={t.undo + ' (Ctrl / ⌘ Z)'}
			aria-label={t.undo}
			disabled={!past.length}
			onclick={() => navigate()}><Undo /></button
		>
		<button
			title={t.redo + ' (Ctrl / ⌘ Shift Z)'}
			aria-label={t.redo}
			disabled={!future.length}
			onclick={() => navigate(true)}><Redo /></button
		>
		<span class="divider"></span>
		<Guide power={shape.power} choose={(power) => change({ power })} />
		<!-- eslint-disable svelte/no-navigation-without-resolve -- Kit 2.21 predates resolve(), and both locale paths are root-relative. -->
		<a
			class="language"
			href={languageLink}
			lang={target}
			hreflang={target}
			title={language}
			aria-label={language}
			data-sveltekit-noscroll
		>
			<Globe />{target.toUpperCase()}
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
		<button title={t.theme} aria-label={t.dark} aria-pressed={dark} onclick={theme}>
			{#if dark}<Sun />{:else}<Moon />{/if}
		</button>
		<button class="share" title={t.shareTitle} aria-label={t.share} onclick={share}
			><Link /><span>{t.share}</span></button
		>
	</header>
	<main>
		<ShapePreview {shape} {animatePower} />
		<aside aria-label={t.controls}>
			<ShapeControls {shape} {change} {notify} />
			<ExportPanel {shape} {change} {notify} />
		</aside>
	</main>
	<div class="notice" role="status">{message}</div>
	<dialog bind:this={linkDialog} aria-label={t.shareSettings}>
		<h2>{t.shareSettings}</h2>
		<p>{t.shareHelp}</p>
		<input
			type="text"
			readonly
			value={link}
			aria-label={t.shareLink}
			class="field"
			onfocus={(e) => e.currentTarget.select()}
		/>
		<button class="primary wide" onclick={() => linkDialog.close()}>{t.done}</button>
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

	.language {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0 9px;
		gap: 6px;
		height: 32px;
		border-radius: 8px;
		font-size: 13px;
		font-weight: 560;
		text-decoration: none;
		color: var(--icon);
	}
	.language :global(svg) {
		width: 16px;
		height: 16px;
	}
	@media (hover: hover) {
		.language:hover {
			background: var(--hover);
		}
	}
	.share {
		margin-left: 10px;
		border: 1px solid var(--border);
		padding: 0 12px;
		height: 36px;
		font-weight: 580;
		box-shadow: 0 1px 2px #141c2809;
	}
	/* Reserve room for both languages so the switch stays under the pointer. */
	@media (min-width: 741px) {
		.language {
			width: 60px;
			justify-content: flex-start;
		}
		.share {
			width: 132px;
		}
		.share span {
			flex: 1;
		}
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
		header button,
		.language {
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
		header .divider,
		.language :global(svg),
		.share span {
			display: none;
		}
		.language {
			padding: 0;
		}
		.share {
			margin-left: 0;
			padding: 0;
		}
		.notice:not(:empty) {
			width: max-content;
			max-width: 90%;
		}
	}
	@media (min-width: 360px) and (max-width: 410px) {
		header img {
			display: none;
		}
		h1 {
			margin-left: 0;
		}
	}
	@media (max-width: 359px) {
		h1 {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		header img {
			margin-right: auto;
		}
	}
	@media (max-height: 780px) and (min-width: 741px) {
		header {
			height: 56px;
		}
	}
</style>
