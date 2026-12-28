import { test, expect } from '@playwright/test';
import { replayMinutes, snapshot } from '@signal/incident-model';

// Each host gives the state of the shared model to the library. No host chooses a color.
test('no host shows stale or unknown evidence as healthy', async ({ page }) => {
  for (const minute of replayMinutes) {
    const { north } = snapshot(minute);
    await page.goto(`/report/${minute}.html`);
    const status = page.locator('h1 .sg-status');
    await expect(status).toHaveText(north.status);
    await expect(status).toHaveAttribute('data-state', north.status.toLowerCase());
    const healthy = await page.evaluate(() => {
      const probe = document.createElement('i');
      probe.style.color = 'var(--sg-success)';
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return [...document.querySelectorAll('h1 .sg-status, aside.sg-notice')].map(node => getComputedStyle(node).color === color);
    });
    expect(healthy).toEqual([north.status === 'Normal', north.status === 'Normal']);
  }
});

test('the alarm queue ranks by severity and writes text, not markup', async ({ page }) => {
  await page.goto('/alarms/');
  await expect(page.locator('#rows .sg-severity')).toHaveText(['Major', 'Minor', 'Warning', 'Warning']);
  await page.getByRole('searchbox').fill('<img src=x onerror=alert(1)>');
  await expect(page.locator('#empty')).toBeVisible();
  await expect(page.locator('#list img')).toHaveCount(0);
});
