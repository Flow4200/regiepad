/* Sonopad : ouvrir l'application sans réseau.
   Le réseau passe toujours en premier (on a donc toujours la dernière version) ;
   la copie gardée ne sert que quand il ne répond pas. Rien de Supabase (comptes, sons) n'est gardé ici. */
const CACHE = 'sonopad-v1';
const SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
const BASE = ['./regiepad.html', './manifest.json', './manifest.en.json', './manifest.es.json', './manifest-pc.json', './manifest-pc.en.json', './manifest-pc.es.json', './langues.js', './mp3-enreg.js', './lame.min.js', './icone_sonopad-180.png', './icone_sonopad-192.png', SDK];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(BASE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
    e.waitUntil(caches.keys()
        .then(k => Promise.all(k.filter(n => n.startsWith('sonopad-') && n !== CACHE).map(n => caches.delete(n))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
    const r = e.request;
    if (r.method !== 'GET' || r.headers.has('range')) return;
    if (r.url !== SDK && !r.url.startsWith(self.registration.scope)) return;
    const cle = r.url.split(/[?#]/)[0]; // jamais d'adresse avec un code de connexion dans la copie
    e.respondWith(fetch(r).then(rep => {
        if (rep.ok) { const copie = rep.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(cle, copie))); }
        return rep;
    }).catch(async () => (await caches.match(cle)) || (r.mode === 'navigate' && await caches.match('./regiepad.html')) || Response.error()));
});
