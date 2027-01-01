import { test, expect } from './chrome-cdp-fixtures.mjs';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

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

test('parent close and done actions execute after repeated nested restoration without duplicate handlers', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  await page.evaluate(() => { window.__parentActionCalls = []; window.openLndDialog({
    variant: 'form', title: 'Parent workflow',
    contentHtml: '<label for="nested-parent-value">Note</label><input id="nested-parent-value" value="Keep this value"><button id="nested-parent-open">Open child</button>',
    actionsHtml: '<div class="actions"><button class="secondary" id="nested-parent-close">Close</button><button class="primary" id="nested-parent-done">Done</button></div>'
  });
  document.getElementById('nested-parent-close').addEventListener('click', () => { window.__parentActionCalls.push('close'); window.closeModal('close'); });
  document.getElementById('nested-parent-done').addEventListener('click', () => { window.__parentActionCalls.push('done'); window.closeModal('done'); });
    document.getElementById('nested-parent-open').addEventListener('click', () => {
      window.openLndDialog({
        variant: 'compact', title: 'Child workflow', contentHtml: '<p>Child contents</p>',
        actionsHtml: '<div class="actions"><button id="nested-child-back">Back</button></div>'
      });
      document.getElementById('nested-child-back').addEventListener('click', () => window.closeModal('back'));
    }); });

  for (const action of ['close', 'done']) {
    await page.locator('#nested-parent-value').fill(`Value before ${action}`);
    await page.locator('#nested-parent-open').click();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'form');
    await expect(page.locator('#nested-parent-value')).toHaveValue(`Value before ${action}`);
    await expect(page.locator('#nested-parent-open')).toBeFocused();
    await page.getByRole('button', { name: action === 'close' ? 'Close' : 'Done' }).click();
    await expect(page.locator('#genericModal')).not.toHaveClass(/show/);
    expect(await page.evaluate(() => window.__parentActionCalls)).toEqual([action]);
    if (action === 'close') await page.evaluate(() => { window.__parentActionCalls = []; window.openLndDialog({
        variant: 'form', title: 'Parent workflow',
        contentHtml: '<label for="nested-parent-value">Note</label><input id="nested-parent-value" value="Keep this value"><button id="nested-parent-open">Open child</button>',
        actionsHtml: '<div class="actions"><button class="secondary" id="nested-parent-close">Close</button><button class="primary" id="nested-parent-done">Done</button></div>'
      });
      document.getElementById('nested-parent-close').addEventListener('click', () => { window.__parentActionCalls.push('close'); window.closeModal('close'); });
      document.getElementById('nested-parent-done').addEventListener('click', () => { window.__parentActionCalls.push('done'); window.closeModal('done'); });
      document.getElementById('nested-parent-open').addEventListener('click', () => {
        window.openLndDialog({
          variant: 'compact', title: 'Child workflow', contentHtml: '<p>Child contents</p>',
          actionsHtml: '<div class="actions"><button id="nested-child-back">Back</button></div>'
        });
        document.getElementById('nested-child-back').addEventListener('click', () => window.closeModal('back'));
      }); });
  }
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
  await expect(page.locator('#review-version')).toHaveText('v16.5.13-dev.2.2.34');
  await page.getByRole('button', { name: 'Open Compact example' }).click();
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'compact');
  await expect(page.locator('#review-done')).toHaveText('Done');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('#genericModal')).not.toHaveClass(/show/);

  await page.getByRole('button', { name: 'Open Form and keyboard example' }).click();
  await expect(page.locator('#review-note')).toBeFocused();
  const inputBox = await page.locator('#review-note').evaluate(input => {
    const field = input.getBoundingClientRect();
    const content = input.closest('.uxm-dialog__content').getBoundingClientRect();
    return { leftGap: field.left - content.left, rightGap: content.right - field.right, scrollWidth: input.closest('.uxm-dialog__content').scrollWidth, clientWidth: input.closest('.uxm-dialog__content').clientWidth };
  });
  expect(inputBox.leftGap).toBeGreaterThanOrEqual(5);
  expect(inputBox.rightGap).toBeGreaterThanOrEqual(5);
  expect(inputBox.scrollWidth).toBeLessThanOrEqual(inputBox.clientWidth);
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

  await page.getByRole('button', { name: 'Open Preview example' }).click();
  const preview = await page.locator('#genericModalBox').evaluate(box => {
    const content = box.querySelector('.uxm-dialog__content');
    const footer = box.querySelector('.uxm-dialog__footer');
    content.scrollTop = content.scrollHeight;
    const c = content.getBoundingClientRect(), f = footer.getBoundingClientRect(), b = box.getBoundingClientRect();
    return { contentVisible: c.width > 0 && c.left >= b.left && c.right <= b.right, actionsVisible: f.width > 0 && f.top >= 0 && f.bottom <= innerHeight, hasContentScroll: content.scrollHeight > content.clientHeight };
  });
  expect(preview.contentVisible).toBe(true);
  expect(preview.actionsVisible).toBe(true);
  expect(preview.hasContentScroll).toBe(true);
  await page.getByRole('button', { name: 'Done' }).click();

  await page.getByRole('button', { name: 'Open nested-dialog example' }).click();
  const parentField = page.locator('#nested-note');
  await expect(parentField).toHaveValue('Keep this parent entry');
  await parentField.fill('Edited parent value');
  await page.locator('#open-child').click();
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'preview');
  await page.getByRole('button', { name: 'Back to parent' }).click();
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'compact');
  await expect(parentField).toHaveValue('Edited parent value');
  await expect(page.locator('#open-child')).toBeFocused();
  await page.locator('#open-child').click();
  await page.getByRole('button', { name: 'Back to parent' }).click();
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'compact');
  const beforeDone = await page.evaluate(() => window.__uxmReviewActionCount || 0);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('#genericModal')).not.toHaveClass(/show/);
  await expect.poll(() => page.evaluate(() => window.__uxmReviewActionCount || 0)).toBe(beforeDone + 1);

  for (let cycle = 0; cycle < 3; cycle += 1) {
    await page.getByRole('button', { name: 'Open nested-dialog example' }).click();
    await page.locator('#open-child').click();
    await page.getByRole('button', { name: 'Back to parent' }).click();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('#genericModal')).not.toHaveClass(/show/);
  }
});

