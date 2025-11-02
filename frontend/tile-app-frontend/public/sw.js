// Enhanced service worker for offline-first PWA
const CACHE_NAME = 'tiles-app-v2';
const API_CACHE_NAME = 'tiles-api-cache-v1';
const IMAGE_CACHE_NAME = 'tiles-images-cache-v1';

// Critical resources to cache immediately
const CRITICAL_RESOURCES = [
  '/',
  '/manifest.json',
  '/icon-180.svg',
  '/icon-192.svg',
  '/icon-512.svg'
];

// API endpoints to cache
const API_ENDPOINTS = [
  '/api/tiles',
  '/api/categories', 
  '/api/settings'
];

// Install event - cache critical resources
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  
  event.waitUntil(
    Promise.all([
      // Cache critical resources
      caches.open(CACHE_NAME).then((cache) => {
        console.log('Caching critical resources');
        return cache.addAll(CRITICAL_RESOURCES);
      }),
      
      // Initialize other caches
      caches.open(API_CACHE_NAME),
      caches.open(IMAGE_CACHE_NAME)
    ]).catch((error) => {
      console.error('Cache install failed:', error);
    })
  );
  
  // Force activation of new service worker
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  
  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME && 
                cacheName !== API_CACHE_NAME && 
                cacheName !== IMAGE_CACHE_NAME) {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      }),
      
      // Take control of all clients immediately
      self.clients.claim()
    ])
  );
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests and chrome-extension URLs
  if (request.method !== 'GET' || url.protocol === 'chrome-extension:') {
    return;
  }
  
  // Handle different types of requests with different strategies
  if (isAPIRequest(url)) {
    event.respondWith(handleAPIRequest(request));
  } else if (isImageRequest(url)) {
    event.respondWith(handleImageRequest(request));
  } else if (isStaticAsset(url)) {
    event.respondWith(handleStaticAsset(request));
  } else {
    event.respondWith(handleNavigationRequest(request));
  }
});

// Check if request is to our API
function isAPIRequest(url) {
  return url.pathname.startsWith('/api/');
}

// Check if request is for an image
function isImageRequest(url) {
  return /\.(jpg|jpeg|png|gif|webp|svg|ico)$/i.test(url.pathname) ||
         url.pathname.startsWith('/uploads/images/');
}

// Check if request is for a static asset
function isStaticAsset(url) {
  return /\.(js|css|woff|woff2|ttf|eot)$/i.test(url.pathname) ||
         url.pathname.startsWith('/assets/') ||
         url.pathname.startsWith('/static/');
}

// Handle API requests - Network First with cache fallback
async function handleAPIRequest(request) {
  const cache = await caches.open(API_CACHE_NAME);
  
  try {
    // Try network first
    const response = await fetch(request);
    
    if (response.ok) {
      // Cache successful responses for offline use
      cache.put(request, response.clone());
      
      // Add timestamp for cache invalidation
      const responseWithTimestamp = new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: {
          ...response.headers,
          'sw-cached-at': new Date().toISOString()
        }
      });
      
      return responseWithTimestamp;
    }
    
    // If response not ok, try cache
    return await cache.match(request) || response;
    
  } catch (error) {
    console.log('Network failed for API request, trying cache:', request.url);
    
    // Network failed, try cache
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Return a meaningful offline response for API calls
    return new Response(JSON.stringify({ 
      error: 'Offline',
      message: 'This data is not available offline',
      offline: true 
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// Handle image requests - Cache First with network fallback
async function handleImageRequest(request) {
  const cache = await caches.open(IMAGE_CACHE_NAME);
  
  try {
    // Try cache first
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Fetch from network
    const response = await fetch(request);
    
    if (response.ok) {
      // Cache successful responses
      cache.put(request, response.clone());
    }
    
    return response;
    
  } catch (error) {
    console.log('Failed to fetch image:', request.url);
    
    // Return a fallback image or placeholder
    return new Response('', { 
      status: 404,
      statusText: 'Image not available offline' 
    });
  }
}

// Handle static assets - Cache First with network fallback
async function handleStaticAsset(request) {
  const cache = await caches.open(CACHE_NAME);
  
  try {
    // Try cache first
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Fetch from network and cache
    const response = await fetch(request);
    
    if (response.ok) {
      cache.put(request, response.clone());
    }
    
    return response;
    
  } catch (error) {
    // Try cache one more time
    return await cache.match(request) || new Response('', { 
      status: 404,
      statusText: 'Asset not available offline' 
    });
  }
}

// Handle navigation requests - App Shell pattern
async function handleNavigationRequest(request) {
  const cache = await caches.open(CACHE_NAME);
  
  try {
    // Try network first for navigation
    const response = await fetch(request);
    
    if (response.ok) {
      return response;
    }
    
    // Fall back to cached index.html
    return await cache.match('/') || new Response('App not available offline', {
      status: 503,
      headers: { 'Content-Type': 'text/html' }
    });
    
  } catch (error) {
    // Network failed, serve cached app shell
    return await cache.match('/') || new Response('App not available offline', {
      status: 503,
      headers: { 'Content-Type': 'text/html' }
    });
  }
}

// Background sync for when connection is restored
self.addEventListener('sync', (event) => {
  console.log('Background sync triggered:', event.tag);
  
  if (event.tag === 'offline-sync') {
    event.waitUntil(performBackgroundSync());
  }
});

async function performBackgroundSync() {
  try {
    // Notify the main app that sync is available
    const clients = await self.clients.matchAll();
    clients.forEach(client => {
      client.postMessage({
        type: 'BACKGROUND_SYNC_AVAILABLE'
      });
    });
  } catch (error) {
    console.error('Background sync failed:', error);
  }
}

// Handle messages from the main app
self.addEventListener('message', (event) => {
  const { type, payload } = event.data;
  
  switch (type) {
    case 'CACHE_API_RESPONSE':
      cacheAPIResponse(payload.request, payload.response);
      break;
      
    case 'CLEAR_CACHE':
      clearAllCaches();
      break;
      
    case 'GET_CACHE_USAGE':
      getCacheUsage().then(usage => {
        event.ports[0].postMessage(usage);
      });
      break;
  }
});

async function cacheAPIResponse(requestData, responseData) {
  try {
    const cache = await caches.open(API_CACHE_NAME);
    const request = new Request(requestData.url, requestData);
    const response = new Response(JSON.stringify(responseData), {
      headers: { 'Content-Type': 'application/json' }
    });
    
    await cache.put(request, response);
  } catch (error) {
    console.error('Failed to cache API response:', error);
  }
}

async function clearAllCaches() {
  try {
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames.map(cacheName => caches.delete(cacheName))
    );
    console.log('All caches cleared');
  } catch (error) {
    console.error('Failed to clear caches:', error);
  }
}

async function getCacheUsage() {
  try {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      return await navigator.storage.estimate();
    }
    return { usage: 0, quota: 0 };
  } catch (error) {
    console.error('Failed to get cache usage:', error);
    return { usage: 0, quota: 0 };
  }
}