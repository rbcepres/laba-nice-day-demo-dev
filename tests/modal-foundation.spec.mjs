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
  await expect(page.locator('#review-version')).toHaveText('v16.5.13-dev.2.2.27');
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

test('preview columns follow measured modal width and keep actions accessible for either app column preference', async ({ page }) => {
  await page.goto('/ux-modal-g01-review.html');
  for (const preference of ['single', 'two']) {
    for (const [viewportWidth, viewportHeight, modalWidth, shouldSplit] of [
      [390, 844, 360, false],       // Fold cover / phone portrait
      [844, 390, 720, false],       // Fold cover landscape, app may still prefer two columns
      [834, 1194, 720, false],      // Unfolded portrait
      [1194, 834, 900, true],       // Unfolded landscape
      [1280, 800, 720, false],      // Wide viewport, constrained modal
      [1280, 800, 900, true]
    ]) {
      await page.setViewportSize({ width: viewportWidth, height: viewportHeight });
      await page.evaluate(({ preference, modalWidth }) => {
        document.documentElement.dataset.columnPreference = preference;
        window.openLndDialog({ variant: 'preview', title: 'Responsive preview positioning', contentHtml: '<div data-uxm-preview-document><p>' + 'Long synthetic preview content. '.repeat(80) + '</p></div>', actionsHtml: '<div class="actions"><button id="preview-cancel">Close</button><button id="preview-done" class="primary">Done</button></div>', previewLayout: 'split' });
        document.querySelector('#genericModalBox').style.width = `${modalWidth}px`;
      }, { preference, modalWidth });
      await expect.poll(() => page.locator('#genericModalBox').evaluate(box => box.classList.contains('uxm-dialog--preview-wide'))).toBe(shouldSplit);
      const geometry = await page.locator('#genericModalBox').evaluate(box => {
        const content = box.querySelector('.uxm-dialog__content'), footer = box.querySelector('.uxm-dialog__footer');
        const c = content.getBoundingClientRect(), f = footer.getBoundingClientRect(), b = box.getBoundingClientRect();
        const controls = [...footer.querySelectorAll('button')];
        content.scrollTop = content.scrollHeight;
        return {
          display: getComputedStyle(box).display,
          contentOnLeft: c.left < f.left,
          columnsOverlap: Math.min(c.right, f.right) - Math.max(c.left, f.left) > 1,
          contentScrolls: content.scrollHeight > content.clientHeight,
          footerVisibleAfterScroll: f.top >= 0 && f.bottom <= innerHeight,
          controlsVisible: controls.every(button => { const r = button.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.left >= b.left && r.right <= b.right && r.top >= 0 && r.bottom <= innerHeight; }),
          contentWithinModal: c.left >= b.left && c.right <= b.right,
          documentHasNoHorizontalOverflow: document.documentElement.scrollWidth <= innerWidth
        };
      });
      expect(geometry.contentScrolls, `${preference} preference at ${modalWidth}px`).toBe(true);
      expect(geometry.footerVisibleAfterScroll).toBe(true);
      expect(geometry.controlsVisible).toBe(true);
      expect(geometry.contentWithinModal).toBe(true);
      expect(geometry.documentHasNoHorizontalOverflow).toBe(true);
      if (shouldSplit) {
        expect(geometry.display).toBe('grid');
        expect(geometry.contentOnLeft).toBe(true);
        expect(geometry.columnsOverlap).toBe(false);
      } else {
        expect(geometry.display).toBe('flex');
      }
      await page.evaluate(() => window.closeModal(null));
    }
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
