// Production UI checks. Mock only the webOS PalmServiceBridge boundary; never contact a TV.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openPreview, root } from './browser.mjs';

const KEY = 'cleanframe.home.v1';
// The tracked app ID and version; the adapter filters its own launch point by the ID.
const INFO = JSON.parse(readFileSync(new URL('../app/appinfo.json', import.meta.url), 'utf8'));
const APP_ID = INFO.id, VERSION = INFO.version;
const PRIMARY = ['netflix', 'youtube', 'primevideo', 'disneyplus'];
const IDS = ['netflix', 'youtube.leanback.v4', 'amazon', 'com.disney.disneyplus-prod'];
const NAMES = ['Netflix', 'YouTube', 'Prime Video', 'Disney+'];
const EXTRA = 'com.example.familyapp', EXTRA2 = 'com.example.morningnews', BROWSER = 'com.webos.app.browser';
const MUSIC = 'com.apple.applemusic', GONE = 'com.example.gone';
const LIVETV = 'com.webos.app.livetv', HDMI1 = 'com.webos.app.hdmi1', HDMI2 = 'com.webos.app.hdmi2';
const UNSAFE_NAME = 'Family <img src=x onerror="window.__catalogXss=1"> & TV';
// Installed apps that the adapter also knows as fallback candidates.
const KNOWN_EXTRAS = [['com.apple.appletv', 'Apple TV'], ['spotify-beehive', 'Spotify'], [MUSIC, 'Apple Music'], ['tv.twitch.tv.starshot.lg', 'Twitch'], [BROWSER, 'Web Browser']];
const INPUTS = [[LIVETV, 'Live TV'], [HDMI1, 'HDMI 1'], [HDMI2, 'HDMI 2']];
const point = ([id, name]) => ({ id, name, show: true, iconPath: '' });
const CATALOG = IDS.map((id, i) => point([id, NAMES[i]])).concat(KNOWN_EXTRAS.map(point), INPUTS.map(point), [
  point([EXTRA, UNSAFE_NAME]),
  point([EXTRA2, 'Morning News']),
  { id: APP_ID, name: 'CleanFrame', show: true },
  { id: 'com.webos.app.discovery', name: 'LG Content Store', show: true },
  { id: 'netflix', name: 'Netflix', show: true }
]);
// What All apps should list: apps first, then inputs, each by name.
const byName = (a, b) => a[1].toLowerCase().localeCompare(b[1].toLowerCase());
const APP_LIST = PRIMARY.map((id, i) => [id, NAMES[i]]).concat(KNOWN_EXTRAS, [[EXTRA, UNSAFE_NAME], [EXTRA2, 'Morning News']]).sort(byName).map(a => a[0]);
const INPUT_LIST = INPUTS.slice().sort(byName).map(a => a[0]);
const NINE = PRIMARY.concat(KNOWN_EXTRAS.map(a => a[0]));
const RECORDS = KNOWN_EXTRAS.map(([id, name]) => ({ id, appId: id, name, brand: '', icon: '' }));
const FULL = 'Home holds nine apps. Remove one first.', LAST = 'Home needs at least one app.', UNSAVED = 'Couldn’t save. Nothing changed.';
const SHIFTS = [[2, 1], [-1, 3], [-3, 1], [-2, -2], [1, -3], [3, -1]];
const walls = JSON.parse(readFileSync(root + 'app/assets/wallpapers/SOURCES.json', 'utf8'));
const out = root + '.local/qa/';
mkdirSync(out, { recursive: true });
const sourceFiles = ['app/main.js', 'app/device.js', 'app/index.html', 'app/style.css', 'app/appinfo.json', 'app/assets/wallpapers/SOURCES.json', 'app/assets/wallpapers/catalog.js', 'app/assets/adaptive-ink.js', 'app/assets/icons/metrics.js'];
const hashes = () => Object.fromEntries(sourceFiles.map(f => [f, createHash('sha256').update(readFileSync(root + f)).digest('hex')]));
const report = { scope: 'Production UI in Chromium; mock webOS service bridge only; no TV contacted.', sourceBefore: hashes(), checks: [], failures: [], pageErrors: [], expectedNetworkFailures: [] };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const baseline = (patch = {}) => ({ dock: PRIMARY.slice(), wallpaper: walls[0].id, mode: 'fixed', lastApp: 'netflix', theme: 'shore', ...patch });
let preview, current, section = '';

function check(name, pass, detail) {
  const result = { section, name, passed: !!pass, ...(pass ? {} : { detail }) };
  report.checks.push(result);
  if (!pass) { report.failures.push(result); throw Error(name + (detail ? ': ' + JSON.stringify(detail).slice(0, 500) : '')); }
}
async function run(name, fn) {
  if (process.env.CHECK_SECTION && !name.toLowerCase().includes(process.env.CHECK_SECTION.toLowerCase())) return;
  section = name;
  try { await fn(); console.log(name + ': passed'); }
  catch (error) { if (!report.failures.some(f => f.section === name)) report.failures.push({ section: name, error: error.stack }); console.error(name + ': ' + error.message); }
  finally { await closePage(); }
}
async function closePage() { if (current) { current.__closing = true; await current.close(); current = null; } }

