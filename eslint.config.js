import js from '@eslint/js';
import ts from 'typescript-eslint';
import globals from 'globals';
import signal from '@signal/tools/eslint';

export default [
  { ignores: ['artifacts/**','**/dist/**','**/node_modules/**','**/test-results/**','**/playwright-report/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  { languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  { ...signal.configs.recommended, files: ['apps/**', 'examples/**', 'stories/**'].map(path => path + '/*.{js,mjs,ts,tsx}') },
  {
    files: ['packages/ui/src/**/*.ts','packages/incident-model/src/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ regex: '^(?!\\./)', message: 'Keep the library and model self-contained. Review new runtime dependencies in an ADR.' }],
      }],
    },
  },
  {
    files: ['packages/react/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ regex: '^(?!\\./|react$|@signal/ui(/(trend|topology))?$)', message: 'Import only React, the public entries of @signal/ui and files of this package.' }],
      }],
      // A component takes a property out of the rest, so that it does not reach the native element.
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
  {
    files: ['apps/**/*.{ts,tsx,js,mjs}', 'stories/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: ['**/packages/**', '@signal/*/src/*', '@signal/*/dist/*'],
      }],
    },
  },
];
