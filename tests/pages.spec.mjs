import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

const ROUTES = ['/', '/edit/pilot', '/edit/making', '/cut', '/card', '/press', '/lab', '/multiverse', '/try/billdost',
  '/cinema', '/cinema?trailer=1', '/cinema?film=original', '/cinema?film=repository', '/cinema?film=udhaar', '/cinema?film=engineers-cut',
  '/cinema?film=peak-hour', '/cinema?film=retrieval', '/cinema?film=cut-to-the-beat', '/cinema?film=passphrase',
  '/remote/ABC123', '/read', '/read/resume', '/read/letter', '/for/acme-labs', '/admin'];

for (const r of ROUTES) {
  test(`loads ${r} with no errors`, async ({ page }) => {
    const errors = await open(page, r);
    expect(errors, errors.join('\n')).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    expect(overflow, 'page scrolls sideways').toBe(false);
  });
}
