import signal from '@signal/tools/eslint';
import typescript from 'typescript-eslint';

export default [
  { ignores: ['dist'] },
  { files: ['**/*.{ts,tsx,jsx}'], languageOptions: { parser: typescript.parser } },
  signal.configs.recommended,
];
