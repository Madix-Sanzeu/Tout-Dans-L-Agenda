/* =====================================================================
   calculs.test.js — TESTS AUTOMATIQUES DES CALCULS
   ---------------------------------------------------------------------
   Lancer : `node --test tests/` (Node 20 ou plus, rien à installer).
   Deux sortes de tests :
   1. des cas précis, vérifiés à la main (changement d'heure, 31 du mois,
      29 février, rappels 1 h / 15 min avant, ordre des priorités…) ;
   2. un « instantané » : on calcule beaucoup de cas et on compare avec
      les résultats enregistrés dans tests/instantanes/calculs.json.
      Si un résultat change, le test échoue : c'est le filet de sécurité
      pour nettoyer le code sans changer le comportement de l'appli.
      Changement VOULU ? Relancer avec MAJ_INSTANTANES=1 pour réenregistrer,
      puis relire la différence avant de l'enregistrer dans Git.
   Les dates sont en heure de Paris (process.env.TZ, fixé ci-dessous).
   ===================================================================== */
process.env.TZ = 'Europe/Paris';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { charger } = require('./charger');

const MAINTENANT = '2026-11-30T10:00:00';
const TDA = charger(MAINTENANT);
const maintenant = new Date(MAINTENANT);
const json = v => JSON.parse(JSON.stringify(v)); // objets de la « bulle » → objets ordinaires
const iso = d => (d ? new Date(d).toISOString() : d);
const dans = h => new Date(maintenant.getTime() + h * 3600000).toISOString();

// ---------- 1. Cas précis ----------

test('récurrence mensuelle le 31 : passe au dernier jour des mois courts', () => {
  const regle = { unite: 'mois', intervalle: 1, ancre: new Date('2026-01-31T09:00:00').toISOString(), fin: null };
  const dates = json(TDA.recurrence.prochaines(regle, new Date('2026-01-31T10:00:00'), 3, 400).map(d => new Date(d).getDate()));
  assert.deepEqual(dates, [28, 31, 30]); // février, mars, avril
});

test('récurrence annuelle le 29 février : 28 février les années non bissextiles', () => {
  const regle = { unite: 'an', intervalle: 1, ancre: new Date('2028-02-29T09:00:00').toISOString(), fin: null };
  const d = new Date(TDA.recurrence.suivante(regle, new Date('2028-03-01T00:00:00')));
  assert.equal(d.getMonth() + 1 + '-' + d.getDate(), '2-28');
});

test("récurrence quotidienne : garde l'heure locale au changement d'heure", () => {
  const regle = { unite: 'jour', intervalle: 1, ancre: new Date('2026-03-27T08:00:00').toISOString(), fin: null };
  const heures = json(TDA.recurrence.prochaines(regle, new Date('2026-03-27T09:00:00'), 3, 10).map(d => new Date(d).getHours()));
  assert.deepEqual(heures, [8, 8, 8]); // 28, 29 (passage à l'heure d'été), 30 mars
});

test('rappels automatiques 1 h et 15 min avant l’échéance', () => {
  const t = { id: 'a', titre: 'Test', etiquettes: [], moment: 'partout', creeLe: dans(-1),
    echeance: dans(3), rappel: null, rappelEnvoye: false, faiteLe: null, reporteJusqua: null };
  const avant = json(TDA.rappels.aVenir([t])).filter(r => r.avant).map(r => r.avant);
  assert.deepEqual(avant, json(TDA.config.PRE_RAPPELS_MINUTES));
});

test('« C’est l’heure ! » à l’heure de l’échéance, même pour une tâche toute proche', () => {
  // Échéance dans 3 min (≈ 0,05 h) : les rappels « avant » sont déjà passés,
  // il reste seulement celui de l'heure même.
  const t = { id: 'b', titre: 'Test', etiquettes: [], moment: 'partout', creeLe: dans(-1),
    echeance: dans(0.05), rappel: null, rappelEnvoye: false, faiteLe: null, reporteJusqua: null };
  const liste = json(TDA.rappels.aVenir([t]));
  assert.deepEqual(liste.map(r => [r.quand, Boolean(r.aLHeure)]), [[t.echeance, true]]);
  // Pas de doublon si le rappel choisi tombe pile à l'échéance
  const t2 = { ...t, id: 'c', rappel: t.echeance };
  assert.equal(json(TDA.rappels.aVenir([t2])).length, 1);
});