test('hosted Preview keeps real controls reachable across Fold viewport changes', async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({
    baseURL, viewport: { width: 344, height: 760 }, deviceScaleFactor: 3,
    isMobile: true, hasTouch: true
  });
  try {
    const page = await context.newPage();
    await page.goto('/ux-modal-g01-review.html');
    const cdp = await context.newCDPSession(page);
    for (const [name, width, height, scale, wide] of [
      ['cover-portrait', 344, 760, 1, false],
      ['inner-portrait', 690, 720, 1, true],
      ['inner-landscape', 720, 610, 1, true],
      ['cover-landscape', 760, 344, 1, true],
      ['cover-reduced-visual', 344, 760, 1.25, false],
      ['cover-restored', 344, 760, 1, false]
    ]) {
      await page.setViewportSize({ width, height });
      await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: scale });
      const box = page.locator('#genericModalBox');
      if (!(await box.isVisible())) await page.getByRole('button', { name: 'Open Preview example' }).tap();
      const read = () => box.evaluate(el => {
        const content = el.querySelector('.uxm-dialog__content');
        const footer = el.querySelector('.uxm-dialog__footer');
        const rect = node => node.getBoundingClientRect().toJSON();
        const modal = rect(el), preview = rect(content), controls = rect(footer);
        const vv = visualViewport;
        const visible = { left: vv.offsetLeft, top: vv.offsetTop,
          right: vv.offsetLeft + vv.width, bottom: vv.offsetTop + vv.height };
        const actions = [...footer.querySelectorAll('button')].map(button => {
          const r = rect(button);
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return { ...r, hit: button.contains(hit), fits: r.width > 0 && r.height >= 44 &&
            r.left >= Math.max(modal.left, visible.left) - 1 &&
            r.right <= Math.min(modal.right, visible.right) + 1 &&
            r.top >= Math.max(modal.top, visible.top) - 1 &&
            r.bottom <= Math.min(modal.bottom, visible.bottom) + 1 };
        });
        return { modal, preview, controls, visible, actions, dpr: devicePixelRatio, scale: vv.scale,
          directFooter: footer.parentElement === el,
          documentVisible: preview.top >= visible.top - 1 && preview.bottom <= visible.bottom + 1 &&
            preview.top >= modal.top && preview.bottom <= modal.bottom,
          range: content.scrollHeight - content.clientHeight, position: content.scrollTop,
          modalScroll: el.scrollTop, overflow: document.documentElement.scrollWidth > innerWidth ||
            el.scrollWidth > el.clientWidth || content.scrollWidth > content.clientWidth };
      });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const samples = [];
      for (const fraction of [0, 0.5, 1]) {
        await box.locator('.uxm-dialog__content').evaluate((content, f) => {
          content.scrollTop = (content.scrollHeight - content.clientHeight) * f;
        }, fraction);
        samples.push(await read());
      }
      await testInfo.attach(name + '-geometry', { body: JSON.stringify(samples, null, 2), contentType: 'application/json' });
      const image = testInfo.outputPath(name + '.png');
      await page.screenshot({ path: image });
      await testInfo.attach(name, { path: image, contentType: 'image/png' });
      for (const sample of samples) {
        expect.soft(sample.directFooter, name + ' footer outside scroll content').toBe(true);
        expect.soft(sample.documentVisible, name + ' document within visible modal').toBe(true);
        expect.soft(sample.actions.every(action => action.fits && action.hit), name + ' controls').toBe(true);
        expect.soft(sample.overflow, name + ' overflow').toBe(false);
        expect.soft(sample.modalScroll, name + ' modal scroll').toBe(0);
        if (wide) {
          expect.soft(sample.preview.right, name + ' right column').toBeLessThanOrEqual(sample.controls.left);
          expect.soft(sample.controls.top, name + ' aligned top').toBeCloseTo(sample.preview.top, 0);
        } else {
          expect.soft(sample.controls.top, name + ' footer below').toBeGreaterThanOrEqual(sample.preview.bottom - 1);
          expect.soft(sample.preview.width / sample.controls.width, name + ' full width').toBeGreaterThan(0.9);
        }
      }
      expect.soft(samples[0].range, name + ' scroll range').toBeGreaterThan(0);
      expect.soft(samples[1].position, name + ' midpoint').toBeGreaterThan(0);
      expect.soft(samples[2].position, name + ' bottom').toBeGreaterThan(samples[1].position);
      expect.soft(samples[2].actions.map(a => a.top), name + ' fixed actions').toEqual(samples[0].actions.map(a => a.top));
    }
    await page.locator('#review-done').tap();
    await expect(page.locator('#genericModalBox')).toBeHidden();
    await page.getByRole('button', { name: 'Open Preview example' }).tap();
    await page.locator('#review-close').tap();
    await expect(page.locator('#genericModalBox')).toBeHidden();
    await page.getByRole('button', { name: 'Open Compact example' }).tap();
    await expect(page.locator('#genericModal')).not.toHaveClass(/uxm-preview-overlay/);
    await page.getByRole('button', { name: 'Done' }).tap();
  } finally {
    await context.close();
  }
});

