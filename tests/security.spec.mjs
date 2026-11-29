import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

test('security headers are sent', async ({ request }) => {
  const r = await request.get('/');
  const h = r.headers();
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['content-security-policy']).toContain("script-src 'self'");
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['permissions-policy']).toContain('camera=(self)');
});

test('injected and third-party scripts are blocked', async ({ page }) => {
  await open(page, '/');
  await page.evaluate(() => {
    const a = document.createElement('script'); a.textContent = 'window.__pwned = 1'; document.body.appendChild(a);
    const b = document.createElement('script'); b.src = 'https://cdn.jsdelivr.net/npm/lodash/lodash.min.js'; document.body.appendChild(b);
  });
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.__pwned || window._ || 0)).toBe(0);
});

test('the hand-tracking engine is served by the site', async ({ request }) => {
  const r = await request.head('/mediapipe/wasm/vision_wasm_internal.wasm');
  expect(r.status()).toBe(200);
});

test('a malformed party code is ignored', async ({ page }) => {
  const errors = await open(page, '/cinema?party=../../evil');
  expect(errors).toEqual([]);
  await expect(page.locator('.party-chip')).toHaveCount(0);
});