test('rappels hors du moment de vie : décalés au début du créneau suivant', () => {
  // Lun. 30/11 10 h. Tâche « Travail » (9 h → 18 h en semaine), échéance
  // samedi 05/12 10 h : ses 3 rappels (9 h, 9 h 45, 10 h) tombent le
  // week-end → un seul « C'est le moment ! » lundi 07/12 à 9 h.
  const t = { id: 'm', titre: 'Travail', etiquettes: [], moment: 'travail', creeLe: dans(-1),
    echeance: new Date('2026-12-05T10:00:00').toISOString(), rappel: null, rappelEnvoye: false, faiteLe: null, reporteJusqua: null };
  const moments = TDA.config.MOMENTS_PAR_DEFAUT;
  const liste = json(TDA.rappels.aVenir([t], moments));
  assert.deepEqual(liste.map(r => [r.quand, r.avant || null, Boolean(r.aLHeure)]),
    [[new Date('2026-12-07T09:00:00').toISOString(), null, false]]);
  // Dans le créneau : rien ne change ; « N'importe quand » non plus.
  const dedans = { ...t, echeance: dans(3) };
  assert.equal(json(TDA.rappels.aVenir([dedans], moments)).length, 3);
  assert.equal(json(TDA.rappels.aVenir([{ ...t, moment: 'partout' }], moments)).length, 3);
  // Appli ouverte hors du moment : aucun bandeau, le rappel choisi attend.
  const choisi = { ...t, echeance: null, rappel: new Date('2026-11-29T10:00:00').toISOString() };
  const textes = [];
  TDA.rappels.verifierArrives([choisi], new Date('2026-11-29T12:00:00'), x => textes.push(x), moments);
  assert.deepEqual(textes, []);
  assert.equal(choisi.rappelEnvoye, false);
  TDA.rappels.verifierArrives([choisi], new Date('2026-11-30T09:00:00'), x => textes.push(x), moments);
  assert.equal(textes.length, 1);
});

test('cycle : une question chaque jour, et plus de silence après 3 « Pas encore »', () => {
  const c = TDA.cycle.creer({ dernierDebut: '2026-11-02', dureeCycle: 28, dureeRegles: 5 }, '2026-11-25');
  const types = [];
  for (let i = 0; i < 14; i++) {
    const jour = TDA.cycle.ajouter('2026-11-25', i);
    const q = TDA.cycle.questionDuJour(c, jour);
    types.push(q ? q.type : null);
    if (q) TDA.cycle.repondre(c, q, q.type === 'regles' ? 'pasEncore' : 'oui', jour);
    assert.equal(TDA.cycle.questionDuJour(c, jour), null, 'une seule question par jour');
  }
  // 25 → 29/11 : phase lutéale ; dès le 30/11 : « Tes règles ? » chaque jour.
  assert.deepEqual(types, [...Array(5).fill('phase'), ...Array(9).fill('regles')]);
  // Une notification par jour (aujourd'hui déjà répondu : à partir de demain).
  const notifs = TDA.cycle.notificationsAVenir(c, '2026-12-08');
  assert.equal(notifs.length, TDA.config.CYCLE.NOTIF_JOURS - 1);
});

test('ordre des priorités : ① urgent et important avant ② important avant ③ urgent', () => {
  const base = { moment: 'partout', creeLe: dans(-100), echeance: null, duree: 30, etapes: [] };
  const taches = [
    { ...base, id: 'u', titre: 'urgent', etiquettes: ['urgent'] },
    { ...base, id: 'i', titre: 'important', etiquettes: ['important'] },
    { ...base, id: 'ui', titre: 'les deux', etiquettes: ['urgent', 'important'] }
  ];
  assert.deepEqual(json(TDA.priorite.trier(taches, maintenant)).map(t => t.id), ['ui', 'i', 'u']);
});

