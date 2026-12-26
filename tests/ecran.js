/* =====================================================================
   ecran.js — INSTANTANÉ DE L'ÉCRAN (l'appli ouverte dans Chrome sans écran)
   ---------------------------------------------------------------------
   Lancer : `node tests/ecran.js` (il faut Playwright et Chrome :
   `npm install --no-save playwright && npx playwright install chromium`).
   Le script ouvre index.html à une date FIGÉE (30/11/2026 10 h), fait un
   parcours type (exemple, « Pourquoi ? », modifier, réglages, assistant,
   onglet Agenda, suivi du cycle, « Je commence », « Pause », « C'est fait »,
   « Pas maintenant », « On l'adapte ? », onglet 🤝 « Ensemble », vacances) et
   enregistre le HTML de la page après chaque étape. Il compare avec
   tests/instantanes/ecran.json : si l'affichage a changé, il le dit.
   Changement VOULU ? Relancer avec MAJ_INSTANTANES=1, relire la différence.
   ===================================================================== */
const fs = require('fs');
const path = require('path');
/* global document, window */ // utilisé dans page.evaluate (s'exécute dans la page)
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/npm-tools/node_modules/playwright'); }

const FICHIER = path.join(__dirname, 'instantanes', 'ecran.json');
const MAINTENANT = new Date('2026-11-30T10:00:00+01:00');

// Les mêmes « hasards » à chaque lancement (identifiants des tâches…).
function hasardFixe() {
  let graine = 42;
  Math.random = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
}

// Les vacances : du 01/12 au 06/12 (départ demain), pendant, puis le retour.
async function vacances(page, noter, clic) {
  const allerAu = async (date) => { await page.clock.fastForward(new Date(date) - await page.evaluate(() => Date.now())); };
  // Trois tâches de plus : un ancien médicament SANS marque, une tâche
  // simple et une tâche « Travail » ⭐ à rendre pendant les vacances.
  await page.evaluate(() => {
    const base = { etiquettes: [], moment: 'partout', echeance: null, duree: null, rappel: null, rappelAvant: null, recurrence: null, etapes: [],
      rappelEnvoye: false, creeLe: '2026-11-20T09:00:00.000Z', faiteLe: null, reporteJusqua: null };
    const huit = '2026-12-01T07:00:00.000Z';
    window.TDA.ecran.etat.taches.push(
      { ...base, id: 'vieux', titre: 'Prendre le traitement', rappel: huit, recurrence: { unite: 'jour', intervalle: 1, jours: [], ancre: huit, fin: null } },
      { ...base, id: 'colis', titre: 'Rendre le colis', echeance: '2026-12-03T14:00:00.000Z' },
      { ...base, id: 'dossier', titre: 'Finir le dossier', etiquettes: ['important'], moment: 'travail', echeance: '2026-12-04T14:00:00.000Z' });
    window.TDA.ecran.sauverEtAfficher();
  });
  await clic('#onglet-taches');
  await clic('#bouton-reglages'); await clic('[data-page="vacances"]'); await noter('réglages : vacances (vide)');
  await clic('#bouton-nouvelles-vacances'); await clic('#formulaire-vacances button[type="submit"]'); await noter('vacances : dates manquantes');
  await page.fill('#champ-vacances-debut', '2026-12-01'); await page.fill('#champ-vacances-fin', '2026-12-06');
  await page.fill('#champ-vacances-nom', 'Montagne');
  await clic('#formulaire-vacances button[type="submit"]'); await noter('vacances : à voir avant de partir');
  await clic('#bouton-annuler-depart'); await clic('#bouton-fermer-reglages'); await noter('vacances : carte avant le départ');
  await clic('#zone-vacances [data-vacances="avant"]'); await clic('#formulaire-depart button[type="submit"]'); await noter('vacances : départ vu');
  await allerAu('2026-12-02T10:00:00+01:00'); await noter('vacances : pendant');
  await clic('#bouton-ajouter'); await noter('vacances : formulaire');
  await page.fill('#champ-titre', 'Trier les photos');
  await clic('#formulaire-tache button[type="submit"]'); await noter('vacances : tâche ajoutée, en pause');
  await clic('#bandeau button'); await noter('vacances : la garder');
  await clic('#onglet-agenda'); await noter('vacances : agenda');
  await clic('#onglet-taches');
  await allerAu('2026-12-07T10:00:00+01:00'); await noter('vacances : bon retour');
  await clic('#zone-vacances [data-vacances="retour"]'); await noter('vacances : reprise proposée');
  await clic('#formulaire-retour button[type="submit"]'); await noter('vacances : reprise validée');
}

