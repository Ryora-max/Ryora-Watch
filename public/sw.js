const CACHE = 'ryora-v119';
const SHELL = ['/', '/index.html', '/style.css', '/app.js', '/manifest.json', '/landing.html', '/landing.css', '/landing.js', '/vendor/scrollcraft/scrollcraft.css', '/vendor/scrollcraft/scrollcraft.js', '/icon.svg','/icon-192.png','/icon-512.png', '/vendor/gsap.min.js', '/vendor/leaflet/leaflet.js', '/vendor/leaflet/leaflet.css', '/vendor/fonts/fonts.css', '/logo-badge.png', '/logo-mascot.png', '/m-cewe-wave.png','/m-cewe-love.png','/m-cewe-phone.png','/m-cewe-cal.png','/m-cowo-wave.png','/m-cowo-love.png','/m-cowo-phone.png','/m-cowo-cal.png','/couple-wave.png','/couple-love.png','/couple-phone.png','/couple-cal.png','/robot.png','/doodle-heart.png','/mascot-cewe.png','/mascot-cowo.png','/pixel/xoxo-x.png','/pixel/xoxo-o.png','/pixel/game-angel.png','/pixel/game-devil.png','/pixel/game-snake.png','/pixel/pet-0.png','/pixel/pet-1.png','/pixel/pet-2.png','/pixel/pet-3.png','/pixel/suit-rock.png','/pixel/suit-paper.png','/pixel/suit-scissors.png','/pixel/mem-heart.png','/pixel/mem-strawberry.png','/pixel/mem-cat.png','/pixel/mem-ribbon.png','/pixel/mem-rainbow.png','/pixel/mem-donut.png','/pixel/mem-star.png','/pixel/mem-back.png','/pixel/doodle-tile.png','/pixel/prop-sun.png','/pixel/prop-cloud.png','/pixel/prop-drop.png','/pixel/prop-star.png','/pixel/prop-moon.png','/pixel/prop-fence.png','/pixel/prop-mushroom.png','/pixel/prop-tulip.png','/pixel/prop-flower.png','/pixel/prop-heart.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim().then(() => caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))))));
// Network-first untuk shell app (JS/CSS/HTML) — update selalu keambil; cache cuma fallback offline
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.pathname.includes('/api/') || u.pathname.includes('socket.io')) return;
  if (e.request.mode === 'navigate' || /\.(js|css|html|json|svg)$/.test(u.pathname)) {
    e.respondWith(
      fetch(e.request).then(r => {
        const cp = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, cp));
        return r;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  // aset lain (gambar/font) — cache-first
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});

// --- Web Push: notif masuk walau app ketutup ---
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || '💓 LYNX LIFE', {
    body: d.body || 'Ada kabar dari pasanganmu',
    icon: '/icon.svg','/icon-192.png','/icon-512.png', badge: '/icon.svg','/icon-192.png','/icon-512.png',
    tag: d.tag || 'ryora', renotify: true,
    vibrate: [200, 100, 200],
    actions: d.act === 'missback' ? [{ action: 'missback', title: '💓 Kangen balik' }] : [],
    data: { url: d.act === 'missback' ? '/?missback=1' : '/' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.action === 'missback' ? '/?missback=1' : (e.notification.data?.url || '/');
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs =>
    cs.length ? (cs[0].navigate ? cs[0].navigate(url).then(c => c.focus()) : cs[0].focus()) : clients.openWindow(url)));
});
