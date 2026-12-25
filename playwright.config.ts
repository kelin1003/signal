import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  // Hosted macOS machines share CPU between browser processes and the preview server.
  workers: process.env.CI ? 2 : 3,
  timeout: process.env.CI ? 60000 : 30000,
  expect: { timeout: process.env.CI ? 15000 : 5000 },
  use: {
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 1366, height: 960 },
    trace: 'retain-on-failure',
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'pnpm preview',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
  },
  projects: (['chromium', 'firefox', 'webkit'] as const).map(name => ({
    name,
    use: { browserName: name },
    testIgnore: [
      ...(name !== 'chromium' ? ['**/stories.spec.ts'] : []),
      ...(name !== 'chromium' || process.platform !== 'darwin' ? ['**/visual.spec.ts'] : []),
    ],
  })),
});
