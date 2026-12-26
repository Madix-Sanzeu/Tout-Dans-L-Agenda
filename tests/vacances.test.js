/* =====================================================================
   vacances.test.js — TESTS DES PÉRIODES DE VACANCES (js/vacances.js)
   ---------------------------------------------------------------------
   Vérifie la règle « gardée ou en pause », puis qu'elle est la même
   partout : tâche du moment, rappels, widget, onglet 🤝.
   Lancer : `node --test tests/*.test.js`
   ===================================================================== */
process.env.TZ = 'Europe/Paris';
const test = require('node:test');
const assert = require('node:assert/strict');
const { charger } = require('./charger');

// Lundi 30/11/2026, 10 h. Vacances du lun. 7 au dim. 13/12, « Travail » coupé.
const TDA = charger('2026-11-30T10:00:00');
const maintenant = new Date('2026-11-30T10:00:00');
const V = [{ id: 'v', nom: 'Repos', debut: '2026-12-07', fin: '2026-12-13', momentsEnPause: ['travail'] }];
const moments = TDA.config.MOMENTS_PAR_DEFAUT;
const json = v => JSON.parse(JSON.stringify(v));
const iso = texte => new Date(texte).toISOString();
const PENDANT = new Date('2026-12-09T10:00:00');
const base = { titre: 'T', etiquettes: [], moment: 'partout', creeLe: iso('2026-11-20T10:00:00'), echeance: null, duree: 30,
  rappel: null, rappelEnvoye: false, faiteLe: null, reporteJusqua: null, etapes: [] };
const important = { ...base, etiquettes: ['important'] };
const chaque = (unite, ancre, jours = []) => ({ unite, intervalle: 1, jours, ancre: iso(ancre), fin: null });
const enPause = (t, date = PENDANT, vacances = V) => TDA.vacances.estEnPause(t, vacances, date);

test('gardée ou en pause : ⭐, urgent, travail, case « Garder », médicament', () => {
  assert.equal(enPause(base), true);
  assert.equal(enPause(important), false);
  assert.equal(enPause({ ...base, etiquettes: ['urgent'], echeance: iso('2026-12-09T18:00:00') }), true);
  assert.equal(enPause({ ...important, moment: 'travail' }), true);
  assert.equal(enPause({ ...important, moment: 'travail', gardeeEnVacances: true }), false);
  // Un médicament n'est JAMAIS en pause, même sans ⭐ et rangé dans « Travail »
  assert.equal(enPause({ ...base, moment: 'travail', medicament: true }), false);
  // Commencée pendant les vacances : gardée ; oubliée « en cours » avant : en pause
  assert.equal(enPause({ ...base, commenceeLe: iso('2026-12-08T09:00:00') }), false);
  assert.equal(enPause({ ...base, commenceeLe: iso('2026-12-04T09:00:00') }), true);
});

test('l\'assistant 💊 marque ses tâches « medicament »', () => {
  const modele = TDA.modeles.liste.find(m => m.id === 'medicament');
  const taches = modele.construire({ nom: 'X', frequence: 'tous', debut: '2026-12-01', heures: ['08:00', '20:00'], duree: 'sans' });
  assert.equal(taches.length, 2);
  assert.ok(taches.every(t => t.medicament === true));
});

test('premier et dernier jour inclus, à minuit pile ; périodes qui se chevauchent', () => {
  const a = texte => enPause(base, new Date(texte));
  assert.deepEqual(['2026-12-06T23:59:59', '2026-12-07T00:00:00', '2026-12-13T23:59:59', '2026-12-14T00:00:00'].map(a), [false, true, true, false]);
  assert.deepEqual(json(TDA.vacances.bornes(V)).map(b => new Date(b).toString().slice(0, 21)), ['Mon Dec 07 2026 00:00', 'Mon Dec 14 2026 00:00']);
  // Changement d'heure (25/10/2026) : toujours minuit, heure locale
  const octobre = [{ debut: '2026-10-24', fin: '2026-10-25', momentsEnPause: [] }];
  assert.ok(json(TDA.vacances.bornes(octobre)).every(b => new Date(b).getHours() === 0));
  // En pause dès qu'UNE des périodes en cours la met en pause
  const sansCoupure = { ...V[0], momentsEnPause: [] };
  const travail = { ...important, moment: 'travail' };
  assert.equal(enPause(travail, PENDANT, [sansCoupure]), false);
  assert.equal(enPause(travail, PENDANT, [sansCoupure, V[0]]), true);
});

test('rappels : silence pendant la pause, y compris un rappel décalé dedans', () => {
  const quand = (t, vacances = V) => json(TDA.rappels.aVenir([{ ...t, id: 'a' }], moments, maintenant, vacances)).map(r => r.quand);
  assert.equal(quand({ ...base, echeance: iso('2026-12-09T15:00:00') }).length, 0);
  assert.equal(quand({ ...important, echeance: iso('2026-12-09T15:00:00') }).length, 3);
  assert.equal(quand({ ...base, echeance: iso('2026-12-15T15:00:00') }).length, 3);
  // Travail, échéance sam. 5/12 : décalée à lun. 7/12 9 h, donc pendant la pause
  const samedi = { ...base, moment: 'travail', echeance: iso('2026-12-05T10:00:00') };
  assert.equal(quand(samedi, []).length, 1);
  assert.equal(quand(samedi).length, 0);
});

