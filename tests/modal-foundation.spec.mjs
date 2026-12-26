import { test, expect } from './chrome-cdp-fixtures.mjs';
import { mkdirSync } from 'node:fs';

async function ownerSession(page) {
  const authEnabled = await page.evaluate(() => window.LND_RELEASE_CONFIG?.authenticationEnabled === true);
  if (authEnabled) {
    await page.evaluate(async () => {
      const owner = state.users.find(user => user.role === 'owner');
      owner.credential = await window.lndLocalAuthCrypto.makeVerifier('7654321');
      owner.pinSetupRequired = false;
      owner.mustChangePin = false;
      owner.authFailures = 0;
      owner.authLockedUntil = 0;
      state.authDefaultsVersion = 6;
      state.authBootstrapRequired = false;
      state.session = { userId: owner.id, shiftUserId: owner.id, shiftStart: Date.now(), locked: false };
      save();
    });
    await page.reload();
    await expect(page.locator('#authOverlay')).toBeHidden();
    return;
  }
  await page.evaluate(() => {
    const owner = state.users.find(user => user.role === 'owner');
    state.session = { userId: owner.id, shiftUserId: owner.id, shiftStart: Date.now(), locked: false };
    save();
  });
  await page.reload();
  await expect(page.locator('#authOverlay')).toBeHidden();
}

test('opt-in dialog variants render semantic title, description and persistent actions', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  await page.evaluate(() => { window.openLndDialog({
    variant: 'operational', context: 'Synthetic test load', title: 'Confirm task',
    description: 'This explains the task before it is confirmed.',
    contentHtml: '<label for="uxm-test-input">Amount</label><input id="uxm-test-input" value="15">',
    actionsHtml: '<div class="actions"><button class="secondary">Cancel</button><button class="primary">Confirm task</button></div>',
    initialFocus: '#uxm-test-input'
  }); });
  const dialog = page.locator('#genericModalBox');
  await expect(dialog).toHaveAttribute('role', 'dialog');
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(dialog).toHaveAttribute('data-uxm-variant', 'operational');
  await expect(dialog).toHaveAttribute('aria-labelledby', /uxm-dialog-title-/);
  await expect(dialog).toHaveAttribute('aria-describedby', /uxm-dialog-description-/);
  await expect(page.locator('#uxm-test-input')).toBeFocused();
  await expect(dialog.locator('.uxm-dialog__footer')).toBeVisible();
  await expect(dialog.locator('.uxm-dialog__content')).toBeVisible();
});

test('dialog traps keyboard focus and preserves the default safe Escape behavior', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  await page.evaluate(() => { window.openLndDialog({
    variant: 'form', title: 'Synthetic account form', contentHtml: '<input id="uxm-first"><input id="uxm-last">',
    actionsHtml: '<div class="actions"><button id="uxm-cancel">Cancel</button><button id="uxm-save">Save</button></div>',
    initialFocus: '#uxm-first'
  }); });
  await page.locator('#uxm-save').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#uxm-first')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#genericModal')).toHaveClass(/show/);
  await page.evaluate(() => window.closeModal(null));
  await expect(page.locator('#genericModal')).not.toHaveClass(/show/);
});

test('shared feedback is inline and accessible, and one-shot actions prevent duplicate execution', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  await page.evaluate(() => { window.openLndDialog({
    variant: 'form', title: 'Synthetic validation task',
    contentHtml: '<label for="uxm-required">Required detail</label><input id="uxm-required" value="Keep this entry"><div id="uxm-status"></div>',
    actionsHtml: '<div class="actions"><button class="secondary" id="uxm-safe-cancel">Cancel</button><button class="primary" id="uxm-once">Save</button></div>',
    closeOnEscape: true
  }); });
  const result = await page.evaluate(async () => {
    const field = document.getElementById('uxm-required');
    window.lndModalFeedback.show(field, 'Enter a valid amount.');
    window.lndModalFeedback.announce(document.getElementById('uxm-status'), 'Ready to save.');
    const button = document.getElementById('uxm-once');
    let calls = 0;
    let release;
    const wait = new Promise(resolve => { release = resolve; });
    const first = window.lndModalFeedback.once(button, async () => { calls += 1; await wait; return 'saved'; });
    const second = window.lndModalFeedback.once(button, async () => { calls += 1; });
    const during = { calls, busy: button.getAttribute('aria-busy'), error: field.getAttribute('aria-invalid'), value: field.value, message: field.parentElement.querySelector('.uxm-field-error')?.textContent, statusRole: document.getElementById('uxm-status').getAttribute('role') };
    release();
    await Promise.all([first, second]);
    return { ...during, afterBusy: button.hasAttribute('aria-busy'), afterLabel: button.textContent };
  });
  expect(result).toEqual({ calls: 1, busy: 'true', error: 'true', value: 'Keep this entry', message: 'Enter a valid amount.', statusRole: 'status', afterBusy: false, afterLabel: 'Save' });
  await page.evaluate(() => window.closeModal(null));
});

test('explicit Escape dismissal restores focus and nested dialogs restore the parent dialog', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  await page.evaluate(() => { window.openLndDialog({
    variant: 'compact', title: 'Parent choice',
    contentHtml: '<button id="uxm-open-child">Open details</button>', actionsHtml: '<div class="actions"><button id="uxm-parent-cancel">Cancel</button></div>',
    closeOnEscape: true
  }); });
  await page.locator('#uxm-open-child').click();
  await page.evaluate(() => { window.openLndDialog({ variant: 'preview', title: 'Child details', contentHtml: '<p>Details</p>', actionsHtml: '<div class="actions"><button id="uxm-child-close">Close</button></div>' }); });
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'preview');
  await page.locator('#uxm-child-close').click();
  await page.evaluate(() => window.closeModal(null));
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'compact');
  await expect(page.locator('#uxm-open-child')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#genericModal')).not.toHaveClass(/show/);
});

