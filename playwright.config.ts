import { defineConfig } from '@playwright/test';

const port = process.env.SIGNAL_PORT ?? '4173';
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  forbidOnly: Boolean(process.env.CI),
  // CI shards run on different machines, so each one keeps its own report.
  reporter: process.env.CI ? [['github'], ['line'], ['html', { open: 'never' }]] : 'list',
  // Hosted macOS machines share CPU between browser processes and the preview server.
  workers: process.env.CI ? 2 : 3,
  timeout: process.env.CI ? 60000 : 30000,
  expect: { timeout: process.env.CI ? 15000 : 5000 },
  use: {
    baseURL: origin,
    viewport: { width: 1366, height: 960 },
    trace: 'retain-on-failure',
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'pnpm preview',
    url: origin,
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
