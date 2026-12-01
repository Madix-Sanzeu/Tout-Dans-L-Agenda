// =====================================================================
// ESLint — le VÉRIFICATEUR AUTOMATIQUE du code (https://eslint.org)
// ---------------------------------------------------------------------
// Il relit le JavaScript et signale les erreurs probables : variable
// jamais utilisée, nom mal tapé, comparaison douteuse… Lancé par GitHub
// à chaque envoi (.github/workflows/verification.yml).
// Pour l'essayer sur un PC avec Node :
//   npm install --no-save eslint@10 @eslint/js@10 globals@16 && npx eslint .
// =====================================================================
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  { ignores: ['android/**', 'www/**', 'node_modules/**', 'pages/sw.js'] },
  js.configs.recommended,
  {
    // Le code de l'appli : scripts « classiques » du navigateur.
    files: ['js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: { ...globals.browser, TDA: 'writable' }
    },
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }], // === partout (sauf « == null », voulu)
      'no-var': 'error',                                // let / const seulement
      'prefer-const': 'error',
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      complexity: ['warn', 15],                         // fonction trop compliquée : à découper
      'max-lines-per-function': ['warn', { max: 60, skipBlankLines: true, skipComments: true }],
      'max-lines': ['warn', { max: 500, skipBlankLines: true, skipComments: true }]
    }
  },
  {
    // Les tests et ce fichier : Node.
    files: ['tests/**/*.js', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: { ...globals.node } }
  }
];