test('tâche en cours : passe en tête, sauf si elle est faite ou reportée', () => {
  const base = { moment: 'partout', creeLe: dans(-100), echeance: null, duree: 30, etapes: [], faiteLe: null, reporteJusqua: null };
  const taches = [
    { ...base, id: 'ui', titre: 'les deux', etiquettes: ['urgent', 'important'] },
    { ...base, id: 'i', titre: 'important', etiquettes: ['important'] },
    // Commencée, et d'un autre moment de vie : absente de la liste « prête »
    { ...base, id: 'c', titre: 'commencée', etiquettes: [], moment: 'travail', commenceeLe: dans(-0.5) }
  ];
  const pretes = TDA.priorite.trier(taches.slice(0, 2), maintenant);
  const ordre = (liste) => json(TDA.priorite.enCoursEnTete(pretes, liste, maintenant)).map(t => t.id);
  assert.deepEqual(ordre(taches), ['c', 'ui', 'i']);
  // Sans tâche en cours : l'ordre des priorités (la 1ʳᵉ = la tâche du moment)
  assert.deepEqual(ordre(taches.slice(0, 2)), ['ui', 'i']);
  // Faite ou reportée : plus « en cours »
  assert.equal(TDA.priorite.estEnCours({ ...taches[2], faiteLe: dans(0) }, maintenant), false);
  assert.equal(TDA.priorite.estEnCours({ ...taches[2], reporteJusqua: dans(1) }, maintenant), false);
  // Commencée et déjà dans la liste : pas de doublon
  const deja = [{ ...taches[1], commenceeLe: dans(-0.1) }, taches[0]];
  assert.deepEqual(json(TDA.priorite.enCoursEnTete(TDA.priorite.trier(deja, maintenant), deja, maintenant)).map(t => t.id), ['i', 'ui']);
});

test('programme de la tâche du moment : change au bon moment, appli fermée', () => {
  // Lundi 30/11 10 h. Moment « Travail » : 9 h → 18 h en semaine (moments par défaut).
  const moments = TDA.config.MOMENTS_PAR_DEFAUT;
  const base = { creeLe: dans(-100), echeance: null, duree: 30, etapes: [], faiteLe: null, reporteJusqua: null, rappel: null };
  const taches = [
    { ...base, id: 'perso', titre: 'Perso', etiquettes: ['important'], moment: 'partout' },
    { ...base, id: 'travail', titre: 'Travail', etiquettes: ['urgent', 'important'], moment: 'travail' },
    // Reportée jusqu'à 12 h : elle revient à 12 h, en tête (① urgent et important)
    { ...base, id: 'report', titre: 'Reportée', etiquettes: ['urgent', 'important'], moment: 'partout', reporteJusqua: dans(2), echeance: dans(5) }
  ];
  const p = json(TDA.programme.calculer(taches, moments, true, maintenant));
  const quand = d => new Date(d).toTimeString().slice(0, 5) + ' ' + new Date(d).getDate();
  const resume = p.etapes.map(e => quand(e.des) + ' ' + e.ordre.map(([id]) => id).join(','));
  assert.equal(resume[0], '10:00 30 travail,perso');
  assert.ok(resume.includes('12:00 30 report,travail,perso'), 'fin du report à 12 h');
  assert.ok(resume.some(r => /^18:00 30 report,perso$/.test(r)), 'fin du travail à 18 h');
  assert.ok(resume.includes('09:00 1 report,travail,perso'), 'retour du travail le lendemain à 9 h');
  // Les étapes ne se répètent pas, et restent dans l'ordre du temps
  p.etapes.slice(1).forEach((e, i) => assert.ok(e.des > p.etapes[i].des));
  // Titres masqués (⚙️) : null, jamais le texte
  const masque = json(TDA.programme.calculer(taches, moments, false, maintenant));
  assert.deepEqual(Object.values(masque.titres), [null, null, null]);
  // Tâche commencée : notée « en cours » à chaque étape
  const commencee = taches.map(t => (t.id === 'perso' ? { ...t, commenceeLe: dans(-0.2) } : t));
  assert.ok(json(TDA.programme.calculer(commencee, moments, true, maintenant)).etapes.every(e => e.enCours === 'perso'));
});

