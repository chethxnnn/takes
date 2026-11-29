import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

test('book a seat, rename the ticket, see it on the lobby board', async ({ page }) => {
  await open(page, '/cinema?film=udhaar');
  await page.locator('.seat.free').first().click();
  await page.fill('.bo-name', 'Kshitij');
  await page.locator('.bo-cta').click();
  await expect(page.locator('.bo-done .ticket')).toContainText('Kshitij');
  await page.getByRole('button', { name: /All films/ }).click();
  await expect(page.locator('.flap')).toContainText('KSHITIJ');
});

test('a rude name books as A guest', async ({ page }) => {
  await open(page, '/cinema?film=retrieval');
  await page.locator('.seat.free').first().click();
  await page.fill('.bo-name', 'Bhenchod');
  await expect(page.locator('#bo-name-msg')).toContainText('A guest');
  await page.locator('.bo-cta').click();
  await expect(page.locator('.bo-done .ticket')).toContainText('A guest');
});

test('BillDost sandbox runs all eight steps', async ({ page }) => {
  await open(page, '/try/billdost');
  for (let i = 0; i < 7; i++) {
    await page.getByRole('button', { name: 'Do it for me' }).click();
    await page.waitForTimeout(i === 4 ? 900 : 300);
  }
  await expect(page.getByText('That is the whole loop.', { exact: true })).toBeVisible();
});
