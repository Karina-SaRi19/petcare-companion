// Service Worker para PetCare Companion
const CACHE_NAME = 'petcare-v3';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/offline.html',
  '/icons/icon-192x192.png',
  '/icons/badge-72x72.png'
];

// Instalación del Service Worker
self.addEventListener('install', event => {
  console.log('Service Worker instalándose');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Cache abierto');
        return cache.addAll(urlsToCache);
      })
      .catch(error => {
        console.error('Error en la instalación del SW:', error);
      })
  );
  self.skipWaiting();
});

// Activación del Service Worker
self.addEventListener('activate', event => {
  console.log('Service Worker activándose');
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            console.log('Eliminando cache antiguo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('Service Worker ahora controla todas las páginas');
      return self.clients.claim();
    })
  );
});

// Estrategia de caché: stale-while-revalidate
self.addEventListener('fetch', event => {
  // No interceptar solicitudes a Firebase
  if (event.request.url.includes('firestore.googleapis.com') || 
      event.request.url.includes('firebase')) {
    return;
  }
  
  event.respondWith(
    caches.match(event.request)
      .then(cachedResponse => {
        // Devolver de caché mientras se actualiza en segundo plano
        const fetchPromise = fetch(event.request)
          .then(networkResponse => {
            // Actualizar caché solo para solicitudes exitosas
            if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME)
                .then(cache => {
                  cache.put(event.request, responseToCache);
                });
            }
            return networkResponse;
          })
          .catch(() => {
            console.log('Fetch falló, devolviendo respuesta de caché');
          });
          
        return cachedResponse || fetchPromise;
      })
      .catch(() => {
        // Si falla todo, mostrar página offline para navegación
        if (event.request.mode === 'navigate') {
          return caches.match('/offline.html');
        }
        return new Response('No hay conexión disponible');
      })
  );
});

// Manejo de notificaciones push
self.addEventListener('push', event => {
  console.log('Push recibido:', event);
  
  let notificationData = {
    title: 'PetCare Companion',
    body: 'Tienes una notificación',
    icon: '/icons/icon-192x192.png'
  };
  
  try {
    if (event.data) {
      notificationData = event.data.json();
    }
  } catch (e) {
    console.error('Error al procesar datos de push:', e);
    if (event.data) {
      notificationData.body = event.data.text();
    }
  }
  
  const options = {
    body: notificationData.body,
    icon: notificationData.icon || '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    vibrate: [100, 50, 100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      url: self.registration.scope
    },
    actions: [
      { action: 'explore', title: 'Ver' },
      { action: 'close', title: 'Cerrar' }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification(notificationData.title, options)
  );
});

// Manejo de clics en notificaciones
self.addEventListener('notificationclick', event => {
  console.log('Notificación clickeada:', event);
  
  event.notification.close();
  
  if (event.action === 'explore') {
    // Abrir la aplicación
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

// Escuchar mensajes desde la aplicación
self.addEventListener('message', event => {
  console.log('Mensaje recibido en SW:', event.data);
  
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const notificationData = event.data.payload;
    
    self.registration.showNotification(notificationData.title, {
      body: notificationData.body,
      icon: notificationData.icon || '/icons/icon-192x192.png',
      badge: '/icons/badge-72x72.png',
      vibrate: notificationData.vibrate || [100, 50, 100],
      data: {
        dateOfArrival: Date.now(),
        url: self.registration.scope
      },
      actions: [
        { action: 'explore', title: 'Ver' },
        { action: 'close', title: 'Cerrar' }
      ]
    });
  }
});

console.log('Service Worker cargado correctamente');
