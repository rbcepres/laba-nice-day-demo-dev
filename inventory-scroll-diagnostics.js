/* Temporary DEV-only capture for INV-SCROLL-01. Records interaction/layout metadata only. */
(() => {
  'use strict';
  const dev = () => {
    const path = location.pathname.split('/').filter(Boolean);
    return path.includes('laba-nice-day-demo-dev') && ['rbcepres.github.io', 'localhost', '127.0.0.1'].includes(location.hostname.toLowerCase());
  };
  const activeRole = () => window.currentUser?.()?.role;
  const owner = () => ['owner', 'sysadmin'].includes(activeRole());
  const describe = node => {
    if (node === window) return 'window';
    if (node === document) return 'document';
    if (!node || node.nodeType !== 1) return node?.nodeName || 'unknown';
    const classes = typeof node.className === 'string' ? node.className.trim().split(/\s+/).filter(Boolean).slice(0, 8) : [];
    const safeId = node.id && /^[a-zA-Z][\w-]{0,50}$/.test(node.id) ? `#${node.id}` : '';
    return `${node.tagName.toLowerCase()}${safeId}${classes.map(value => `.${value}`).join('')}`;
  };
  const layout = target => {
    const rows = [];
    for (let node = target?.nodeType === 1 ? target : target?.parentElement; node && rows.length < 12; node = node.parentElement) {
      const style = getComputedStyle(node), rect = node.getBoundingClientRect();
      rows.push({
        element: describe(node), overflowX: style.overflowX, overflowY: style.overflowY,
        touchAction: style.touchAction, overscrollX: style.overscrollBehaviorX, overscrollY: style.overscrollBehaviorY,
        position: style.position, pointerEvents: style.pointerEvents,
        rect: [Math.round(rect.x), Math.round(rect.y), Math.round(rect.width), Math.round(rect.height)],
        scroll: [Math.round(node.scrollLeft || 0), Math.round(node.scrollTop || 0), node.clientWidth, node.clientHeight, node.scrollWidth, node.scrollHeight]
      });
    }
    return rows;
  };
  const viewport = () => ({
    inner: [innerWidth, innerHeight], screen: [screen.width, screen.height], dpr: devicePixelRatio,
    visual: visualViewport ? [Math.round(visualViewport.width), Math.round(visualViewport.height), Math.round(visualViewport.offsetLeft), Math.round(visualViewport.offsetTop), Math.round(visualViewport.scale * 100) / 100] : null,
    standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    orientation: screen.orientation?.type || '', visibility: document.visibilityState,
    bodyClasses: [...document.body.classList].filter(name => /modal|inventory|keyboard/i.test(name)).slice(0, 12),
    modalOpen: !!document.querySelector('#genericModal.show,.instruction-backdrop.show')
  });

  let panel, startButton, stopButton, copyButton, output, status, recording = false, startedAt = 0, rows = [], detach = [];
  const MAX_ROWS = 180;
  const push = row => { if (recording && rows.length < MAX_ROWS) rows.push({ ms: Math.round(performance.now() - startedAt), ...row }); };
  const eventRow = (event, phase) => {
    const path = event.composedPath?.() || [];
    const list = document.querySelector('#inventoryRedesignRoot .ir-list-scroll');
    push({
      kind: event.type, phase, target: describe(event.target), path: path.slice(0, 7).map(describe),
      defaultPrevented: event.defaultPrevented, cancelable: event.cancelable,
      pointerType: event.pointerType || null, pointerId: Number.isFinite(event.pointerId) ? event.pointerId : null,
      touchCount: event.touches?.length ?? event.changedTouches?.length ?? null,
      listScroll: list ? [Math.round(list.scrollTop), list.clientHeight, list.scrollHeight] : null
    });
    if (event.type === 'touchstart' || event.type === 'pointerdown') push({ kind: 'hit-layout', target: describe(event.target), ancestors: layout(event.target) });
  };
  const listeners = [];
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'gotpointercapture', 'lostpointercapture']) {
    const capture = event => eventRow(event, 'capture');
    const bubble = event => eventRow(event, 'bubble');
    listeners.push([document, type, capture, { capture: true, passive: true }], [document, type, bubble, { passive: true }]);
  }
  const scroll = event => {
    const target = event.target;
    if (target === document || target === document.documentElement || target === document.body || target instanceof Element && (target.matches('.ir-list-scroll,.ir-list-panel,#inventoryRedesignRoot,#inventory,.wrap') || target.closest('#inventoryRedesignRoot'))) {
      push({ kind: 'scroll', target: describe(target), scroll: [Math.round(target.scrollLeft || 0), Math.round(target.scrollTop || 0), target.clientWidth, target.clientHeight, target.scrollWidth, target.scrollHeight] });
    }
  };
  const resize = event => push({ kind: event.type, viewport: viewport() });
  const focus = event => push({ kind: event.type, target: describe(event.target), viewport: viewport() });
  function stopCapture() {
    if (!recording) return;
    recording = false;
    for (const [target, type, callback, options] of listeners) target.removeEventListener(type, callback, options);
    document.removeEventListener('scroll', scroll, true);
    window.removeEventListener('resize', resize);
    visualViewport?.removeEventListener('resize', resize);
    visualViewport?.removeEventListener('scroll', resize);
    document.removeEventListener('focusin', focus, true);
    document.removeEventListener('focusout', focus, true);
    const report = { report: 'LND inventory touch diagnostic', version: window.__lndCandidateVersion || 'unknown', capturedAt: new Date().toISOString(), durationMs: Math.round(performance.now() - startedAt), viewportAtStop: viewport(), eventLimit: MAX_ROWS, events: rows };
    output.value = JSON.stringify(report, null, 2);
    output.hidden = false;
    copyButton.hidden = false;
    startButton.hidden = false;
    stopButton.hidden = true;
    status.textContent = `Captured ${rows.length} interaction records. No customer, order, stock, input or credential values were recorded.`;
  }
  function startCapture() {
    if (recording) return;
    rows = []; startedAt = performance.now(); recording = true;
    push({ kind: 'capture-start', viewport: viewport() });
    for (const [target, type, callback, options] of listeners) target.addEventListener(type, callback, options);
    document.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', resize, { passive: true });
    visualViewport?.addEventListener('resize', resize, { passive: true });
    visualViewport?.addEventListener('scroll', resize, { passive: true });
    document.addEventListener('focusin', focus, true);
    document.addEventListener('focusout', focus, true);
    output.value = ''; output.hidden = true; copyButton.hidden = true;
    startButton.hidden = true; stopButton.hidden = false;
    status.textContent = 'Recording touch and scroll behavior. Go to Inventory and try the swipes that failed.';
  }
  function mount() {
    if (!dev() || !owner() || document.getElementById('lndInventoryScrollDiag')) return;
    const parent = document.querySelector('[data-settings-panel="system"]');
    if (!parent) return;
    panel = document.createElement('section'); panel.id = 'lndInventoryScrollDiag'; panel.className = 'card section';
    panel.innerHTML = '<h3>Inventory touch diagnostics · DEV</h3><p class="section-desc">If the Inventory list stops scrolling, start capture, try it in By Product and By Packaging, then return here to stop and copy a report. It records touch targets and layout only. It does not record customer/order details, stock values, field text or credentials.</p><div class="actions"><button type="button" class="secondary" data-scroll-diag-start>Start capture</button><button type="button" class="primary" data-scroll-diag-stop hidden>Stop and prepare report</button><button type="button" class="secondary" data-scroll-diag-copy hidden>Copy report</button></div><p class="section-desc" data-scroll-diag-status role="status">Maximum 180 event records. Captured report stays on this device until you copy it.</p><textarea data-scroll-diag-output aria-label="Touch diagnostic report" readonly hidden rows="10" style="width:100%;margin-top:8px;font:11px ui-monospace,monospace"></textarea>';
    parent.append(panel);
    startButton = panel.querySelector('[data-scroll-diag-start]'); stopButton = panel.querySelector('[data-scroll-diag-stop]'); copyButton = panel.querySelector('[data-scroll-diag-copy]'); output = panel.querySelector('[data-scroll-diag-output]'); status = panel.querySelector('[data-scroll-diag-status]');
    startButton.addEventListener('click', startCapture);
    stopButton.addEventListener('click', stopCapture);
    copyButton.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(output.value); status.textContent = 'Report copied. Paste it into your reply.'; }
      catch { output.focus(); output.select(); status.textContent = 'Select and copy the report text, then paste it into your reply.'; }
    });
  }
  window.lndMountInventoryScrollDiagnostics = mount;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
  window.addEventListener('lnd:session-changed', mount);
  const sessionButton = document.getElementById('sessionMenuBtn');
  if (sessionButton) new MutationObserver(mount).observe(sessionButton, { childList: true, characterData: true, subtree: true });
})();