test('rappels récurrents : reprennent au retour, même après de longues vacances', () => {
  const t = { ...base, id: 'r', rappel: iso('2026-12-01T09:00:00'), recurrence: chaque('jour', '2026-12-01T09:00:00') };
  const longues = [{ debut: '2026-12-02', fin: '2026-12-20', momentsEnPause: [] }];
  const jours = json(TDA.rappels.aVenir([t], moments, maintenant, longues)).filter(r => !r.avant).map(r => r.quand.slice(0, 10));
  assert.deepEqual(jours.slice(0, 3), ['2026-12-01', '2026-12-21', '2026-12-22']);
  // Le médicament, lui, sonne tous les jours
  const m = json(TDA.rappels.aVenir([{ ...t, medicament: true }], moments, maintenant, longues)).filter(r => !r.avant).map(r => r.quand.slice(0, 10));
  assert.deepEqual(m.slice(0, 4), ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
});

test('appli ouverte : pas de bandeau pendant la pause, ni en rafale au retour', () => {
  const t = { ...base, rappel: iso('2026-12-09T09:00:00') };
  const g = { ...important, titre: 'Gardée', rappel: iso('2026-12-09T09:00:00') };
  const textes = [];
  const verifier = date => TDA.rappels.verifierArrives([t, g], new Date(date), x => textes.push(x), moments, V);
  verifier('2026-12-09T09:01:00');
  assert.deepEqual(textes, ['⏰ Gardée']);
  verifier('2026-12-14T09:00:00');
  assert.deepEqual(textes, ['⏰ Gardée']);
  assert.equal(t.rappelEnvoye, true);
});

test('tâche du moment : change au départ et au retour, bien après les 48 h', () => {
  const taches = [{ ...base, id: 'simple' }, { ...important, id: 'etoile' }, { ...important, id: 'boulot', moment: 'travail' }];
  const p = json(TDA.programme.calculer(taches, moments, true, maintenant, V));
  // L'étape jouée par Java à une date = la dernière déjà commencée
  const ids = texte => p.etapes.filter(e => e.des <= new Date(texte).getTime()).pop().ordre.map(([id]) => id).sort();
  assert.deepEqual(ids('2026-11-30T10:00:00'), ['boulot', 'etoile', 'simple']);
  assert.deepEqual(ids('2026-12-07T00:00:00'), ['etoile']);
  assert.deepEqual(ids('2026-12-07T10:00:00'), ['etoile']);
  assert.deepEqual(ids('2026-12-13T12:00:00'), ['etoile']);
  assert.deepEqual(ids('2026-12-14T00:00:00'), ['etoile', 'simple']);
  assert.deepEqual(ids('2026-12-14T10:00:00'), ['boulot', 'etoile', 'simple']);
  p.etapes.slice(1).forEach((e, i) => assert.ok(e.des > p.etapes[i].des));
  // Une tâche oubliée « en cours » avant le départ ne reste pas affichée
  const oubliee = [{ ...base, id: 'o', commenceeLe: iso('2026-11-30T09:00:00') }];
  assert.equal(TDA.programme.etapeA(oubliee, moments, maintenant, V).enCours, 'o');
  assert.equal(TDA.programme.etapeA(oubliee, moments, PENDANT, V).enCours, null);
});

test('widget et rappel 🤝 : les tâches en pause n\'y sont pas', () => {
  const taches = [{ ...base, id: 'a', echeance: iso('2026-12-09T15:00:00') }, { ...important, id: 'b', echeance: iso('2026-12-09T16:00:00') }];
  assert.deepEqual(json(TDA.agenda.pourWidget(taches, true, PENDANT, V)).map(e => e.id), ['b']);
  const aide = { ...base, aide: { avec: 'Léa' } };
  const samedis = json(TDA.adaptation.rappelsAVenir([aide], {}, maintenant, V)).map(r => r.quand.slice(0, 10));
  assert.deepEqual(samedis, ['2026-12-05', '2026-12-19', '2026-12-26']);   // pas le 12
});

test('récurrente en pause : la fréquente saute à la date suivante, la rare attend', () => {
  const rappel = iso('2026-12-13T09:00:00');
  const saute = (t, prochaine) => TDA.vacances.sauterDate({ ...t, rappel }, new Date(prochaine), V);
  assert.equal(saute(base, '2026-12-14T09:00:00'), true);
  assert.equal(saute(base, '2026-12-20T09:00:00'), true);
  assert.equal(saute(base, '2027-01-13T09:00:00'), false);
  assert.equal(saute(important, '2026-12-14T09:00:00'), false);
});
