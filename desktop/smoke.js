// Executed only in a disposable profile via --smoke. Check state *and* pixels:
// a shell that merely stays open, or a static title screen, must fail CI.
(() => {
  const node = id => document.getElementById(id);
  const visible = document.querySelector('#world canvas');
  if (!visible || visible.width < 300 || visible.height < 160) return 'waiting for scene';
  const state = document.body.dataset.state;
  const fixture = window.__moonLateFixture;
  const test = window.__moonTest ??= {};
  const stage = test.stage || '';
  const check = (id,s) => { node(id).click(); return document.body.dataset.state === s; };

  function picture(canvas) {
    const probe = document.createElement('canvas');
    probe.width = 48; probe.height = 27;
    const ctx = probe.getContext('2d');
    ctx.drawImage(canvas, 0, 0, 48, 27);
    const image = ctx.getImageData(0, 0, 48, 27).data;
    const colors = new Set(new Uint32Array(image.buffer));
    let land = 0, score = 0;
    for (let k = 0; k < image.length; k += 4) {
      if (k >= 4*48*17 && image[k+3] > 160) land++;
      score = (score * 33 + image[k] + image[k+1] * 5 + image[k+2] * 7) | 0;
    }
    return {colors: colors.size, land, score};
  }
  if (!stage) {
    if (state !== 'menu' || !node('start')?.onclick) return 'waiting for controls';
    node('start').click(); test.stage = 'early';
    return 'starting';
  }
  if (stage === 'done') return 'ok';
  if (stage === 'import') {
    if (!check('pause','paused') || !check('toMenu','menu')) return 'fail: cannot return to title';
    const data = new DataTransfer();
    data.items.add(new File([fixture], 'Mo-Trang-CI.json', {type:'application/json'}));
    node('saveFile').files = data.files;
    node('saveFile').dispatchEvent(new Event('change', {bubbles:true}));
    test.stage = 'confirm';
    return 'late import';
  }
  if (stage === 'confirm') {
    if (!node('saveConfirm').hidden) node('acceptImport').click();
    if (document.body.dataset.state !== 'play') {
      return 'waiting for late save: '+node('saveStatus').innerText;
    }
    test.stage = 'late';
    return 'late imported';
  }
  if (state !== 'play' || document.body.dataset.mode !== 'world') return 'state=' + state;
  if (!Number.parseInt(node('hpText').textContent, 10)) return 'no life';
  const savedKey = Object.keys(localStorage).find(k => k.startsWith('vnbot.mo-trang.') &&
      JSON.parse(localStorage.getItem(k))?.profile);
  if (!savedKey) return 'no save';

  const frame = picture(visible);
  if (frame.colors < 12 || frame.land < 76) return 'blank scene';
  if (stage === 'early') {
    test.initial = frame.score;
    if (!check('inventoryToggle','inventory')) return 'fail: inventory did not open';
    if (!check('inventoryToggle','play')) return 'fail: inventory did not close';
    test.stage = fixture ? 'import' : 'done';
    return fixture ? 'early-render' : 'inventory';
  }
  if (stage === 'late') {
    const profile = JSON.parse(localStorage.getItem(savedKey)).profile;
    if (!profile.lateAreas?.some(a => a.region === 'kinh-thanh-tro' && a.checkpoint === 'city-rest'))
      return 'missing late checkpoint in persisted save';
    if (document.body.dataset.realm !== 'late' || document.body.dataset.region !== 'kinh-thanh-tro')
      return 'wrong late region: '+document.body.dataset.region;
    if (!node('missionText').textContent.trim() || frame.score === test.initial)
      return 'waiting for city floor';
    if (!check('openMap','map') || node('journeyMap').querySelector('h2').textContent !== 'Kinh Thành Tro' ||
        picture(node('mapCanvas')).colors < 12) return 'fail: Kinh Thành Tro map did not render';
    if (!check('mapClose','play')) return 'fail: world map did not close';
    if (!check('inventoryToggle','inventory')) return 'fail: late inventory did not open';
    if (!document.querySelector('#inventoryOverlay:not([hidden])')) return 'fail: late inventory did not render';
    if (!check('inventoryToggle','play')) return 'fail: late inventory did not close';
    test.stage = 'done';
    return 'late map and inventory';
  }
  return 'fail: unknown smoke stage: ' + stage;
})()