// Production still calls its unmodified device.js adapter.
function installHarness({ seed, legacy, mock, catalog, appId, timing, catalogFailure, noFontAPI, storageFailure }) {
  if (!sessionStorage.getItem('__cleanframe_seeded')) {
    if (seed !== undefined) localStorage.setItem('cleanframe.home.v1', typeof seed === 'string' ? seed : JSON.stringify(seed));
    if (legacy !== undefined) localStorage.setItem('cleanframe.shore.v1', typeof legacy === 'string' ? legacy : JSON.stringify(legacy));
    sessionStorage.setItem('__cleanframe_seeded', '1');
  }
  window.ShoreQA = timing;
  window.__failWrites = !!storageFailure;
  window.__storageAttempts = 0;
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    if (key === 'cleanframe.home.v1') window.__storageAttempts++;
    if (window.__failWrites && key === 'cleanframe.home.v1') throw new DOMException('QA storage failure', 'QuotaExceededError');
    return set.call(this, key, value);
  };
  window.__setHidden = value => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value ? 'hidden' : 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  };
  if (noFontAPI) Object.defineProperty(document, 'fonts', { configurable: true, value: undefined });
  if (!mock) return;
  window.__tv = { catalog, catalogFailure: !!catalogFailure, catalogDenied: false, launchFailure: false, holdCatalog: false, pending: [], calls: [], answered: 0, catalogCalls: 0, appsOptions: [] };
  // Record the options each catalogue request passes to the unmodified adapter.
  let device;
  Object.defineProperty(window, 'FrameDevice', { configurable: true, get: () => device, set: value => {
    const apps = value.apps;
    value.apps = function (done, options) { window.__tv.appsOptions.push(options || null); return apps.call(this, done, options); };
    device = value;
  } });
  // webOS application manager over PalmServiceBridge: listLaunchPoints and launch.
  const reply = (bridge, value, then) => setTimeout(() => { bridge.onservicecallback(JSON.stringify(value)); if (then) then(); }, 0);
  const points = list => ({ returnValue: true, launchPoints: list.map(a => ({ id: a.id, title: a.name, icon: a.iconPath || '' })) });
  window.PalmSystem = { identifier: appId + ' 1001' };
  window.PalmServiceBridge = function () {};
  window.PalmServiceBridge.prototype.call = function (uri, body) {
    const tv = window.__tv, bridge = this, method = uri.split('/').pop(), params = JSON.parse(body);
    if (method === 'listLaunchPoints') {
      tv.catalogCalls++;
      const ok = list => reply(bridge, points(list)), fail = err => reply(bridge, { returnValue: false, errorCode: -1, errorText: err.message });
      const finish = () => tv.catalogFailure ? fail({ message: tv.catalogDenied ? 'Denied method call "listLaunchPoints"' : 'Catalogue unavailable for QA' }) : ok(tv.catalog.map(a => ({ ...a })));
      if (tv.holdCatalog) tv.pending.push({ ok: list => ok(list), fail }); else finish();
    } else if (method === 'getAppLoadStatus') {
      reply(bridge, { returnValue: true, exist: tv.catalog.some(a => a.id === params.appId) });
    } else if (method === 'launch') {
      tv.calls.push({ method: 'launch', id: params.id });
      reply(bridge, tv.launchFailure ? { returnValue: false, errorCode: -101, errorText: 'App unavailable for QA' } : { returnValue: true, processId: '1' }, () => { tv.answered++; });
    } else reply(bridge, { returnValue: false, errorText: 'Unknown method' });
  };
}
// Short toast, launch-screen and Hold OK times keep the run quick; a section overrides them as needed.
async function page({ minuteMs = 60000, toastMs = 1500, launchMs = 300, holdMs = 150, ...options } = {}) {
  current = await preview.browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const owner = current;
  current.setDefaultTimeout(10000);
  const expected = [];
  current.__expectedFailures = expected;
  current.on('pageerror', error => report.pageErrors.push({ section, error: error.message }));
  current.on('response', response => { if (response.status() >= 400 && !expected.some(s => response.url().includes(s))) report.pageErrors.push({ section, status: response.status(), url: response.url() }); });
  current.on('requestfailed', request => {
    if (owner.__closing) return;
    const failure = { section, url: request.url(), error: request.failure()?.errorText };
    if (expected.some(s => request.url().includes(s))) report.expectedNetworkFailures.push(failure);
    else if (failure.error !== 'net::ERR_ABORTED') report.pageErrors.push(failure);
  });
  await current.addInitScript(installHarness, { mock: true, catalog: CATALOG, appId: APP_ID, timing: { minuteMs, toastMs, launchMs, holdMs }, seed: baseline(), ...options });
  await current.goto(preview.baseURL + '/home/');
  await ready();
  await current.waitForLoadState('networkidle');
  return current;
}
const state = () => current.evaluate(() => ShoreQA.state());
const where = () => current.evaluate(() => ShoreQA.where());
const stored = () => current.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY);
const call = (method, ...args) => current.evaluate(([m, a]) => ShoreQA[m](...a), [method, args]);
const ready = () => current.waitForFunction(() => window.ShoreQA && typeof ShoreQA.ready === 'function' && ShoreQA.ready(), null, { timeout: 15000 });
const nav = (...keys) => call('nav', keys);
const actions = () => call('actions');
async function act(action) { const result = await call('activate', action); if (result === null || result === false) throw Error('Action unavailable: ' + action); return result; }
async function scene(name) { await call('scene', name); await current.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); }
async function look(patch) { await call('look', patch); await ready(); }
const loaded = () => current.waitForFunction(() => !ShoreQA.state().catalog.loading);
const tv = patch => current.evaluate(p => { Object.assign(window.__tv, p); }, patch);
const releaseCatalog = () => current.evaluate(() => { const t = window.__tv; t.holdCatalog = false; t.pending.shift().ok(t.catalog); });
const lastOptions = () => current.evaluate(() => window.__tv.appsOptions.slice(-1)[0]);
const launches = () => current.evaluate(() => window.__tv.calls.map(c => c.id));
// The mock answers on a later task, so wait for the answer before the next device call.
const answered = n => current.waitForFunction(count => window.__tv.answered >= count, n);
const failWrites = on => current.evaluate(value => { window.__failWrites = value; }, on);
const hide = value => current.evaluate(v => window.__setHidden(v), value);
const classes = () => current.evaluate(() => [...document.getElementById('stage').classList]);
const text = selector => current.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, selector);
const shows = selector => current.evaluate(s => [...document.querySelectorAll(s)].some(e => { const c = getComputedStyle(e); return e.getClientRects().length > 0 && c.visibility !== 'hidden'; }), selector);
const rest = () => current.waitForTimeout(450);
// Leaving Settings slides the Home scene back to full size; wait before measuring it.
const sceneRest = () => current.waitForFunction(() => /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/.test(getComputedStyle(document.querySelector('.scene')).transform));
const chip = () => text('#sheet .pchip');
const photo = () => current.evaluate(() => { const p = document.getElementById('photo'); return p.currentSrc || p.src; });
const centre = async action => { const b = await current.locator('[data-action="' + action + '"]').first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
// A remote key as webOS sends it: a keyCode on the document. Returns whether CleanFrame took it.
const key = (code, type = 'keydown', init = {}) => current.evaluate(([c, t, i]) => {
  const e = new KeyboardEvent(t, { bubbles: true, cancelable: true, ...i });
  Object.defineProperty(e, 'keyCode', { get: () => c });
  document.dispatchEvent(e);
  return e.defaultPrevented;
}, [code, type, init]);
const tap = async code => { await key(code); await key(code, 'keyup'); };
const previewShown = id => current.waitForFunction(expected => { const s = ShoreQA.state(), p = s.wallpaperPicker; return !s.pending && p && p.shown === expected && !p.pending; }, id);
async function noLiveFilters() {
  return current.evaluate(() => [...document.querySelectorAll('#stage, #stage *')].filter(e => e.getClientRects().length).map(e => {
    const s = getComputedStyle(e); return { tag: e.tagName, cls: e.className, filter: s.filter, backdrop: s.backdropFilter || s.webkitBackdropFilter || 'none' };
  }).filter(s => /blur|url\(/.test(s.filter) || s.backdrop !== 'none'));
}
// Offset of each visible glass field from the photo it is cut from, in stage pixels.
const registration = () => current.evaluate(() => {
  const st = document.getElementById('stage').getBoundingClientRect(), k = st.width / 1920;
  return [...document.querySelectorAll('.ph-plate.is-current .ph-field-img, #matImg, #utFieldImg')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => { const r = e.getBoundingClientRect(); return { id: e.id, dx: (r.left - st.left) / k, dy: (r.top - st.top) / k }; });
});
const registered = list => list.length > 0 && list.every(r => Math.abs(r.dx) < .6 && Math.abs(r.dy) < .6);

try {
  preview = await openPreview();

  await run('Saved preferences migrate', async () => {
    for (const theme of ['list', 'shore', 'grid']) {
      await page({ seed: baseline({ theme, dock: ['youtube', 'netflix'], wallpaper: walls[1].id, lastApp: 'youtube', mode: '15' }) });
      const s = await state(), list = theme === 'list', cls = await classes();
      check(theme + ' keeps order, wallpaper, rotation and last app', same(s.home, ['youtube', 'netflix']) && s.wallpaper === walls[1].id && s.mode === '15' && s.lastApp === 'youtube' && s.selected === 'youtube', s);
      check(theme + ' maps to the matching look', same([s.look.layout, s.look.bg, s.look.apps, s.look.focus], list ? ['list', 'dark', 'text', 'type'] : ['dock', 'photo', 'both', 'glass']), s.look);
      check(theme + ' renders that look', cls.includes(list ? 'l-list' : 'l-dock') && cls.includes(list ? 'bg-dark' : 'bg-photo'), cls);
      await closePage();
    }
    await page({ seed: undefined, legacy: baseline({ theme: 'list', dock: ['netflix'], lastApp: 'netflix' }) });
    const saved = await stored();
    check('The old key is read and saved under the current key', same((await state()).home, ['netflix']) && saved.version === 2 && same(saved.home, ['netflix']) && same(saved.dock, ['netflix']) && saved.theme === 'list' && saved.look.layout === 'list' && saved.wallpaper === walls[0].id, saved);
    await look({ controls: 'text' });
    await current.reload(); await ready();
    const s = await state();
    check('A later change survives a reload', s.look.controls === 'text' && s.look.layout === 'list' && same(s.home, ['netflix']), s.look);
  });

  await run('Invalid preferences recover', async () => {
    await page({ seed: '{broken', legacy: baseline({ dock: ['netflix'], lastApp: 'netflix' }) });
    check('A broken save falls back to the old key', same((await state()).home, ['netflix']));
    await closePage();
    await page({ seed: '{broken' });
    let s = await state();
    check('A broken save alone gives the default Home', same(s.home, PRIMARY) && s.look.bg === 'photo' && s.look.layout === 'dock' && s.storageOk && (await where()).focusCount === 1, s);
    await closePage();
    await page({ seed: { dock: [], wallpaper: 'missing', mode: 'constructor', theme: 'constructor', clock: 'x', date: 1, idle: '7', shift: null } });
    s = await state();
    check('Invalid values fall back to defaults', same(s.home, PRIMARY) && s.wallpaper === walls[0].id && s.mode === 'fixed' && same([s.clock, s.date, s.idle, s.shift], ['12', 'off', 'off', 'off']), s);
    await closePage();
    const dotted = [1, 2, 3, 4, 5, 6, 7, 8].map(n => 'x.a' + n);
    await page({ seed: baseline({ dock: ['constructor', '__proto__', '<script>', 'netflix', 'netflix', 'nodots', 'com.example.kept'].concat(dotted), lastApp: 'gone' }) });
    s = await state();
    check('Home ids are filtered, deduplicated and capped at nine', same(s.home, ['netflix', 'com.example.kept'].concat(dotted.slice(0, 7))) && s.lastApp === 'netflix', s.home);
    check('An unknown app id gets a placeholder name', await text('[data-action="home.app.com.example.kept"] .tile-name') === 'kept');
    await closePage();
    await page({ catalogFailure: true, seed: baseline({ dock: [EXTRA, 'netflix'], lastApp: EXTRA, appRecords: [{ id: EXTRA, appId: EXTRA, name: UNSAFE_NAME, brand: 'evil', icon: 'javascript:alert(1)' }],
      inputNames: { [HDMI1]: 'PlayStation', [HDMI2]: '<b>Evil</b>', constructor: 'Xbox' }, clock: '24', date: 'on', idle: '15', shift: 'on' }) });
    s = await state();
    check('A saved app record keeps its place and name', same(s.home, [EXTRA, 'netflix']) && await text('[data-action="home.app.' + EXTRA + '"] .tile-name') === UNSAFE_NAME, s.home);
    check('Saved names never run as markup', await current.evaluate(() => window.__catalogXss === undefined && !document.querySelector('#stage img[onerror]')));
    check('Only preset input names for safe ids survive', same(s.inputNames, { [HDMI1]: 'PlayStation' }), s.inputNames);
    check('Saved clock and Picture mode options load', same([s.clock, s.date, s.idle, s.shift], ['24', 'on', '15', 'on']));
    const record = s.appRecords.find(r => r.id === EXTRA);
    check('Unsafe record fields are dropped', record && record.brand === '' && record.icon === '', s.appRecords);
    await scene('apps'); await loaded();
    s = await state();
    check('A failed catalogue keeps the saved app on Home', s.home.includes(EXTRA) && !!s.catalog.error, s.catalog);
  });

  await run('Startup fallbacks', async () => {
    await page({ noFontAPI: true });
    check('Home works without the font-loading API', (await state()).look.font === 'manrope' && (await where()).focusCount === 1);
    await closePage();
    await page({ seed: baseline({ mode: 'open' }) });
    let s = await state();
    check('"Each time Home opens" advances the photo at start', s.wallpaper === walls[1].id && s.shown.wall === walls[1].id && (await stored()).wallpaper === walls[1].id && (await photo()).includes(walls[1].id), s.wallpaper);
    await closePage();
    await page({ seed: baseline({ mode: 'open' }), storageFailure: true });
    s = await state();
    check('A failed save at start keeps the saved photo', s.wallpaper === walls[0].id && (await stored()).wallpaper === walls[0].id && s.storageOk === false, s.wallpaper);
    check('Home stays usable when storage fails', (await where()).focusCount === 1 && (await nav('right')).selected === 'youtube');
  });

  await run('Home dock: focus, launch and shortcuts', async () => {
    await page({ launchMs: 4000 });
    let s = await state(), w = await where();
    check('Home opens on the last app', s.view === 'home' && s.selected === 'netflix' && w.focusAction === 'home.app.netflix' && w.focusCount === 1 && w.zone === 'apps', w);
    check('Left stops at the first app', (await nav('left')).selected === 'netflix');
    check('Right moves along the dock', (await nav('right', 'right')).selected === 'primevideo');
    check('Right stops at the last app', (await nav('right', 'right', 'right')).selected === 'disneyplus');
    await nav('up'); w = await where();
    check('Up reaches the controls', w.zone === 'util' && w.focusAction === 'util.inputs' && w.focusCount === 1, w);
    check('The controls step right and stop', (await nav('right')).focusAction === 'util.apps' && (await nav('right', 'right')).focusAction === 'util.settings');
    check('Left steps back and stops', (await nav('left', 'left', 'left')).focusAction === 'util.inputs');
    check('Down returns to the same app', (await nav('down')).focusAction === 'home.app.disneyplus');
    await nav('up');
    check('Back returns from the controls too', (await nav('back')).focusAction === 'home.app.disneyplus');
    check('Back on the apps stays on Home', (await nav('back')).view === 'home');
    s = await nav('left', 'ok');
    check('OK shows the launch screen', s.launching === 'Opening Prime Video' && await text('#launch.is-on .launch-text') === 'Opening Prime Video', s.launching);
    s = await nav('right', 'up', 'ok', '1');
    check('Keys wait while an app opens', s.selected === 'primevideo' && s.launching === 'Opening Prime Video' && s.view === 'home');
    await answered(1);
    check('The TV is asked for the app once', same(await launches(), ['amazon']));
    check('The last app is saved once the TV accepts it', (await stored()).lastApp === 'primevideo' && (await state()).lastApp === 'primevideo');
    s = await nav('back');
    check('Back dismisses the launch screen', !s.launching && s.view === 'home' && !(await current.evaluate(() => document.getElementById('launch').classList.contains('is-on'))));
    s = await nav('1'); await answered(2);
    check('A number key opens that Home app', s.selected === 'netflix' && s.launching === 'Opening Netflix' && (await launches())[1] === 'netflix', s.launching);
    await nav('back');
    check('A number past the last app does nothing', !(await nav('9')).launching && (await launches()).length === 2);
    s = await nav('green'); await answered(3);
    check('Green switches to Live TV', s.launching === 'Switching to Live TV' && (await launches())[2] === LIVETV, s.launching);
    await nav('back');
    check('Red opens All apps', (await nav('red')).view === 'apps');
    check('Shortcuts act only on Home', (await nav('blue', '0', '2', 'green')).view === 'apps' && (await launches()).length === 3);
    await nav('back');
    s = await nav('blue');
    check('Blue opens Settings', s.view === 'settings' && s.settings.zone === 'rail' && s.settings.category === 'wall', s.settings);
    await nav('back');
    s = await nav('yellow');
    check('Yellow opens Home apps', s.view === 'settings' && s.settings.category === 'home' && s.settings.zone === 'detail', s.settings);
    await nav('back', 'back');
    check('0 starts Picture mode', (await nav('0')).picture);
  });

  await run('Home dock: the launch screen clears by itself', async () => {
    await page();
    const s = await nav('ok'); await answered(1);
    check('Launch is shown', s.launching === 'Opening Netflix');
    await current.waitForFunction(() => !ShoreQA.state().launching);
    check('It clears after its time', !(await current.evaluate(() => document.getElementById('launch').classList.contains('is-on'))) && (await where()).focusCount === 1);
  });

  await run('Home list: focus and controls', async () => {
    await page({ seed: baseline({ look: { layout: 'list' } }) });
    const w = await where();
    check('List layout renders', (await classes()).includes('l-list') && w.focusAction === 'home.app.netflix' && w.focusCount === 1, w);
    check('Down and Up move through the list', (await nav('down', 'down')).selected === 'primevideo' && (await nav('up')).selected === 'youtube');
    check('Up stops at the first app and Down at the last', (await nav('up', 'up')).selected === 'netflix' && (await nav('down', 'down', 'down', 'down', 'down')).selected === 'disneyplus');
    check('Left does nothing in the list', (await nav('left')).focusAction === 'home.app.disneyplus');
    check('Right reaches the controls', (await nav('right')).focusAction === 'util.inputs');
    check('Left from the first control returns to the apps', (await nav('right', 'left', 'left')).focusAction === 'home.app.disneyplus');
    await nav('right');
    check('Down stays on the controls', (await nav('down')).focusAction === 'util.inputs');
    check('Up returns from the controls', (await nav('up')).focusAction === 'home.app.disneyplus');
    await nav('right', 'ok'); await loaded();
    let s = await nav('down', 'down');
    check('Inputs opens in the list layout', s.view === 'inputs' && s.inputs.index === 2 && (await where()).focusCount === 1, s.inputs);
    check('Up stops at the first input', (await nav('up', 'up', 'up')).view === 'inputs');
    check('Down past the last input closes it', (await nav('down', 'down', 'down')).view === 'home');
    s = await nav('back', 'hold');
    check('The menu opens beside the name', s.view === 'menu' && s.menu.target === 'disneyplus' && s.menu.x >= 40 && s.menu.y >= 40 && s.menu.x <= 1460, s.menu);
    s = await nav('ok'); await answered(1);
    check('Open launches the app', s.launching === 'Opening Disney+' && same(await launches(), ['com.disney.disneyplus-prod']), s.launching);
  });

  await run('Inputs popover', async () => {
    await page({ launchMs: 4000 });
    await tv({ holdCatalog: true });
    let s = await nav('up', 'ok');
    check('Inputs opens with Live TV before the TV answers', s.view === 'inputs' && s.base === 'home' && same(s.inputs.items, ['@livetv']) && s.catalog.loading && s.focusAction === 'inputs.open.@livetv', s.inputs);
    check('It says the inputs are loading', await text('#overlays .irow.is-note') === 'Finding inputs…' && (await classes()).includes('ov-inputs'));
    await releaseCatalog(); await loaded(); s = await state();
    check('The TV’s inputs replace the placeholder', same(s.inputs.items, [LIVETV, HDMI1, HDMI2]) && s.inputs.index === 0 && (await where()).focusCount === 1 && !(await shows('#overlays .irow.is-note')), s.inputs);
    check('Down moves through the inputs and stops', (await nav('down')).inputs.index === 1 && (await nav('down', 'down')).inputs.index === 2 && (await state()).view === 'inputs');
    s = await nav('up', 'hold');
    check('Hold OK opens the input’s menu', s.view === 'menu' && s.menu.target === HDMI1 && s.menu.context === 'inputs' && same(s.menu.items, ['open', 'add', 'rename']), s.menu);
    s = await nav('down', 'down', 'ok');
    check('Rename lists preset names', s.view === 'rename' && s.rename.input === HDMI1 && s.rename.choice === '' && (await actions()).filter(a => a.startsWith('rename.choose.')).length === 12 && (await where()).focusCount === 1, s.rename);
    check('The name grid moves in three columns', (await nav('down')).rename.choice === 'Nintendo Switch' && (await nav('right')).rename.choice === 'Apple TV' && (await nav('up')).rename.choice === 'PlayStation');
    s = await nav('ok');
    check('OK renames the input and returns to Inputs', s.view === 'inputs' && s.inputNames[HDMI1] === 'PlayStation' && s.toast.text === 'HDMI 1 is now PlayStation' && (await stored()).inputNames[HDMI1] === 'PlayStation', s.toast);
    check('The new name shows in the list', (await text('[data-action="inputs.open.' + HDMI1 + '"]')).includes('PlayStation'), await text('[data-action="inputs.open.' + HDMI1 + '"]'));
    s = await nav('hold', 'down', 'ok');
    check('Add to Home adds the input under its new name', s.view === 'inputs' && s.home[4] === HDMI1 && s.toast.text === 'Added PlayStation to Home' && (await stored()).appRecords.some(r => r.id === HDMI1 && r.brand === 'input-hdmi'), s.toast);
    s = await nav('hold');
    check('The menu then offers to remove it', same(s.menu.items, ['open', 'remove', 'rename']), s.menu);
    s = await nav('down', 'down', 'ok', 'left', 'ok');
    check('The first choice restores the TV name', !s.inputNames[HDMI1] && s.toast.text === 'HDMI 1 has its TV name again' && !(await stored()).inputNames[HDMI1], s.toast);
    s = await nav('ok'); await answered(1);
    check('OK switches to the input', s.launching === 'Switching to HDMI 1' && s.view === 'home' && same(await launches(), [HDMI1]), s.launching);
    await nav('back');
    check('Up from the first input closes the popover', (await nav('ok')).view === 'inputs' && (await nav('up')).view === 'home');
    check('Back closes it too', (await nav('ok', 'down', 'back')).view === 'home' && (await state()).focusAction === 'util.inputs');
    await closePage();

    await page({ catalogFailure: true, launchMs: 4000 });
    await nav('up', 'ok'); await loaded(); s = await state();
    check('A failed read still offers Live TV, and Try again', same(s.inputs.items, ['@livetv', '@retry']) && (await actions()).includes('inputs.retry'), s.inputs);
    s = await nav('ok'); await answered(1);
    check('Live TV works before the TV lists its inputs', s.launching === 'Switching to Live TV' && same(await launches(), [LIVETV]), s.launching);
    await nav('back'); await nav('ok'); await loaded();
    s = await nav('hold'); await answered(2);
    check('...and on a long OK', s.launching === 'Switching to Live TV' && s.view !== 'menu' && (await launches()).length === 2, s.launching);
    await nav('back'); await nav('ok'); await loaded();
    await tv({ catalogFailure: false });
    await nav('down', 'ok'); await loaded(); s = await state();
    check('Try again asks the TV afresh', same(s.inputs.items, [LIVETV, HDMI1, HDMI2]) && same(await lastOptions(), { fresh: true }) && (await where()).focusCount === 1, s.inputs);
  });

  await run('App menu on Home', async () => {
    await page({ launchMs: 4000 });
    let s = await nav('right', 'hold');
    check('Hold OK opens the menu above the app', s.view === 'menu' && s.menu.target === 'youtube' && s.menu.context === 'home' && same(s.menu.items, ['open', 'move', 'remove']) && s.menu.x >= 40 && s.menu.x <= 1460 && s.menu.y >= 40, s.menu);
    check('The menu has one focus and stops at its ends', (await where()).focusCount === 1 && (await nav('up')).menu.index === 0 && (await nav('down', 'down', 'down')).menu.index === 2);
    s = await nav('back');
    check('Back closes the menu', s.view === 'home' && s.selected === 'youtube' && s.focusAction === 'home.app.youtube');
    s = await nav('hold', 'ok'); await answered(1);
    check('Open launches the app', s.launching === 'Opening YouTube' && same(await launches(), ['youtube.leanback.v4']), s.launching);
    await nav('back');
    s = await nav('hold', 'down', 'ok');
    const writes = s.writes;
    check('Move lifts the app', s.view === 'home' && !!s.draft && s.draft.id === 'youtube' && same(s.draft.order, PRIMARY) && await shows('#moveHint.is-on'), s.draft);
    s = await nav('right', 'right', 'right');
    check('The arrows carry it without saving', same(s.draft.order, ['netflix', 'primevideo', 'disneyplus', 'youtube']) && same(s.home, PRIMARY) && same((await stored()).home, PRIMARY) && s.writes === writes, s.draft);
    s = await nav('red', 'up', 'hold', '0');
    check('Other keys wait during a move', s.view === 'home' && !!s.draft);
    s = await nav('ok');
    const order = ['netflix', 'primevideo', 'disneyplus', 'youtube'];
    check('OK saves the new order', !s.draft && same(s.home, order) && same((await stored()).dock, order) && s.toast.text === 'Home order saved' && s.selected === 'youtube' && s.writes === writes + 1 && !(await shows('#moveHint.is-on')), s);
    s = await nav('hold', 'down', 'ok', 'left', 'back');
    check('Back cancels a move', !s.draft && same(s.home, order) && s.writes === writes + 1, s.home);
    s = await nav('hold', 'down', 'ok', 'ok');
    check('Placing an app where it was saves nothing', !s.draft && s.writes === writes + 1);
    s = await nav('hold', 'down', 'down', 'ok');
    check('Remove takes the app off Home', same(s.home, ['netflix', 'primevideo', 'disneyplus']) && s.toast.text === 'Removed YouTube from Home' && same(s.recent, ['youtube']) && same((await stored()).home, s.home), s.home);
    check('Focus stays in the dock', (await where()).focusCount === 1 && s.selected === 'disneyplus' && s.view === 'home', s.selected);
    await closePage();

    await page({ seed: baseline({ dock: ['netflix'] }) });
    s = await nav('hold');
    check('A single app cannot be moved', same(s.menu.items, ['open', 'remove']), s.menu);
    s = await nav('down', 'ok');
    check('The last app cannot be removed', same(s.home, ['netflix']) && s.toast.text === LAST && s.toast.warn && await shows('#toast.is-on.is-warn'), s.toast);
    await current.waitForFunction(() => !ShoreQA.state().toast);
    check('The toast leaves by itself', !(await current.evaluate(() => document.getElementById('toast').classList.contains('is-on'))));
  });

  const allApps = async () => { await scene('apps'); await loaded(); };
  await run('All apps: the TV’s catalogue', async () => {
    await page({ launchMs: 4000 }); await allApps();
    let s = await state();
    check('Apps come first, then inputs, each by name', same(s.grid.ids, APP_LIST.concat(INPUT_LIST)), s.grid.ids);
    check('CleanFrame, system screens and duplicates are left out', !s.grid.ids.includes(APP_ID) && !s.grid.ids.includes('com.webos.app.discovery') && s.grid.ids.filter(id => id === 'netflix').length === 1);
    check('An app name is shown as text', await text('[data-action="apps.open.' + EXTRA + '"] .gt-name') === UNSAFE_NAME && await current.evaluate(() => window.__catalogXss === undefined && !document.querySelector('#sheet img[onerror]')));
    const sub = await text('#sheet .aa-sub');
    check('The header counts apps, inputs and Home', sub.includes('11 apps and 3 inputs') && sub.includes('On Home · 4 of 9'), sub);
    check('Both sections have a heading', same(await current.evaluate(() => [...document.querySelectorAll('#sheet .g-head')].map(e => e.textContent)), ['Apps', 'Inputs']));
    const ticked = await current.evaluate(() => [...document.querySelectorAll('#sheet .gt')].filter(e => e.querySelector('.gt-pin')).map(e => e.getAttribute('data-action').slice(10)).sort());
    check('Home apps carry the tick', same(ticked, PRIMARY.slice().sort()) && await current.evaluate(() => document.querySelector('[data-action="apps.open.netflix"]').getAttribute('aria-label')) === 'Netflix, on Home', ticked);
    check('Focus starts on the first app', s.grid.index === 0 && s.focusAction === 'apps.open.' + APP_LIST[0] && (await where()).focusCount === 1, s.grid.index);
    check('Left stops at the row start', (await nav('left')).grid.index === 0);
    check('Right moves along the row and stops', (await nav('right', 'right', 'right', 'right', 'right', 'right', 'right')).grid.index === 5);
    check('Down takes the nearest column', (await nav('down')).grid.index === 10);
    check('Down crosses into Inputs and stops', (await nav('down')).grid.index === 13 && (await nav('down')).grid.index === 13);
    check('Up returns by the nearest column', (await nav('up')).grid.index === 8 && (await nav('up', 'up')).grid.index === 2);
    s = await nav('hold');
    check('Hold OK on a Home app offers Remove', s.view === 'menu' && s.menu.context === 'apps' && s.menu.target === 'disneyplus' && same(s.menu.items, ['open', 'remove']), s.menu);
    s = await nav('back', 'left', 'left', 'hold');
    check('Hold OK on another app offers Add', same(s.menu.items, ['open', 'add']) && s.menu.target === MUSIC, s.menu);
    s = await nav('down', 'ok');
    check('Add to Home saves and ticks the app', s.view === 'apps' && s.home[4] === MUSIC && s.toast.text === 'Added Apple Music to Home' && same((await stored()).home, s.home) && await shows('[data-action="apps.open.' + MUSIC + '"] .gt-pin') && (await text('#sheet .aa-sub')).includes('5 of 9'), s.toast);
    check('Its saved record survives a restart', (await stored()).appRecords.some(r => r.id === MUSIC && r.name === 'Apple Music' && r.brand === 'applemusic'), (await stored()).appRecords);
    s = await nav('right', 'right', 'hold', 'down', 'ok');
    check('Remove from Home works here too', !s.home.includes('disneyplus') && s.toast.text === 'Removed Disney+ from Home' && !(await shows('[data-action="apps.open.disneyplus"] .gt-pin')), s.toast);
    s = await nav('hold', 'down', 'ok');
    check('An app added back returns to its old place', s.home.indexOf('disneyplus') === 3 && s.home.length === 5, s.home);
    s = await nav('ok'); await answered(1);
    check('OK opens the app', s.launching === 'Opening Disney+' && same(await launches(), ['com.disney.disneyplus-prod']) && (await state()).lastApp === 'disneyplus', s.launching);
    s = await nav('back');
    check('All apps is still open behind the launch screen', s.view === 'apps' && s.grid.index === 2);
    s = await nav('back');
    check('Back returns to Home with the new apps', s.view === 'home' && (await actions()).filter(a => a.startsWith('home.app.')).length === 5 && (await where()).focusCount === 1);
    await closePage();

    await page({ seed: baseline({ dock: NINE, appRecords: RECORDS }) }); await allApps();
    s = await nav(...Array(APP_LIST.indexOf(EXTRA2)).fill('right'), 'hold', 'down', 'ok');
    check('A tenth app is refused', s.home.length === 9 && s.toast.warn && s.toast.text === FULL && !s.home.includes(EXTRA2), s.toast);
  });

  await run('All apps: loading, failure and retry', async () => {
    await page(); await tv({ holdCatalog: true });
    await scene('apps');
    let s = await state();
    check('A slow TV shows that the apps are loading', await text('#sheet .aa-state h2') === 'Finding your apps' && s.catalog.loading && s.grid.ids.length === 0, s.catalog);
    check('Back still works while loading', (await nav('ok', 'hold', 'down')).view === 'apps' && (await nav('back')).view === 'home');
    await closePage();

    await page({ catalogFailure: true }); await allApps();
    s = await state();
    check('A failed read says so and offers Try again', await text('#sheet .aa-state h2') === 'Couldn’t read the TV’s apps' && !!s.catalog.error && (await actions()).includes('apps.retry') && s.grid.ids.length === 0, s.catalog);
    await nav('hold'); await loaded();
    check('A long OK tries again too', same(await lastOptions(), { fresh: true }) && !!(await state()).catalog.error);
    await tv({ catalogFailure: false });
    await nav('ok'); await loaded(); s = await state();
    check('OK tries again with a fresh read', s.grid.ids.length === 14 && !s.catalog.error && same(await lastOptions(), { fresh: true }) && (await where()).focusCount === 1, s.grid);
    await closePage();

    await page({ catalogFailure: true }); await tv({ catalogDenied: true }); await allApps();
    s = await state();
    check('A TV that refuses the list falls back to known apps', await current.evaluate(() => FrameDevice.source) === 'fixed' && s.grid.ids.includes('netflix') && s.grid.ids.includes(MUSIC) && !s.grid.ids.includes(EXTRA2) && !s.catalog.error, s.grid.ids);
    await closePage();

    await page({ catalog: [] }); await allApps();
    check('An empty TV list says so', await text('#sheet .aa-state h2') === 'No apps found' && !(await actions()).includes('apps.retry'));
  });

  await run('All apps: a long list scrolls', async () => {
    const many = Array.from({ length: 60 }, (_, i) => point(['com.example.app' + String(i).padStart(2, '0'), 'App ' + String(i).padStart(2, '0')]));
    await page({ catalog: many.concat(INPUTS.map(point)) }); await allApps();
    const inView = () => current.evaluate(() => { const w = document.querySelector('#sheet .gridwin').getBoundingClientRect(), f = document.querySelector('#sheet .gt.is-focus').getBoundingClientRect(); return f.top >= w.top - 14 && f.bottom <= w.bottom + 14; });
    let s = await state();
    check('Every app is listed', s.grid.ids.length === 63 && s.grid.scroll === 0 && await inView(), s.grid.ids.length);
    s = await nav('down', 'down', 'down', 'down', 'down'); await rest();
    check('The grid scrolls to keep focus in view', s.grid.index === 30 && s.grid.scroll > 0 && await inView(), s.grid);
    s = await nav('pagedown'); await rest();
    check('Channel Down pages three rows', s.grid.index === 48 && await inView(), s.grid);
    s = await nav('pagedown', 'pagedown'); await rest();
    check('Paging ends on the inputs', s.grid.index === 60 && await inView() && (await where()).focusCount === 1, s.grid);
    s = await nav('pageup', 'pageup', 'pageup', 'pageup', 'pageup'); await rest();
    check('Channel Up pages back to the top', s.grid.index === 0 && s.grid.scroll === 0 && await inView(), s.grid);
  });

  await run('Settings: categories and rows', async () => {
    await page(); await scene('settings'); await loaded();
    let s = await state();
    check('Settings opens on the category list', s.view === 'settings' && s.settings.zone === 'rail' && s.settings.category === 'wall' && s.focusAction === 'settings.group.wall' && (await where()).focusCount === 1, s.settings);
    const cats = ['wall', 'layout', 'style', 'clock', 'picture', 'home', 'tv'], seen = [];
    for (const cat of cats.slice(1)) { s = await nav('down'); seen.push(s.focusAction === 'settings.group.' + cat && (await where()).focusCount === 1 ? s.settings.category : null); }
    check('Down walks every category', same(seen, cats.slice(1)), seen);
    check('Down stops at the last category', (await nav('down')).settings.category === 'tv');
    await current.waitForFunction(v => (document.querySelector('#sheet .rail-foot') || {}).textContent === 'CleanFrame ' + v, VERSION);
    check('The version comes from the app manifest', await text('#sheet .about-name') === 'CleanFrame ' + VERSION);
    s = await nav('right');
    check('Right enters the category', s.settings.zone === 'detail' && s.settings.row === 'lghome' && s.focusAction === 'tv.home', s.settings);
    check('Down and Up move between rows', (await nav('down')).focusAction === 'tv.settings' && (await nav('down')).focusAction === 'tv.settings' && (await nav('up')).focusAction === 'tv.home');
    s = await nav('left');
    check('Left returns to the category list', s.settings.zone === 'rail' && s.focusAction === 'settings.group.tv');
    check('OK enters too, and Back steps out', (await nav('ok')).settings.zone === 'detail' && (await nav('back')).settings.zone === 'rail');
    const rows = {
      wall: ['choice.bg.photo', 'choice.bg.light', 'choice.bg.dark', 'wallpaper.choose.' + walls[0].id, 'rotation.fixed'],
      layout: ['choice.layout.dock', 'choice.layout.list', 'choice.apps.both', 'choice.apps.icons', 'choice.apps.text', 'choice.controls.both', 'choice.controls.icons', 'choice.controls.text'],
      style: ['choice.font.manrope', 'choice.focus.glass', 'choice.focus.type', 'choice.material.soft', 'choice.material.frost', 'choice.material.tint'],
      clock: ['choice.clock.24', 'choice.clock.12', 'toggle.date', 'toggle.shift'],
      picture: ['picture.start', 'choice.idle.off', 'choice.idle.5', 'choice.idle.15', 'choice.idle.30'],
      home: ['editor.move.netflix', 'editor.move.disneyplus', 'editor.add.' + APP_LIST[0]],
      tv: ['tv.home', 'tv.settings']
    };
    for (const cat of cats) {
      await act('settings.group.' + cat);
      const list = await actions(), w = await where();
      check(cat + ' offers its rows', rows[cat].every(a => list.includes(a)) && w.focusAction === 'settings.group.' + cat && w.focusCount === 1, list);
    }
    check('Back from the list returns to Home', (await nav('back')).view === 'home');
  });

  await run('Settings: layout and style', async () => {
    await page(); await scene('settings'); await act('settings.group.layout');
    let s = await nav('right');
    const writes = s.writes;
    check('The row opens on the value in use', s.settings.row === 'layout' && s.focusAction === 'choice.layout.dock', s.settings);
    await nav('right'); await ready(); s = await state();
    check('Right chooses List and saves it once', s.look.layout === 'list' && s.writes === writes + 1 && (await stored()).look.layout === 'list' && (await stored()).theme === 'list' && (await classes()).includes('l-list') && s.focusAction === 'choice.layout.list', s.look);
    check('The preview chip reads Saved', await chip() === 'Saved');
    s = await nav('right');
    check('Right stops at the last value', s.look.layout === 'list' && s.writes === writes + 1);
    await nav('left'); await ready();
    check('Left chooses Dock again', (await state()).look.layout === 'dock' && (await classes()).includes('l-dock'));
    check('Left on the first value returns to the categories', (await nav('left')).settings.zone === 'rail');
    await nav('right', 'down'); await nav('right'); await ready();
    check('Apps can show icons alone', (await state()).look.apps === 'icons' && (await classes()).includes('a-icons') && (await state()).settings.row === 'apps');
    await nav('down'); await nav('right', 'right'); await ready();
    check('Controls can show names alone', (await state()).look.controls === 'text' && (await classes()).includes('u-text'));
    await nav('back'); await act('settings.group.style');
    s = await nav('right');
    const other = s.fonts.available.find(f => f !== 'manrope'), face = () => current.evaluate(() => getComputedStyle(document.querySelector('#caption .clock')).fontFamily);
    const manrope = await face();
    check('Typeface opens on Manrope, with another to choose', s.focusAction === 'choice.font.manrope' && !!other, s.fonts);
    await nav('right'); await ready(); s = await state();
    check('Choosing a typeface loads and applies it', s.look.font === other && s.shown.font === other && s.fonts.loaded.includes(other) && (await stored()).look.font === other && await face() !== manrope, s.fonts);
    check('Menus stay in Manrope', (await current.evaluate(() => getComputedStyle(document.querySelector('#sheet .cat')).fontFamily)).includes('Manrope'));
    await nav('down'); await nav('right'); await ready();
    check('Focus can be type alone', (await state()).look.focus === 'type' && (await classes()).includes('f-type'));
    await nav('down'); await nav('right'); await ready();
    check('Glass can be frosted', (await state()).look.material === 'frost' && (await classes()).includes('m-frost') && (await noLiveFilters()).length === 0);
    await look({ bg: 'dark' });
    s = await nav('down', 'down', 'down');
    check('Glass is skipped on a plain background', s.settings.row === 'focus' && (await text('#sheet .row[data-row="2"] .row-label')).includes('needs the Photo background'), s.settings);
    await act('choice.material.tint'); await ready();
    check('...and a click on it changes nothing', (await state()).look.material === 'frost' && (await state()).settings.row === 'focus');
  });

  await run('Settings: clock, date and screen shift', async () => {
    await page(); await scene('settings'); await act('settings.group.clock');
    let s = await nav('right');
    check('Time format opens on 12-hour', s.focusAction === 'choice.clock.12' && s.clock === '12' && /^([1-9]|1[0-2]):[0-5]\d$/.test(await text('#caption .clock')), await text('#caption .clock'));
    s = await nav('left');
    check('24-hour is saved and shown', s.clock === '24' && (await stored()).clock === '24' && /^([01]\d|2[0-3]):[0-5]\d$/.test(await text('#caption .clock')), await text('#caption .clock'));
    s = await nav('down');
    check('The date starts off', s.focusAction === 'toggle.date' && s.date === 'off' && !(await shows('#caption .clock-date')));
    s = await nav('ok');
    const day = await current.evaluate(() => new Date().getDate());
    check('OK turns the date on', s.date === 'on' && (await stored()).date === 'on' && new RegExp('^[A-Z][a-z]+ ' + day + ' [A-Z][a-z]+$').test(await text('#caption .clock-date')), await text('#caption .clock-date'));
    check('Screen shift starts off', !s.screenShift.on && s.screenShift.transform === '');
    s = await nav('down', 'ok');
    const offset = (s.screenShift.transform.match(/-?\d+/g) || []).map(Number);
    check('Screen shift moves Home by a few pixels', s.shift === 'on' && s.screenShift.on && SHIFTS.some(p => same(p, [s.screenShift.x, s.screenShift.y])) && same(offset, [s.screenShift.x, s.screenShift.y]) && (await stored()).shift === 'on', s.screenShift);
    await scene('home'); await nav('up'); await sceneRest();
    const box = await current.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(), r = document.getElementById('home').getBoundingClientRect(); return [r.left - st.left, r.top - st.top]; });
    check('Home moves by the shift', Math.abs(box[0] - offset[0]) < .6 && Math.abs(box[1] - offset[1]) < .6, box);
    let reg = await registration();
    check('The dock and control glass stay on the photo', reg.length === 2 && registered(reg), reg);
    await nav('down'); await look({ layout: 'list' }); await rest();
    reg = await registration();
    check('The list plate and control glass stay on the photo', reg.length === 2 && registered(reg), reg);
    await scene('settings'); await act('settings.group.clock'); await nav('right', 'down', 'down');
    s = await nav('ok');
    check('Turning it off puts Home back', s.shift === 'off' && !s.screenShift.on && s.screenShift.transform === '', s.screenShift);
    await closePage();

    await page({ minuteMs: 20, seed: baseline({ shift: 'on' }) });
    const first = (await state()).screenShift;
    await current.waitForFunction(old => { const n = ShoreQA.state().screenShift; return n.x !== old.x || n.y !== old.y; }, first);
    check('The shift changes at each period', registered(await registration()), await registration());
    await hide(true);
    const paused = (await state()).screenShift;
    await current.waitForTimeout(900);
    check('It rests while CleanFrame is hidden', same((await state()).screenShift, paused));
  });

  await run('Wallpaper: preview, apply and leave', async () => {
    await page(); await scene('appearance');
    let s = await state();
    check('Wallpaper opens on Background', s.settings.category === 'wall' && s.settings.zone === 'detail' && s.settings.row === 'bg' && s.focusAction === 'choice.bg.photo', s.settings);
    const used = () => current.evaluate(() => [...document.querySelectorAll('#sheet .wt.is-used')].map(e => e.getAttribute('data-action').slice(17)));
    s = await nav('down');
    check('Down reaches the photos, on the one in use', s.settings.row === 'walls' && s.focusAction === 'wallpaper.choose.' + walls[0].id && s.wallpaperPicker.candidate === walls[0].id && same(await used(), [walls[0].id]) && (await where()).focusCount === 1, s.wallpaperPicker);
    const before = await stored(), writes = s.writes;
    await nav('right'); await previewShown(walls[1].id); s = await state();
    check('Focus previews a photo without saving it', s.wallpaper === walls[0].id && same(await stored(), before) && s.writes === writes && (await photo()).includes(walls[1].id) && same(await used(), [walls[0].id]), s.wallpaperPicker);
    check('The chip says it is a preview', await chip() === 'Preview. OK to use');
    check('The preview glass is the new photo’s', (await current.evaluate(() => document.getElementById('matImg').src)).includes(walls[1].id) && (await noLiveFilters()).length === 0);
    s = await nav('ok');
    check('OK uses the photo and saves once', s.wallpaper === walls[1].id && s.writes === writes + 1 && (await stored()).wallpaper === walls[1].id && await chip() === 'Saved' && same(await used(), [walls[1].id]), s.wallpaper);
    await nav('right'); await previewShown(walls[2].id);
    await nav('back'); await ready(); s = await state();
    check('Leaving the photos restores the saved one', s.settings.zone === 'rail' && s.wallpaperPicker.shown === walls[1].id && (await photo()).includes(walls[1].id) && s.wallpaper === walls[1].id && s.writes === writes + 1, s.wallpaperPicker);
    s = await nav('right');
    check('Coming back starts on the photo in use', s.settings.row === 'walls' && s.wallpaperPicker.candidate === walls[1].id);
    await nav('right', 'ok');
    await current.waitForFunction(id => ShoreQA.state().wallpaper === id && ShoreQA.ready(), walls[2].id);
    s = await state();
    check('OK before the preview loads still uses that photo', (await stored()).wallpaper === walls[2].id && s.writes === writes + 2 && (await photo()).includes(walls[2].id), s.wallpaper);
    check('Down moves a row of three', (await nav('down')).wallpaperPicker.candidate === walls[5].id);
    s = await nav('left', 'left', 'left'); await ready(); s = await state();
    check('Left at the first column returns to the categories', s.settings.zone === 'rail' && s.wallpaperPicker.shown === walls[2].id && s.wallpaper === walls[2].id && !s.pending, s.settings);
    await nav('right');
    s = await nav('down', 'down', 'down', 'down');
    check('The last photo is reachable', s.wallpaperPicker.candidate === walls[14].id && (await where()).focusCount === 1, s.wallpaperPicker);
    s = await nav('down'); await ready(); s = await state();
    check('Down from the last row reaches Change photo', s.settings.row === 'mode' && s.focusAction === 'rotation.fixed' && s.wallpaperPicker.shown === walls[2].id, s.settings);
    s = await nav('right');
    check('Right steps the schedule and saves it', s.mode === 'open' && (await stored()).mode === 'open' && s.focusAction === 'rotation.open' && (await text('#sheet .cyc-v')) === 'Each time Home opens', await text('#sheet .cyc-v'));
    check('It stops at the last schedule', (await nav('right', 'right', 'right', 'right', 'right')).mode === '60');
    s = await nav('left', 'left', 'left', 'left');
    check('Left steps back to Never', s.mode === 'fixed' && s.settings.zone === 'detail');
    check('Left on Never returns to the categories', (await nav('left')).settings.zone === 'rail');
    await act('choice.bg.light'); await ready(); s = await state();
    let list = await actions();
    check('Light hides the photo rows and says why', s.look.bg === 'light' && (await classes()).includes('bg-light') && !list.some(a => a.startsWith('wallpaper.choose.') || a.startsWith('rotation.')) && await shows('#sheet .wall-note') && s.settings.row === 'bg', list);
    check('Down has nowhere to go', (await nav('down')).settings.row === 'bg');
    await nav('right'); await ready();
    check('Right chooses Dark', (await state()).look.bg === 'dark' && (await classes()).includes('bg-dark') && (await stored()).look.bg === 'dark');
    await nav('left', 'left'); await ready(); s = await state(); list = await actions();
    check('Photo brings the rows back', s.look.bg === 'photo' && list.includes('wallpaper.choose.' + walls[2].id) && list.includes('rotation.fixed') && !(await shows('#sheet .wall-note')) && (await photo()).includes(walls[2].id), list);
  });

  await run('Wallpaper: a photo that fails to load or save', async () => {
    await page(); await scene('appearance'); await nav('down');
    const bad = walls[1].id, pattern = '**/wallpapers/' + bad + '.jpg';
    current.__expectedFailures.push('/wallpapers/' + bad + '.jpg');
    await current.route(pattern, route => route.abort('failed'));
    await nav('right');
    await current.waitForFunction(id => ShoreQA.state().wallpaperPicker.failed === id, bad);
    let s = await state();
    check('A photo that fails to load keeps the saved one', s.wallpaper === walls[0].id && (await photo()).includes(walls[0].id) && await chip() === 'Couldn’t load the photo' && (await actions()).includes('settings.retry') && !s.pending, s.wallpaperPicker);
    await current.unroute(pattern);
    await nav('ok'); await previewShown(bad); s = await state();
    check('OK tries the preview again', !s.wallpaperPicker.failed && s.wallpaper === walls[0].id && (await photo()).includes(bad) && await chip() === 'Preview. OK to use', s.wallpaperPicker);
    await failWrites(true);
    s = await nav('ok');
    check('A failed save keeps the saved photo and says so', s.wallpaper === walls[0].id && s.failedWrites === 1 && s.wallpaperPicker.failed === bad && (await stored()).wallpaper === walls[0].id && (await photo()).includes(walls[0].id) && await chip() === 'Couldn’t save. OK to try again', s.wallpaperPicker);
    await failWrites(false);
    await act('settings.retry'); await ready(); s = await state();
    check('Try again saves it once storage works', s.wallpaper === bad && (await stored()).wallpaper === bad && !s.wallpaperPicker.failed && await chip() === 'Saved' && (await photo()).includes(bad), s.wallpaperPicker);
  });

  await run('Wallpaper rotation', async () => {
    await page({ minuteMs: 400, seed: baseline({ mode: '5' }) });
    check('The timer runs on the photo Home', (await state()).rotation.active && (await state()).wallpaper === walls[0].id, (await state()).rotation);
    await current.waitForFunction(id => ShoreQA.state().wallpaper === id && ShoreQA.ready(), walls[1].id);
    check('The photo changes after the chosen time', (await stored()).wallpaper === walls[1].id && (await photo()).includes(walls[1].id));
    await scene('settings');
    check('It rests while Settings is open', !(await state()).rotation.active);
    await closePage();

    await page({ seed: baseline({ mode: 'open' }) });
    await hide(true); await hide(false);
    await current.waitForFunction(id => ShoreQA.state().wallpaper === id && ShoreQA.ready(), walls[2].id);
    check('Coming back to Home advances the photo once', (await stored()).wallpaper === walls[2].id);
    await current.evaluate(() => window.dispatchEvent(new Event('focus'))); await ready();
    check('Window focus alone does not', (await state()).wallpaper === walls[2].id);
    await scene('settings'); await hide(true); await hide(false); await ready();
    check('Nor does a return while Settings is open', (await state()).wallpaper === walls[2].id && (await state()).view === 'settings');
    await closePage();

    await page({ seed: baseline({ mode: '5', look: { bg: 'dark' } }) });
    check('A plain Home does not rotate', !(await state()).rotation.active);
    await nav('0');
    await current.waitForFunction(() => ShoreQA.state().rotation.active);
    check('Picture mode does', (await state()).picture);
  });

  await run('Settings: Home apps', async () => {
    await page(); await scene('editor'); await loaded();
    let s = await state();
    check('Home apps opens on the first Home app', s.settings.category === 'home' && s.settings.zone === 'detail' && s.settings.editor.index === 0 && s.settings.editor.item === 'netflix' && s.focusAction === 'editor.move.netflix', s.settings);
    check('The preview takes no input of its own', !(await actions()).some(a => a.startsWith('home.app.') || a.startsWith('util.')) && (await where()).focusCount === 1);
    s = await nav('right');
    check('Right reaches Remove', s.settings.editor.remove && s.focusAction === 'editor.remove.netflix' && (await where()).focusCount === 1, s.settings.editor);
    s = await nav('ok');
    check('OK removes the app from Home', same(s.home, ['youtube', 'primevideo', 'disneyplus']) && s.toast.text === 'Removed Netflix from Home' && same((await stored()).home, s.home) && s.view === 'settings', s.toast);
    s = await nav('down', 'down', 'down');
    check('The removed app heads the other apps', s.settings.editor.item === 'netflix' && s.focusAction === 'editor.add.netflix' && !s.settings.editor.remove, s.settings.editor);
    check('Right does nothing on an app that is not on Home', !(await nav('right')).settings.editor.remove);
    s = await nav('ok');
    check('OK adds it back where it was', same(s.home, PRIMARY) && s.toast.text === 'Added Netflix to Home' && same((await stored()).home, PRIMARY), s.home);
    check('Focus moves on to the next app', s.settings.editor.index === 4 && s.settings.editor.item === APP_LIST[0] && s.focusAction === 'editor.add.' + APP_LIST[0], s.settings.editor);
    s = await nav('ok');
    check('Adding again appends', s.home.length === 5 && s.home[4] === APP_LIST[0]);
    s = await nav('up', 'up', 'up', 'up', 'up', 'up', 'ok');
    const writes = s.writes;
    check('OK on a Home app lifts it', !!s.draft && s.draft.id === 'netflix' && s.settings.editor.index === 0, s.draft);
    s = await nav('down', 'down');
    check('Down carries it without saving', same(s.draft.order.slice(0, 3), ['youtube', 'primevideo', 'netflix']) && s.settings.editor.index === 2 && s.home[0] === 'netflix' && s.writes === writes, s.draft);
    check('Left, Right and paging wait during a move', !!(await nav('left', 'right', 'pagedown')).draft && (await state()).settings.zone === 'detail');
    s = await nav('ok');
    check('OK saves the order', !s.draft && same(s.home.slice(0, 3), ['youtube', 'primevideo', 'netflix']) && s.toast.text === 'Home order saved' && s.settings.editor.index === 2 && same((await stored()).home, s.home) && s.writes === writes + 1, s.home);
    s = await nav('ok', 'up', 'back');
    check('Back cancels a move', !s.draft && s.home[2] === 'netflix' && s.settings.zone === 'detail' && s.settings.editor.index === 2 && s.writes === writes + 1, s.settings);
    check('Channel Down and Up page five rows', (await nav('pagedown')).settings.editor.index === 7 && (await nav('pageup')).settings.editor.index === 2);
    s = await nav('pagedown', 'pagedown', 'pagedown', 'pagedown'); await rest();
    const inView = await current.evaluate(() => { const w = document.querySelector('#sheet .edwin').getBoundingClientRect(), f = document.querySelector('#sheet .hr.is-focus').getBoundingClientRect(); return f.top >= w.top - 4 && f.bottom <= w.bottom + 4; });
    check('The list scrolls to its last app', s.settings.editor.index === 13 && s.settings.editor.top > 0 && inView && (await where()).focusCount === 1, s.settings.editor);
    check('Left returns to the categories', (await nav('left')).settings.zone === 'rail');
    await closePage();

    await page({ seed: baseline({ dock: ['netflix'] }) }); await scene('editor'); await loaded();
    check('A single app cannot be lifted', !(await nav('ok')).draft);
    s = await nav('right', 'ok');
    check('...nor removed', same(s.home, ['netflix']) && s.toast.text === LAST && s.toast.warn, s.toast);
    await closePage();

    await page({ seed: baseline({ dock: NINE, appRecords: RECORDS }) }); await scene('editor'); await loaded();
    s = await nav('pagedown', 'pagedown');
    check('Nine Home apps come first', s.settings.editor.index === 10 && !NINE.includes(s.settings.editor.item), s.settings.editor);
    s = await nav('ok');
    check('A tenth app is refused', s.home.length === 9 && s.toast.text === FULL && s.toast.warn && s.settings.editor.index === 10, s.toast);
    await closePage();

    await page({ catalogFailure: true }); await scene('editor'); await loaded();
    s = await nav('pagedown');
    check('A failed read keeps Home editable and offers Try again', s.settings.editor.item === '@retry' && s.focusAction === 'editor.retry' && s.settings.editor.index === 4, s.settings.editor);
    await tv({ catalogFailure: false });
    await nav('ok'); await loaded(); s = await state();
    check('Try again lists the other apps', s.catalog.ids.length === 14 && same(await lastOptions(), { fresh: true }) && (await actions()).includes('editor.add.' + APP_LIST[0]) && (await where()).focusCount === 1, s.catalog);
  });

  await run('Launch failures and TV screens', async () => {
    await page();
    await tv({ launchFailure: true });
    await nav('right'); await nav('ok'); await answered(1);
    let s = await state();
    check('A refused launch explains itself', s.view === 'message' && s.message.title === 'Couldn’t open YouTube' && s.message.line === 'The TV could not open this screen.' && s.message.note === 'App unavailable for QA' && same(s.message.buttons, ['retry', 'close']) && !s.launching, s.message);
    check('The dialog has one focus, on Try again', s.focusAction === 'message.retry' && (await where()).focusCount === 1 && (await classes()).includes('ov-message'));
    check('The last app is not changed by a refusal', s.lastApp === 'netflix' && (await stored()).lastApp === 'netflix');
    check('Right reaches Close and stops', (await nav('right', 'right')).focusAction === 'message.close');
    s = await nav('ok');
    check('Close returns to Home', s.view === 'home' && s.selected === 'youtube');
    await nav('ok'); await answered(2);
    await tv({ launchFailure: false });
    s = await nav('ok'); await answered(3);
    check('Try again opens the app', s.launching === 'Opening YouTube' && same(await launches(), ['youtube.leanback.v4', 'youtube.leanback.v4', 'youtube.leanback.v4']) && (await stored()).lastApp === 'youtube', s.launching);
    await current.waitForFunction(() => !ShoreQA.state().launching);
    await tv({ launchFailure: true });
    await nav('green'); await answered(4); s = await state();
    check('Live TV reports its own failure', s.message.title === 'Couldn’t switch to Live TV' && same(s.message.buttons, ['retry', 'close']), s.message);
    check('Back closes the dialog', (await nav('back')).view === 'home');
    await tv({ launchFailure: false });
    await scene('settings'); await act('settings.group.tv'); await nav('right');
    s = await nav('ok'); await answered(5);
    check('LG Home opens without the launch screen', !s.launching && (await launches())[4] === 'com.webos.app.home' && (await state()).view === 'settings', s.launching);
    s = await nav('down', 'ok'); await answered(6);
    check('TV settings opens the LG settings', !s.launching && (await launches())[5] === 'com.palm.app.settings');
    await tv({ launchFailure: true });
    await nav('ok'); await answered(7); s = await state();
    check('A refused TV screen reports it', s.view === 'message' && s.message.title === 'Couldn’t open TV settings' && s.base === 'settings', s.message);
    await closePage();

    const seed = baseline({ dock: PRIMARY.concat([GONE]), lastApp: GONE, appRecords: [{ id: GONE, appId: GONE, name: 'Old App', brand: '', icon: '' }] });
    await page({ seed });
    await tv({ launchFailure: true });
    await nav('ok'); await answered(1); s = await state();
    check('Before the TV lists its apps, a failure offers no removal', s.message.title === 'Couldn’t open Old App' && same(s.message.buttons, ['retry', 'close']), s.message);
    await nav('back'); await allApps(); await nav('back');
    await nav('ok'); await answered(2); s = await state();
    check('An app the TV no longer has can be removed', same(s.message.buttons, ['retry', 'remove', 'close']), s.message);
    s = await nav('right', 'ok');
    check('Remove from Home takes it off', same(s.home, PRIMARY) && s.toast.text === 'Removed Old App from Home' && s.view === 'home' && (await where()).focusCount === 1, s.home);
    await nav('ok'); await answered(3); s = await state();
    check('An installed app that fails is not offered for removal', same(s.message.buttons, ['retry', 'close']), s.message);
    await closePage();

    await page({ mock: false });
    s = await nav('ok');
    check('The web preview says it cannot control the TV', s.view === 'message' && s.message.line === 'Open CleanFrame on the TV to use this control.' && s.message.note === 'The web preview cannot control the TV.', s.message);
    await nav('back'); await scene('apps'); await loaded();
    check('...and All apps says the same', await text('#sheet .aa-state h2') === 'Couldn’t read the TV’s apps' && (await state()).catalog.error === 'Open CleanFrame on the TV to use this control.', (await state()).catalog);
  });

  await run('Picture mode', async () => {
    await page();
    let s = await nav('0'); await ready();
    check('0 clears Home to the photo', s.picture && s.view === 'picture' && (await classes()).includes('at-picture') && (await where()).focusCount === 0 && !(await shows('#dock')) && !(await shows('#utils')), s.view);
    check('It names the photo and keeps a clock', await text('#placard .placard-name') === walls[0].name && await shows('#caption .clock') && (await noLiveFilters()).length === 0);
    await nav('right'); await ready(); s = await state();
    check('Right changes the photo and saves it', s.picture && s.wallpaper === walls[1].id && (await stored()).wallpaper === walls[1].id && await text('#placard .placard-name') === walls[1].name && (await photo()).includes(walls[1].id), s.wallpaper);
    await nav('left'); await ready(); await nav('left'); await ready();
    check('Left goes back, round to the last photo', (await state()).wallpaper === walls[walls.length - 1].id && (await state()).picture);
    s = await nav('down');
    check('Any other key returns to Home', !s.picture && s.view === 'home' && s.selected === 'netflix' && !(await classes()).includes('at-picture') && (await where()).focusCount === 1, s.view);
    await scene('settings'); await act('settings.group.picture'); await nav('right');
    s = await nav('ok'); await ready();
    check('Settings can start it', s.picture && s.base === 'picture');
    check('...and a key then returns to Home', (await nav('back')).view === 'home');
    await scene('settings'); await act('settings.group.picture'); await nav('right', 'down');
    s = await nav('right');
    check('The idle time is saved, and waits while Settings is open', s.idle === '5' && (await stored()).idle === '5' && !s.idleTimer.armed, s.idleTimer);
    s = await nav('back', 'back');
    check('It counts once Home is back', s.view === 'home' && s.idleTimer.armed && s.idleTimer.running, s.idleTimer);
    await closePage();

    await page({ seed: baseline({ look: { bg: 'dark' } }) });
    check('A dark Home shows no photo', (await classes()).includes('bg-dark') && !(await shows('#photo')));
    await nav('0'); await ready();
    await current.waitForFunction(() => { const p = document.getElementById('photo'); return p.complete && p.naturalWidth > 0; });
    check('Picture mode still shows the photo', await shows('#photo') && (await photo()).includes(walls[0].id) && (await state()).look.bg === 'dark');
    await nav('ok');
    check('Home returns to the dark background', !(await shows('#photo')) && (await classes()).includes('bg-dark') && (await where()).focusCount === 1);
    await closePage();

    await page({ minuteMs: 200, seed: baseline({ idle: '5' }) });
    await current.waitForFunction(() => ShoreQA.state().picture);
    await current.keyboard.press('ArrowDown');
    s = await state();
    check('Picture mode starts by itself, and a key only wakes it', !s.picture && s.selected === 'netflix' && s.view === 'home', s.view);
    for (let i = 0; i < 4; i++) { await current.waitForTimeout(300); await current.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight'); }
    check('Using the remote keeps Home open', !(await state()).picture);
    await current.waitForFunction(() => ShoreQA.state().picture);
    await hide(true);
    s = await state();
    check('Hiding CleanFrame ends Picture mode', !s.picture && !s.idleTimer.armed, s.idleTimer);
    await hide(false);
    check('Home is back with focus', (await state()).view === 'home' && (await where()).focusCount === 1);
  });

  await run('Remote keys: hold, release and repeat', async () => {
    await page({ holdMs: 4000, launchMs: 4000 });
    check('OK on an app is taken on key-down', await key(13) === true);
    check('...but waits for the release', !(await state()).launching && (await launches()).length === 0);
    await key(13, 'keyup'); await answered(1);
    check('Releasing OK opens the app', (await state()).launching === 'Opening Netflix' && same(await launches(), ['netflix']));
    await tap(461);
    check('The webOS Back key dismisses the launch screen', !(await state()).launching);
    await tap(50); await answered(2);
    check('A number key opens its app', (await launches())[1] === 'youtube.leanback.v4');
    await tap(27);
    await tap(99); await answered(3);
    check('So does the number pad', (await launches())[2] === 'amazon');
    await tap(27);
    await key(13); await tap(39); await key(13, 'keyup');
    check('An arrow pressed while OK is down cancels that OK', !(await state()).launching && (await launches()).length === 3);
    await closePage();

    await page({ holdMs: 120, launchMs: 4000 });
    await key(13); await current.waitForFunction(() => ShoreQA.state().view === 'menu');
    await key(13, 'keydown', { repeat: true }); await key(13, 'keyup');
    let s = await state();
    check('Holding OK opens the menu, and the release does nothing more', s.view === 'menu' && s.menu.target === 'netflix' && s.menu.index === 0 && !s.launching && (await launches()).length === 0, s.menu);
    await key(13);
    check('OK in the menu acts on key-down', (await state()).launching === 'Opening Netflix');
    await key(13, 'keyup'); await answered(1); await tap(27);
    await key(403); await key(403, 'keydown', { repeat: true }); await key(403, 'keyup');
    check('Red opens All apps', (await state()).view === 'apps');
    await tap(8);
    check('Backspace is Back', (await state()).view === 'home');
    await tap(403); await key(13);
    await current.evaluate(() => document.dispatchEvent(new Event('webOSRelaunch')));
    await current.waitForTimeout(250); await key(13, 'keyup');
    check('The Home button drops an OK that is still down', (await state()).view === 'home' && (await launches()).length === 1);
    await tap(406); await tap(39);
    check('Blue opens Settings and Right enters', (await state()).settings.zone === 'detail');
    await key(27); await key(27, 'keydown', { repeat: true }); await key(27);
    s = await state();
    check('A held Back steps once', s.view === 'settings' && s.settings.zone === 'rail', s.settings);
    await key(27, 'keyup');
    await key(40); await key(40, 'keydown', { repeat: true }); await key(40, 'keydown', { repeat: true }); await key(40, 'keyup');
    check('A held arrow repeats', (await state()).settings.category === 'clock');
    await key(13);
    check('OK elsewhere acts on key-down', (await state()).settings.zone === 'detail');
    await key(13, 'keyup');
    check('Tab is swallowed', await key(9) === true && (await where()).focusCount === 1);
    check('Other keys are left alone', await key(65) === false);
    s = await state();
    check('Modifier chords are left to the browser', await key(40, 'keydown', { ctrlKey: true }) === false && same((await state()).settings, s.settings));
    await tap(404); await tap(405);
    check('Colour keys do nothing outside Home', (await state()).view === 'settings' && (await launches()).length === 1);
    await tap(27); await tap(27);
    await tap(405);
    check('Yellow opens Home apps from Home', (await state()).settings.category === 'home');
    await tap(27); await tap(27);
    await tap(404); await answered(2);
    check('Green switches to Live TV', (await launches())[1] === LIVETV);
  });

  await run('Pointer: hover, click, wheel and long press', async () => {
    await page({ holdMs: 150, launchMs: 4000 });
    let [x, y] = await centre('home.app.primevideo');
    await current.mouse.move(x, y);
    check('Moving the pointer moves focus', (await state()).selected === 'primevideo' && (await where()).focusCount === 1);
    [x, y] = await centre('util.apps'); await current.mouse.move(x, y);
    check('...onto the controls too', (await state()).focusAction === 'util.apps' && (await where()).focusCount === 1);
    await current.mouse.click(x, y); await loaded();
    check('A click opens the control', (await state()).view === 'apps');
    [x, y] = await centre('apps.open.' + EXTRA2); await current.mouse.move(x, y);
    check('Hover focuses a tile', (await state()).focusAction === 'apps.open.' + EXTRA2);
    await current.mouse.click(x, y, { button: 'right' });
    let s = await state();
    check('The secondary button opens its menu', s.view === 'menu' && s.menu.target === EXTRA2 && !s.launching, s.menu);
    await current.mouse.click(30, 30);
    check('A click outside closes the menu', (await state()).view === 'apps');
    await current.evaluate(() => document.querySelector('#sheet [data-z="gt"]').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
    await current.waitForFunction(() => document.querySelector('#overlays .menu'));
    const beside = await current.evaluate(() => Math.round(document.querySelector('#overlays .menu').getBoundingClientRect().left - document.querySelector('#sheet [data-z="gt"]').getBoundingClientRect().right));
    check('A menu opened where the pointer rests sits beside that tile', beside > 0 && beside < 40, beside);
    await current.mouse.click(30, 30);
    [x, y] = await centre('apps.open.' + EXTRA2); await current.mouse.click(x, y); await answered(1);
    check('A click opens the app', (await state()).launching === 'Opening Morning News' && same(await launches(), [EXTRA2]));
    await current.mouse.click(960, 540);
    check('A click dismisses the launch screen', !(await state()).launching && (await state()).view === 'apps' && (await launches()).length === 1);
    await nav('back');
    [x, y] = await centre('home.app.youtube'); await current.mouse.move(x, y); await current.mouse.down();
    await current.waitForFunction(() => ShoreQA.state().view === 'menu');
    await current.mouse.up(); await rest();
    s = await state();
    check('A long press opens the menu, and the release does not launch', s.view === 'menu' && s.menu.target === 'youtube' && !s.launching && (await launches()).length === 1, s.menu);
    [x, y] = await centre('menu.remove'); await current.mouse.move(x, y);
    check('Hover moves through the menu', (await state()).menu.index === 2 && (await where()).focusCount === 1);
    await current.mouse.click(x, y);
    s = await state();
    check('A click runs the item', same(s.home, ['netflix', 'primevideo', 'disneyplus']) && s.view === 'home', s.home);
    await current.mouse.move(960, 330);
    const stepped = await current.evaluate(() => {
      const stage = document.getElementById('stage'), wheel = () => stage.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true }));
      const from = ShoreQA.state().selected; wheel(); wheel();
      return [from, ShoreQA.state().selected];
    });
    check('The wheel steps along the dock, one app at a time', same(stepped, ['primevideo', 'disneyplus']), stepped);
    await current.waitForTimeout(200); await current.mouse.wheel(0, -100);
    check('...and back', (await state()).selected === 'primevideo');
    await current.waitForTimeout(200);
    await current.evaluate(() => {
      const ok = type => { const e = new KeyboardEvent(type, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'keyCode', { get: () => 13 }); document.dispatchEvent(e); };
      ok('keydown'); document.getElementById('stage').dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true })); ok('keyup');
    });
    check('A wheel step while OK is down cancels that OK', (await state()).selected === 'disneyplus' && !(await state()).launching && (await launches()).length === 1);
    await current.waitForTimeout(200); await current.mouse.wheel(0, -100);
    [x, y] = await centre('util.inputs'); await current.mouse.click(x, y); await loaded();
    [x, y] = await centre('inputs.open.' + HDMI2); await current.mouse.move(x, y);
    check('Hover moves through Inputs', (await state()).inputs.index === 2 && (await where()).focusCount === 1);
    await current.mouse.click(60, 1000);
    check('A click outside closes Inputs', (await state()).view === 'home');
    await scene('settings');
    [x, y] = await centre('settings.group.layout'); await current.mouse.click(x, y);
    [x, y] = await centre('choice.layout.list'); await current.mouse.click(x, y); await ready();
    s = await state();
    check('Clicks work through Settings', s.look.layout === 'list' && s.settings.row === 'layout' && s.settings.zone === 'detail' && (await where()).focusCount === 1, s.settings);
    await current.waitForTimeout(200); await current.mouse.move(960, 330); await current.mouse.wheel(0, 100);
    await scene('home'); await current.mouse.move(960, 330);
    const from = (await state()).selected;
    await current.waitForTimeout(200); await current.mouse.wheel(0, 100);
    check('The wheel steps down the list', (await state()).selected !== from);
    [x, y] = await centre('util.apps'); await current.mouse.move(x, y);
    check('The pointer reaches the controls beside the list', (await state()).focusAction === 'util.apps' && (await where()).focusCount === 1);
    await current.mouse.click(x, y); await loaded();
    check('...and a click opens them', (await state()).view === 'apps');
    await nav('back');
    await nav('0'); await current.mouse.click(700, 500);
    check('A click leaves Picture mode', !(await state()).picture);
    await nav('0'); await current.waitForTimeout(650); await current.mouse.move(820, 620);
    check('So does moving the pointer', !(await state()).picture && (await where()).focusCount === 1);
  });

  await run('Storage failure', async () => {
    await page({ launchMs: 4000 });
    await failWrites(true);
    let s = await nav('hold', 'down', 'down', 'ok');
    check('A failed save changes nothing and says so', same(s.home, PRIMARY) && s.toast.warn && s.toast.text === UNSAVED && s.failedWrites === 1 && s.storageOk === false && same((await stored()).home, PRIMARY), s.toast);
    s = await nav('hold', 'down', 'ok', 'right', 'ok');
    check('A failed move keeps the saved order', same(s.home, PRIMARY) && !s.draft && s.toast.text === UNSAVED, s.home);
    await nav('right'); s = await nav('ok'); await answered(1);
    check('An app still opens when its place cannot be saved', s.launching === 'Opening YouTube' && (await stored()).lastApp === 'netflix');
    await nav('back');
    await nav('up', 'ok'); await loaded();
    s = await nav('down', 'hold', 'down', 'down', 'ok', 'right', 'ok');
    check('A failed rename keeps the TV name', !s.inputNames[HDMI1] && s.toast.text === UNSAVED && s.view === 'inputs', s.toast);
    await scene('settings'); await act('settings.group.layout'); await nav('right');
    await nav('right'); await current.waitForFunction(() => ShoreQA.state().lookError);
    s = await state();
    check('A look that cannot be saved is not applied', s.look.layout === 'dock' && s.lookError.type === 'save' && s.lookError.row === 'layout' && (await classes()).includes('l-dock') && await chip() === 'Couldn’t save. OK to try again' && (await actions()).includes('settings.retry'), s.lookError);
    await failWrites(false);
    await nav('ok'); await ready(); s = await state();
    check('OK tries again', s.look.layout === 'list' && !s.lookError && (await stored()).look.layout === 'list' && s.storageOk && await chip() === 'Saved', s.look);
    await act('settings.group.clock'); await nav('right', 'down');
    await failWrites(true);
    s = await nav('ok');
    check('A failed option stays as it was', s.date === 'off' && s.lookError.row === 'date' && !(await shows('#caption .clock-date')) && await chip() === 'Couldn’t save. OK to try again', s.lookError);
    await failWrites(false);
    s = await nav('ok');
    check('...and saves on the next try', s.date === 'on' && !s.lookError && (await stored()).date === 'on');
  });

  await run('Rendering: one focus, no live blur, any size', async () => {
    await page();
    for (const name of ['home', 'inputs', 'apps', 'settings', 'appearance', 'editor']) {
      await scene(name); await loaded(); await ready();
      const w = await where(), filters = await noLiveFilters();
      check(name + ' has one focus and no live blur', w.focusCount === 1 && !!w.focusAction && filters.length === 0, { w, filters });
    }
    await scene('home');
    check('Focus is announced', await text('#focusStatus') === 'Netflix' && (await nav('right'), await text('#focusStatus')) === 'YouTube');
    await nav('hold');
    check('The menu has one focus and no live blur', (await where()).focusCount === 1 && (await noLiveFilters()).length === 0 && await text('#focusStatus') === 'Open');
    await scene('home');
    const looks = [{ layout: 'list' }, { bg: 'light' }, { bg: 'dark', focus: 'type' }, { apps: 'icons', controls: 'icons' }, { layout: 'dock', bg: 'photo', material: 'tint' }, { apps: 'text', controls: 'text', focus: 'glass', material: 'frost' }];
    for (const patch of looks) {
      await look(patch);
      const s = await state(), cls = await classes(), w = await where();
      const want = ['bg-' + s.look.bg, 'l-' + s.look.layout, 'a-' + s.look.apps, 'u-' + s.look.controls, 'f-' + s.look.focus, 'm-' + (s.look.bg === 'photo' ? s.look.material : 'none')];
      check(JSON.stringify(patch) + ' renders with one focus', Object.keys(patch).every(k => s.look[k] === patch[k]) && want.every(c => cls.includes(c)) && w.focusCount === 1 && (await noLiveFilters()).length === 0, { cls, w });
      await nav('up', 'right');
      check(JSON.stringify(patch) + ' keeps the controls reachable', (await where()).focusCount === 1 && (await state()).focusAction.startsWith('util.'));
      await scene('home');
    }
    await look({ layout: 'dock', apps: 'both', controls: 'both', material: 'soft' }); await nav('up'); await rest();
    let reg = await registration();
    check('The dock and control glass sit on the photo', reg.length === 2 && registered(reg), reg);
    await current.setViewportSize({ width: 1280, height: 720 });
    await current.waitForFunction(() => Math.abs(document.getElementById('stage').getBoundingClientRect().width - 1280) < 1);
    const box = await current.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
    reg = await registration();
    check('The stage scales to a 720p screen', same(box, [0, 0, 1280, 720]) && registered(reg) && (await where()).focusCount === 1, box);
    await current.setViewportSize({ width: 1600, height: 1200 });
    await current.waitForFunction(() => Math.abs(document.getElementById('stage').getBoundingClientRect().width - 1600) < 1);
    const tall = await current.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
    check('...and is centred on another shape', same(tall, [0, 150, 1600, 900]), tall);
  });

  // Light text against the brightest tenth of the pixels behind it. Text shadows are left out.
  await run('Legibility: light text on every photo', async () => {
    await page({ seed: baseline({ date: 'on' }) });
    const calc = await preview.browser.newPage();
    await current.addStyleTag({ content: '#stage *{transition:none!important;animation:none!important}' });
    const frames = () => current.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    // One small capture per area of the screen, with the text hidden.
    const measure = async selector => {
      await frames();
      const areas = await current.evaluate(sel => {
        const areas = {};
        for (const e of document.querySelectorAll(sel)) {
          if (!e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') continue;
          const r = e.getBoundingClientRect(), ink = getComputedStyle(e).color.match(/[\d.]+/g).map(Number), area = e.closest('.caption,.ctl,.dock,.ph-list,.placard').className;
          let alpha = 1; for (let n = e; n && n.id !== 'stage'; n = n.parentElement) alpha *= +getComputedStyle(n).opacity;
          (areas[area] = areas[area] || []).push({ text: e.textContent, x: Math.floor(r.left), y: Math.floor(r.top), right: Math.ceil(r.right), bottom: Math.ceil(r.bottom), ink, alpha });
        }
        return Object.values(areas);
      }, selector);
      const hidden = await current.addStyleTag({ content: selector + '{visibility:hidden!important}' }), result = [];
      for (const marks of areas) {
        const x = Math.max(0, Math.min(...marks.map(m => m.x))), y = Math.max(0, Math.min(...marks.map(m => m.y)));
        const clip = { x, y, width: Math.min(1920, Math.max(...marks.map(m => m.right))) - x, height: Math.min(1080, Math.max(...marks.map(m => m.bottom))) - y };
        const png = (await current.screenshot({ clip })).toString('base64');
        result.push(...await calc.evaluate(async ([png, marks, x, y]) => {
          const image = new Image(); image.src = 'data:image/png;base64,' + png; await image.decode();
          const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
          const context = canvas.getContext('2d'); context.drawImage(image, 0, 0);
          const linear = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
          const luminance = (r, g, b) => .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);
          return marks.map(m => {
            const d = context.getImageData(m.x - x, m.y - y, m.right - m.x, m.bottom - m.y).data, all = [];
            for (let i = 0; i < d.length; i += 4) all.push(luminance(d[i], d[i + 1], d[i + 2]));
            all.sort((a, b) => a - b);
            const behind = all[Math.floor(all.length * .9)], seen = m.alpha * luminance(...m.ink) + (1 - m.alpha) * behind;
            return { text: m.text, ratio: +((seen + .05) / (behind + .05)).toFixed(2) };
          });
        }, [png, marks, x, y]));
      }
      await hidden.evaluate(e => e.remove());
      return result;
    };
    const HOME = '.cbtn-label,#caption .clock,#caption .clock-date,.tile-name,.ph-name';
    for (const layout of ['dock', 'list']) for (const material of ['soft', 'frost', 'tint']) {
      const weak = []; let count = 0;
      for (const wall of walls) {
        await look({ bg: 'photo', wall: wall.id, layout, material, apps: 'both', controls: 'both', focus: 'type' });
        const resting = await measure(HOME);
        await look({ focus: 'glass' });
        const focused = await measure('.tile.is-focus .tile-name,.ph-row.is-focus .ph-name');
        count += resting.length + focused.length;
        for (const m of resting.concat(focused)) if (!(m.ratio >= 3)) weak.push([wall.id, m.text, m.ratio]);
      }
      check(layout + ', ' + material + ': Home text reaches 3:1 on every photo', count === walls.length * 10 && weak.length === 0, { count, weak });
    }
    const weak = []; let count = 0;
    for (const wall of walls) {
      await look({ wall: wall.id, layout: 'dock', material: 'soft' }); await scene('picture');
      const marks = await measure('#caption .clock,#caption .clock-date,.placard-name');
      count += marks.length;
      for (const m of marks) if (!(m.ratio >= 3)) weak.push([wall.id, m.text, m.ratio]);
      await scene('home');
    }
    check('Picture mode text reaches 3:1 on every photo', count === walls.length * 3 && weak.length === 0, { count, weak });
    await calc.close();
  });

  await run('Hidden and relaunched', async () => {
    await page({ launchMs: 6000 });
    await nav('ok'); await answered(1);
    check('The launch screen is up', (await state()).launching === 'Opening Netflix');
    await hide(true);
    check('Hiding CleanFrame ends the launch screen', !(await state()).launching);
    await hide(false);
    check('It returns to Home with focus', (await state()).view === 'home' && (await where()).focusCount === 1 && (await state()).selected === 'netflix');
    await scene('settings'); await act('settings.group.style'); await nav('right');
    await current.evaluate(() => document.dispatchEvent(new Event('webOSRelaunch')));
    check('The Home button returns to Home from Settings', (await state()).view === 'home' && (await where()).focusAction === 'home.app.netflix');
    await nav('up', 'ok'); await loaded(); await nav('hold');
    await current.evaluate(() => document.dispatchEvent(new Event('webOSRelaunch')));
    check('...and closes anything open over it', (await state()).view === 'home' && !(await shows('#overlays .ov')));
    await nav('up');
    await current.evaluate(() => document.dispatchEvent(new Event('webOSRelaunch')));
    check('On Home it changes nothing', (await state()).focusAction === 'util.inputs');
    await nav('down', 'hold', 'down', 'ok');
    check('A move is under way', !!(await state()).draft);
    await current.evaluate(() => document.dispatchEvent(new Event('webOSRelaunch')));
    check('The Home button cancels a move', !(await state()).draft && same((await state()).home, PRIMARY));
  });

  await run('A typeface that fails to load', async () => {
    await page();
    const other = (await state()).fonts.available.find(f => f !== 'manrope');
    check('The preview offers another typeface', !!other, (await state()).fonts);
    current.__expectedFailures.push('/fonts/');
    await current.route('**/fonts/**', route => route.abort('failed'));
    await scene('settings'); await act('settings.group.style'); await nav('right');
    await nav('right'); await current.waitForFunction(() => ShoreQA.state().lookError);
    let s = await state();
    check('A typeface that cannot load is not applied', s.look.font === 'manrope' && s.shown.font === 'manrope' && s.lookError.type === 'font' && await chip() === 'Typeface unavailable' && (await stored()).look.font === 'manrope' && (await actions()).includes('settings.retry'), s.lookError);
    await current.unroute('**/fonts/**');
    await act('settings.retry'); await ready(); s = await state();
    check('Try again applies it once it loads', s.look.font === other && !s.lookError && (await stored()).look.font === other && await chip() === 'Saved', s.fonts);
    await closePage();

    await page({ seed: baseline({ look: { font: other } }) });
    check('A saved typeface loads at start', (await state()).look.font === other && (await state()).fonts.loaded.includes(other));
  });

  section = 'Run integrity';
  report.sourceAfter = hashes();
  check('No unexpected browser/resource failures', report.pageErrors.length === 0, report.pageErrors);
  check('Sources stayed stable during run', same(report.sourceBefore, report.sourceAfter));
} catch (error) { report.failures.push({ section, error: error.stack }); }
finally {
  await closePage();
  if (preview) await preview.close();
  report.finishedAt = new Date().toISOString();
  writeFileSync(out + 'checks.json', JSON.stringify(report, null, 2) + '\n');
}
console.log(report.checks.filter(c => c.passed).length + ' checks passed; ' + report.failures.length + ' failure(s). Report: .local/qa/checks.json');
if (report.failures.length) process.exitCode = 1;
