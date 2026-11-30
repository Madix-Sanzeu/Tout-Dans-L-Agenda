/* =====================================================================
   pages/sw.js — FAIT DISPARAÎTRE L'ANCIENNE VERSION WEB
   ---------------------------------------------------------------------
   L'ancienne version web avait installé un "service worker" (un petit
   script gardé par le navigateur) qui conservait une copie de l'appli.
   Quand un navigateur revient sur le site, il télécharge ce fichier à la
   place de l'ancien : celui-ci efface la copie gardée, se désinstalle et
   recharge la page, qui affiche alors l'explication (pages/index.html).
   Il ne touche PAS aux tâches enregistrées dans le navigateur.
   À supprimer dans quelques mois, quand plus personne n'aura l'ancienne version.
   ===================================================================== */

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const noms = await caches.keys();
    await Promise.all(noms.map(n => caches.delete(n)));
    await self.registration.unregister();
    const fenetres = await self.clients.matchAll({ type: 'window' });
    fenetres.forEach(f => f.navigate(f.url));
  })());
});
