import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/**', 'node_modules/**', '.firebase/**', '.wrangler/**', '.worker/**', '.anda-local/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser }
    },
    rules: {
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }]
    }
  },
  {
    files: ['server/**/*.js','tests/**/*.js'],
    languageOptions: { ecmaVersion:2023, sourceType:'module', globals:{...globals.node,...globals.serviceworker} }
  },
  {
    files:['public/sw.js'],
    languageOptions:{ globals:globals.serviceworker }
  },
  {
    files: ['*.config.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.node } }
  }
];