async function parcours(page) {
  const etapes = [];
  const noter = async (nom) => {
    // Sans les balises <script> ni les commentaires : seul compte ce qui s'affiche.
    const html = await page.evaluate(() => document.body.innerHTML
      .replace(/<script[^>]*><\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' '));
    etapes.push({ etape: nom, html });
  };
  const clic = async (selecteur) => { await page.click(selecteur); await page.clock.runFor(50); };

  await noter('démarrage (vide)');
  await clic('[data-action="exemple"]'); await noter('exemple chargé');
  await clic('#maintenant [data-action="modifier"], #liste [data-action="modifier"]'); await noter('formulaire modifier');
  await clic('#bouton-annuler');
  await clic('#bouton-ajouter'); await noter('formulaire nouvelle tâche');
  await page.fill('#champ-titre', 'Appeler le garage');
  await clic('#formulaire-tache button[type="submit"], #formulaire-tache [value="ok"], #bouton-enregistrer'); await noter('tâche ajoutée');
  await clic('#liste [data-action="raisons"]'); await noter('pourquoi ce rang');
  await clic('#bouton-ajouter-recurrent'); await noter('assistant');
  await clic('[data-modele]'); await noter('assistant modèle 1');
  // Remplit les questions de l'assistant et crée la série.
  await page.$$eval('#champs-modele input[type="text"]', l => l.forEach(e => { e.value = 'Test'; e.dispatchEvent(new Event('input', { bubbles: true })); }));
  await page.$$eval('#champs-modele input[type="date"]', l => l.forEach(e => { e.value = '2026-12-12'; e.dispatchEvent(new Event('input', { bubbles: true })); }));
  await page.clock.runFor(50); await noter('assistant rempli');
  await clic('#bouton-creer-recurrent'); await noter('série créée');
  await clic('#liste-recurrentes summary, details:has(#liste-recurrentes) > summary').catch(() => {});
  await clic('#liste-recurrentes [data-action="modifier"]'); await noter('modifier une récurrente');
  await clic('#bouton-supprimer'); await noter('supprimer une tâche');
  if (await page.isVisible('#bouton-confirmation-oui')) { await clic('#bouton-confirmation-oui'); await noter('tâche supprimée'); }
  await noter('fenêtres ouvertes avant réglages');
  while (await page.$('dialog[open]')) { await page.keyboard.press('Escape'); await page.clock.runFor(50); }
  await clic('#bouton-reglages'); await noter('réglages (accueil à tuiles)');
  await clic('[data-page="moments"]'); await noter('réglages : moments de vie');
  await clic('[data-reglage="ajouter-plage"]'); await clic('#bouton-nouveau-moment'); await noter('réglages : plage et moment ajoutés');
  await clic('#bouton-retour-reglages'); await noter('réglages : retour à l\'accueil');
  await clic('[data-page="notifications"]'); await noter('réglages : rappels et notifications');
  await page.keyboard.press('Escape'); await page.clock.runFor(50); await noter('réglages : touche retour → accueil');
  await clic('[data-page="developpement"]'); await noter('réglages : développement');
  await clic('#bouton-dev-tache-test'); await noter('développement : tâche test ajoutée');
  await clic('#bouton-fermer-reglages'); await noter('réglages fermés');
  await clic('#bouton-reglages'); await clic('[data-page="cycle"]');
  await clic('#bouton-activer-cycle'); await noter('activation du cycle');
  await page.fill('#champ-cycle-debut', '2026-11-20');
  await page.check('#champ-cycle-accord');
  await clic('#formulaire-cycle button[type="submit"]'); await noter('cycle activé');
  await clic('#bouton-fermer-reglages');
  await clic('#onglet-agenda'); await noter('agenda mois');
  await clic('[data-vue="semaine"], [data-mode="semaine"]'); await noter('agenda semaine');
  await clic('[data-action="agenda-suivant"]'); await noter('agenda semaine suivante');
  await clic('[data-action="agenda-precedent"]'); await clic('[data-action="agenda-precedent"]'); await noter('agenda semaine précédente');
  await clic('[data-action="agenda-aujourdhui"]').catch(() => {});
  await clic('[data-vue="mois"]'); await clic('[data-action="agenda-jour"]'); await noter('agenda jour choisi');
  await clic('#onglet-taches');
  await clic('#maintenant [data-action="commencer"]'); await noter('je commence (tâche en cours)');
  await clic('#maintenant [data-action="pause"]'); await page.clock.runFor(5000); await noter('pause');
  await clic('#maintenant [data-action="reporter"]'); await noter('pas maintenant');
  await page.keyboard.press('Escape'); await page.clock.runFor(50);
  await clic('#maintenant [data-action="faire"]'); await noter("c'est fait");
  await page.clock.runFor(5000); await noter('après 5 s');
  await clic('#bouton-reglages'); await clic('[data-page="sauvegarde"]'); await clic('#bouton-exporter'); await noter('sauvegarde');
  await page.keyboard.press('Escape'); await page.clock.runFor(50);
  await clic('#bouton-fermer-reglages');
  // « On l'adapte ? » : 3 « Pas maintenant » de suite sur la même tâche
  // (« Annuler » du bandeau la fait revenir aussitôt).
  const troisReports = async () => {
    for (let i = 0; i < 3; i++) {
      await clic('#maintenant [data-action="reporter"]'); await clic('#choix-report [data-minutes]');
      if (i < 2) await clic('#bandeau button');
    }
  };
  await troisReports(); await noter("on l'adapte ?");
  await clic('[data-blocage="aide"]'); await noter('adapter : avec quelqu\'un');
  await page.fill('#champ-adaptation-texte', 'Léa');
  await clic('#bouton-valider-adaptation'); await noter('rangée avec quelqu\'un');
  await troisReports();
  await clic('[data-blocage="moment"]'); await noter('adapter : si… alors…');
  await page.fill('#champ-adaptation-si', 'je finis mon café');
  await page.fill('#champ-adaptation-alors', 'je commence');
  await clic('#bouton-valider-adaptation'); await clic('#bandeau button').catch(() => {}); await noter('plan si… alors… sur la carte');
  await clic('#onglet-aide'); await noter('onglet avec quelqu\'un');
  await clic('[data-aide="prevenir"]'); await noter('prévenir (navigateur)');
  await clic('[data-aide="remettre"]'); await noter('remise dans mes tâches');
  await clic('#bouton-reglages'); await clic('[data-page="notifications"]');
  await page.selectOption('#choix-aide-jour', '1'); await page.clock.runFor(50); await noter('réglage du rappel de la semaine');
  await page.keyboard.press('Escape'); await page.clock.runFor(50);
  await clic('#bouton-fermer-reglages');
  await vacances(page, noter, clic);
  return etapes;
}

