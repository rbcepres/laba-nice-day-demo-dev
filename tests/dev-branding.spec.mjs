import { readFile } from 'node:fs/promises';
import { test, expect } from './chrome-cdp-fixtures.mjs';

const manifest = JSON.parse(await readFile(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
const serviceWorker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');

test('DEV install metadata uses distinct name and icons without changing PWA identity', async ({ page }) => {
  await page.goto('/');
  expect(manifest.name).toBe('Laba Nice Day DEV');
  expect(manifest.short_name).toBe('LND DEV');
  expect(manifest.start_url).toBe('./');
  expect(manifest.scope).toBe('./');
  expect(manifest.display).toBe('standalone');
  expect(Object.hasOwn(manifest, 'id')).toBe(false);
  expect(manifest.icons).toEqual([
    { src: 'dev-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'dev-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'dev-icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
    { src: 'dev-icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]);
  for (const icon of [...manifest.icons.map(item => item.src), 'dev-favicon.png']) {
    const response = await page.request.get(new URL(`/${icon}`, page.url()).href);
    expect(response.ok(), `${icon} should be served`).toBeTruthy();
    const bytes = await response.body();
    expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  }
  for (const icon of [...manifest.icons.map(item => item.src), 'dev-favicon.png']) {
    expect(serviceWorker).toContain(`./${icon}`);
  }
  expect(serviceWorker).toContain('lnd-demo-dev-v16.5.13-dev.2.2.26');
});

test('DEV header and installation icons are shown only on the DEV URL', async ({ page }) => {
  await page.setViewportSize({ width: 1097, height: 634 });
  await page.goto('/');
  const indicator = page.locator('#lndDevIndicator');
  await expect(indicator).toBeHidden();

  await page.evaluate(() => {
    history.replaceState(null, '', '/laba-nice-day-demo-dev/');
    window.lndApplyEnvironmentBranding();
  });
  await expect(indicator).toBeVisible();
  await expect(page).toHaveTitle('Laba Nice Day DEV');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /dev-favicon\.png$/);
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', /dev-icon-192\.png$/);
  const header = await page.locator('.top').boundingBox();
  const badge = await indicator.boundingBox();
  const session = await page.locator('#sessionMenuBtn').boundingBox();
  expect(badge).not.toBeNull();
  expect(badge.x).toBeGreaterThanOrEqual(0);
  expect(badge.x + badge.width).toBeLessThanOrEqual(header.x + header.width);
  expect(badge.x + badge.width).toBeLessThanOrEqual(session.x);

  await page.setViewportSize({ width: 390, height: 844 });
  const phoneHeader = await page.locator('.top').boundingBox();
  const phoneBadge = await indicator.boundingBox();
  const phoneSession = await page.locator('#sessionMenuBtn').boundingBox();
  expect(phoneBadge.x + phoneBadge.width).toBeLessThanOrEqual(phoneHeader.x + phoneHeader.width);
  expect(phoneBadge.x + phoneBadge.width).toBeLessThanOrEqual(phoneSession.x);

  await page.evaluate(() => {
    history.replaceState(null, '', '/laba-nice-day-demo/');
    window.lndApplyEnvironmentBranding();
  });
  await expect(indicator).toBeHidden();
  await expect(page).toHaveTitle('Laba Nice Day');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', './icon-192.png');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', './icon-192.png');
});


test('G01 DEV target keeps DEV install identity and excludes the Production custom-domain file', async ({ page }) => {
  await page.goto('/');
  expect(manifest.name).toBe('Laba Nice Day DEV');
  expect(manifest.short_name).toBe('LND DEV');
  expect(manifest.start_url).toBe('./');
  expect(manifest.scope).toBe('./');
  expect(manifest.icons.every(item => item.src.startsWith('dev-icon-'))).toBe(true);
  expect(serviceWorker).toContain('lnd-demo-dev-v16.5.13-dev.2.2.26');
  expect(await page.title()).toBe('Laba Nice Day');
  await expect(page.locator('#lndDevIndicator')).toBeHidden();
  const productionDomain = await page.request.get(new URL('/CNAME', page.url()).href);
  expect(productionDomain.status()).toBe(404);
  const assets = await page.evaluate(() => caches.keys());
  expect(assets).not.toContain('lnd-demo-v16.5.13-auth-deferred-1');
});
