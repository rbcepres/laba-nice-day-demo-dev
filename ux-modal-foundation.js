/* Incremental UX-MODAL-01 dialog foundation. Legacy openModal callers remain unchanged. */
(function () {
  'use strict';

  const variants = new Set(['compact', 'form', 'operational', 'preview']);
  const legacyOpen = window.openModal;
  const legacyClose = window.closeModal;
  if (typeof legacyOpen !== 'function' || typeof legacyClose !== 'function') return;

  const managed = [];
  let sequence = 0;
  let previewSizer = null;
  let stopPreviewViewport = null;
  const escapeText = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const box = () => document.getElementById('genericModalBox');
  function clearDecoration(modal = box()) {
    previewSizer?.disconnect();
    previewSizer = null;
    stopPreviewViewport?.();
    stopPreviewViewport = null;
    modal?.classList.remove('uxm-dialog', 'uxm-dialog--compact', 'uxm-dialog--form', 'uxm-dialog--operational', 'uxm-dialog--preview', 'uxm-dialog--preview-split', 'uxm-dialog--preview-wide');
    if (!modal) return;
    delete modal.dataset.uxmVariant;
    modal.removeAttribute('role');
    modal.removeAttribute('aria-modal');
    modal.removeAttribute('aria-label');
    modal.removeAttribute('aria-labelledby');
    modal.removeAttribute('aria-describedby');
  }
  const focusable = root => [...root.querySelectorAll(
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
  )].filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');

  function decorate(options = {}) {
    const modal = box();
    if (!modal || !options.variant) return;
    clearDecoration(modal);
    const variant = variants.has(options.variant) ? options.variant : 'form';
    modal.classList.add('uxm-dialog', `uxm-dialog--${variant}`);
    modal.dataset.uxmVariant = variant;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    if (options.label) modal.setAttribute('aria-label', options.label);
    else {
      const title = modal.querySelector('[data-uxm-title],h1,h2,h3');
      if (title) {
        if (!title.id) title.id = `uxm-dialog-title-${++sequence}`;
        modal.setAttribute('aria-labelledby', title.id);
      }
    }
    const description = modal.querySelector('[data-uxm-description]');
    if (description) {
      if (!description.id) description.id = `uxm-dialog-description-${++sequence}`;
      modal.setAttribute('aria-describedby', description.id);
    }
    if (variant === 'preview') {
      const layout = options.previewLayout || 'auto';
      const content = modal.querySelector('.uxm-dialog__content');
      const markedDocument = !!content?.querySelector('[data-uxm-preview-document], .uxm-preview-document');
      const longContent = markedDocument || (content?.textContent?.trim().length || 0) >= 320;
      modal.classList.toggle('uxm-dialog--preview-split', layout === 'split' || (layout === 'auto' && longContent));
      if (modal.classList.contains('uxm-dialog--preview-split')) {
        const overlay = modal.parentElement;
        const viewport = window.visualViewport;
        const updateViewport = () => {
          overlay.style.setProperty('--uxm-preview-height', `${viewport?.height ?? innerHeight}px`);
          overlay.style.setProperty('--uxm-preview-width', `${viewport?.width ?? innerWidth}px`);
          overlay.style.setProperty('--uxm-preview-top', `${viewport?.offsetTop ?? 0}px`);
          overlay.style.setProperty('--uxm-preview-left', `${viewport?.offsetLeft ?? 0}px`);
        };
        overlay.classList.add('uxm-preview-overlay');
        updateViewport();
        window.addEventListener('resize', updateViewport);
        viewport?.addEventListener('resize', updateViewport);
        viewport?.addEventListener('scroll', updateViewport);
        stopPreviewViewport = () => {
          window.removeEventListener('resize', updateViewport);
          viewport?.removeEventListener('resize', updateViewport);
          viewport?.removeEventListener('scroll', updateViewport);
          overlay.classList.remove('uxm-preview-overlay');
          for (const property of ['height', 'width', 'top', 'left']) {
            overlay.style.removeProperty(`--uxm-preview-${property}`);
          }
        };
        const updatePreviewColumns = () => {
          const style = getComputedStyle(modal);
          const usableWidth = modal.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          // Budget for a 360px document, 210px of controls and an 18px gap.
          modal.classList.toggle('uxm-dialog--preview-wide', usableWidth >= 588);
        };
        updatePreviewColumns();
        if (typeof ResizeObserver === 'function') {
          previewSizer = new ResizeObserver(updatePreviewColumns);
          previewSizer.observe(modal);
        }
      }
    }
    const first = options.initialFocus ? modal.querySelector(options.initialFocus) : null;
    (first || modal).focus({ preventScroll: true });
  }

  window.openModal = function (html, options) {
    const prior = document.getElementById('genericModal')?.classList.contains('show');
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const result = legacyOpen.call(this, html);
    const record = { opener, options: options || null };
    if (!prior) managed.length = 0;
    managed.push(record);
    if (options?.variant) decorate(options);
    else clearDecoration();
    return result;
  };

  window.openLndDialog = function ({
    variant = 'form', context = '', title = '', description = '', contentHtml = '', actionsHtml = '',
    closeOnEscape = false, initialFocus = null, label = '', previewLayout = 'auto'
  } = {}) {
    if (!variants.has(variant)) throw new TypeError(`Unknown LND dialog variant: ${variant}`);
    if (!['auto', 'stacked', 'split'].includes(previewLayout)) throw new TypeError(`Unknown LND preview layout: ${previewLayout}`);
    const contextMarkup = context ? `<div class="uxm-dialog__context">${escapeText(context)}</div>` : '';
    const titleId = `uxm-dialog-title-${++sequence}`;
    const descriptionMarkup = description
      ? `<p class="uxm-dialog__description" data-uxm-description>${escapeText(description)}</p>` : '';
    const html = `<div class="uxm-dialog__header">${contextMarkup}<h2 id="${titleId}" data-uxm-title>${escapeText(title)}</h2>${descriptionMarkup}</div><div class="uxm-dialog__content">${contentHtml}</div><div class="uxm-dialog__footer">${actionsHtml}</div>`;
    return window.openModal(html, { variant, closeOnEscape, initialFocus, label, previewLayout });
  };

  window.lndModalFeedback = {
    show(field, message) {
      if (!(field instanceof HTMLElement)) return null;
      this.clear(field);
      const error = document.createElement('div');
      error.className = 'uxm-field-error';
      error.id = `uxm-field-error-${++sequence}`;
      error.setAttribute('role', 'alert');
      error.textContent = String(message || 'Check this field.');
      field.insertAdjacentElement('afterend', error);
      field.setAttribute('aria-invalid', 'true');
      const ids = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
      ids.add(error.id);
      field.setAttribute('aria-describedby', [...ids].join(' '));
      return error;
    },
    clear(field) {
      if (!(field instanceof HTMLElement)) return;
      const described = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      for (const id of described) if (id.startsWith('uxm-field-error-')) document.getElementById(id)?.remove();
      field.removeAttribute('aria-invalid');
      const ids = described.filter(id => id && !id.startsWith('uxm-field-error-'));
      if (ids.length) field.setAttribute('aria-describedby', ids.join(' '));
      else field.removeAttribute('aria-describedby');
    },
    busy(button, isBusy, busyLabel) {
      if (!(button instanceof HTMLButtonElement)) return;
      if (isBusy) {
        if (!('uxmOriginalLabel' in button.dataset)) button.dataset.uxmOriginalLabel = button.textContent;
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        if (busyLabel) button.textContent = busyLabel;
      } else {
        button.disabled = false;
        button.removeAttribute('aria-busy');
        if ('uxmOriginalLabel' in button.dataset) {
          button.textContent = button.dataset.uxmOriginalLabel;
          delete button.dataset.uxmOriginalLabel;
        }
      }
    },
    async once(button, operation, busyLabel) {
      if (!(button instanceof HTMLButtonElement) || button.disabled) return undefined;
      this.busy(button, true, busyLabel);
      try { return await operation(); }
      finally { this.busy(button, false); }
    },
    announce(target, message, kind = 'status') {
      if (!(target instanceof HTMLElement)) return null;
      target.textContent = String(message || '');
      target.setAttribute('role', kind === 'alert' ? 'alert' : 'status');
      target.setAttribute('aria-live', kind === 'alert' ? 'assertive' : 'polite');
      return target;
    }
  };

  window.closeModal = function (value) {
    const current = managed.pop();
    const result = legacyClose.call(this, value);
    const modal = document.getElementById('genericModal');
    const parent = managed.at(-1);
    if (modal?.classList.contains('show') && parent?.options?.variant) {
      decorate(parent.options);
      if (current?.opener?.isConnected) current.opener.focus({ preventScroll: true });
    }
    else {
      clearDecoration();
      const target = current?.opener;
      if (target?.isConnected) target.focus({ preventScroll: true });
    }
    return result;
  };

  document.addEventListener('keydown', event => {
    const modal = box();
    const active = managed.at(-1);
    if (!modal?.classList.contains('uxm-dialog') || !active) return;
    if (event.key === 'Escape' && active.options?.closeOnEscape) {
      event.preventDefault();
      event.stopPropagation();
      window.closeModal(null);
      return;
    }
    if (event.key !== 'Tab') return;
    const items = focusable(modal);
    if (!items.length) { event.preventDefault(); modal.focus(); return; }
    const first = items[0], last = items.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === modal)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  }, true);
})();
