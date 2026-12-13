<script lang="ts">
	import '../app.css';
	import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
	let { children } = $props();
</script>

<svelte:head>
	<link rel="preload" href={inter} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>
{@render children()}
