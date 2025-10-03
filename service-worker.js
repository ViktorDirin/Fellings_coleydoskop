// Service Worker for Interactive Image App PWA
const CACHE_NAME = 'interactive-image-app-v1';
const OFFLINE_URL = '/';

// Resources to cache for offline functionality
const CACHE_RESOURCES = [
    '/',
    '/index.html',
    '/style.css',
    '/script.js',
    '/manifest.json',
    '/img/FC-x-1.png',
    '/img/FC-x-2.png',
    '/img/FC-o-1.png',
    '/img/FC-o-2.png'
];

// Network-first strategy URLs (for dynamic content)
const NETWORK_FIRST_URLS = [
    // Add any API endpoints here if needed
];

// Cache-first strategy URLs (for static assets)
const CACHE_FIRST_URLS = [
    '/style.css',
    '/script.js',
    '/img/',
    '/audio/'
];

// Install event - cache resources
self.addEventListener('install', (event) => {
    console.log('Service Worker: Installing...');

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('Service Worker: Caching app shell');
                return cache.addAll(CACHE_RESOURCES);
            })
            .then(() => {
                console.log('Service Worker: Installation complete');
                // Force activation of new service worker
                return self.skipWaiting();
            })
            .catch((error) => {
                console.error('Service Worker: Installation failed', error);
            })
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
    console.log('Service Worker: Activating...');

    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames.map((cacheName) => {
                        if (cacheName !== CACHE_NAME) {
                            console.log('Service Worker: Deleting old cache', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => {
                console.log('Service Worker: Activation complete');
                // Ensure service worker takes control immediately
                return self.clients.claim();
            })
    );
});

// Fetch event - handle requests with different strategies
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Skip non-GET requests
    if (event.request.method !== 'GET') {
        return;
    }

    // Skip chrome-extension and other non-http(s) requests
    if (!url.protocol.startsWith('http')) {
        return;
    }

    // Handle different types of requests with appropriate strategies
    if (shouldUseNetworkFirst(event.request.url)) {
        event.respondWith(networkFirstStrategy(event.request));
    } else if (shouldUseCacheFirst(event.request.url)) {
        event.respondWith(cacheFirstStrategy(event.request));
    } else {
        event.respondWith(staleWhileRevalidateStrategy(event.request));
    }
});

// Network-first strategy (for dynamic content)
function shouldUseNetworkFirst(url) {
    return NETWORK_FIRST_URLS.some(pattern => url.includes(pattern));
}

async function networkFirstStrategy(request) {
    try {
        // Try network first
        const networkResponse = await fetch(request);

        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }

        return networkResponse;
    } catch (error) {
        console.log('Service Worker: Network failed, trying cache', error);

        // Fallback to cache
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }

        // If no cache, return offline page for navigation requests
        if (request.mode === 'navigate') {
            return caches.match(OFFLINE_URL);
        }

        throw error;
    }
}

// Cache-first strategy (for static assets)
function shouldUseCacheFirst(url) {
    return CACHE_FIRST_URLS.some(pattern => url.includes(pattern));
}

async function cacheFirstStrategy(request) {
    try {
        // Try cache first
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }

        // If not in cache, fetch from network
        const networkResponse = await fetch(request);

        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }

        return networkResponse;
    } catch (error) {
        console.error('Service Worker: Both cache and network failed', error);
        throw error;
    }
}

// Stale-while-revalidate strategy (default for most requests)
async function staleWhileRevalidateStrategy(request) {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);

    // Start network request (don't await it)
    const networkResponsePromise = fetch(request)
        .then((networkResponse) => {
            if (networkResponse.ok) {
                cache.put(request, networkResponse.clone());
            }
            return networkResponse;
        })
        .catch((error) => {
            console.log('Service Worker: Network update failed', error);
        });

    // Return cached version immediately if available, otherwise wait for network
    return cachedResponse || networkResponsePromise;
}

// Background sync for offline actions (if needed)
self.addEventListener('sync', (event) => {
    if (event.tag === 'background-sync') {
        console.log('Service Worker: Background sync triggered');
        // Handle background sync operations here
    }
});

// Push notifications (if needed)
self.addEventListener('push', (event) => {
    if (event.data) {
        const data = event.data.json();

        const options = {
            body: data.body || 'Уведомление от интерактивного приложения',
            icon: '/img/icon-192x192.png',
            badge: '/img/icon-72x72.png',
            vibrate: [200, 100, 200],
            data: data,
            actions: [
                {
                    action: 'open',
                    title: 'Открыть приложение',
                    icon: '/img/icon-96x96.png'
                },
                {
                    action: 'close',
                    title: 'Закрыть'
                }
            ]
        };

        event.waitUntil(
            self.registration.showNotification(data.title || 'Интерактивное приложение', options)
        );
    }
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    if (event.action === 'open') {
        event.waitUntil(
            clients.openWindow('/')
        );
    }
});

// Error handling
self.addEventListener('error', (event) => {
    console.error('Service Worker: Global error', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
    console.error('Service Worker: Unhandled promise rejection', event.reason);
});

// Utility function to check if we're online
function isOnline() {
    return navigator.onLine;
}

// Periodic background sync (for future enhancements)
self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'content-sync') {
        console.log('Service Worker: Periodic sync triggered');
        // Handle periodic background sync here
    }
});