test('shared variants keep secondary then primary actions grouped at the right without narrow overflow', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  for (const width of [1280, 800, 390, 320]) {
    await page.setViewportSize({ width, height: 700 });
    for (const variant of ['compact', 'form', 'operational', 'preview']) {
      await page.evaluate(kind => {
        window.openLndDialog({ variant: kind, title: 'Action layout check', contentHtml: '<p>Review the synthetic details.</p>', actionsHtml: '<div class="actions"><button id="secondary-action" class="secondary">Cancel</button><button id="primary-action" class="primary">Save</button></div>', previewLayout: 'stacked' });
      }, variant);
      const layout = await page.locator('#genericModalBox').evaluate(box => {
        const [secondary, primary] = [...box.querySelectorAll('.uxm-dialog__footer .actions > button')].map(button => button.getBoundingClientRect());
        const actions = box.querySelector('.uxm-dialog__footer .actions').getBoundingClientRect();
        return { order: secondary.left < primary.left || secondary.top < primary.top, groupAtRight: Math.abs(actions.right - box.querySelector('.uxm-dialog__footer').getBoundingClientRect().right) < 8, noOverflow: box.scrollWidth <= box.clientWidth && document.documentElement.scrollWidth <= innerWidth };
      });
      expect(layout, `${variant} at ${width}px`).toEqual({ order: true, groupAtRight: true, noOverflow: true });
      await page.evaluate(() => window.closeModal(null));
    }
  }
});

