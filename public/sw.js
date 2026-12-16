const CACHE_NAME = 'gpgraff-v1';
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/ambiance.mp3',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.url.startsWith('chrome-extension://') || request.url.startsWith('blob:')) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request).then((response) => {
        if (response.ok && request.url.startsWith(self.location.origin)) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      }).catch(() => cached);
      return cached || fetchPromise;
    })
  );
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  const data = event.data.json();
  const { title, body, icon, badge, data: payload, actions } = data;

  const options: NotificationOptions = {
    body: body || 'Nouvelle notification GPGraff',
    icon: icon || '/icons/icon-192.png',
    badge: badge || '/icons/badge-72.png',
    data: payload || {},
    actions: actions || [],
    tag: payload?.type || 'gpgraff-notification',
    renotify: true,
    requireInteraction: true,
    vibrate: [100, 50, 100],
  };

  event.waitUntil(self.registration.showNotification(title || 'GPGraff', options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const { data } = event.notification;
  let targetUrl = '/';

  if (data?.memory_id) targetUrl = `/?memory=${data.memory_id}`;
  else if (data?.type === 'friend_request' || data?.type === 'friend_accepted') targetUrl = '/social';

  if (event.action === 'open' || !event.action) {
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            return client.focus().then(() => client.navigate(targetUrl));
          }
        }
        return clients.openWindow(targetUrl);
      })
    );
  } else if (event.action === 'dismiss') {
    // Just close
  }
});

self.addEventListener('notificationclose', (event) => {
  // Analytics could go here
});

let vapidPublicKey = null;

async function getVapidKey() {
  if (vapidPublicKey) return vapidPublicKey;
  try {
    const res = await fetch('/api/push/vapid-key');
    if (res.ok) {
      const data = await res.json();
      vapidPublicKey = data.key;
    }
  } catch {}
  return vapidPublicKey;
}

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SUBSCRIBE_PUSH') {
    event.waitUntil(subscribeUser(event.data.token));
  } else if (event.data?.type === 'UNSUBSCRIBE_PUSH') {
    event.waitUntil(unsubscribeUser());
  }
});

async function subscribeUser(token: string) {
  const key = await getVapidKey();
  if (!key) return;

  try {
    const registration = await self.registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key),
    });

    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(registration.toJSON()),
    });
  } catch (e) {
    console.error('Push subscription failed:', e);
  }
}

async function unsubscribeUser() {
  try {
    const subscription = await self.registration.pushManager.getSubscription();
    if (subscription) await subscription.unsubscribe();
  } catch (e) {
    console.error('Push unsubscription failed:', e);
  }
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}