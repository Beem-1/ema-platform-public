// Service Worker for EMA Survey Studio PWA - handles push notifications
self.addEventListener('push', function (event) {
  let data = { title: 'New Survey Available', body: 'You have a new survey to complete.' };

  try {
    if (event.data) {
      data = event.data.json();
    }
  } catch {
    // Use defaults if parsing fails
  }

  const options = {
    body: data.body || 'Tap to open your surveys.',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [100, 50, 100],
    data: {
      url: self.registration.scope,
      surveyId: data.surveyId || null,
      scheduleId: data.scheduleId || null,
    },
    actions: [{ action: 'open', title: 'Open Surveys' }],
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title || 'EMA Survey Studio', options),
      self.clients.matchAll({ type: 'window' }).then((clientList) => {
        for (const client of clientList) {
          client.postMessage({ type: 'PUSH_RECEIVED' });
        }
      }),
    ])
  );
});

// Same names as utils/pendingTarget.ts.
function rememberTarget(url) {
  return caches
    .open('ema-nav')
    .then((cache) => cache.put('/__pending-nav', new Response(JSON.stringify({ url, at: Date.now() }))))
    .catch(() => {});
}

self.addEventListener('notificationclick', function (event) {
  event.notification.close();

  const surveyId = event.notification.data?.surveyId;
  const scheduleId = event.notification.data?.scheduleId;

  // Only ids that look like ids reach the URL.
  const isId = (v) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

  let path = '';
  if (isId(surveyId) && isId(scheduleId)) {
    path = `survey/${surveyId}?scheduleId=${scheduleId}`;
  } else if (isId(surveyId)) {
    path = `survey/${surveyId}`;
  }
  const targetUrl = self.registration.scope + path;
  const relativeUrl = `/${path}`;

  event.waitUntil(
    (path ? rememberTarget(relativeUrl) : Promise.resolve())
      .then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
      .then(function (clientList) {
        // Focus an existing window and tell the router where to go
        for (const client of clientList) {
          if (client.url.includes(self.registration.scope) && 'focus' in client) {
            client.postMessage({ type: 'EXPO_ROUTER_PUSH', url: relativeUrl });
            return client.focus().catch(() => self.clients.openWindow(targetUrl));
          }
        }
        // Otherwise open new window
        return self.clients.openWindow(targetUrl);
      })
  );
});

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});