test('focused form input and visible focus ring stay inside the dialog across responsive and reduced-height viewports', async ({ page }) => {
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 800, height: 1180 },
    { width: 390, height: 844 },
    { width: 390, height: 430 }
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await ownerSession(page);
    await page.evaluate(() => { window.openLndDialog({ variant: 'form', title: 'Synthetic input check', contentHtml: '<div class="field"><label for="review-note">Optional note</label><input id="review-note" placeholder="Type a note"></div>', actionsHtml: '<div class="actions"><button class="secondary" id="review-close">Close</button></div>', initialFocus: '#review-note' }); });
    const geometry = await page.locator('#review-note').evaluate(input => {
      const rect = input.getBoundingClientRect();
      const content = input.closest('.uxm-dialog__content');
      const contentRect = content.getBoundingClientRect();
      const outlineWidth = parseFloat(getComputedStyle(input).outlineWidth) || 0;
      const outlineOffset = parseFloat(getComputedStyle(input).outlineOffset) || 0;
      const ring = Math.max(0, outlineWidth + outlineOffset);
      return {
        ringInsideContent: rect.left - ring >= contentRect.left && rect.right + ring <= contentRect.right,
        noHorizontalOverflow: content.scrollWidth <= content.clientWidth && document.documentElement.scrollWidth <= innerWidth,
        focused: document.activeElement === input,
        value: input.value
      };
    });
    expect(geometry, `${viewport.width}x${viewport.height}`).toEqual({ ringInsideContent: true, noHorizontalOverflow: true, focused: true, value: '' });
    await page.keyboard.type('still visible');
    await expect(page.locator('#review-note')).toHaveValue('still visible');
    await page.getByRole('button', { name: 'Close' }).click();
  }
});

test('UX-CLOSE-01 repeated Transaction Details Close returns to the parent transaction list at narrow and wide widths', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  await page.evaluate(() => {
    cart = { full: 1 };
    cartOptions = { full: [{ detergent: 'shop', fabcon: 'shop' }] };
    window.renderCart();
    window.__lndCloseFlowSupplyResolved = false;
    window.manageServiceLoadSupplies('full').then(() => { window.__lndCloseFlowSupplyResolved = true; });
  });
  const supplies = page.locator('#genericModal');
  await expect(supplies).toHaveClass(/show/);
  await supplies.locator('#cpSave').click();
  await expect.poll(() => page.evaluate(() => window.__lndCloseFlowSupplyResolved)).toBe(true);
  expect(await page.evaluate(() => modalStack.length), 'consumables dialog must leave no parent modal behind').toBe(0);

  async function createSyntheticOrder() {
    return page.evaluate(() => {
      const customerName = `Synthetic Close UX ${Date.now()}`;
      const id = state.nextId++;
      const service = state.catalog.find(item => item.id === 'regular') || state.catalog.find(item => item.kind === 'service');
      const price = Number(service?.price) || 190;
      state.transactions.push({
        id, createdAt: Date.now(), operationsTracked: false, customer: customerName,
        phone: '09179990000', address: '', items: [[service?.name || 'Regular Service', 1, price]],
        charges: [{ name: 'Synthetic test order', amount: price }], payments: [],
        subtotal: price, discountPct: 0, total: price,
        loads: [{ id: `${id}-1`, serviceId: service?.id || 'regular', workflow: [...(service?.workflow || ['wash', 'dry'])], stage: 'untracked', machine: null, queuedAt: null, priority: false, addons: [], consumables: { detergent: 'customer', fabcon: 'customer' }, inventoryAutomaticAtOrder: false, inventoryTrigger: 'confirm_order', inventoryPlan: [] }]
      });
      save();
      renderTransactions();
      return { customerName, id };
    });
  }

  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 }
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await ownerSession(page);
    if (viewport.width === 1280) {
      await page.evaluate(() => {
        cart = { full: 1 };
        cartOptions = { full: [{ detergent: 'shop', fabcon: 'shop' }] };
        window.renderCart();
      });
    }
    const synthetic = await createSyntheticOrder();
    await page.locator('#nav [data-screen="orders"]').click();

    const before = await page.evaluate(() => JSON.stringify(state.transactions));
    expect(before.length, `synthetic transaction fixture at ${viewport.width}px`).toBeGreaterThan(0);
    expect(await page.evaluate(() => modalStack.length), `no hidden modal parent before Transaction Details at ${viewport.width}px`).toBe(0);

    for (let attempt = 0; attempt < 3; attempt++) {
      const entry = page.locator('#unpaidTransactions .transaction-entry').first();
      await expect(entry.locator('[data-open-details]')).toBeVisible();
      await entry.locator('[data-open-details]').click();
      await expect(page.locator('#genericModal')).toBeVisible();
      await expect(page.locator('#txnDetailClose')).toBeVisible();
      await page.locator('#txnDetailClose').click();
      await expect(page.locator('#genericModal')).toBeHidden();
      await expect(page.locator('#orders')).toBeVisible();
      expect(await page.evaluate(() => modalStack.length), `no hidden modal parent after close ${attempt + 1} at ${viewport.width}px`).toBe(0);

      const after = await page.evaluate(() => JSON.stringify(state.transactions));
      expect(after, `transaction parent state after close ${attempt + 1} at ${viewport.width}px`).toBe(before);
      await expect(page.locator('#unpaidTransactions .transaction-entry').filter({ hasText: synthetic.customerName })).toBeVisible();
    }
  }
});

