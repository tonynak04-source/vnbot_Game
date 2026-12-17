// Executed only in a disposable profile via --smoke. Check state *and* pixels:
// a shell that merely stays open, or a static title screen, must fail CI.
(() => {
  const visible = document.querySelector('#world canvas');
  if (!visible || visible.width < 300 || visible.height < 160) return 'waiting for scene';
  const state = document.body.dataset.state;
  if (!window.__moonTest) {
    if (state !== 'menu' || !document.getElementById('start')?.onclick) return 'waiting for controls';
    document.getElementById('start').click();
    window.__moonTest = 1;
    return 'starting';
  }
  if (state !== 'play' || document.body.dataset.mode !== 'world') return 'state=' + state;
  if (!Number.parseInt(document.getElementById('hpText').textContent, 10)) return 'no life';
  if (!Object.keys(localStorage).some(k => k.startsWith('vnbot.mo-trang.') &&
      JSON.parse(localStorage.getItem(k))?.profile)) return 'no save';
  const probe = document.createElement('canvas');
  probe.width = 48; probe.height = 27;
  const ctx = probe.getContext('2d');
  ctx.drawImage(visible, 0, 0, 48, 27);
  const colors = new Set(new Uint32Array(ctx.getImageData(0, 0, 48, 27).data.buffer));
  if (colors.size < 12) return 'blank scene';
  if (window.__moonTest === 1) {
    document.getElementById('inventoryToggle').click();
    if (document.body.dataset.state !== 'inventory') return 'inventory did not open';
    document.getElementById('inventoryToggle').click();
    window.__moonTest = 2;
    return 'inventory';
  }
  return 'ok';
})()
