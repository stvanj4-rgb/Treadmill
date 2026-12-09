const CACHE_NAME = 'treadly-pwa-v36';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './treadly-hq.css',
  './treadly-hq.js',
  './treadly-experience.css',
  './treadly-experience.js',
  './treadly-redesign.css',
  './treadly-redesign.js',
  './treadly-navigation.css',
  './treadly-navigation.js',
  './treadly-visual.css',
  './treadly-visual.js',
  './treadly-world.svg',
  './treadly-next.css',
  './treadly-next.js',
  './treadly-arsenal.js',
  './treadly-arsenal.css',
  './treadly-coachlab.js',
  './treadly-coachlab.css',
  './treadly-elevation-recovery.js',
  './treadly-elevation-recovery.css',
  './treadly-season.js',
  './treadly-season.css',
  './treadly-journal.js',
  './treadly-journal.css',
  './treadly-hr-lab.js',
  './treadly-hr-lab.css',
  './treadly-weekly-planner.js',
  './treadly-weekly-planner.css',
  './treadly-maintenance.js',
  './treadly-maintenance.css',
  './treadly-readiness.js',
  './treadly-readiness.css',
  './treadly-calibration.js',
  './treadly-calibration.css',
  './treadly-labs-navigation.js',
  './treadly-labs-navigation.css',
  './treadly-challenge-studio.js',
  './treadly-challenge-studio.css',
  './treadly-interval-timer.js',
  './treadly-interval-timer.css',
  './treadly-segment-analyzer.js',
  './treadly-segment-analyzer.css',
  './treadly-data-quality.js',
  './treadly-data-quality.css',
  './treadly-benchmark-lab.js',
  './treadly-benchmark-lab.css',
  './treadly-full-backup.js',
  './treadly-full-backup.css',
  './treadly-mobile-settings.js',
  './treadly-mobile-settings.css',
  './treadly-load-lab.js',
  './treadly-load-lab.css',
  './treadly-ftms-diagnostics.js',
  './treadly-ftms-diagnostics.css',
  './treadly-pace-zones.js',
  './treadly-pace-zones.css',
  './treadly-stability-monitor.js',
  './treadly-stability-monitor.css',
  './treadly-run-replay.js',
  './treadly-run-replay.css',
  
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isSameOrigin = url.origin === self.location.origin;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match('./index.html').then((cached) => cached || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          if (!response || response.status !== 200 || !isSameOrigin) {
            return response;
          }
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          return response;
        })
        .catch(() => {
          if (event.request.destination === 'document') {
            return caches.match('./index.html');
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
    })
  );
});