test('UX-CLOSE-01 direct Full Service confirmation closes Details immediately and later from Transactions', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.stack || error.message));
  const fixturePath = process.env.LND_SHOP_ACCEPTANCE_FIXTURE || '/Users/rcepres/LND/laba-nice-day-demo/acceptance-data/lnd-local-shop-synthetic-acceptance-v1.json';
  const backup = JSON.parse(await readFile(fixturePath, 'utf8'));
  await page.goto('/');
  await ownerSession(page);
  await page.locator('#nav [data-screen="dashboard"]').click();
  await page.locator('#restoreBackup').click();
  const authEnabled = await page.evaluate(() => window.LND_RELEASE_CONFIG?.authenticationEnabled === true);
  if (authEnabled) {
    await page.locator('#laApprover').selectOption('owner');
    await page.locator('#laPin').fill('7654321');
    await page.locator('#laOK').click();
    await expect(page.locator('#genericModal')).toBeHidden();
  }
  await page.locator('#restoreFile').setInputFiles({ name: 'synthetic-shop-close-flow.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  if (!authEnabled) {
    await page.locator('#approvalUser').selectOption('owner');
    await page.locator('#approvalPass').fill('567890');
    await page.locator('#approvalOk').click();
  }
  await expect(page.locator('#toast')).toContainText('Backup restored');
  await ownerSession(page);

  const customerName = `Synthetic Direct Close ${Date.now()}`;
  await page.locator('#nav [data-screen="customers"]').click();
  await page.locator('#addCustomerBtn').click();
  await page.locator('#acName').fill(customerName);
  await page.locator('#acPhone').fill('09179990000');
  await page.locator('#acAddress').fill('Synthetic test address');
  await page.locator('#acSave').click();
  await expect(page.locator('#genericModal')).toBeHidden();

  await page.locator('#nav [data-screen="pos"]').click();
  await page.locator('#services button').filter({ hasText: /Standard Full Service/i }).first().click();
  const compactCustomerEditor = page.locator('[data-cw="customer"]');
  if (await compactCustomerEditor.isVisible().catch(() => false)) await compactCustomerEditor.click();
  await page.locator('#custName').fill(customerName);
  await page.locator('#customerSuggestions button').filter({ hasText: customerName }).click();
  const customerEditorDone = page.locator('#cwDone');
  if (await customerEditorDone.isVisible().catch(() => false)) await customerEditorDone.click();
  await expect(page.locator('#custName')).toHaveValue(customerName);
  await expect(page.locator('#custPhone')).toHaveValue('09179990000');
  expect(await page.locator('#genericModal').getAttribute('class')).not.toMatch(/show/);
  const defaults = await page.evaluate(() => ({
    options: cartOptions.full?.[0],
    stackDepth: modalStack.length,
    printPrompts: [state.printSettings?.offerReceiptAfterOrder, state.printSettings?.offerLabelsAfterOrder]
  }));
  expect(defaults.options).toMatchObject({ detergent: 'shop', fabcon: 'shop' });
  expect(defaults.stackDepth).toBe(0);
  await page.locator('#selectUnpaidPayment').click();
  const transactionCount = await page.evaluate(() => state.transactions.length);
  await page.locator('#checkout').click();
  const packageConfirm = page.locator('#irPackagePlanConfirm');
  if (await packageConfirm.isVisible().catch(() => false)) await packageConfirm.click();
  await expect.poll(() => page.evaluate(count => state.transactions.length, transactionCount)).toBe(transactionCount + 1);
  const transactionId = await page.evaluate(() => state.transactions.at(-1).id);
  await expect(page.locator('#orders')).toBeVisible();
  await expect(page.locator(`#unpaidTransactions .transaction-entry[data-transaction-id="${transactionId}"]`)).toBeVisible();
  const afterConfirmation = await page.evaluate(() => ({
    stackDepth: modalStack.length,
    modalVisible: document.getElementById('genericModal').classList.contains('show'),
    customerEditorVisible: !document.getElementById('cwEditor').hidden,
    orderVisible: document.getElementById('orders').classList.contains('active')
  }));
  expect(afterConfirmation).toEqual({ stackDepth: 0, modalVisible: false, customerEditorVisible: false, orderVisible: true });

  const entry = page.locator(`#unpaidTransactions .transaction-entry[data-transaction-id="${transactionId}"]`);
  await entry.locator('[data-open-details]').click();
  await expect(page.locator('#txnDetailClose')).toBeVisible();
  const beforeClose = await page.locator('#txnDetailClose').evaluate(button => ({ handler: String(button.onclick), stackDepth: modalStack.length, resolver: typeof modalResolve }));
  const stateBeforeClose = await page.evaluate(() => JSON.stringify({ transactions: state.transactions, inventory: state.inventory, inventoryCore: state.inventoryCore }));
  const detailsError = pageErrors.find(message => message.includes('at showTransactionDetails'));
  expect(detailsError, 'Transaction Details must finish rendering without an uncaught error').toBeUndefined();
  await page.locator('#txnDetailClose').click();
  const afterImmediateClose = await page.evaluate(() => ({
    modalVisible: document.getElementById('genericModal').classList.contains('show'),
    title: document.querySelector('#genericModalBox h2')?.textContent,
    stackDepth: modalStack.length,
    resolver: typeof modalResolve,
    buttonConnected: !!document.getElementById('txnDetailClose')
  }));
  expect(afterImmediateClose, `close state after direct order confirmation; before=${JSON.stringify(beforeClose)}; pageErrors=${JSON.stringify(pageErrors)}`).toMatchObject({ modalVisible: false, stackDepth: 0 });
  await expect(page.locator('#genericModal')).toBeHidden();
  await expect(page.locator('#orders')).toBeVisible();
  expect(await page.evaluate(() => modalStack.length)).toBe(0);
  expect(await page.evaluate(() => JSON.stringify({ transactions: state.transactions, inventory: state.inventory, inventoryCore: state.inventoryCore }))).toBe(stateBeforeClose);

  await page.locator('#nav [data-screen="dashboard"]').click();
  await page.locator('#nav [data-screen="orders"]').click();
  await entry.locator('[data-open-details]').click();
  await expect(page.locator('#txnDetailClose')).toBeVisible();
  expect(await page.locator('#txnDetailClose').evaluate(button => typeof button.onclick)).toBe('function');
  await page.locator('#txnDetailClose').click();
  await expect(page.locator('#genericModal')).toBeHidden();
  await expect(page.locator('#orders')).toBeVisible();
  expect(await page.evaluate(() => modalStack.length)).toBe(0);
  expect(await page.evaluate(() => JSON.stringify({ transactions: state.transactions, inventory: state.inventory, inventoryCore: state.inventoryCore }))).toBe(stateBeforeClose);
});

