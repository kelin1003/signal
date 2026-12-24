import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 3,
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
