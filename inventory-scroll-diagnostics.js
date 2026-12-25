/* DEV-only, bounded inventory gesture diagnostics. Captures layout metadata, never app data. */
(() => {
  'use strict';
  const dev = () => {
    const path = location.pathname.split('/').filter(Boolean);
    const host = location.hostname.toLowerCase();
    return host === 'rbcepres.github.io' && path.includes('laba-nice-day-demo-dev') || ['localhost', '127.0.0.1'].includes(host);
  };
  const activeRole = () => window.currentUser?.()?.role;
  const owner = () => ['owner', 'sysadmin'].includes(activeRole());
  const describe = node => {
    if (!node) return 'unknown';
    if (node === window) return 'window';
    if (node === document) return 'document';
    if (node.nodeType !== 1) return node.nodeName || 'unknown';
    const classes = typeof node.className === 'string' ? node.className.trim().split(/\s+/).filter(Boolean).slice(0, 3) : [];
    const id = node.id && /^[a-zA-Z][\w-]{0,35}$/.test(node.id) ? `#${node.id}` : '';
    return `${node.tagName.toLowerCase()}${id}${classes.map(value => `.${value}`).join('')}`;
  };
  const inInventory = node => {
    const root = document.querySelector('#inventoryRedesignRoot');
    return !!root?.closest('#inventory.active') && (node === document || node === document.documentElement || node === document.body || node === window || node?.nodeType === 1 && (root.contains(node) || node === root.closest('#inventory')));
  };
  const viewport = () => ({
    inner: [innerWidth, innerHeight], screen: [screen.width, screen.height], dpr: devicePixelRatio,
    visual: visualViewport ? [Math.round(visualViewport.width), Math.round(visualViewport.height), Math.round(visualViewport.offsetTop), Math.round(visualViewport.scale * 100) / 100] : null,
    standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    orientation: screen.orientation?.type || '', visibility: document.visibilityState
  });
  const scrollSnapshot = target => {
    const list = document.querySelector('#inventoryRedesignRoot .ir-list-scroll');
    const named = [
      ['doc', document.scrollingElement], ['list', list], ['panel', list?.parentElement],
      ['root', document.querySelector('#inventoryRedesignRoot')], ['screen', document.querySelector('#inventory')],
      ['main', document.querySelector('main.wrap')], ['body', document.body], ['html', document.documentElement]
    ];
    const unique = new Map();
    for (const [name, node] of named) if (node && ![...unique.values()].some(item => item.node === node)) unique.set(name, { name, node });
    for (let node = target?.nodeType === 1 ? target : target?.parentElement; node && unique.size < 10; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (/(auto|scroll|hidden|clip)/.test(`${style.overflowY} ${style.overflowX}`) && ![...unique.values()].some(item => item.node === node)) unique.set(`a${unique.size}`, { name: describe(node), node });
    }
    const positions = [...unique.values()].map(({ name, node }) => [name, Math.round(node.scrollTop || 0), Math.max(0, node.scrollHeight - node.clientHeight)]);
    const styles = [...unique.values()].map(({ name, node }) => {
      const style = getComputedStyle(node), rect = node.getBoundingClientRect();
      return [name, style.overflowY, style.overscrollBehaviorY, style.touchAction, Math.round(rect.height), node.clientHeight, node.scrollHeight];
    });
    return { positions, styles };
  };

  let panel, startButton, stopButton, copyButton, output, status, recording = false, startedAt = 0, gestures = [], current = null, sequence = 0, finishTimer = 0;
  const MAX_GESTURES = 8, MAX_REPORT_BYTES = 4700;
  const pushGesture = gesture => {
    if (!gesture) return;
    gesture.end = gesture.last || gesture.start;
    gesture.delta = [gesture.end[0] - gesture.start[0], gesture.end[1] - gesture.start[1]];
    gesture.direction = Math.abs(gesture.delta[0]) > Math.abs(gesture.delta[1]) ? (gesture.delta[0] < 0 ? 'left' : 'right') : (gesture.delta[1] < 0 ? 'up' : 'down');
    gesture.after = scrollSnapshot(gesture.targetNode);
    delete gesture.targetNode;
    gestures.push(gesture);
    if (gestures.length > MAX_GESTURES) gestures.shift();
    current = null;
  };
  const pointerDown = event => {
    if (!recording || current || event.pointerType !== 'touch' || !inInventory(event.target)) return;
    clearTimeout(finishTimer);
    const root = document.querySelector('#inventoryRedesignRoot');
    const point = [Math.round(event.clientX), Math.round(event.clientY)];
    current = {
      n: ++sequence, view: root?.classList.contains('ir-view-by-packaging') ? 'packaging' : root?.classList.contains('ir-view-by-product') ? 'product' : 'basic',
      target: describe(event.target), start: point, last: point, prevented: event.defaultPrevented,
      cancelable: event.cancelable, pointerId: event.pointerId, outcome: 'active', before: scrollSnapshot(event.target), targetNode: event.target
    };
  };
  const pointerMove = event => {
    if (!recording || !current || event.pointerId !== current.pointerId && current.pointerId != null) return;
    current.pointerId ??= event.pointerId;
    current.last = [Math.round(event.clientX), Math.round(event.clientY)];
    current.prevented ||= event.defaultPrevented;
  };
  const pointerEnd = event => {
    if (!recording || !current || event.pointerId !== current.pointerId) return;
    current.last = [Math.round(event.clientX), Math.round(event.clientY)];
    current.prevented ||= event.defaultPrevented;
    current.outcome = event.type === 'pointercancel' ? 'cancelled-by-browser' : 'ended';
    const gesture = current;
    current = null;
    clearTimeout(finishTimer);
    finishTimer = setTimeout(() => { finishTimer = 0; pushGesture(gesture); }, 220);
  };
  const pointerCapture = event => { if (recording && current && event.pointerId === current.pointerId && event.type === 'gotpointercapture') current.outcome = 'captured'; };
  const listeners = [['pointerdown', pointerDown], ['pointermove', pointerMove], ['pointerup', pointerEnd], ['pointercancel', pointerEnd], ['gotpointercapture', pointerCapture]];
  function detach() {
    for (const [type, fn] of listeners) document.removeEventListener(type, fn, true);
    recording = false;
    clearTimeout(finishTimer);
  }
  async function stopCapture() {
    if (!recording) return;
    if (current) { current.outcome = 'capture-stopped'; pushGesture(current); }
    else if (finishTimer) await new Promise(resolve => setTimeout(resolve, 240));
    detach();
    const registration = await navigator.serviceWorker?.getRegistration().catch(() => null);
    const appVersion = window.__lndCandidateVersion || 'unknown';
    const expectedCache = appVersion === 'unknown' ? null : `lnd-demo-dev-${appVersion}`;
    const cacheNames = (await caches.keys().catch(() => [])).filter(name => /lnd-demo/.test(name)).slice(0, 4);
    const report = {
      report: 'LND inventory gesture diagnostic', diagnostic: 'gesture-summary-v2', appVersion, expectedCache,
      cacheMatchesApp: expectedCache ? cacheNames.includes(expectedCache) : false,
      serviceWorker: navigator.serviceWorker?.controller?.scriptURL || registration?.active?.scriptURL || 'none',
      cacheNames,
      page: location.host + location.pathname, capturedAt: new Date().toISOString(), viewportAtStop: viewport(), gestures
    };
    let json = JSON.stringify(report);
    while (new TextEncoder().encode(json).length > MAX_REPORT_BYTES && report.gestures.length > 1) {
      report.gestures.shift(); json = JSON.stringify(report);
    }
    output.value = json;
    output.hidden = false;
    copyButton.hidden = false;
    startButton.hidden = false;
    stopButton.hidden = true;
    status.textContent = `Captured ${report.gestures.length} complete inventory gestures (${new TextEncoder().encode(json).length} bytes). No business values or credentials were recorded.`;
  }
  function startCapture() {
    if (recording) return;
    gestures = []; current = null; sequence = 0; startedAt = performance.now(); recording = true;
    for (const [type, fn] of listeners) document.addEventListener(type, fn, { capture: true, passive: true });
    output.value = ''; output.hidden = true; copyButton.hidden = true;
    startButton.hidden = true; stopButton.hidden = false;
    status.textContent = 'Go to Inventory and try the swipe that fails in each view. Navigation and Settings gestures are ignored.';
  }
  function mount() {
    if (!dev() || !owner() || document.getElementById('lndInventoryScrollDiag')) return;
    const parent = document.querySelector('[data-settings-panel="system"]');
    if (!parent) return;
    panel = document.createElement('section'); panel.id = 'lndInventoryScrollDiag'; panel.className = 'card section';
    panel.innerHTML = '<h3>Inventory touch diagnostics · DEV</h3><p class="section-desc">Start capture, visit Inventory, and try a vertical swipe in By Product and By Packaging. Return here to stop and copy the compact report. Only inventory gestures and scroll/layout measurements are recorded.</p><div class="actions"><button type="button" class="secondary" data-scroll-diag-start>Start capture</button><button type="button" class="primary" data-scroll-diag-stop hidden>Stop and prepare report</button><button type="button" class="secondary" data-scroll-diag-copy hidden>Copy report</button></div><p class="section-desc" data-scroll-diag-status role="status">Records up to eight complete gestures; report is limited to 4.7 KB. No customer, order, stock, field text or credential values are recorded.</p><textarea data-scroll-diag-output aria-label="Touch diagnostic report" readonly hidden rows="5" style="width:100%;margin-top:8px;font:11px ui-monospace,monospace"></textarea>';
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
