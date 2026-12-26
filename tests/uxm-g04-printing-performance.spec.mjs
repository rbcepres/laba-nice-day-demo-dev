import { test, expect } from './chrome-cdp-fixtures.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

async function ownerSession(page) {
  const enabled = await page.evaluate(() => window.LND_RELEASE_CONFIG?.authenticationEnabled === true);
  if (enabled) {
    await page.evaluate(async () => {
      const owner = state.users.find(user => user.role === 'owner');
      owner.credential = await window.lndLocalAuthCrypto.makeVerifier('7654321');
      owner.pinSetupRequired = false; owner.mustChangePin = false;
      owner.authFailures = 0; owner.authLockedUntil = 0;
      state.authDefaultsVersion = 6; state.authBootstrapRequired = false;
      state.session = { userId: owner.id, shiftUserId: owner.id, shiftStart: Date.now(), locked: false };
      save();
    });
    await page.reload();
    await expect(page.locator('#authOverlay')).toBeHidden();
  } else {
    await page.evaluate(() => {
      const owner = state.users.find(user => user.role === 'owner');
      state.session = { userId: owner.id, shiftUserId: owner.id, shiftStart: Date.now(), locked: false };
      save();
    });
    await page.reload();
    await expect(page.locator('#authOverlay')).toBeHidden();
  }
}

test('G04-B establishes a synthetic receipt and label generation timing baseline', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  const jobs = [];
  await page.route('http://127.0.0.1:8765/**', route => {
    const endpoint = new URL(route.request().url()).pathname;
    if (endpoint === '/job') jobs.push({ bodyChars: route.request().postData()?.length || 0, at: Date.now() });
    const body = endpoint === '/status' ? { ready: true, savedPrinter: 'Synthetic performance printer' } : { ok: true, complete: true };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const transaction = {
    id: 'SYN-G04-PERF-01', customer: 'Synthetic Performance Customer', phone: '09170000404',
    createdAt: Date.now(), total: 2400,
    items: Array.from({ length: 24 }, (_, i) => [`Synthetic Service ${i + 1}`, 1, 100]),
    charges: [{ name: 'Initial order', amount: 2400 }],
    payments: [{ paymentId: 'synthetic-payment', method: 'Cash', amount: 2400, tendered: 2400, change: 0 }],
    loads: [{ id: 'SYN-G04-PERF-LOAD-01', serviceId: 'regular', weightKg: 5, consumables: {}, note: 'Synthetic print baseline' }]
  };
  const receiptOpenAt = Date.now();
  await page.evaluate(t => window.btPrintReceipt(t, { copies: 1 }), transaction);
  await expect(page.locator('#genericModalBox[data-uxm-variant="preview"]')).toBeVisible();
  const receiptPreviewReadyMs = Date.now() - receiptOpenAt;
  const receiptSendAt = Date.now();
  await expect(page.locator('#btPreviewPrint')).toBeEnabled();
  await page.locator('#btPreviewPrint').click();
  await expect(page.locator('#genericModal')).toBeHidden();
  await expect(page.locator('#toast')).toContainText('Android Printer Bridge acknowledged receipt');
  await expect(page.locator('#toast')).toContainText('physical output not confirmed');
  const receiptAcknowledgedMs = Date.now() - receiptSendAt;
  const labelOpenAt = Date.now();
  await page.evaluate(t => window.printLoadLabel(t, t.loads[0]), transaction);
  await expect(page.locator('#genericModalBox[data-uxm-variant="preview"]')).toBeVisible();
  const labelPreviewReadyMs = Date.now() - labelOpenAt;
  await expect(page.locator('#btLabelPreviewNext')).toBeEnabled();
  const labelSendAt = Date.now();
  await page.locator('#btLabelPreviewNext').click();
  await expect(page.locator('#genericModal')).toBeHidden();
  await expect(page.locator('#toast')).toContainText('Android Printer Bridge acknowledged 1 load label');
  const labelAcknowledgedMs = Date.now() - labelSendAt;
  const metrics = { candidate: await page.evaluate(() => window.LND_RELEASE_CONFIG.candidateId), receiptPreviewReadyMs, receiptAcknowledgedMs, labelPreviewReadyMs, labelAcknowledgedMs, syntheticBridgeJobs: jobs.map(({ bodyChars }) => ({ base64Characters: bodyChars })), synthetic: true, hardwareOutput: false };
  expect(jobs).toHaveLength(2);
  expect(jobs.every(job => job.bodyChars > 0)).toBe(true);
  const dir = path.resolve(process.env.LND_TEST_ARTIFACTS || 'artifacts/tablet-ux/uxm-g04-printing');
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'printing-performance-baseline.json'), JSON.stringify(metrics, null, 2) + '\n');
  console.info('[LND G04 print performance baseline]', metrics);
});
