/* =====================================================================
   natif.js — QUAND TDA TOURNE COMME UNE VRAIE APPLI ANDROID
   ---------------------------------------------------------------------
   La même appli (HTML, CSS, JS) existe sous deux formes :
   1. dans le NAVIGATEUR (site web, PWA) : rien ne change, ce fichier ne
      fait rien ;
   2. dans une APPLI ANDROID installée depuis le fichier APK. Elle est
      fabriquée avec "Capacitor" (voir capacitor.config.json et
      DEPLOIEMENT.md), qui emballe nos fichiers web dans une vraie appli.

   Dans l'appli Android, les rappels n'utilisent plus Internet ni le
   serveur : on demande directement à ANDROID de déclencher chaque rappel
   à l'heure prévue, comme une alarme ("notifications locales").
   → Ça marche appli fermée, sans réseau, et sans dépendre de Chrome.

   Capacitor met ses outils à disposition dans window.Capacitor.Plugins :
   - LocalNotifications : programmer / annuler des notifications
   - Filesystem + Share : écrire un fichier et ouvrir le menu "Partager"
     (pour le bouton "Sauvegarder")

   Et deux petits outils "maison", écrits en Java dans
   android-ressources/java/ (voir GUIDE.md) :
   - WidgetTDA : met à jour le widget d'écran d'accueil ;
   - VerrouTDA : demande l'empreinte (verrouillage de l'appli).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.natif = (function () {

  const CANAL = 'rappels';          // le "canal" Android de nos notifications
  const MAX_ANDROID = 400;          // Android limite le nombre d'alarmes par appli : on reste en dessous
  const ID_TEST = 1;                // numéro réservé à la notification de test
  let minuteur = null;

  // Sommes-nous dans l'appli Android (et pas dans un navigateur) ?
  function estNatif() {
    return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  }

  const plugins = () => window.Capacitor.Plugins;
  const LN = () => plugins().LocalNotifications;

  // Nos outils "maison" (Java) : on les "déclare" une seule fois à Capacitor.
  // Dans l'APK, la fonction `registerPlugin` n'existe pas (elle vient d'un
  // paquet JavaScript qu'on n'utilise pas). Deux autres chemins marchent :
  //  1) Capacitor.Plugins.NomDeLOutil, rempli par Android au démarrage ;
  //  2) sinon, Capacitor.nativePromise(outil, méthode, options) : l'appel
  //     direct au "pont" entre le JavaScript et Android.
  function maison(nom) {
    const C = window.Capacitor;
    if (C.Plugins && C.Plugins[nom]) return C.Plugins[nom];
    if (typeof C.nativePromise === 'function') {
      // Un "faux objet" : maison('X').methode(options) devient nativePromise('X', 'methode', options)
      return new Proxy({}, { get: (_, methode) => (options) => C.nativePromise(nom, methode, options || {}) });
    }
    if (typeof C.registerPlugin === 'function') return C.registerPlugin(nom);
    throw new Error('outil Android « ' + nom + ' » introuvable');
  }

  // 60 → "1 h", 15 → "15 min" (pour les rappels "avant l'heure")
  function delaiLisible(minutes) {
    return minutes % 60 === 0 ? (minutes / 60) + ' h' : minutes + ' min';
  }

  // Android veut des numéros entiers pour identifier les notifications.
  // On transforme l'identifiant texte ("lq3k9x-a8f2c~2") en nombre (toujours le même).
  function numero(texte) {
    let h = 0;
    for (let i = 0; i < texte.length; i++) h = (h * 31 + texte.charCodeAt(i)) | 0;
    return Math.abs(h) % 2000000000 + 2;   // jamais 1 (réservé au test)
  }

  // Les notifications sont-elles autorisées par Android ? ('granted' = oui)
  async function permission() {
    const r = await LN().checkPermissions();
    return r.display;
  }

  // Le canal de notification : son, vibration, importance haute (s'affiche en haut de l'écran).
  async function preparerCanal() {
    try {
      await LN().createChannel({
        id: CANAL, name: 'Rappels', description: 'Les rappels de tes tâches',
        importance: 5, visibility: 1, vibration: true
      });
    } catch (e) { /* Android trop ancien : le canal par défaut suffit */ }
  }

  // Les rappels "à la minute près" sont-ils autorisés ? (Android 12 et plus)
  // Sinon Android peut les décaler de quelques minutes pour économiser la batterie.
  async function alarmesExactes() {
    try {
      const r = await LN().checkExactNotificationSetting();
      return r.exact_alarm === 'granted';
    } catch (e) { return true; }   // fonction absente = pas de restriction
  }

  async function ouvrirReglageAlarmesExactes() {
    try { await LN().changeExactNotificationSetting(); } catch (e) { /* rien à faire */ }
  }

  // PROGRAMMER : on efface tous les rappels programmés, puis on reprogramme
  // la liste à jour (la même que celle envoyée au serveur dans la version web).
  async function planifierMaintenant(taches) {
    if ((await permission()) !== 'granted') return { ok: false, raison: 'permission' };
    const attente = await LN().getPending();
    const aAnnuler = attente.notifications.filter(n => n.id !== ID_TEST);   // on garde la notification de test
    if (aAnnuler.length) {
      await LN().cancel({ notifications: aAnnuler.map(n => ({ id: n.id })) });
    }
    // true = avec les petits rappels avant l'heure (« Dans 1 h : … »)
    const liste = TDA.push.rappelsAVenir(taches, false, true)
      .sort((a, b) => a.quand.localeCompare(b.quand))
      .slice(0, MAX_ANDROID);
    const notifications = liste.map(r => ({
      id: numero(r.tacheId),
      title: (r.avant ? '🔔 ' : '⏰ ') + (r.titre || TDA.config.NOM),
      body: r.avant ? 'Dans ' + delaiLisible(r.avant) : 'C\'est le moment !',
      channelId: CANAL,
      schedule: { at: new Date(r.quand), allowWhileIdle: true },  // même en veille
      extra: { tacheId: r.tacheId }
    }));
    // Suivi du cycle (option) : les questions « Es-tu dans cette phase ? ».
    // Texte DISCRET (écran verrouillé) : jamais le mot « règles » ni la phase.
    const C = TDA.config.CYCLE;
    TDA.cycle.notificationsAVenir(TDA.stockage.lireCycle())
      .filter(q => new Date(q.quand) > new Date())
      .forEach(q => notifications.push({
        id: numero('cycle|' + q.cle), title: C.NOTIF_TITRE, body: C.NOTIF_TEXTE,
        channelId: CANAL, schedule: { at: new Date(q.quand), allowWhileIdle: true },
        extra: { cycle: true }
      }));
    if (notifications.length) await LN().schedule({ notifications });
    return { ok: true, nombre: liste.length };
  }

  // Appelé à chaque modification des tâches : on attend 1 s pour regrouper.
  function planifier(taches) {
    clearTimeout(minuteur);
    minuteur = setTimeout(() => planifierMaintenant(taches).catch(e => console.warn('Rappels natifs :', e)), 1000);
  }

  // Au démarrage : les rappels peuvent-ils sonner ? Renvoie 'ok' ou 'coupe'
  // (même convention que TDA.push.verifier, pour le garde-fou).
  async function verifier(taches) {
    await preparerCanal();
    const r = await planifierMaintenant(taches);
    return r.ok ? 'ok' : 'coupe';
  }

  // RÉACTIVER (bouton du garde-fou) : Android affiche sa demande d'autorisation.
  async function reactiver(taches) {
    const r = await LN().requestPermissions();
    if (r.display !== 'granted') {
      throw new Error('Les notifications sont refusées : autorise-les pour TDA dans les réglages du téléphone.');
    }
    await preparerCanal();
    return planifierMaintenant(taches);
  }

  // TEST : une notification dans 10 secondes (fermez l'appli pour vérifier).
  async function tester() {
    await LN().schedule({
      notifications: [{
        id: ID_TEST, title: '⏰ Test : les rappels fonctionnent 🎉', body: 'Même appli fermée.',
        channelId: CANAL, schedule: { at: new Date(Date.now() + 10000), allowWhileIdle: true }
      }]
    });
  }

  // SAUVEGARDER : écrit le fichier puis ouvre le menu "Partager" d'Android
  // (Drive, e-mail, WhatsApp…), car le téléchargement web ne marche pas ici.
  async function partagerFichier(nomFichier, texte) {
    const { Filesystem, Share } = plugins();
    const ecrit = await Filesystem.writeFile({
      path: nomFichier, data: texte, directory: 'CACHE', encoding: 'utf8'
    });
    await Share.share({ title: 'Sauvegarde ' + TDA.config.NOM, files: [ecrit.uri] });
  }

  /* ---------- Le widget d'écran d'accueil ----------
     On lui donne le NOMBRE de tâches à faire maintenant et l'AGENDA
     des 3 prochains jours (voir agenda.js, pourWidget) : des heures,
     et les titres seulement si la personne l'a choisi dans ⚙️.
     L'agenda part en texte JSON : [{ quand: millisecondes, titre: '…' ou null }].
     Les priorités aussi (carte « 🎯 À faire ») : [{ emoji, nom, titre }].
     Le widget (Java) retire lui-même les heures passées. */
  let dernierEnvoi = null;
  function majWidget(nombre, agenda = [], priorites = []) {
    const agendaTexte = JSON.stringify(agenda);
    const prioritesTexte = JSON.stringify(priorites);
    const envoi = nombre + '|' + agendaTexte + '|' + prioritesTexte;
    if (!estNatif() || envoi === dernierEnvoi) return;   // rien de neuf : on n'embête pas Android
    dernierEnvoi = envoi;
    // Un souci de widget ne doit JAMAIS empêcher l'appli de s'afficher :
    // d'où le try/catch (erreur immédiate) ET le .catch (erreur plus tard).
    try {
      maison('WidgetTDA').mettreAJour({ nombre, nom: TDA.config.NOM, agenda: agendaTexte, priorites: prioritesTexte })
        .catch(e => { dernierEnvoi = null; console.warn('Widget :', e); });
    } catch (e) {
      dernierEnvoi = null;
      console.warn('Widget :', e);
    }
  }

  /* ---------- Empreinte (verrouillage, voir verrou.js) ---------- */
  // Renvoie { disponible: true/false, code } ; le code dit POURQUOI ce n'est
  // pas possible (codes d'Android, traduits dans verrou.js).
  async function biometrieDisponible() {
    return maison('VerrouTDA').disponible();
  }

  // Renvoie { ok: true } si c'est bien la personne ; { ok: false } si elle
  // annule ou choisit « Utiliser mon code ».
  async function authentifier(titre) {
    return maison('VerrouTDA').authentifier({ titre, boutonCode: 'Utiliser mon code' });
  }

  return { estNatif, permission, majWidget, biometrieDisponible, authentifier, planifier, planifierMaintenant, verifier, reactiver, tester,
           alarmesExactes, ouvrirReglageAlarmesExactes, partagerFichier };
})();