test('UX-CLOSE-01 physical retest checklist renders and exports results without autosaving', async ({ page }) => {
  const externalRequests = [];
  page.on('request', request => { if (!request.url().startsWith('http://127.0.0.1:4176/')) externalRequests.push(request.url()); });
  await page.goto('/UX_CLOSE_01_PHYSICAL_RETEST.html');
  await expect(page.getByRole('heading', { name: 'Transaction Details Close after direct Full Service confirmation' })).toBeVisible();
  await expect(page.locator('.test')).toHaveCount(3);
  await expect(page.locator('.choices')).toHaveCount(3);
  for (const id of ['test-1','test-2','test-3']) {
    await expect(page.locator(`input[name="${id}"]`)).toHaveCount(4);
    await expect(page.locator(`input[name="${id}"][value="Untested"]`)).toBeChecked();
  }
  await page.locator('input[name="test-1"][value="Passed"]').check();
  await page.locator('#comment-1').fill('Synthetic browser checklist validation');
  await expect(page.locator('#progress')).toHaveText('1/3 complete');
  await expect(page.locator('#passed')).toHaveText('Passed 1');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#download-results').click();
  const download = await downloadPromise;
  const downloadedText = await readFile(await download.path(), 'utf8');
  expect(downloadedText).toContain('Test 1: Passed');
  expect(downloadedText).toContain('Synthetic browser checklist validation');
  expect(downloadedText).toContain('Test 2: Untested');
  expect(externalRequests).toEqual([]);
  await page.reload();
  await expect(page.locator('input[name="test-1"][value="Untested"]')).toBeChecked();
  await expect(page.locator('#comment-1')).toHaveValue('');
});
