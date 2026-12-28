import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// The gallery is not a workspace package, so it uses the React version of @signal/react.
const modules = fileURLToPath(new URL('../../packages/react/node_modules/', import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  resolve: { alias: [{ find: /^(react|react-dom)(?=\/|$)/, replacement: modules + '$1' }] },
  // The development version of React gives warnings and runs each effect two times in StrictMode.
  define: { 'process.env.NODE_ENV': '"development"' },
  build: {
    outDir: '../../dist/react',
    emptyOutDir: true,
    rolldownOptions: {
      onwarn(warning, warn) {
        // 'use client' is for server frameworks. This bundle has no server part.
        if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning);
      },
    },
  },
});
