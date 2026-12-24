import js from '@eslint/js';
import ts from 'typescript-eslint';
import globals from 'globals';

export default [
  { ignores: ['**/dist/**','**/node_modules/**','**/test-results/**','**/playwright-report/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  { languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  {
    files: ['packages/ui/src/**/*.ts','packages/incident-model/src/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ regex: '^(?!\\./)', message: 'Keep the library and model self-contained. Review new runtime dependencies in an ADR.' }],
      }],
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