(async () => {
  const navigateur = await playwright.chromium.launch();
  const page = await navigateur.newPage({ locale: 'fr-FR', timezoneId: 'Europe/Paris', viewport: { width: 400, height: 860 } });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') erreurs.push(m.text()); });
  await page.addInitScript(hasardFixe);
  await page.clock.install({ time: MAINTENANT });
  await page.clock.pauseAt(MAINTENANT);
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.clock.runFor(100);
  let etapes;
  try { etapes = await parcours(page); } finally { await navigateur.close(); }
  if (erreurs.length) { console.error('❌ Erreurs dans la page :\n' + erreurs.join('\n')); process.exitCode = 1; }

  if (process.env.MAJ_INSTANTANES || !fs.existsSync(FICHIER)) {
    fs.writeFileSync(FICHIER, JSON.stringify(etapes, null, 1) + '\n');
    console.log('📸 Instantané enregistré (' + etapes.length + ' étapes).');
    return;
  }
  const attendu = JSON.parse(fs.readFileSync(FICHIER, 'utf8'));
  let differences = 0;
  attendu.forEach((a, i) => {
    const r = etapes[i];
    if (!r || r.html !== a.html) {
      differences++;
      const h = r ? r.html : '';
      let k = 0; while (k < a.html.length && a.html[k] === h[k]) k++;
      console.error(`❌ Étape « ${a.etape} » différente, vers :\n   avant : …${a.html.slice(Math.max(0, k - 80), k + 120)}…\n   après : …${h.slice(Math.max(0, k - 80), k + 120)}…`);
    }
  });
  if (differences) process.exitCode = 1;
  else console.log('✅ Écran identique sur les ' + attendu.length + ' étapes.');
})();
