/* =====================================================================
   cycle.js — LE SUIVI DU CYCLE (OPTION, désactivée par défaut)
   ---------------------------------------------------------------------
   La personne note ses dates de règles ; l'appli ESTIME les 4 phases
   (menstruelle, folliculaire, ovulatoire, lutéale) et demande, quand une
   phase est censée commencer : « Es-tu dans cette phase ? ».
   Ses réponses corrigent l'estimation (pour les règles) et sont gardées
   dans un petit historique (utile à montrer en séance, plus tard).

   ⚠️ Une ESTIMATION seulement : ni contraception, ni suivi de fertilité.
   ⚠️ Données de santé (RGPD, article 9) : elles restent SUR L'APPAREIL,
      ne partent jamais au serveur, ne s'affichent jamais sur le widget.

   Comme recurrence.js, ce fichier ne fait QUE des calculs : il ne touche
   ni à l'écran ni au stockage (app.js et agenda.js s'en chargent).
   Toutes les dates sont des textes "AAAA-MM-JJ" (jours locaux, sans heure).

   Les données du cycle (rangées par stockage.js) :
   {
     consentementLe: '2026-11-29T19:40:00.000Z', // date du consentement explicite
     dureeCycle: 28, dureeRegles: 5,  // ce que la personne a indiqué (avant d'avoir des mesures)
     regles: [{ debut: '2026-11-02', fin: '2026-11-06' }, { debut: '2026-11-30', fin: null }],
     attendues: null,                 // nouvelle date attendue après « Pas encore »
     relances: { 'clé': { fois: 1, prochaine: '2026-12-01' } },
     reponses: [{ date, cle, phase, reponse }],   // l'historique des réponses
     plusTard: null                   // « Plus tard » : question cachée jusqu'au lendemain
   }
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.cycle = (function () {

  const C = () => TDA.config.CYCLE;
  const ORDRE = ['menstruelle', 'folliculaire', 'ovulatoire', 'luteale'];

  /* ---------- Petits outils de dates ---------- */

  // Date → "AAAA-MM-JJ" (jour local)
  function texte(date) {
    const d = new Date(date);
    const deux = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
  }
  // "AAAA-MM-JJ" → Date (à midi : jamais de souci de changement d'heure)
  function versDate(jour) {
    const [a, m, j] = jour.split('-').map(Number);
    return new Date(a, m - 1, j, 12);
  }
  function ajouter(jour, n) {
    const d = versDate(jour);
    d.setDate(d.getDate() + n);
    return texte(d);
  }
  // Nombre de jours de a à b (b − a)
  function ecart(a, b) {
    return Math.round((versDate(b) - versDate(a)) / 86400000);
  }
  const aujourdhuiTexte = () => texte(new Date());
  const moyenne = liste => Math.round(liste.reduce((s, x) => s + x, 0) / liste.length);

  /* ---------- Création et durées moyennes ---------- */

  // À l'activation (après le consentement).
  function creer({ dernierDebut, dureeCycle, dureeRegles }, aujourdhui = aujourdhuiTexte()) {
    const P = Number(dureeRegles) || C().DUREE_REGLES_PAR_DEFAUT;
    // Si ces règles sont sûrement finies (durée habituelle dépassée), on note
    // leur fin estimée ; sinon elles sont « en cours » et l'appli demandera.
    const finEstimee = ajouter(dernierDebut, P - 1);
    return {
      consentementLe: new Date().toISOString(),
      dureeCycle: Number(dureeCycle) || C().DUREE_CYCLE_PAR_DEFAUT,
      dureeRegles: P,
      regles: [{ debut: dernierDebut, fin: finEstimee < aujourdhui ? finEstimee : null }],
      attendues: null,
      relances: {},
      reponses: [],
      plusTard: null
    };
  }

  // Les règles notées, du plus ancien au plus récent.
  function trier(c) {
    c.regles.sort((a, b) => a.debut.localeCompare(b.debut));
    return c.regles;
  }
  const dernieres = c => c.regles[c.regles.length - 1] || null;

  // Durée moyenne du cycle : écart entre deux débuts de règles (les derniers
  // cycles connus), sinon la durée indiquée par la personne.
  function dureeCycle(c) {
    const r = c.regles;
    const ecarts = [];
    for (let i = 1; i < r.length; i++) {
      const e = ecart(r[i - 1].debut, r[i].debut);
      if (e >= C().CYCLE_MIN && e <= C().CYCLE_MAX) ecarts.push(e);
    }
    return ecarts.length ? moyenne(ecarts.slice(-C().CYCLES_POUR_MOYENNE)) : c.dureeCycle;
  }

  // Durée moyenne des règles (celles dont la fin est connue).
  function dureeRegles(c) {
    const durees = c.regles.filter(p => p.fin).map(p => ecart(p.debut, p.fin) + 1).filter(d => d >= 1 && d <= 15);
    return durees.length ? moyenne(durees.slice(-C().CYCLES_POUR_MOYENNE)) : c.dureeRegles;
  }

  /* ---------- Le découpage d'un cycle en 4 phases ----------
     "o" = numéro du jour dans le cycle en partant de 0 (0 = 1er jour des règles).
     L = durée du cycle, P = durée des règles.
     L'ovulation est estimée 14 jours AVANT les règles suivantes (jour L − 14,
     soit o = L − 15) ; la phase ovulatoire couvre la veille, le jour et le
     lendemain. */
  function phasePour(o, L, P) {
    if (o < P) return 'menstruelle';
    const ovulation = L - 15;
    const debutOvu = Math.max(ovulation - 1, P);
    if (o < debutOvu) return 'folliculaire';
    if (o <= ovulation + 1) return 'ovulatoire';
    return 'luteale';
  }

  // Les débuts de règles PRÉVUS après les dernières notées, jusqu'à "jusqua".
  // Si la date prévue est déjà passée sans confirmation, on la décale à
  // aujourd'hui (les règles sont « attendues »).
  function debutsPrevus(c, jusqua, aujourdhui) {
    const der = dernieres(c);
    if (!der) return [];
    const L = dureeCycle(c);
    let premier = c.attendues || ajouter(der.debut, L);
    if (premier < aujourdhui) premier = aujourdhui;
    if (premier <= der.debut) premier = ajouter(der.debut, 1);
    const liste = [];
    for (let d = premier; d <= jusqua && liste.length < 40; d = ajouter(d, L)) liste.push(d);
    return liste;
  }

  /* ---------- La phase d'un jour donné ----------
     Renvoie { phase, estimee, jour } (jour = 1, 2, 3… du cycle), ou null
     (avant les premières règles notées, ou trop loin dans le futur).
     estimee = false seulement pour les jours de règles confirmés. */
  function phaseDuJour(c, jour, aujourdhui = aujourdhuiTexte()) {
    if (!c || !c.regles.length) return null;
    const r = trier(c);
    if (jour < r[0].debut) return null;
    const limite = ajouter(aujourdhui, Math.round(C().ESTIMER_MOIS * 30.5));
    if (jour > limite) return null;
    const Pm = dureeRegles(c);

    // Le dernier début de règles noté avant (ou le jour même)
    let i = r.length - 1;
    while (i > 0 && r[i].debut > jour) i--;
    const p = r[i];

    let debut, L, P, confirme = false;
    if (i < r.length - 1) {
      // Un cycle passé : sa vraie durée est connue
      debut = p.debut;
      L = ecart(p.debut, r[i + 1].debut);
      P = p.fin ? ecart(p.debut, p.fin) + 1 : Math.min(Pm, L);
      confirme = Boolean(p.fin);
    } else {
      const prevus = debutsPrevus(c, limite, aujourdhui);
      if (!prevus.length || jour < prevus[0]) {
        // Le cycle en cours
        debut = p.debut;
        L = prevus.length ? ecart(p.debut, prevus[0]) : dureeCycle(c);
        if (p.fin) { P = ecart(p.debut, p.fin) + 1; confirme = true; }
        else P = Math.max(Pm, Math.min(ecart(p.debut, aujourdhui) + 1, 15));
      } else {
        // Un cycle futur : tout est estimé
        let k = 0;
        while (k + 1 < prevus.length && prevus[k + 1] <= jour) k++;
        debut = prevus[k];
        L = dureeCycle(c);
        P = Pm;
        const o = ecart(debut, jour);
        if (o >= L) return null;   // au-delà de la dernière estimation
        return { phase: phasePour(o, L, P), estimee: true, jour: o + 1 };
      }
    }
    const o = ecart(debut, jour);
    const phase = phasePour(o, Math.max(L, P + 1), P);
    // Jours de règles « vus » : du début à la fin notée (ou jusqu'à aujourd'hui si pas finies)
    const vu = phase === 'menstruelle' && (confirme || jour <= aujourdhui);
    return { phase, estimee: !vu, jour: o + 1 };
  }

  // Le premier jour de chaque phase du cycle EN COURS (pour les questions).
  function debutsDesPhases(c, aujourdhui) {
    const der = dernieres(c);
    const resultat = {};
    if (!der) return resultat;
    const fin = (debutsPrevus(c, ajouter(aujourdhui, 400), aujourdhui)[0]) || ajouter(der.debut, dureeCycle(c));
    for (let j = der.debut; j < fin; j = ajouter(j, 1)) {
      const p = phaseDuJour(c, j, aujourdhui);
      if (p && !resultat[p.phase]) resultat[p.phase] = j;
    }
    return resultat;
  }

  /* ---------- « Es-tu dans cette phase ? » ----------
     Au plus UNE question par jour, dans cet ordre :
     1. les règles suivantes ont-elles commencé ? (Oui / Pas encore)
     2. les règles en cours sont-elles finies ? (Oui, encore / C'est fini)
     3. la phase estimée du jour (folliculaire, ovulatoire, lutéale), une fois par phase. */
  const REPONSES_PHASE = [
    { id: 'oui', texte: 'Oui' }, { id: 'non', texte: 'Non' }, { id: 'nsp', texte: 'Je ne sais pas' }
  ];

  // Une question est-elle bloquée par une relance (« Pas encore » → demain) ?
  function relanceOk(c, cle, aujourdhui) {
    const r = c.relances[cle];
    if (!r) return true;
    return r.fois < C().RELANCES_MAX && r.prochaine <= aujourdhui;
  }
  const dejaRepondu = (c, cle) => c.reponses.some(r => r.cle === cle);

  // Les questions « dues » (aujourd'hui ou plus tard), avec leur date.
  function questionsDues(c, aujourdhui) {
    const der = dernieres(c);
    if (!der) return [];
    const P = C().PHASES;
    const liste = [];

    // 1. Les règles suivantes
    const cleRegles = der.debut + '|regles';
    const rr = c.relances[cleRegles];
    if (!rr || rr.fois < C().RELANCES_MAX) {
      const prevu = c.attendues || ajouter(der.debut, dureeCycle(c));
      liste.push({
        cle: cleRegles, type: 'regles', phase: 'menstruelle', date: rr ? rr.prochaine : prevu,
        texte: 'Es-tu dans cette phase ?', detail: P.menstruelle.emoji + ' ' + P.menstruelle.nom + ' — ' + P.menstruelle.description,
        reponses: [{ id: 'oui', texte: 'Oui' }, { id: 'pasEncore', texte: 'Pas encore' }]
      });
    }

    // 2. La fin des règles en cours
    if (!der.fin) {
      const cleFin = der.debut + '|fin';
      const rf = c.relances[cleFin];
      if (!rf || rf.fois < C().RELANCES_MAX) {
        liste.push({
          cle: cleFin, type: 'fin', phase: 'menstruelle', date: rf ? rf.prochaine : ajouter(der.debut, dureeRegles(c)),
          texte: 'Es-tu toujours dans cette phase ?', detail: P.menstruelle.emoji + ' ' + P.menstruelle.nom + ' — ' + P.menstruelle.description,
          reponses: [{ id: 'oui', texte: 'Oui, encore' }, { id: 'fini', texte: 'C\'est fini' }]
        });
      }
    }

    // 3. Les autres phases du cycle en cours
    const debuts = debutsDesPhases(c, aujourdhui);
    for (const phase of ['folliculaire', 'ovulatoire', 'luteale']) {
      const cle = der.debut + '|' + phase;
      if (!debuts[phase] || dejaRepondu(c, cle)) continue;
      liste.push({
        cle, type: 'phase', phase, date: debuts[phase],
        texte: 'Es-tu dans cette phase ?', detail: P[phase].emoji + ' ' + P[phase].nom + ' — ' + P[phase].description,
        reponses: REPONSES_PHASE
      });
    }
    return liste;
  }

  // LA question à poser aujourd'hui (ou null).
  function questionDuJour(c, aujourdhui = aujourdhuiTexte()) {
    if (!c || c.plusTard === aujourdhui) return null;
    const dues = questionsDues(c, aujourdhui).filter(q => q.date <= aujourdhui && relanceOk(c, q.cle, aujourdhui));
    // Règles et fin d'abord ; pour les autres phases, seulement celle du jour
    // (inutile de demander « folliculaire ? » si on est déjà en lutéale).
    const prioritaire = dues.find(q => q.type === 'regles') || dues.find(q => q.type === 'fin');
    if (prioritaire) return prioritaire;
    const actuelle = phaseDuJour(c, aujourdhui, aujourdhui);
    return dues.find(q => q.type === 'phase' && actuelle && q.phase === actuelle.phase) || null;
  }

  // Les notifications à programmer (appli Android) : une par question due,
  // à l'heure HEURE_QUESTION. natif.js ignore celles déjà passées.
  function notificationsAVenir(c, aujourdhui = aujourdhuiTexte()) {
    if (!c) return [];
    const [h, m] = C().HEURE_QUESTION.split(':').map(Number);
    return questionsDues(c, aujourdhui)
      .filter(q => q.date >= aujourdhui)
      .map(q => {
        const d = versDate(q.date);
        d.setHours(h, m, 0, 0);
        return { cle: q.cle, quand: d.toISOString() };
      });
  }

  /* ---------- Les réponses et les saisies ---------- */

  function oublierRelances(c, debut) {
    for (const cle of Object.keys(c.relances)) if (cle.startsWith(debut + '|')) delete c.relances[cle];
  }

  // Les règles ont commencé ce jour-là.
  function commencer(c, jour = aujourdhuiTexte()) {
    const der = dernieres(c);
    if (der && der.debut === jour) return;
    // Les règles précédentes jamais déclarées finies : on garde leur durée estimée.
    if (der && !der.fin) {
      const finEstimee = ajouter(der.debut, dureeRegles(c) - 1);
      der.fin = finEstimee < jour ? finEstimee : ajouter(jour, -1);
      if (der.fin < der.debut) der.fin = der.debut;
    }
    if (der) oublierRelances(c, der.debut);
    c.regles.push({ debut: jour, fin: null });
    trier(c);
    c.attendues = null;
  }

  // Les règles en cours sont finies (dernier jour = "jour").
  function finir(c, jour = aujourdhuiTexte()) {
    const der = dernieres(c);
    if (!der) return;
    der.fin = jour < der.debut ? der.debut : jour;
    delete c.relances[der.debut + '|fin'];
  }

  function relancer(c, cle, aujourdhui) {
    const r = c.relances[cle] || { fois: 0 };
    c.relances[cle] = { fois: r.fois + 1, prochaine: ajouter(aujourdhui, 1) };
  }

  // Applique la réponse à une question. Modifie "c".
  function repondre(c, question, reponse, aujourdhui = aujourdhuiTexte()) {
    c.reponses.push({ date: aujourdhui, cle: question.cle, phase: question.phase, reponse });
    c.reponses = c.reponses.slice(-500);   // l'historique ne grossit pas sans fin
    c.plusTard = null;
    if (question.type === 'regles') {
      if (reponse === 'oui') commencer(c, aujourdhui);
      else { relancer(c, question.cle, aujourdhui); c.attendues = ajouter(aujourdhui, 1); }
    } else if (question.type === 'fin') {
      if (reponse === 'fini') finir(c, ajouter(aujourdhui, -1));   // le dernier jour, c'était hier
      else relancer(c, question.cle, aujourdhui);
    }
  }

  // Ajouter des règles passées (saisie dans « Mes dates »).
  function ajouterPeriode(c, debut, fin) {
    if (!debut) return false;
    if (fin && fin < debut) return false;
    const existe = c.regles.find(p => p.debut === debut);
    if (existe) existe.fin = fin || existe.fin;
    else c.regles.push({ debut, fin: fin || null });
    trier(c);
    c.attendues = null;
    return true;
  }

  function supprimerPeriode(c, debut) {
    c.regles = c.regles.filter(p => p.debut !== debut);
    oublierRelances(c, debut);
    c.attendues = null;
  }

  /* ---------- Le résumé affiché dans l'onglet Agenda ---------- */
  function resume(c, aujourdhui = aujourdhuiTexte()) {
    if (!c || !c.regles.length) return null;
    const actuelle = phaseDuJour(c, aujourdhui, aujourdhui);
    const prevus = debutsPrevus(c, ajouter(aujourdhui, 400), aujourdhui);
    return {
      actuelle,
      prochainesRegles: prevus[0] || null,
      dureeCycle: dureeCycle(c),
      dureeRegles: dureeRegles(c),
      reglesEnCours: !dernieres(c).fin && actuelle && actuelle.phase === 'menstruelle' && !actuelle.estimee,
      dernieres: dernieres(c)
    };
  }

  return {
    ORDRE, texte, versDate, ajouter, ecart, creer, dureeCycle, dureeRegles, phaseDuJour,
    questionDuJour, notificationsAVenir, repondre, commencer, finir, ajouterPeriode, supprimerPeriode, resume
  };
})();
