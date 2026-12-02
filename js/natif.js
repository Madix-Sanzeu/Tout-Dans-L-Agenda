/* =====================================================================
   natif.js — QUAND TDA TOURNE COMME UNE VRAIE APPLI ANDROID
   ---------------------------------------------------------------------
   L'appli est écrite en HTML, CSS et JS, puis emballée dans une VRAIE
   APPLI ANDROID par "Capacitor" (voir capacitor.config.json et
   DEPLOIEMENT.md). Ce fichier est le seul à parler à Android.
   (Il n'y a plus de version web : si on ouvre index.html dans un
   navigateur pour faire un essai, ces fonctions ne font simplement rien.)

   Les rappels n'utilisent ni Internet ni serveur : on demande directement
   à ANDROID de déclencher chaque rappel à l'heure prévue, comme une
   alarme ("notifications locales"). → Ça marche appli fermée, sans réseau.

   Capacitor met ses outils à disposition dans window.Capacitor.Plugins :
   - LocalNotifications : programmer / annuler des notifications
   - Filesystem + Share : écrire un fichier et ouvrir le menu "Partager"
     (pour le bouton "Sauvegarder")

   Et deux petits outils "maison", écrits en Java dans
   android-ressources/java/ (voir GUIDE.md) :
   - WidgetTDA : met à jour le widget d'écran d'accueil ;
   - VerrouTDA : demande l'empreinte (verrouillage de l'appli) ;
   - ReglagesTDA : ouvre les réglages de notifications de l'appli.
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.natif = (function () {

  const CANAL = 'rappels';          // le "canal" Android de nos notifications
  const MAX_ANDROID = 400;          // Android limite le nombre d'alarmes par appli : on reste en dessous
  const ID_TEST = 1;                // numéro réservé à la notification de test
  const ID_EN_COURS = 2;            // numéro réservé à la notification fixe « tâche du moment »
  const CANAL_EN_COURS = 'en-cours'; // son canal à elle (voir preparerCanaux)
  // Les « types de boutons » des notifications (voir preparerBoutons) :
  const BOUTONS_A_FAIRE = 'tda-a-faire';     // ▶️ Je commence + ✅ C'est fait
  const BOUTONS_EN_COURS = 'tda-en-cours';   // ✅ C'est fait seulement
  // Le logo en couleur affiché dans chaque notification (image
  // android-ressources/notification/drawable-nodpi/ic_notif_logo.png).
  // La petite icône blanche de la barre du haut, elle, est réglée dans
  // capacitor.config.json (smallIcon).
  const GRANDE_ICONE = 'ic_notif_logo';
  let minuteur = null;

  // Sommes-nous dans l'appli Android (et pas dans un navigateur, pour un essai) ?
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

  // Android veut des numéros entiers pour identifier les notifications.
  // On transforme l'identifiant texte ("lq3k9x-a8f2c~2") en nombre (toujours le même).
  function numero(texte) {
    let h = 0;
    for (let i = 0; i < texte.length; i++) h = (h * 31 + texte.charCodeAt(i)) | 0;
    return Math.abs(h) % 2000000000 + 3;   // jamais 1 ni 2 (réservés : test, tâche du moment)
  }

  // Les notifications sont-elles autorisées par Android ? ('granted' = oui)
  async function permission() {
    const r = await LN().checkPermissions();
    return r.display;
  }

  // Les canaux de notification :
  // - « Rappels » : son, vibration, importance haute (s'affiche en haut de l'écran) ;
  // - « Tâche du moment » : la notification fixe, importance haute aussi
  //   (pour rester en haut de la liste), sans vibration, et contenu caché
  //   sur l'écran verrouillé (visibility 0 = « privé »). Elle ne sonne
  //   qu'à sa première apparition : ensuite on la MET À JOUR (même numéro),
  //   et le plugin demande à Android de ne pas re-sonner (setOnlyAlertOnce).
  async function preparerCanaux() {
    try {
      await LN().createChannel({
        id: CANAL, name: 'Rappels', description: 'Les rappels de tes tâches',
        importance: 5, visibility: 1, vibration: true
      });
      await LN().createChannel({
        id: CANAL_EN_COURS, name: 'Tâche du moment', description: 'La tâche en cours, toujours sous la main',
        importance: 4, visibility: 0, vibration: false
      });
    } catch (e) { /* Android trop ancien : le canal par défaut suffit */ }
  }

  // Les boutons sous les notifications. Appuyer sur un bouton OUVRE l'appli,
  // qui fait l'action (voir ecouterActions) : c'est ainsi que marche le plugin.
  async function preparerBoutons() {
    const T = TDA.config.EN_COURS;
    try {
      await LN().registerActionTypes({ types: [
        { id: BOUTONS_A_FAIRE, actions: [{ id: 'commencer', title: T.BOUTON_COMMENCER }, { id: 'faire', title: T.BOUTON_FAIT }] },
        { id: BOUTONS_EN_COURS, actions: [{ id: 'faire', title: T.BOUTON_FAIT }] }
      ] });
    } catch (e) { console.warn('Boutons des notifications :', e); }
  }

  // Canaux + boutons, une seule fois par lancement (les deux fonctions ne
  // « ratent » jamais : elles attrapent leurs propres erreurs).
  let preparation = null;
  function preparer() {
    if (!preparation) preparation = preparerCanaux().then(preparerBoutons);
    return preparation;
  }

  // Les rappels "à la minute près" sont-ils autorisés ? (Android 12 et plus)
  // Sinon Android peut les décaler de quelques minutes pour économiser la batterie.
  async function alarmesExactes() {
    if (!estNatif()) return true;
    try {
      const r = await LN().checkExactNotificationSetting();
      return r.exact_alarm === 'granted';
    } catch (e) { return true; }   // fonction absente = pas de restriction
  }

  async function ouvrirReglageAlarmesExactes() {
    try { await LN().changeExactNotificationSetting(); } catch (e) { /* rien à faire */ }
  }

  // PROGRAMMER : on efface tous les rappels programmés, puis on reprogramme
  // la liste à jour (calculée par rappels.js).
  async function planifierMaintenant(taches) {
    if ((await permission()) !== 'granted') return { ok: false, raison: 'permission' };
    const attente = await LN().getPending();
    // On garde la notification de test et la notification fixe « tâche du moment »
    const aAnnuler = attente.notifications.filter(n => n.id !== ID_TEST && n.id !== ID_EN_COURS);
    if (aAnnuler.length) {
      await LN().cancel({ notifications: aAnnuler.map(n => ({ id: n.id })) });
    }
    // Avec les petits rappels avant l'heure (« Dans 1 h : … »)
    const liste = TDA.rappels.aVenir(taches)
      .sort((a, b) => a.quand.localeCompare(b.quand))
      .slice(0, MAX_ANDROID);
    const notifications = liste.map(r => ({
      id: numero(r.tacheId),
      title: (r.avant ? '🔔 ' : '⏰ ') + (r.titre || TDA.config.NOM),
      body: r.avant ? 'Dans ' + TDA.rappels.delaiLisible(r.avant) : (r.aLHeure ? 'C\'est l\'heure !' : 'C\'est le moment !'),
      channelId: CANAL, largeIcon: GRANDE_ICONE,
      schedule: { at: new Date(r.quand), allowWhileIdle: true },  // même en veille
      actionTypeId: BOUTONS_A_FAIRE,                              // ▶️ Je commence / ✅ C'est fait
      extra: { tacheId: r.tacheId }
    }));
    // Suivi du cycle (option) : les questions « Es-tu dans cette phase ? ».
    // Texte DISCRET (écran verrouillé) : jamais le mot « règles » ni la phase.
    const C = TDA.config.CYCLE;
    TDA.cycle.notificationsAVenir(TDA.stockage.lireCycle())
      .filter(q => new Date(q.quand) > new Date())
      .forEach(q => notifications.push({
        id: numero('cycle|' + q.cle), title: C.NOTIF_TITRE, body: C.NOTIF_TEXTE,
        channelId: CANAL, largeIcon: GRANDE_ICONE, schedule: { at: new Date(q.quand), allowWhileIdle: true },
        extra: { cycle: true }
      }));
    if (notifications.length) await LN().schedule({ notifications });
    return { ok: true, nombre: liste.length };
  }

  // Le texte d'une erreur d'Android, pour l'afficher dans ⚙️ (« Dernière
  // vérification ») : sans lui, un rappel qui ne part pas reste un mystère.
  // Les erreurs du plugin de notifications ont souvent un code (ex. « OS-PLUG-LNOT-0008 »).
  function raisonErreur(e) {
    if (!e) return '';
    return [e.code, e.message].filter(Boolean).join(' : ');
  }

  // Appelé à chaque modification des tâches : on attend 1 s pour regrouper.
  // En cas d'échec, on le note pour ⚙️ (sinon personne ne le verrait).
  function planifier(taches) {
    if (!estNatif()) return;          // essai dans un navigateur : rien à programmer
    clearTimeout(minuteur);
    minuteur = setTimeout(() => planifierMaintenant(taches).catch(e => {
      console.warn('Rappels natifs :', e);
      TDA.stockage.ecrireVerifRappels({ quand: new Date().toISOString(), ok: false,
        message: 'Problème pendant la programmation (' + raisonErreur(e) + ')' });
    }), 1000);
  }

  // Au démarrage et au retour dans l'appli : les rappels peuvent-ils sonner ?
  // Renvoie, pour le GARDE-FOU d'app.js (bandeau « Tes rappels sont coupés ») :
  //   'ok'      : rappels programmés sur le téléphone
  //   'coupe'   : Android refuse les notifications (il faut les réactiver)
  //   'inactif' : essai dans un navigateur (rien à vérifier)
  // Le résultat est noté pour être affiché dans ⚙️.
  async function verifier(taches) {
    if (!estNatif()) return 'inactif';
    let resultat = 'erreur', raison = '';
    try {
      await preparer();
      const r = await planifierMaintenant(taches);
      resultat = r.ok ? 'ok' : 'coupe';
    } catch (e) {
      console.warn('Vérification des rappels :', e);
      raison = raisonErreur(e);
    }
    const messages = { ok: 'Rappels programmés sur le téléphone', coupe: 'Notifications refusées par le téléphone',
                       erreur: 'Problème pendant la programmation' + (raison ? ' (' + raison + ')' : '') };
    TDA.stockage.ecrireVerifRappels({ quand: new Date().toISOString(), ok: resultat === 'ok', message: messages[resultat] });
    return resultat;
  }

  // RÉACTIVER (bouton du garde-fou). Android affiche sa demande d'autorisation…
  // sauf si la personne a déjà refusé : il ne la montre alors plus jamais.
  // Dans ce cas, on ouvre directement la page « Notifications » de l'appli
  // dans les réglages du téléphone, et on renvoie 'reglages'. Au retour dans
  // l'appli, app.js revérifie tout seul (verifierRappels).
  // Renvoie 'ok' (rappels réactivés) ou 'reglages' (réglages ouverts).
  async function reactiver(taches) {
    const r = await LN().requestPermissions();
    if (r.display !== 'granted') {
      await maison('ReglagesTDA').ouvrirNotifications();
      return 'reglages';
    }
    await preparer();
    await planifierMaintenant(taches);
    TDA.stockage.ecrireVerifRappels({ quand: new Date().toISOString(), ok: true, message: 'Rappels réactivés' });
    return 'ok';
  }

  // Les rappels qu'Android garde en attente (pour ⚙️) : leur nombre et le
  // plus proche. On ne compte pas la notification de test.
  async function rappelsEnAttente() {
    const attente = (await LN().getPending()).notifications.filter(n => n.id !== ID_TEST);
    const quand = n => new Date(n.schedule && n.schedule.at ? n.schedule.at : 0);
    const tries = attente.slice().sort((a, b) => quand(a) - quand(b));
    const prochain = tries.length ? { quand: quand(tries[0]).toISOString(), titre: tries[0].title || '' } : null;
    return { nombre: attente.length, prochain };
  }

  // TEST : une notification dans 10 secondes (fermez l'appli pour vérifier).
  async function tester() {
    await LN().schedule({
      notifications: [{
        id: ID_TEST, title: '⏰ Test : les rappels fonctionnent 🎉', body: 'Même appli fermée.',
        channelId: CANAL, largeIcon: GRANDE_ICONE, schedule: { at: new Date(Date.now() + 10000), allowWhileIdle: true }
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
     et les titres sauf si la personne les a masqués dans ⚙️ (visibles par défaut).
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

  /* ---------- La notification fixe « tâche du moment » ----------
     Toujours en haut des notifications, impossible à balayer (« ongoing ») :
     - la tâche EN COURS (bouton « ▶️ Je commence ») → bouton ✅ C'est fait ;
     - sinon la première tâche de la liste → boutons ▶️ Je commence / ✅ C'est fait.
     info = { tacheId, titre (null = masqué), commencee } ; null = on la retire
     (option coupée dans ⚙️, ou plus rien à faire maintenant).
     Android range lui-même les notifications : la 1ʳᵉ place n'est jamais
     garantie, mais une notification fixe et importante y est presque toujours.
     Appli fermée, elle n'est pas mise à jour : elle se rafraîchit dès qu'on
     rouvre l'appli (ou qu'on appuie sur un de ses boutons). */
  let dernierEnCours = null;
  function majEnCours(info) {
    const cle = JSON.stringify(info);
    if (!estNatif() || cle === dernierEnCours) return;   // rien de neuf : on n'embête pas Android
    dernierEnCours = cle;
    preparer()
      .then(() => info ? LN().schedule({ notifications: [notificationEnCours(info)] })
                       : LN().cancel({ notifications: [{ id: ID_EN_COURS }] }))
      .catch(e => { dernierEnCours = null; console.warn('Notification « tâche du moment » :', e); });
  }

  // La notification elle-même (sans date : elle s'affiche tout de suite).
  function notificationEnCours({ tacheId, titre, commencee }) {
    const T = TDA.config.EN_COURS;
    const entete = titre
      ? (commencee ? T.TITRE_EN_COURS : T.TITRE_DU_MOMENT) + titre
      : (commencee ? T.TITRE_EN_COURS_MASQUE : T.TITRE_DU_MOMENT_MASQUE);
    return {
      id: ID_EN_COURS, title: entete, body: commencee ? T.TEXTE_EN_COURS : T.TEXTE_DU_MOMENT,
      channelId: CANAL_EN_COURS, largeIcon: GRANDE_ICONE,
      ongoing: true, autoCancel: false,                  // ne se balaie pas, ne part pas au toucher
      actionTypeId: commencee ? BOUTONS_EN_COURS : BOUTONS_A_FAIRE,
      extra: { tacheId, enCours: true }
    };
  }

  // Quand on appuie sur un bouton d'une notification (« commencer » ou
  // « faire ») : Android ouvre l'appli, puis le plugin nous prévient.
  // Si l'appli était fermée, le plugin garde l'appui en mémoire et nous le
  // donne dès qu'on l'écoute (au démarrage). Un simple toucher sur la
  // notification (actionId 'tap') ouvre juste l'appli.
  function ecouterActions(quandAction) {
    if (!estNatif()) return;
    LN().addListener('localNotificationActionPerformed', e => {
      const extra = (e.notification && e.notification.extra) || {};
      if (extra.tacheId && e.actionId !== 'tap') quandAction(e.actionId, extra.tacheId);
    });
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

  return { estNatif, majWidget, majEnCours, ecouterActions, biometrieDisponible, authentifier, planifier, verifier, reactiver, tester, rappelsEnAttente,
           alarmesExactes, ouvrirReglageAlarmesExactes, partagerFichier };
})();
