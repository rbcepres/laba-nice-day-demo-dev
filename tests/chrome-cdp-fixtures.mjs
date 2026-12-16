import { chromium, expect, test as base } from '@playwright/test';

export const test = base.extend({
  browser: [async ({}, use) => {
    const endpoint = process.env.LND_CHROME_CDP_ENDPOINT;
    if (!endpoint) throw new Error('LND Chrome CDP endpoint was not initialized');
    const browser = await chromium.connectOverCDP(endpoint, { timeout: 10000 });
    try { await use(browser); }
    finally { await browser.close(); }
  }, { scope: 'worker' }]
});

export { expect };