test('une seule notification : les rappels font partie du programme', () => {
  // Échéance à 11 h : « Dans 15 min » à 10 h 45 et « C'est l'heure ! » à 11 h
  // (« Dans 1 h » tombe pile maintenant : déjà passé).
  const base = { creeLe: dans(-24), duree: 30, etapes: [], faiteLe: null, reporteJusqua: null, rappel: null, etiquettes: [], moment: 'partout' };
  const taches = [
    { ...base, id: 'a', titre: 'Ranger', echeance: dans(1) },
    { ...base, id: 'b', titre: 'Faite', echeance: dans(2), faiteLe: dans(-1) },
    // Récurrente : ses rappels portent l'identifiant de la TÂCHE (sans « ~1 »)
    { ...base, id: 'r', titre: 'Médicament', rappel: dans(3), recurrence: { unite: 'jour', intervalle: 1, ancre: dans(3), fin: null } }
  ];
  const p = json(TDA.programme.calculer(taches, TDA.config.MOMENTS_PAR_DEFAUT, false, maintenant));
  const resume = p.rappels.map(r => `${new Date(r.quand).toTimeString().slice(0, 5)} ${r.id} ${r.titre} — ${r.texte}`);
  assert.deepEqual(resume.slice(0, 3), ['10:45 a 🔔 Dans 15 min — Ranger', '11:00 a ⏰ C\'est l\'heure ! — Ranger', '12:00 r 🔔 Dans 1 h — Médicament']);
  assert.ok(p.rappels.every(r => r.id !== 'b'), 'pas de rappel pour une tâche faite');
  assert.ok(p.rappels.every((r, i) => !i || r.quand >= p.rappels[i - 1].quand), 'dans l\'ordre du temps');
  assert.ok(p.rappels.some(r => r.id === 'r' && r.quand > new Date(dans(24)).getTime()), 'récurrente : les jours suivants aussi');
  assert.deepEqual(p.aFaire, ['a', 'r']);
  // Titre long : envoyé EN ENTIER à la notification (le widget le coupe lui-même)
  const long = 'Appeler la mutuelle pour le remboursement des lunettes et de la consultation';
  const pLong = json(TDA.programme.calculer([{ ...taches[0], titre: long }], TDA.config.MOMENTS_PAR_DEFAUT, true, maintenant));
  assert.equal(pLong.titres.a, long);
  // Deux rappels à la même minute : un seul, qui annonce l'autre
  const deux = [taches[0], { ...base, id: 'c', titre: 'Courrier', echeance: dans(1) }];
  const groupes = json(TDA.programme.calculer(deux, TDA.config.MOMENTS_PAR_DEFAUT, true, maintenant)).rappels;
  assert.deepEqual(groupes.map(r => r.id + ' ' + r.titre + ' — ' + r.texte), ['a 🔔 Dans 15 min · + 1 autre rappel — Ranger', 'a ⏰ C\'est l\'heure ! · + 1 autre rappel — Ranger']);
});

// ---------- 2. Instantané (beaucoup de cas) ----------

function tachesVariees() {
  const etiquettes = [[], ['urgent'], ['important'], ['agreable'], ['urgent', 'important'], ['important', 'agreable']];
  const echeances = [null, -5, 2, 20, 60, 24 * 4, 24 * 8, 24 * 40];
  const durees = [null, 5, 15, 60, 120];
  const crees = [-1, -30, -24 * 5];
  const liste = [];
  let n = 0;
  for (const e of etiquettes) for (const ech of echeances) for (const d of durees) {
    const c = crees[n % crees.length];
    liste.push({
      id: 't' + n, titre: 'Tâche ' + n + (n % 7 === 0 ? ' <b>&"</b>' : ''), etiquettes: e,
      moment: ['partout', 'travail', 'perso'][n % 3], duree: d, creeLe: dans(c),
      echeance: ech === null ? null : dans(ech), rappel: n % 4 ? dans((n % 50) - 10) : null,
      rappelEnvoye: n % 9 === 0, faiteLe: n % 23 === 0 ? dans(-2) : null,
      reporteJusqua: n % 11 === 0 ? dans(3) : null, etapes: [], preRappelsFaits: []
    });
    n++;
  }
  return liste;
}

