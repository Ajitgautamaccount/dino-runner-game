const CACHE = 'dino-runner-v7';
const ASSETS = [
  '/dino-runner-game/',
  '/dino-runner-game/index.html',
  '/dino-runner-game/mobile.html',
  '/dino-runner-game/manifest.json',
  '/dino-runner-game/manifest-mobile.json',
  '/dino-runner-game/icon-192.svg',
  '/dino-runner-game/icon-512.svg',
  '/dino-runner-game/icon-maskable-192.svg',
  '/dino-runner-game/icon-maskable-512.svg',
  '/dino-runner-game/realistic.js',
  '/dino-runner-game/sound.js',
  '/dino-runner-game/assets/puppy.webp',
  '/dino-runner-game/assets/piglet.webp',
  '/dino-runner-game/assets/runner.webp',
  '/dino-runner-game/assets/hero.webp',
  '/dino-runner-game/assets/two.webp',
  '/dino-runner-game/assets/twentyone.webp',
  '/dino-runner-game/assets/wheels-0.webp',
  '/dino-runner-game/assets/wheels-1.webp',
  '/dino-runner-game/assets/wheels-2.webp',
  '/dino-runner-game/assets/wheels-3.webp',
  '/dino-runner-game/assets/wheels-4.webp',
  '/dino-runner-game/assets/wheels-5.webp',
  '/dino-runner-game/assets/wheels-6.webp',
  '/dino-runner-game/assets/wheels-7.webp',
  '/dino-runner-game/assets/birds.webp',
  '/dino-runner-game/assets/cars.webp',
  '/dino-runner-game/assets/far-autumn.webp',
  '/dino-runner-game/assets/far-desert.webp',
  '/dino-runner-game/assets/far-meadow.webp',
  '/dino-runner-game/assets/far-ocean.webp',
  '/dino-runner-game/assets/far-snow.webp',
  '/dino-runner-game/assets/far-sunset.webp',
  '/dino-runner-game/assets/hills-autumn.webp',
  '/dino-runner-game/assets/hills-desert.webp',
  '/dino-runner-game/assets/hills-meadow.webp',
  '/dino-runner-game/assets/hills-ocean.webp',
  '/dino-runner-game/assets/hills-snow.webp',
  '/dino-runner-game/assets/hills-sunset.webp',
  '/dino-runner-game/assets/road-autumn.webp',
  '/dino-runner-game/assets/road-desert.webp',
  '/dino-runner-game/assets/road-meadow.webp',
  '/dino-runner-game/assets/road-ocean.webp',
  '/dino-runner-game/assets/road-snow.webp',
  '/dino-runner-game/assets/road-sunset.webp',
  '/dino-runner-game/assets/sky-autumn.webp',
  '/dino-runner-game/assets/sky-desert.webp',
  '/dino-runner-game/assets/sky-meadow.webp',
  '/dino-runner-game/assets/sky-night.webp',
  '/dino-runner-game/assets/sky-ocean.webp',
  '/dino-runner-game/assets/sky-snow.webp',
  '/dino-runner-game/assets/sky-sunset.webp',
  '/dino-runner-game/assets/snake.webp',
  '/dino-runner-game/assets/trees-autumn.webp',
  '/dino-runner-game/assets/trees-desert.webp',
  '/dino-runner-game/assets/trees-meadow.webp',
  '/dino-runner-game/assets/trees-ocean.webp',
  '/dino-runner-game/assets/trees-snow.webp',
  '/dino-runner-game/assets/trees-sunset.webp',
  '/dino-runner-game/assets/trex.webp'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        if (!res || res.status !== 200) return res;
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
        return res;
      }).catch(() => caches.match('/dino-runner-game/index.html'));
    })
  );
});