test('legacy dialogs retain their original layout and do not retain variant metadata', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  await page.evaluate(() => { window.openLndDialog({ variant: 'form', title: 'First', contentHtml: '<p>First</p>', actionsHtml: '<div class="actions"><button id="uxm-close-first">Close</button></div>' }); });
  await page.evaluate(() => window.closeModal(null));
  await page.evaluate(() => { window.openModal('<h2>Legacy dialog</h2><div class="actions"><button>OK</button></div>'); });
  await expect(page.locator('#genericModalBox')).not.toHaveClass(/uxm-dialog/);
  await expect(page.locator('#genericModalBox')).not.toHaveAttribute('role', 'dialog');
  await page.evaluate(() => window.closeModal(null));
  await page.evaluate(() => { window.openLndDialog({ variant: 'form', title: 'Nested parent', contentHtml: '<button id="uxm-legacy-child">Open child</button>', actionsHtml: '<div class="actions"><button>Done</button></div>' }); });
  await page.evaluate(() => { window.openModal('<h2>Legacy child</h2><div class="actions"><button>Close</button></div>'); });
  await expect(page.locator('#genericModalBox')).not.toHaveClass(/uxm-dialog/);
  await expect(page.locator('#genericModalBox')).not.toHaveAttribute('role', 'dialog');
  await page.evaluate(() => window.closeModal(null));
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'form');
  await page.evaluate(() => window.closeModal(null));
});

test('foundation content and actions remain reachable across landscape, portrait, phone and reduced-height views', async ({ page }) => {
  const screenshots = process.env.LND_UX_RELEASE_EVIDENCE_DIR;
  if (screenshots) mkdirSync(screenshots, { recursive: true });
  const cases = [
    { name: 'tablet-landscape', width: 1280, height: 800 },
    { name: 'tablet-portrait', width: 800, height: 1180 },
    { name: 'phone', width: 390, height: 680 },
    { name: 'reduced-height', width: 800, height: 430 }
  ];
  for (const viewport of cases) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await ownerSession(page);
    await page.evaluate(() => { window.openLndDialog({
      variant: 'operational', context: 'Synthetic modal fixture', title: 'Review a long operational task',
      description: 'Review the details and confirm the task when ready.',
      contentHtml: `<label for="uxm-responsive-input">Notes</label><input id="uxm-responsive-input" value="Preserved entry">${'<p>Scrollable synthetic detail. </p>'.repeat(35)}`,
      actionsHtml: '<div class="actions"><button class="secondary" id="uxm-responsive-cancel">Cancel</button><button class="primary" id="uxm-responsive-save">Save changes</button></div>',
      initialFocus: '#uxm-responsive-input'
    }); });
    const geometry = await page.locator('#genericModalBox').evaluate(box => {
      const content = box.querySelector('.uxm-dialog__content');
      const footer = box.querySelector('.uxm-dialog__footer').getBoundingClientRect();
      const buttons = [...box.querySelectorAll('.uxm-dialog__footer .actions > *')].map(button => button.getBoundingClientRect());
      return {
        pageOverflow: document.documentElement.scrollWidth > innerWidth,
        contentCanScroll: content.scrollHeight > content.clientHeight,
        footerVisible: footer.top >= 0 && footer.bottom <= innerHeight,
        actionsShareRow: Math.abs(buttons[0].top - buttons[1].top) < 2,
        inputValue: box.querySelector('#uxm-responsive-input').value
      };
    });
    expect(geometry, viewport.name).toEqual({ pageOverflow: false, contentCanScroll: true, footerVisible: true, actionsShareRow: true, inputValue: 'Preserved entry' });
    if (screenshots) await page.screenshot({ path: `${screenshots}/${viewport.name}.png`, fullPage: false });
    await page.evaluate(() => window.closeModal(null));
  }
});


test('unlinked G01 physical review page exposes working variants, input focus, scroll and Back behavior', async ({ page }) => {
  await page.goto('/ux-modal-g01-review.html');
  await expect(page.getByRole('heading', { name: 'UX-MODAL-01 · G01 physical review' })).toBeVisible();
  await page.getByRole('button', { name: 'Open Compact example' }).click();
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'compact');
  await expect(page.locator('#review-done')).toHaveText('Done');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('#genericModal')).not.toHaveClass(/show/);

  await page.getByRole('button', { name: 'Open Form and keyboard example' }).click();
  await expect(page.locator('#review-note')).toBeFocused();
  await page.locator('#review-note').fill('Synthetic note');
  expect(await page.locator('#review-note').inputValue()).toBe('Synthetic note');
  await page.getByRole('button', { name: 'Close' }).click();

  await page.getByRole('button', { name: 'Open long Operational example' }).click();
  const scroll = await page.locator('.uxm-dialog__content').evaluate(element => {
    element.scrollTop = element.scrollHeight;
    const footer = document.querySelector('#genericModalBox .uxm-dialog__footer').getBoundingClientRect(); return { range: element.scrollHeight - element.clientHeight, position: element.scrollTop, footerVisible: footer.bottom <= innerHeight && footer.top >= 0 };
  });
  expect(scroll.range).toBeGreaterThan(0);
  expect(scroll.position).toBeGreaterThan(0);
  expect(scroll.footerVisible).toBe(true);
  await page.locator('#review-done').click();

  await page.getByRole('button', { name: 'Open nested-dialog example' }).click();
  await page.locator('#open-child').click();
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'preview');
  await page.getByRole('button', { name: 'Back to parent' }).click();
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'compact');
  await page.goBack();
  await expect(page.locator('#genericModal')).not.toHaveClass(/show/);
});