function reglesVariees() {
  const ancre = new Date('2026-11-10T08:30:00').toISOString();
  return [
    { unite: 'jour', intervalle: 1, ancre, fin: null },
    { unite: 'jour', intervalle: 3, ancre, fin: null },
    { unite: 'semaine', intervalle: 1, jours: [1, 3, 5], ancre, fin: null },
    { unite: 'semaine', intervalle: 2, jours: [0, 6], ancre, fin: null },
    { unite: 'semaine', intervalle: 1, jours: [], ancre, fin: null },
    { unite: 'mois', intervalle: 1, ancre: new Date('2026-08-31T09:00:00').toISOString(), fin: null },
    { unite: 'mois', intervalle: 3, ancre, fin: new Date('2027-06-01T00:00:00').toISOString() },
    { unite: 'an', intervalle: 1, ancre: new Date('2024-02-29T07:00:00').toISOString(), fin: null },
    { unite: 'jour', intervalle: 1, ancre, fin: new Date('2026-12-03T00:00:00').toISOString() }
  ];
}

function cyclesVaries() {
  const c1 = TDA.cycle.creer({ dernierDebut: '2026-11-20', dureeCycle: 28, dureeRegles: 5 }, '2026-11-30');
  const c2 = TDA.cycle.creer({ dernierDebut: '2026-10-01', dureeCycle: 32, dureeRegles: 4 }, '2026-11-30');
  const c3 = TDA.cycle.creer({ dernierDebut: '2026-09-02', dureeCycle: 26, dureeRegles: 6 }, '2026-11-30');
  TDA.cycle.ajouterPeriode(c3, '2026-09-28', '2026-10-03');
  TDA.cycle.ajouterPeriode(c3, '2026-10-25', '2026-10-30');
  return [c1, c2, c3];
}

