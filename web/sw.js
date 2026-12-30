const CACHE = 'point-bloom-v4';
const PINNED = /^https:\/\/cdn\.jsdelivr\.net\/npm\/(three|@fontsource[^/]*\/[^/]+)@/;
const isPinned = (u) => PINNED.test(u.href);
const isOwn = (u) => u.origin === location.origin && !u.pathname.startsWith('/vendor/mediapipe/');
const keep = async (r, res) => {
	if (res.ok && res.type !== 'opaque') {
		try {
			await (await caches.open(CACHE)).put(r, res.clone());
		} catch (_) {}
	}
	return res;
};

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
	e.waitUntil(
		(async () => {
			for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
			await self.clients.claim();
		})()
	);
});

self.addEventListener('message', (e) => {
	if (!e.data || e.data.type !== 'warm' || !Array.isArray(e.data.urls)) return;
	e.waitUntil(
		Promise.allSettled(
			e.data.urls.map(async (href) => {
				const u = new URL(href);
				if (!(isOwn(u) || isPinned(u)) || (await caches.match(href))) return;
				await keep(href, await fetch(href));
			})
		)
	);
});

self.addEventListener('fetch', (e) => {
	const r = e.request;
	if (r.method !== 'GET' || r.headers.has('range')) return;
	const u = new URL(r.url);
	if (isPinned(u)) {
		e.respondWith((async () => (await caches.match(r.url)) || keep(r, await fetch(r)))());
		return;
	}
	if (!isOwn(u)) return;
	e.respondWith(
		(async () => {
			try {
				return await keep(r, await fetch(r));
			} catch (err) {
				const hit = await caches.match(r);
				if (hit) return hit;
				if (r.mode === 'navigate') {
					const idx = (await caches.match('./')) || (await caches.match('/'));
					if (idx) return idx;
				}
				throw err;
			}
		})()
	);
});
