/// <reference types="@sveltejs/kit" />
/// <reference lib="webworker" />
import { build, files, prerendered, version } from '$service-worker';

const worker = self as unknown as ServiceWorkerGlobalScope;
const prefix = 'superellipse-' + worker.registration.scope + '-';
const cacheName = prefix + version;
// Only cache files needed by the editor. Leave the error document and crawler files to Pages.
const assets = [
	...build,
	...files.filter((path) => /\.(png|svg|json)$/.test(path)),
	...prerendered
];
worker.addEventListener('install', (event) => {
	event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(assets)));
});
worker.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys())
				if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
			await worker.clients.claim();
		})()
	);
});
worker.addEventListener('fetch', (event) => {
	const url = new URL(event.request.url);
	if (
		event.request.method !== 'GET' ||
		url.origin !== worker.location.origin ||
		!assets.includes(url.pathname)
	)
		return;
	event.respondWith(
		(async () => {
			const cache = await caches.open(cacheName);
			return (await cache.match(url.pathname)) ?? fetch(event.request);
		})()
	);
});