function calculerTout() {
  const R = {};
  const taches = tachesVariees();
  const instants = [maintenant, new Date('2026-12-05T22:00:00'), new Date('2027-01-15T06:00:00')];
  R.priorite = instants.map(m => ({
    calculs: taches.map(t => [TDA.priorite.calculer(t, m), TDA.priorite.estNouvelle(t, m),
      TDA.priorite.estReportee(t, m), TDA.priorite.dureeAvecMarge(t)]),
    ordre: TDA.priorite.trier(taches, m).map(t => t.id)
  }));
  R.rappels = {
    aVenir: TDA.rappels.aVenir(taches),
    selonLesMoments: TDA.rappels.aVenir(taches, TDA.config.MOMENTS_PAR_DEFAUT),
    reference: taches.map(t => TDA.rappels.heureDeReference(t)),
    delais: [5, 15, 45, 60, 90, 120].map(TDA.rappels.delaiLisible)
  };
  R.recurrence = reglesVariees().map(r => ({
    libelle: TDA.recurrence.libelle(r),
    prochaines: TDA.recurrence.prochaines(r, maintenant, 12, 400).map(iso),
    premiere: iso(TDA.recurrence.premiere(r, maintenant)),
    premiereAujourdhui: iso(TDA.recurrence.premiere(r, maintenant, true)),
    finDeJournee: iso(TDA.recurrence.finDeJournee(new Date(r.ancre)))
  }));
  const moments = TDA.config.MOMENTS_PAR_DEFAUT;
  R.moments = [0, 3, 8, 9, 12, 17, 18, 23].flatMap(h => [1, 6].map(j => {
    const d = new Date(2026, 10, 29 + j, h, 30); // dim. 29/11 + j
    return TDA.moments.actifs(moments, d);
  }));
  R.cycle = cyclesVaries().map(c => {
    const jours = Array.from({ length: 45 }, (_, i) => TDA.cycle.ajouter('2026-11-15', i));
    return {
      phases: jours.map(j => TDA.cycle.phaseDuJour(c, j, '2026-11-30')),
      questions: jours.map(j => TDA.cycle.questionDuJour(c, j)),
      notifications: TDA.cycle.notificationsAVenir(c, '2026-11-30'),
      resume: TDA.cycle.resume(c, '2026-11-30'),
      durees: [TDA.cycle.dureeCycle(c), TDA.cycle.dureeRegles(c)]
    };
  });
  R.agenda = {
    elements: TDA.agenda.elements(taches, new Date('2026-11-23T00:00:00'), new Date('2027-01-10T23:59:59')),
    widget: [true, false].map(v => TDA.agenda.pourWidget(taches, v, maintenant)),
    widgetPriorites: [true, false].map(v => TDA.agenda.prioritesPourWidget(TDA.priorite.trier(taches.slice(0, 30), maintenant), v)),
    html: [{ mode: 'mois', jourChoisi: '2026-11-30' }, { mode: 'mois', jourChoisi: '2026-12-02' }, { mode: 'semaine', jourChoisi: '2026-11-30' }]
      .map(vue => ({ ...vue, aujourdhui: '2026-11-30' }))
      .map(vue => TDA.agenda.html(taches, cyclesVaries()[0], vue))
  };
  R.programme = [true, false].map(v => TDA.programme.calculer(taches, moments, v, maintenant));
  R.modeles = TDA.modeles.liste.map(m => {
    const r = { moment: 'partout' };
    for (const c of m.champs || []) {
      const d = typeof c.defaut === 'function' ? c.defaut() : c.defaut;
      r[c.id] = d !== undefined ? d : ({ date: '2026-12-15', heure: '09:00', nombre: 2, texte: 'Exemple ' + c.id, heures: ['08:00', '20:00'],
        jours: [1, 4], etiquettes: ['important'], moment: 'partout' })[c.type] ?? (c.options ? c.options[0].id : 'oui');
    }
    try { return { id: m.id, taches: m.construire(r) }; } catch (e) { return { id: m.id, erreur: e.message }; }
  });
  return json(R);
}

test('instantané : tous les calculs donnent les mêmes résultats qu’avant', () => {
  const fichier = path.join(__dirname, 'instantanes', 'calculs.json');
  const resultat = calculerTout();
  if (process.env.MAJ_INSTANTANES || !fs.existsSync(fichier)) {
    fs.writeFileSync(fichier, JSON.stringify(resultat, null, 1) + '\n');
    return;
  }
  const attendu = JSON.parse(fs.readFileSync(fichier, 'utf8'));
  for (const partie of Object.keys(attendu)) assert.deepEqual(resultat[partie], attendu[partie], 'partie « ' + partie + ' »');
});

test('rappels appli ouverte : le texte est transmis, la tâche notée « déjà rappelée »', () => {
  const textes = [];
  const t = { id: 'r', titre: 'Pilule', etiquettes: [], moment: 'partout', creeLe: dans(-5), echeance: null,
    rappel: dans(-0.1), rappelEnvoye: false, faiteLe: null, reporteJusqua: null };
  const u = { ...t, id: 's', titre: 'Dossier', rappel: null, echeance: dans(0.5) };
  assert.equal(TDA.rappels.verifierArrives([t, u], maintenant, x => textes.push(x)), true);
  assert.deepEqual(textes, ['⏰ Pilule', '🔔 Dans 1 h : Dossier']);
  assert.equal(t.rappelEnvoye, true);
  assert.equal(TDA.rappels.verifierArrives([t, u], maintenant, x => textes.push(x)), false); // rien deux fois
});

test('« On l\'adapte ? » : proposé au 3ᵉ report, puis pas avant 7 jours', () => {
  const t = { id: 'a', titre: 'Impôts', etapes: [], faiteLe: null };
  TDA.adaptation.compterReport(t); TDA.adaptation.compterReport(t);
  assert.equal(TDA.adaptation.aProposer(t, maintenant), false);           // 2 reports : pas encore
  TDA.adaptation.compterReport(t);
  assert.equal(TDA.adaptation.aProposer(t, maintenant), true);            // 3ᵉ report
  TDA.adaptation.noterProposee(t, maintenant);
  TDA.adaptation.compterReport(t);
  assert.equal(TDA.adaptation.aProposer(t, new Date(dans(24 * 6))), false); // déjà proposé il y a 6 jours
  assert.equal(TDA.adaptation.aProposer(t, new Date(dans(24 * 7))), true);  // 7 jours après : oui
  // Une adaptation repart de zéro ; une réponse vide ne change rien.
  assert.equal(TDA.adaptation.appliquer(t, 'grosse', { texte: '  ' }), false);
  assert.equal(TDA.adaptation.appliquer(t, 'grosse', { texte: 'Sortir le dossier' }), true);
  assert.equal(t.reports, 0);
  TDA.adaptation.appliquer(t, 'manque', { texte: 'le numéro fiscal' });
  assert.deepEqual(json(t.etapes).map(e => e.texte), ['Obtenir : le numéro fiscal', 'Sortir le dossier']);
  TDA.adaptation.appliquer(t, 'moment', { si: 'je finis mon café.', alors: 'j\'ouvre le dossier' });
  assert.equal(t.plan, 'Si je finis mon café, alors j\'ouvre le dossier.');
  assert.equal(TDA.adaptation.appliquer(t, 'moment', { si: 'x', alors: '' }), false);
  TDA.adaptation.appliquer(t, 'desagreable', { texte: 'avec ma playlist' });
  assert.equal(t.plan, '🎧 Je la fais avec ma playlist');
});

test('🤝 avec quelqu\'un : sort de la tâche du moment, rappel chaque semaine', () => {
  const base = { creeLe: dans(-100), echeance: null, duree: 30, etapes: [], faiteLe: null, rappel: null, etiquettes: ['important'], moment: 'partout' };
  const t = { ...base, id: 'aide', titre: 'Ranger la cave', reporteJusqua: dans(1), rappel: dans(1), reports: 3 };
  const u = { ...base, id: 'seule', titre: 'Arroser', reporteJusqua: null };
  TDA.adaptation.mettreAvecAide(t, ' Léa ', maintenant);
  assert.equal(t.aide.avec, 'Léa');
  assert.equal(t.reporteJusqua, null);
  assert.equal(t.rappel, null);                                            // le rappel du report est retiré
  const p = json(TDA.programme.calculer([t, u], TDA.config.MOMENTS_PAR_DEFAUT, true, maintenant));
  assert.deepEqual(p.etapes[0].ordre.map(([id]) => id), ['seule']);
  assert.equal(TDA.adaptation.messageAide(t), 'Coucou Léa ! Est-ce que tu pourrais m\'aider pour « Ranger la cave » ? On se cale un moment ensemble ?');
  // Lundi 30/11 10 h → samedi 5/12 10 h (par défaut), puis chaque semaine
  const r = json(TDA.adaptation.rappelsAVenir([t, u], {}, maintenant));
  assert.equal(r.length, 4);
  assert.deepEqual(r.map(x => new Date(x.quand).toString().slice(0, 21)),
    ['Sat Dec 05 2026 10:00', 'Sat Dec 12 2026 10:00', 'Sat Dec 19 2026 10:00', 'Sat Dec 26 2026 10:00']);
  assert.equal(r[0].nombre, 1);
  // Le jour même mais déjà passé → la semaine suivante
  assert.equal(TDA.adaptation.prochainRappel(1, '09:00', maintenant).getDate(), 7);
  assert.equal(TDA.adaptation.prochainRappel(1, '11:00', maintenant).getDate(), 30);
  // Coupé dans ⚙️, ou onglet vide : aucun rappel
  assert.deepEqual(json(TDA.adaptation.rappelsAVenir([t], { aideRappelActif: false }, maintenant)), []);
  TDA.adaptation.retirerAide(t);
  assert.deepEqual(json(TDA.adaptation.rappelsAVenir([t, u], {}, maintenant)), []);
});
