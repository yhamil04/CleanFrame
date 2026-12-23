/* CleanFrame Home. Static materials, local preferences and webOS app controls. */
(function () {
  'use strict';

  /* ---------- Bundled data ---------- */
  var ASSETS = 'assets/', ICONS = ASSETS + 'icons/', WP = ASSETS + 'wallpapers/';
  var CAP = 9, SCRIM_Y = 560;
  var GRID_COLS = 6, GRID_PITCH = 291, GRID_ROW = 208, GRID_HEAD = 40, GRID_GAP = 26, GRID_VIEW = 740;
  var ED_ROW = 64, ED_HEAD = 38, ED_GAP = 18, ED_VIEW = 786;
  var PH_X = 68, PH_TOP = 190, PH_PAD = 10, PH_PITCH = 116, PH_VISIBLE = 7, PH_NAME_MAX = 1040;
  var WALL_COLS = 3, WALL_ROWS = 5, WALL_X = 171, WALL_Y = 102, WALL_DELAY = 200;
  var IN_VISIBLE = 8, IN_ROW = 88;
  // LG remote: arrows, OK, Back (461), Channel Up/Down (PageUp/PageDown) and the colour keys.
  // Escape and Backspace serve as Back in a browser.
  var KEYS = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 27: 'back', 8: 'back', 461: 'back',
    33: 'pageup', 34: 'pagedown', 403: 'red', 404: 'green', 405: 'yellow', 406: 'blue' };
  for (var digit = 0; digit <= 9; digit++) KEYS[48 + digit] = KEYS[96 + digit] = String(digit);
  // Digits and colour keys are Home shortcuts; like OK and Back they act once per press.
  var SHORTCUT = /^(?:[0-9]|red|green|yellow|blue)$/, PAGE_ITEMS = 5, PAGE_ROWS = 3;
  var WHEEL_MS = 120;
  var FULL = 'Home holds nine apps. Remove one first.', LAST = 'Home needs at least one app.';

  var PRIMARY_APPS = [
    { id: 'netflix', name: 'Netflix', mark: true, appId: 'netflix' },
    { id: 'youtube', name: 'YouTube', mark: true, appId: 'youtube.leanback.v4' },
    { id: 'primevideo', name: 'Prime Video', mark: true, appId: 'amazon' },
    { id: 'disneyplus', name: 'Disney+', mark: true, appId: 'com.disney.disneyplus-prod' }
  ];
  var PRIMARY = PRIMARY_APPS.map(function (a) { return a.id; }), APPS = PRIMARY_APPS.slice(), ALPHA = [];
  var WALLS = window.CleanFrameWallpapers || [{ id: 'misty', name: 'Misty coast', tone: 'light', ut: { tr: 'mist', br: 'mist' }, frostVeil: .20 }];
  WALLS.forEach(function (w) { w.ut = w.ut || { tr: 'light', br: 'light' }; w.frostVeil = w.frostVeil || .12; });
  var MODES = [
    { id: 'fixed', name: 'Never', min: 0 }, { id: 'open', name: 'Each time Home opens', min: 0 },
    { id: '5', name: 'Every 5 minutes', min: 5 }, { id: '15', name: 'Every 15 minutes', min: 15 },
    { id: '60', name: 'Every hour', min: 60 }
  ];
  // Saved options outside the appearance bundle. The first value of each is the default for older preferences.
  var OPTIONS = { clock: ['12', '24'], date: ['off', 'on'], idle: ['off', '5', '15', '30'], shift: ['off', 'on'] };
  var OPTION_NAMES = { clock: { '12': '12-hour', '24': '24-hour' }, idle: { off: 'Never', '5': '5 min', '15': '15 min', '30': '30 min' } };
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // Preset input names; the remote has no keyboard. An empty choice restores the TV's own name.
  var INPUT_NAMES = ['PlayStation', 'Xbox', 'Nintendo Switch', 'Apple TV', 'Set-top box', 'Blu-ray', 'Games console', 'PC', 'Soundbar', 'Chromecast', 'Fire TV'];
  var NAME_CHOICES = [''].concat(INPUT_NAMES), NAME_COLS = 3;
  // Screen shift: a fixed cycle of small offsets (each at most 3.2 px), one per 30 minutes.
  var SHIFTS = [[2, 1], [-1, 3], [-3, 1], [-2, -2], [1, -3], [3, -1]], SHIFT_MIN = 30, PICTURE_GRACE = 500;
  var KEY = 'cleanframe.home.v1', storageOk = true, catalog = { loading: false, loaded: false, error: null, request: 0, revision: 0 };
  // Browser checks may shorten the waits before the page loads.
  var QA_SET = window.ShoreQA || {};
  var QA = window.ShoreQA = { minuteMs: QA_SET.minuteMs || 60000, toastMs: QA_SET.toastMs || 2600, launchMs: QA_SET.launchMs || 6000, holdMs: QA_SET.holdMs || 550 };
  var FONTS = {
    manrope: { name: 'Manrope', family: 'Manrope', display: 600, ui: 500, clock: 500 },
    montreal: { name: 'Neue Montreal', family: 'Study Montreal', display: 300, ui: 400, clock: 300 },
    mori: { name: 'Mori', family: 'Study Mori', display: 200, ui: 400, clock: 200 },
    pangram: { name: 'Pangram Sans', family: 'Study Pangram', display: 300, ui: 400, clock: 300 },
    geist: { name: 'Geist', family: 'Study Geist', display: 300, ui: 400, clock: 300 },
    newsreader: { name: 'Newsreader', family: 'Study Newsreader', display: 400, ui: 400, clock: 400 }
  };
  var PRIVATE_FONTS = window.CleanFramePrivateFontIDs || [], fontMetrics = {}, unavailableFonts = {}, widthCache = {}, fontsReady = false;
  var LOOK_VALUES = { bg: ['dark', 'light', 'photo'], layout: ['list', 'dock'], apps: ['icons', 'both', 'text'], font: Object.keys(FONTS).filter(function (id) { return id === 'manrope' || PRIVATE_FONTS.indexOf(id) >= 0; }), controls: ['icons', 'both', 'text'], focus: ['type', 'glass'], material: ['soft', 'frost', 'tint'] };
  var VALUE_NAMES = { dark: 'Dark', light: 'Light', photo: 'Photo', list: 'List', dock: 'Dock', type: 'Type only', glass: 'Glass plate', soft: 'Soft', frost: 'Frost', tint: 'Clear', icons: 'Icon', both: 'Icon + name', text: 'Name' };
  // Brand marks that a saved non-default app may keep.
  var SAVED_MARKS = ['hbomax', 'spotify', 'tubi', 'applemusic', 'appletv', 'stremio', 'viaplay', 'itvx', 'twitch', 'input-hdmi', 'input-tv'];
  var UTIL = { inputs: ['Inputs', 'input'], apps: ['All apps', 'apps'], settings: ['Settings', 'settings'] }, UTILS = ['inputs', 'apps', 'settings'];
  // Live TV is offered before the TV's list arrives, and when that list has no tuner entry.
  var LIVE = { id: '@livetv', name: 'Live TV', appId: 'com.webos.app.livetv', mark: true, brand: 'input-tv', kind: 'input' };
  var SVG = {
    apps: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
    settings: '<path d="m9 3-.6 2.4-2 1.2L4 6l-2 3.5L3.8 11v2L2 14.5 4 18l2.4-.6 2 1.2L9 21h6l.6-2.4 2-1.2 2.4.6 2-3.5-1.8-1.5v-2L22 9.5 20 6l-2.4.6-2-1.2L15 3Z"/><circle cx="12" cy="12" r="3.2"/>',
    home: '<path d="M4 11 12 4.5l8 6.5v8a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z"/>',
    input: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 20.5h8M8.5 11H15m-2.6-2.6L15 11l-2.6 2.6"/>',
    tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 20.5h8"/>',
    art: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7.5 15.5h9"/>',
    type: '<path d="M3 18 7.5 6.5 12 18M4.8 14h5.4"/><circle cx="17.3" cy="14.7" r="3.3"/><path d="M20.6 11.2V18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    frame: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="7" y="8" width="10" height="8" rx="1"/>',
    sliders: '<path d="M4 7h8M16 7h4M4 17h3M11 17h9"/><circle cx="14" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    play: '<path d="M8 5.5v13l10.5-6.5Z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    plusC: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    minusC: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    left: '<path d="m14.5 6-6 6 6 6"/>',
    right: '<path d="m9.5 6 6 6-6 6"/>',
    up: '<path d="m6 14.5 6-6 6 6"/>',
    down: '<path d="m6 9.5 6 6 6-6"/>',
    moveH: '<path d="M8 8.5 4.5 12 8 15.5M16 8.5l3.5 3.5-3.5 3.5M4.5 12h15"/>',
    moveV: '<path d="M8.5 8 12 4.5 15.5 8M8.5 16l3.5 3.5 3.5-3.5M12 4.5v15"/>',
    rename: '<path d="M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4"/>',
    back: '<path d="M10 6 4 12l6 6M4 12h16"/>',
    alert: '<path d="M12 4 2.8 19.5h18.4L12 4ZM12 10v4.5M12 17.2v.2"/>'
  };

  /* ---------- State ---------- */
  var REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var S = {
    c: null, stack: null,
    sel: null, selIdx: 0,
    removedAt: {}, err: null, toast: null, launching: null,
    writes: 0, failed: 0, log: [], logN: 0, lastLaunch: null,
    wallShown: null, wallPending: null, wallError: null,
    shown: null, pending: null, lookError: null, bundleKey: null, previewBundle: null, reflow: false, fontSwitch: false
  };
  var scroll = { photo: 0 };
  function pick(v, list, fallback) {
    v = String(v || '').toLowerCase();
    for (var i = 0; i < list.length; i++) if (list[i].toLowerCase() === v) return list[i];
    return fallback;
  }
  function lookOf(c) { return { bg: c.bg, wall: c.wall, layout: c.layout, apps: c.apps, font: c.font, controls: c.controls, focus: c.focus, material: c.material }; }
  function materialApplies(c) { return (c || S.c).bg === 'photo'; }

  /* ---------- Helpers ---------- */
  function app(id) { for (var i = 0; i < APPS.length; i++) if (APPS[i].id === id) return APPS[i]; return null; }
  // The displayed name: a renamed input shows its chosen preset everywhere it appears.
  function nameOf(a) { var n = S.c.inputNames; return a && Object.prototype.hasOwnProperty.call(n, a.appId) ? n[a.appId] : a.name; }
  function label(id) { return nameOf(app(id)); }
  function wall(id) { for (var i = 0; i < WALLS.length; i++) if (WALLS[i].id === id) return WALLS[i]; return null; }
  function wallIndex(id) { for (var i = 0; i < WALLS.length; i++) if (WALLS[i].id === id) return i; return 0; }
  function frostClass(w) { var i = [.12, .20, .30, .36, .44].indexOf(w.frostVeil); return i > 0 ? ' fv-' + (i + 1) : ''; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function without(list, id) { return list.filter(function (x) { return x !== id; }); }
  function same(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function onHome(id) { return S.c.home.indexOf(id) >= 0; }
  function top() { return S.stack[S.stack.length - 1]; }
  function inStack(id) { for (var i = S.stack.length - 1; i >= 0; i--) if (S.stack[i].id === id) return S.stack[i]; return null; }
  function push(e) { S.stack.push(e); return e; }
  function pop() { if (S.stack.length > 1) S.stack.pop(); }
  function px(n) { return n.toFixed(2) + 'px'; }
  function icon(name, size, cls) {
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" width="' + (size || 24) + '" height="' + (size || 24) + '" viewBox="0 0 24 24" aria-hidden="true">' + SVG[name] + '</svg>';
  }
  function log(text) { S.log.unshift('#' + (++S.logN) + ' ' + text); if (S.log.length > 10) S.log.pop(); }

  var maskSupport = 'webkitMaskImage' in document.documentElement.style || 'maskImage' in document.documentElement.style, markProbes = {};
  function probeMark(id) {
    if (markProbes[id]) return;
    var im = new Image(); markProbes[id] = 'loading';
    im.onload = function () { markProbes[id] = 'ok'; };
    im.onerror = function () {
      markProbes[id] = 'bad';
      Array.prototype.forEach.call(document.querySelectorAll('[data-mark="' + id + '"]'), function (el) { el.className += ' is-bad'; });
    };
    im.src = ICONS + id + '.svg';
  }
  /* Optical placement is identical for the CSS mask and the image fallback. */
  function markHtml(id, w, h, size) {
    var m = window.FrameIconMetrics && window.FrameIconMetrics[id], st;
    if (m) {
      var weight = clamp(Math.pow(0.45 / m.fill, 0.3), 0.84, 1.25);
      var k = Math.min(w / m.w, h / m.h, size * weight / Math.sqrt(m.w * m.h)), s = m.n * k;
      st = 'width:' + px(s) + ';height:' + px(s) + ';left:' + px(w / 2 - (m.x + m.w / 2) * k) + ';top:' + px(h / 2 - (m.y + m.h / 2) * k);
    } else st = 'width:' + w + 'px;height:' + h + 'px;left:0;top:0;object-fit:contain';
    probeMark(id);
    return '<span class="mark' + (markProbes[id] === 'bad' ? ' is-bad' : '') + '" data-mark="' + id + '" style="width:' + w + 'px;height:' + h + 'px">'
      + (maskSupport ? '<span class="mk" style="' + st + ';-webkit-mask-image:url(' + ICONS + id + '.svg);mask-image:url(' + ICONS + id + '.svg)"></span>' : '<img alt="" src="' + ICONS + id + '.svg" style="' + st + '">') + '</span>';
  }
  function appMark(a, w, h, size) {
    if (a.mark && (maskSupport || S.c.bg !== 'light')) return markHtml(a.brand || a.id, w, h, size);
    var words = nameOf(a).split(/\s+/), letters = words[0].charAt(0) + (words.length > 1 ? words[1].charAt(0) : '');
    return '<span class="mark monogram' + (a.icon ? ' native-icon' : '') + '" style="width:' + w + 'px;height:' + h + 'px;font-size:' + Math.round(size * .65) + 'px"><span>' + esc(letters.toUpperCase()) + '</span>'
      + (a.icon ? '<img alt="" data-native-icon="true" src="' + esc(a.icon) + '">' : '') + '</span>';
  }
  var measureCanvas = document.createElement('canvas'), measureContext = measureCanvas.getContext('2d'), measureSpan = document.createElement('span');
  measureSpan.setAttribute('aria-hidden', 'true');
  measureSpan.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;white-space:pre;font-synthesis:none;';
  document.body.appendChild(measureSpan);
  function homeFont() { return S.shown && S.shown.font || 'manrope'; }
  function fontRole(id, role, size) {
    var f = FONTS[id], serif = id === 'newsreader';
    return { family: f.family,
      weight: role === 'display' ? f.display : role === 'clock' ? f.clock : serif ? 400 : f.ui,
      opsz: serif ? role === 'display' ? 72 : role === 'clock' ? 48 : role === 'ui' && (!size || size === 28) ? 28 : 36 : 0 };
  }
  function measureFace(id, faces) {
    var result = { roles: {}, digits: [], digitCell: 0 }, roles = { display: [88, 76, 56], clock: [48], primary: [30, 32, 34, 36, 40], ui: [28, 30, 48] };
    var face = id === 'newsreader' ? faces[0][0] : null, original = face ? face.variationSettings : '', r, widths, min, max;
    Object.keys(roles).forEach(function (role) {
      result.roles[role] = {};
      // Canvas has no optical-size property. Set this face's default only while measuring;
      // CSS specifies each rendered role explicitly, and the descriptor is restored below.
      roles[role].forEach(function (size) {
        r = fontRole(id, role, size);
        if (face) face.variationSettings = r.opsz ? '"opsz" ' + r.opsz : original;
        measureContext.font = r.weight + ' ' + size + 'px "' + r.family + '"';
        var m = measureContext.measureText('H'), d = measureContext.measureText('gjpqy');
        result.roles[role][size] = { cap: m.actualBoundingBoxAscent || size * .72, ascent: m.fontBoundingBoxAscent || size * 1.066, descent: m.fontBoundingBoxDescent || size * .3, lower: d.actualBoundingBoxDescent || size * .255 };
      });
    });
    if (face) face.variationSettings = original;
    r = fontRole(id, 'clock');
    measureSpan.style.font = r.weight + ' 48px/64px "' + r.family + '"';
    measureSpan.style.letterSpacing = '0'; measureSpan.style.fontVariantNumeric = 'tabular-nums';
    measureSpan.style.fontVariationSettings = r.opsz ? '"opsz" ' + r.opsz : 'normal';
    widths = '0123456789'.split('').map(function (n) { measureSpan.textContent = n; return measureSpan.getBoundingClientRect().width; });
    min = Math.min.apply(Math, widths); max = Math.max.apply(Math, widths);
    result.digits = widths; result.digitCell = max - min > .02 ? max : 0;
    return result;
  }
  function fontChoices() {
    LOOK_VALUES.font = Object.keys(FONTS).filter(function (id) { return id === 'manrope' || PRIVATE_FONTS.indexOf(id) >= 0 && !unavailableFonts[id]; });
  }
  function retryFontFaces(id) {
    // A rejected CSS FontFace cannot load again. Recreate only that failed family's
    // rules; the displayed family's faces and the rest of the stylesheet stay intact.
    Array.prototype.forEach.call(document.styleSheets, function (sheet) {
      var rules, i, rule, family, css;
      try { rules = sheet.cssRules; } catch (e) { return; }
      if (!rules) return;
      for (i = 0; i < rules.length; i++) {
        rule = rules[i];
        if (rule.type !== 5) continue;
        family = rule.style.getPropertyValue('font-family').replace(/["']/g, '').trim();
        if (family !== FONTS[id].family) continue;
        css = rule.cssText; sheet.deleteRule(i); sheet.insertRule(css, i);
      }
    });
  }
  function loadFont(id, done) {
    var f = FONTS[id], weights = [f.display], timer, ended = false;
    if (fontMetrics[id]) { done(true); return; }
    if (!document.fonts || !document.fonts.load) { if (id === 'manrope') { fontMetrics.manrope = measureFace('manrope', []); fontsReady = true; done(true); } else done(false, 'unsupported'); return; }
    if (unavailableFonts[id]) retryFontFaces(id);
    if (id !== 'newsreader' && weights.indexOf(f.ui) < 0) weights.push(f.ui);
    function finish(ok, reason, faces) {
      if (ended) return;
      ended = true; clearTimeout(timer);
      if (ok) {
        fontMetrics[id] = measureFace(id, faces); delete unavailableFonts[id];
        if (id === 'manrope') fontsReady = true;
      } else if (reason !== 'timeout') unavailableFonts[id] = true;
      fontChoices(); done(ok, reason);
    }
    timer = setTimeout(function () { finish(false, 'timeout'); }, 3000);
    Promise.all(weights.map(function (weight) { return document.fonts.load(weight + ' 88px "' + f.family + '"'); })).then(function (faces) {
      finish(faces.every(function (list) { return list.length > 0 && list.every(function (face) { return face.status === 'loaded'; }); }), 'load', faces);
    }, function () { finish(false, 'load'); });
  }
  var baselineRecovery = false;
  function ensureFont(id, done) {
    loadFont('manrope', function (ok, reason) {
      if (!ok && id === 'manrope') {
        // The local fallback keeps Home usable if the baseline face is slow or missing.
        fontMetrics.manrope = measureFace('manrope', []); fontMetrics.manrope.fallback = true; fontsReady = true;
        done(true, reason);
        if (!baselineRecovery && document.fonts && document.fonts.ready) {
          baselineRecovery = true;
          document.fonts.ready.then(function () {
            delete fontMetrics.manrope; delete unavailableFonts.manrope;
            loadFont('manrope', function (loaded) {
              if (!loaded) { fontMetrics.manrope = measureFace('manrope', []); fontMetrics.manrope.fallback = true; fontsReady = true; }
              render();
            });
          });
        }
        return;
      }
      if (!ok || id === 'manrope') done(ok, reason); else loadFont(id, done);
    });
  }
  function fontShift(role, size) {
    var id = homeFont(), base = fontMetrics.manrope, metrics = fontMetrics[id], a, b;
    if (id === 'manrope' || !base || !metrics) return 0;
    a = base.roles[role][size]; b = metrics.roles[role][size];
    return (a.ascent - a.descent - a.cap - b.ascent + b.descent + b.cap) / 2;
  }
  function textWidth(text, size, weight, spacing, role) {
    var id = homeFont(), r = fontRole(id, role || 'ui', size), key, width;
    if (id !== 'manrope') { weight = r.weight; spacing = role === 'display' ? -size * .01 : 0; }
    key = [id, role || 'ui', text, size, weight, spacing].join('|');
    if (widthCache.hasOwnProperty(key)) return widthCache[key];
    if (r.opsz) {
      measureSpan.style.font = weight + ' ' + size + 'px "' + r.family + '"';
      measureSpan.style.fontVariationSettings = '"opsz" ' + r.opsz;
      measureSpan.style.fontVariantNumeric = 'normal'; measureSpan.style.letterSpacing = '0'; measureSpan.textContent = text;
      width = measureSpan.getBoundingClientRect().width;
    } else {
      measureContext.font = (weight || 500) + ' ' + size + 'px "' + r.family + '", Arial, sans-serif';
      width = measureContext.measureText(text).width;
    }
    width += Math.max(0, text.length - 1) * (spacing || 0);
    // Do not retain fallback measurements made before the baseline font is ready.
    if (fontMetrics[id]) widthCache[key] = width;
    return width;
  }
  // A long name steps down one size before it is cut short.
  function dockLabel(id, tw) {
    var text = S.c.apps === 'text', size = text ? 30 : 25;
    return textWidth(label(id), size, 600, 0, 'primary') > tw - 24 ? (text ? 25 : 22) : size;
  }
  function listLabel(id) {
    var text = label(id), size = 76, width = textWidth(text, size, 600, -size * .032, 'display');
    if (width > PH_NAME_MAX) { size = 64; width = textWidth(text, size, 600, -size * .032, 'display'); }
    return { size: size, width: Math.min(PH_NAME_MAX, width) };
  }
  // The list's glass plate hugs the row: its padding, the icon and the name.
  function listPlateWidth(id) {
    if (S.c.apps === 'icons') return 152;
    return Math.ceil(listLabel(id).width) + (S.c.apps === 'text' ? 72 : 198);
  }

  /* Keyed children: elements persist by key so transforms animate instead of re-creating.
     Children are absolutely positioned, so DOM order never needs to change. */
  function keyed(parent, items, update) {
    var map = parent._k || (parent._k = {}), seen = {}, i, it, el, isNew, k;
    for (i = 0; i < items.length; i++) {
      it = items[i]; el = map[it.key]; isNew = !el;
      if (isNew) { el = document.createElement('div'); map[it.key] = el; }
      update(el, it, i);
      if (isNew) parent.appendChild(el);
      seen[it.key] = 1;
    }
    for (k in map) if (map.hasOwnProperty(k) && !seen[k]) { if (map[k].parentNode === parent) parent.removeChild(map[k]); delete map[k]; }
  }
  function setContent(el, sig, html) {
    sig += '|' + catalog.revision;
    if (el._sig === sig) return;
    el._sig = sig; el.innerHTML = html;
    Array.prototype.forEach.call(el.querySelectorAll('[data-native-icon]'), function (img) {
      function ready() { img.parentNode.classList.add('has-native-icon'); }
      function failed() { img.style.display = 'none'; img.parentNode.classList.remove('has-native-icon'); }
      img.onload = ready; img.onerror = failed;
      if (img.complete) { if (img.naturalWidth) ready(); else failed(); }
    });
  }
  function setHTML(el, html) { if (el._html !== html) { el._html = html; el.innerHTML = html; } }
  function attrs(el, z, i, action) { el.setAttribute('data-z', z); el.setAttribute('data-i', String(i)); el.setAttribute('data-action', action); }

  /* ---------- Saved preferences ---------- */
  function safeId(id) { return typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,160}$/.test(id) && ['constructor', 'prototype', '__proto__'].indexOf(id) < 0; }
  function safeIcon(path) { return typeof path === 'string' && path.length < 2048 && /^(?:\/[^\/]|file:\/\/\/|wgt-package:\/\/\/)/.test(path) ? path : ''; }
  function load() {
    var keys = [KEY, 'cleanframe.shore.v1'], raw, saved, i;
    for (i = 0; i < keys.length; i++) {
      try {
        raw = localStorage.getItem(keys[i]);
        if (!raw) continue;
        saved = JSON.parse(raw);
        if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
      } catch (e) { storageOk = false; }
    }
    return null;
  }
  // Only preset names for safe app IDs survive; anything else is dropped.
  function cleanNames(v) {
    var out = {}, n = 0;
    if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach(function (id) { if (n < 32 && safeId(id) && INPUT_NAMES.indexOf(v[id]) >= 0) { out[id] = v[id]; n++; } });
    return out;
  }
  function clean(saved) {
    var s = saved && typeof saved === 'object' ? saved : {}, modern = s.look && typeof s.look === 'object' ? s.look : s;
    var legacyList = s.theme === 'list', h = [], recent = [], records = Array.isArray(s.appRecords) ? s.appRecords : [];
    records.slice(0, 256).forEach(function (a) {
      if (!a || !safeId(a.id) || !safeId(a.appId) || typeof a.name !== 'string' || !a.name.trim() || app(a.id)) return;
      APPS.push({ id: a.id, appId: a.appId, name: a.name.slice(0, 160), brand: SAVED_MARKS.indexOf(a.brand) >= 0 ? a.brand : '', mark: SAVED_MARKS.indexOf(a.brand) >= 0, icon: safeIcon(a.icon) });
    });
    (Array.isArray(s.home) ? s.home : Array.isArray(s.dock) ? s.dock : []).forEach(function (id) {
      if (!safeId(id) || h.indexOf(id) >= 0 || h.length >= CAP) return;
      if (!app(id) && id.indexOf('.') > 0) APPS.push({ id: id, appId: id, name: id.split('.').pop(), mark: false });
      if (app(id)) h.push(id);
    });
    if (!h.length) h = PRIMARY.slice();
    (Array.isArray(s.recent) ? s.recent : []).forEach(function (id) { if (safeId(id) && app(id) && h.indexOf(id) < 0 && recent.indexOf(id) < 0 && recent.length < 5) recent.push(id); });
    var c = {
      bg: pick(modern.bg, LOOK_VALUES.bg, legacyList ? 'dark' : 'photo'), layout: pick(modern.layout, LOOK_VALUES.layout, legacyList ? 'list' : 'dock'),
      apps: pick(modern.apps, LOOK_VALUES.apps, legacyList ? 'text' : 'both'), controls: pick(modern.controls, LOOK_VALUES.controls, 'both'),
      focus: pick(modern.focus, LOOK_VALUES.focus, legacyList ? 'type' : 'glass'), material: pick(modern.material, LOOK_VALUES.material, 'soft'),
      font: pick(modern.font, LOOK_VALUES.font, 'manrope'), wall: wall(modern.wall || s.wallpaper) ? modern.wall || s.wallpaper : WALLS[0].id,
      home: h, recent: recent, lastApp: h.indexOf(s.lastApp) >= 0 ? s.lastApp : h[0],
      mode: pick(s.mode, MODES.map(function (m) { return m.id; }), 'fixed'), inputNames: cleanNames(s.inputNames)
    };
    Object.keys(OPTIONS).forEach(function (k) { c[k] = pick(s[k], OPTIONS[k], OPTIONS[k][0]); });
    return c;
  }
  function serialise(c) {
    var out = {}, id;
    Object.keys(c).forEach(function (key) { out[key] = c[key]; });
    out.version = 2; out.look = lookOf(c); out.dock = c.home.slice(); out.wallpaper = c.wall;
    out.theme = c.layout === 'list' ? 'list' : 'shore';
    out.appRecords = [];
    c.home.concat(c.recent).forEach(function (key) {
      var a = app(key);
      if (a && PRIMARY.indexOf(key) < 0 && !out.appRecords.some(function (r) { return r.id === key; })) out.appRecords.push({ id: a.id, appId: a.appId, name: a.name, brand: a.brand || '', icon: a.icon || '' });
    });
    return out;
  }
  function initialise() {
    var saved = load(), initial; S.c = clean(saved); initial = next(S.c.home.slice(), S.c.recent.slice());
    S.stack = [{ id: 'home', f: { zone: 'apps', u: 0 } }];
    S.sel = S.c.lastApp; S.selIdx = S.c.home.indexOf(S.sel);
    if (saved && initial.mode === 'open') initial.wall = WALLS[(wallIndex(initial.wall) + 1) % WALLS.length].id;
    // Keep the old schema keys alongside the builder values for in-place updates.
    try { localStorage.setItem(KEY, JSON.stringify(serialise(initial))); S.c = initial; storageOk = true; } catch (e) { storageOk = false; }
  }
  function clearSession() { S.removedAt = {}; S.err = null; }
  function next(home, recent) {
    var c = lookOf(S.c), k;
    c.home = home; c.recent = recent; c.lastApp = S.c.lastApp; c.mode = S.c.mode; c.inputNames = {};
    for (k in S.c.inputNames) if (S.c.inputNames.hasOwnProperty(k)) c.inputNames[k] = S.c.inputNames[k];
    Object.keys(OPTIONS).forEach(function (key) { c[key] = S.c[key]; });
    return c;
  }
  function pushRecent(list, id) { return [id].concat(without(list, id)).slice(0, 5); }
  function write(c, label) {
    try { localStorage.setItem(KEY, JSON.stringify(serialise(c))); }
    catch (e) { storageOk = false; S.failed++; S.err = label; log('Not saved: ' + label); return false; }
    if (c.wall !== S.c.wall || c.mode !== S.c.mode) resetRotation();
    storageOk = true; S.c = c; S.writes++; S.err = null; log('Saved: ' + label);
    return true;
  }

  function ensureSel() {
    var h = S.c.home, i;
    if (!h.length) { S.sel = null; return -1; }
    i = h.indexOf(S.sel);
    if (i < 0) { i = clamp(S.selIdx, 0, h.length - 1); S.sel = h[i]; }
    S.selIdx = i;
    return i;
  }
  function setSel(id) { S.sel = id; S.selIdx = S.c.home.indexOf(id); }

  /* Membership and order of the Home apps. Each change is saved at once and confirmed by a toast. */
  var toastTimer = 0;
  function toast(text, warn) {
    clearTimeout(toastTimer);
    S.toast = { text: text, warn: !!warn, on: true };
    toastTimer = setTimeout(function () { S.toast.on = false; renderToast(); }, QA.toastMs);
  }
  function unsaved() { toast('Couldn’t save. Nothing changed.', true); }
  function homeRemove(id) {
    var a = app(id), i = S.c.home.indexOf(id), h;
    if (i < 0) return false;
    if (S.c.home.length <= 1) { toast(LAST, true); return false; }
    h = S.c.home.slice(); h.splice(i, 1);
    if (!write(next(h, pushRecent(S.c.recent, id)), 'Remove ' + nameOf(a) + ' from Home')) { unsaved(); return false; }
    S.removedAt[id] = i;
    toast('Removed ' + nameOf(a) + ' from Home');
    return true;
  }
  // An app removed in this session goes back to the place it left.
  function homeAdd(id) {
    var a = app(id), h = S.c.home.slice(), at;
    if (!a || onHome(id)) return false;
    if (h.length >= CAP) { toast(FULL, true); return false; }
    at = S.removedAt.hasOwnProperty(id) ? Math.min(S.removedAt[id], h.length) : h.length;
    h.splice(at, 0, id);
    if (!write(next(h, without(S.c.recent, id)), 'Add ' + nameOf(a) + ' to Home')) { unsaved(); return false; }
    toast('Added ' + nameOf(a) + ' to Home');
    return true;
  }
  function homeMove(order, id) {
    if (!write(next(order, S.c.recent.slice()), 'Move ' + label(id))) { unsaved(); return false; }
    toast('Home order saved');
    return true;
  }

  /* Device calls. One runs at a time. Opening an app or an input shows the launch screen until
     webOS covers CleanFrame; a failure opens a message that can try again. */
  var busy = false, busyTimer = 0, launchTimer = 0;
  function endLaunch() { clearTimeout(launchTimer); launchTimer = 0; S.launching = null; }
  function release() { busy = false; clearTimeout(busyTimer); endLaunch(); }
  function message(title, line, note, retry, target) {
    overlay({ id: 'message', title: title, line: line, note: note || '', retry: retry || null, target: target || null, f: { i: 0 } });
  }
  function perform(title, run, retry, opening, target) {
    if (busy) return;
    busy = true; busyTimer = setTimeout(function () { release(); render(); }, 10000);
    S.launching = opening || null;
    run(function (err) {
      busy = false; clearTimeout(busyTimer);
      if (err) { endLaunch(); message(title, err.message || 'The TV could not open this screen.', err.detail || '', retry, target); }
      else if (S.launching) launchTimer = setTimeout(function () { endLaunch(); render(); }, QA.launchMs);
      if (!document.hidden) { norm(); render(); syncRotation(); }
    });
  }
  // The last Home app is remembered only once the TV has accepted the launch.
  function launch(id) {
    var a = app(id), name;
    if (!a || busy) return;
    name = nameOf(a); S.lastLaunch = name;
    closeOverlays();
    perform('Couldn’t open ' + name, function (done) {
      FrameDevice.launchApp(a.appId, function (err) {
        var c;
        if (!err && S.c.home.indexOf(id) >= 0 && S.c.lastApp !== id) { c = next(S.c.home.slice(), S.c.recent.slice()); c.lastApp = id; write(c, 'Last app'); }
        done(err);
      });
    }, function () { launch(id); }, { id: id, text: (isInput(a) ? 'Switching to ' : 'Opening ') + name }, id);
  }
  function liveTv() {
    if (busy) return;
    S.lastLaunch = LIVE.name;
    closeOverlays();
    perform('Couldn’t switch to Live TV', function (done) { FrameDevice.liveTv(done); }, liveTv, { id: LIVE.id, text: 'Switching to Live TV' });
  }
  // The lists fed by the TV's catalogue keep their focus on the same entry when it reloads.
  function catalogFocus() {
    var a = inStack('apps'), n = inStack('inputs'), s = inStack('settings');
    var ids = [a ? (gridLayout().cells[a.f.i] || {}).id : null, n ? inputItems()[n.f.i] : null, s ? (editorItems(s)[s.e.i] || {}).id : null];
    return function () {
      var i;
      if (a && (i = gridIndex(ids[0])) >= 0) a.f.i = i;
      if (n && (i = inputItems().indexOf(ids[1])) >= 0) n.f.i = i;
      if (s && (i = editorItems(s).map(function (it) { return it.id; }).indexOf(ids[2])) >= 0) s.e.i = i;
    };
  }
  // fresh bypasses the adapter's session cache; only an explicit Try again asks for it.
  function refreshCatalog(fresh) {
    var request, refocus;
    if (catalog.loading) return;
    request = ++catalog.request; catalog.loading = true; catalog.error = null;
    FrameDevice.apps(function (err, entries) {
      if (request !== catalog.request) return;
      catalog.loading = false;
      if (err) { catalog.error = err.message || 'Could not read installed apps.'; if (!catalog.loaded) ALPHA = []; norm(); render(); return; }
      refocus = catalogFocus();
      ALPHA = [];
      entries.forEach(function (entry) {
        var id = PRIMARY.indexOf(entry.brand) >= 0 ? entry.brand : entry.appId, a;
        if (!safeId(id) || !safeId(entry.appId) || ALPHA.indexOf(id) >= 0) return;
        a = app(id);
        if (!a) { a = { id: id }; APPS.push(a); }
        a.appId = entry.appId; a.brand = entry.brand || ''; a.mark = PRIMARY.indexOf(id) >= 0 ? PRIMARY_APPS[PRIMARY.indexOf(id)].mark : !!entry.brand;
        a.icon = safeIcon(entry.icon); a.kind = entry.kind === 'input' ? 'input' : 'app';
        a.name = PRIMARY.indexOf(id) >= 0 ? PRIMARY_APPS[PRIMARY.indexOf(id)].name : String(entry.name).slice(0, 160);
        ALPHA.push(id);
      });
      // Apps first, then the TV's inputs; each alphabetically.
      ALPHA.sort(function (a, b) { return (app(a).kind === 'input') - (app(b).kind === 'input') || app(a).name.toLowerCase().localeCompare(app(b).name.toLowerCase()); });
      catalog.loaded = true; catalog.error = null; catalog.revision++;
      refocus();
      norm(); render();
    }, { fresh: !!fresh });
  }

  /* ---------- Views ----------
     S.stack holds Home at the bottom. All apps, Settings and Picture mode are base views above
     it; Inputs, the app menu and the dialogs are overlays above whichever base is open. Only the
     top entry takes keys, and only it marks an element with is-focus. */
  var V = {}, overlaySeq = 0;
  function base() { for (var i = S.stack.length - 1; i > 0; i--) if (!V[S.stack[i].id].overlay) return S.stack[i]; return S.stack[0]; }
  function closeOverlays() { while (S.stack.length > 1 && V[top().id].overlay) S.stack.pop(); }
  function overlay(e) { e.k = ++overlaySeq; return push(e); }
  function entry(id) { return id === LIVE.id ? LIVE : app(id); }
  function isInput(a) { return !!a && (a.kind === 'input' || /^input-/.test(a.brand || '')); }
  function mode() { for (var i = 0; i < MODES.length; i++) if (MODES[i].id === S.c.mode) return MODES[i]; return MODES[0]; }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* ---------- Home ---------- */
  function utilOpen(id) { if (id === 'inputs') openInputs(); else if (id === 'apps') openApps(); else openSettings(); }
  // Move mode: the arrows carry the lifted app, OK places it and Back puts it back.
  function liftKey(t, k, prev, nxt) {
    var o = t.lifted.order, id = t.lifted.id, i = o.indexOf(id);
    if (k === prev) { if (i > 0) { o.splice(i, 1); o.splice(i - 1, 0, id); } }
    else if (k === nxt) { if (i < o.length - 1) { o.splice(i, 1); o.splice(i + 1, 0, id); } }
    else if (k === 'ok') { t.lifted = null; if (!same(o, S.c.home)) homeMove(o, id); }
    else if (k === 'back') t.lifted = null;
    return id;
  }
  // 0 starts Picture mode, 1 to 9 open the Home apps in order and the colour keys open the controls.
  function homeShortcut(t, k) {
    var i = +k - 1;
    if (k === '0') startPicture();
    else if (k === 'red') openApps();
    else if (k === 'green') liveTv();
    else if (k === 'yellow') openSettings('home');
    else if (k === 'blue') openSettings();
    else if (i < S.c.home.length) { t.f.zone = 'apps'; setSel(S.c.home[i]); launch(S.sel); }
  }
  V.home = {
    norm: function (t) {
      t.f.u = clamp(t.f.u || 0, 0, UTILS.length - 1);
      if (t.f.zone !== 'util') t.f.zone = 'apps';
      if (t.lifted && (S.c.home.indexOf(t.lifted.id) < 0 || t.lifted.order.length !== S.c.home.length)) t.lifted = null;
      if (t.lifted) { t.f.zone = 'apps'; S.sel = t.lifted.id; }
      ensureSel();
    },
    key: function (t, k) {
      var list = S.c.layout === 'list', prev = list ? 'up' : 'left', nxt = list ? 'down' : 'right', i = ensureSel(), n = S.c.home.length;
      if (t.lifted) { setSel(liftKey(t, k, prev, nxt)); return; }
      if (SHORTCUT.test(k)) { homeShortcut(t, k); return; }
      if (t.f.zone === 'util') {
        if (k === 'left') { if (t.f.u > 0) t.f.u--; else if (list) t.f.zone = 'apps'; }
        else if (k === 'right') { if (t.f.u < UTILS.length - 1) t.f.u++; }
        else if (k === 'ok') utilOpen(UTILS[t.f.u]);
        else if (k === 'back' || k === (list ? 'up' : 'down')) t.f.zone = 'apps';
        return;
      }
      if (k === prev) { if (i > 0) setSel(S.c.home[i - 1]); }
      else if (k === nxt) { if (i < n - 1) setSel(S.c.home[i + 1]); }
      else if (k === (list ? 'right' : 'up')) t.f.zone = 'util';
      else if (k === 'ok') launch(S.sel);
      else if (k === 'hold') openMenu(S.sel, 'home');
    },
    point: function (t, z, i) {
      if (t.lifted) { setSel(liftKey(t, 'ok')); return; }
      if (z === 'app' && S.c.home[i]) { t.f.zone = 'apps'; setSel(S.c.home[i]); launch(S.sel); }
      else if (z === 'util' && UTILS[i]) { t.f.zone = 'util'; t.f.u = i; utilOpen(UTILS[i]); }
    },
    hover: function (t, z, i) {
      if (t.lifted) return false;
      if (z === 'app' && S.c.home[i]) {
        if (t.f.zone === 'apps' && S.sel === S.c.home[i]) return false;
        t.f.zone = 'apps'; setSel(S.c.home[i]); return true;
      }
      if (z === 'util' && UTILS[i]) {
        if (t.f.zone === 'util' && t.f.u === i) return false;
        t.f.zone = 'util'; t.f.u = i; return true;
      }
      return false;
    }
  };

  /* ---------- Picture mode ---------- */
  var pictureAt = 0;
  function startPicture() {
    var s = inStack('settings');
    if (base().id === 'picture' || busy) return;
    if (s) cancelWallpaperTimer(s);
    S.stack[0].lifted = null;
    if (S.stack.length > 1) { S.stack = [S.stack[0]]; clearSession(); restoreLook(); }
    pictureAt = Date.now(); push({ id: 'picture', f: {} });
    if (S.bundleKey !== bundleKey(S.c) && !S.pending) setLook({}, { transient: true });
    log('Picture mode');
  }
  // Left and Right change the photo. Any other key, a click or pointer movement arrives as 'wake' and returns to Home.
  V.picture = {
    key: function (t, k) {
      if (k !== 'left' && k !== 'right') { pop(); return; }
      if (!S.pending) setLook({ wall: WALLS[(wallIndex(S.c.wall) + (k === 'left' ? WALLS.length - 1 : 1)) % WALLS.length].id }, { row: 'bg' });
    }
  };

  /* ---------- Inputs: a popover under the controls ---------- */
  function inputItems() {
    var tv = [], rest = [];
    ALPHA.forEach(function (id) { var a = app(id); if (a.kind === 'input') (a.appId === 'com.webos.app.livetv' ? tv : rest).push(id); });
    return (tv.length ? tv : [LIVE.id]).concat(rest, catalog.error ? ['@retry'] : []);
  }
  function openInputs() { overlay({ id: 'inputs', f: { i: 0 }, top: 0 }); refreshCatalog(); }
  function inputOpen(id) {
    if (id === '@retry') refreshCatalog(true);
    else if (id === LIVE.id) liveTv();
    else launch(id);
  }
  V.inputs = {
    overlay: true,
    norm: function (t) {
      var n = inputItems().length;
      t.f.i = clamp(t.f.i, 0, n - 1);
      t.top = clamp(clamp(t.top, t.f.i - IN_VISIBLE + 1, t.f.i), 0, Math.max(0, n - IN_VISIBLE));
    },
    key: function (t, k) {
      var items = inputItems(), list = S.c.layout === 'list', id = items[t.f.i];
      if (k === 'up') { if (t.f.i > 0) t.f.i--; else if (!list) pop(); }
      else if (k === 'down') { if (t.f.i < items.length - 1) t.f.i++; else if (list) pop(); }
      else if (k === 'back') pop();
      else if (k === 'ok' || k === 'hold' && !app(id)) inputOpen(id);
      else if (k === 'hold') openMenu(id, 'inputs');
    },
    point: function (t, z, i) {
      var items = inputItems();
      if (z === 'dismiss') pop();
      else if (z === 'input' && items[i]) { t.f.i = i; inputOpen(items[i]); }
    },
    hover: function (t, z, i) {
      if (z !== 'input' || t.f.i === i || !inputItems()[i]) return false;
      t.f.i = i; return true;
    },
    page: function (t, d) { t.f.i = clamp(t.f.i + d * PAGE_ITEMS, 0, inputItems().length - 1); }
  };

  /* ---------- App menu: Hold OK on an app or an input ---------- */
  function menuItems(id, ctx) {
    var input = isInput(app(id)), items = [{ id: 'open', name: input ? 'Switch to it' : 'Open', icon: input ? 'input' : 'play' }];
    if (ctx === 'home' && S.c.home.length > 1) items.push({ id: 'move', name: 'Move', icon: S.c.layout === 'list' ? 'moveV' : 'moveH' });
    items.push(onHome(id) ? { id: 'remove', name: 'Remove from Home', icon: 'minusC' } : { id: 'add', name: 'Add to Home', icon: 'plusC' });
    if (input) items.push({ id: 'rename', name: 'Rename', icon: 'rename' });
    return items;
  }
  // The menu opens beside what it acts on: above a dock tile, otherwise to the side with room.
  function placeMenu(t, r) {
    var w = 420, h = 127 + t.items.length * 68, x, y;
    if (t.ctx === 'home' && S.c.layout === 'dock') { x = r.x + r.w / 2 - w / 2; y = r.y - 22 - h; }
    else { x = r.x + r.w + 22; if (x + w > 1880) x = r.x - w - 22; y = r.y + r.h / 2 - h / 2; }
    t.x = clamp(Math.round(x), 40, 1880 - w); t.y = clamp(Math.round(y), 40, 1040 - h);
  }
  function openMenu(id, ctx) {
    var t, r;
    if (!app(id)) return;
    t = { id: 'menu', target: id, ctx: ctx, items: menuItems(id, ctx), f: { i: 0 } };
    r = focusRect();
    if (ctx === 'home' && S.c.layout === 'list') r.w = listPlateWidth(id);
    placeMenu(t, r);
    overlay(t);
  }
  function menuRun(t, action) {
    var id = t.target, home = S.stack[0], a = app(id);
    pop();
    if (action === 'open') launch(id);
    else if (action === 'move') { if (base() === home && onHome(id)) { home.f.zone = 'apps'; setSel(id); home.lifted = { id: id, order: S.c.home.slice() }; } }
    else if (action === 'remove') homeRemove(id);
    else if (action === 'add') homeAdd(id);
    else if (action === 'rename') overlay({ id: 'rename', target: id, f: { j: Math.max(0, NAME_CHOICES.indexOf(S.c.inputNames[a.appId] || '')) } });
  }
  V.menu = {
    overlay: true,
    norm: function (t) { t.f.i = clamp(t.f.i, 0, t.items.length - 1); },
    key: function (t, k) {
      if (k === 'up') { if (t.f.i > 0) t.f.i--; }
      else if (k === 'down') { if (t.f.i < t.items.length - 1) t.f.i++; }
      else if (k === 'back') pop();
      else if (k === 'ok') menuRun(t, t.items[t.f.i].id);
    },
    point: function (t, z, i) {
      if (z === 'dismiss') pop();
      else if (z === 'mi' && t.items[i]) { t.f.i = i; menuRun(t, t.items[i].id); }
    },
    hover: function (t, z, i) {
      if (z !== 'mi' || t.f.i === i || !t.items[i]) return false;
      t.f.i = i; return true;
    }
  };

  /* ---------- Rename an input: preset names, because the remote has no keyboard ---------- */
  function renameInput(id, name) {
    var a = app(id), c = next(S.c.home.slice(), S.c.recent.slice());
    if ((S.c.inputNames[a.appId] || '') === name) { S.err = null; return; }
    if (name) c.inputNames[a.appId] = name; else delete c.inputNames[a.appId];
    if (write(c, 'Rename ' + a.name)) toast(name ? a.name + ' is now ' + name : a.name + ' has its TV name again');
    else unsaved();
  }
  V.rename = {
    overlay: true,
    norm: function (t) { t.f.j = clamp(t.f.j, 0, NAME_CHOICES.length - 1); },
    key: function (t, k) {
      var j = t.f.j, n = NAME_CHOICES.length, col = j % NAME_COLS;
      if (k === 'left') { if (col > 0) t.f.j--; }
      else if (k === 'right') { if (col < NAME_COLS - 1 && j < n - 1) t.f.j++; }
      else if (k === 'up') { if (j >= NAME_COLS) t.f.j -= NAME_COLS; }
      else if (k === 'down') { if (j + NAME_COLS < n) t.f.j += NAME_COLS; else if (Math.floor(j / NAME_COLS) < Math.floor((n - 1) / NAME_COLS)) t.f.j = n - 1; }
      else if (k === 'back') pop();
      else if (k === 'ok') { pop(); renameInput(t.target, NAME_CHOICES[j]); }
    },
    point: function (t, z, i) {
      if (z === 'dismiss') pop();
      else if (z === 'chip' && i < NAME_CHOICES.length) { pop(); renameInput(t.target, NAME_CHOICES[i]); }
    },
    hover: function (t, z, i) {
      if (z !== 'chip' || t.f.j === i || i >= NAME_CHOICES.length) return false;
      t.f.j = i; return true;
    }
  };

  /* ---------- Message: something the TV could not do ---------- */
  function messageButtons(t) {
    var list = [];
    if (t.retry) list.push({ id: 'retry', name: 'Try again' });
    // Offered only when the TV's own list no longer has the app.
    if (t.target && onHome(t.target) && S.c.home.length > 1 && catalog.loaded && ALPHA.indexOf(t.target) < 0) list.push({ id: 'remove', name: 'Remove from Home' });
    list.push({ id: 'close', name: 'Close' });
    return list;
  }
  function messageRun(t, id) {
    pop();
    if (id === 'retry' && t.retry) t.retry();
    else if (id === 'remove') homeRemove(t.target);
  }
  V.message = {
    overlay: true,
    norm: function (t) { t.f.i = clamp(t.f.i || 0, 0, messageButtons(t).length - 1); },
    key: function (t, k) {
      var list = messageButtons(t);
      if (k === 'left') { if (t.f.i > 0) t.f.i--; }
      else if (k === 'right') { if (t.f.i < list.length - 1) t.f.i++; }
      else if (k === 'back') pop();
      else if (k === 'ok') messageRun(t, list[t.f.i].id);
    },
    point: function (t, z, i) {
      var list = messageButtons(t);
      if (z === 'dismiss') pop();
      else if (z === 'act' && list[i]) messageRun(t, list[i].id);
    },
    hover: function (t, z, i) {
      if (z !== 'act' || t.f.i === i || !messageButtons(t)[i]) return false;
      t.f.i = i; return true;
    }
  };

  /* ---------- All apps: one grid, apps first and then the TV's inputs ---------- */
  function gridLayout() {
    var groups = [['Apps', []], ['Inputs', []]], cells = [], heads = [], y = 0;
    (catalog.error ? [] : ALPHA).forEach(function (id) { groups[app(id).kind === 'input' ? 1 : 0][1].push(id); });
    groups.forEach(function (g) {
      if (!g[1].length) return;
      heads.push({ name: g[0], y: y }); y += GRID_HEAD;
      g[1].forEach(function (id, j) {
        cells.push({ id: id, col: j % GRID_COLS, x: (j % GRID_COLS) * GRID_PITCH, y: y + Math.floor(j / GRID_COLS) * GRID_ROW, first: j < GRID_COLS, input: g[0] === 'Inputs' });
      });
      y += Math.ceil(g[1].length / GRID_COLS) * GRID_ROW + GRID_GAP;
    });
    return { cells: cells, heads: heads, height: y };
  }
  function gridIndex(id) { var cells = gridLayout().cells, i; for (i = 0; i < cells.length; i++) if (cells[i].id === id) return i; return -1; }
  // Up and Down go to the nearest column of the next row, across the section break.
  function gridMove(cells, i, d) {
    var c = cells[i], rowY = null, best = -1, j;
    for (j = i + d; j >= 0 && j < cells.length; j += d) {
      if (cells[j].y === c.y) continue;
      if (rowY === null) rowY = cells[j].y;
      if (cells[j].y !== rowY) break;
      if (best < 0 || Math.abs(cells[j].col - c.col) < Math.abs(cells[best].col - c.col)) best = j;
    }
    return best < 0 ? i : best;
  }
  function openApps() {
    closeOverlays();
    if (base().id !== 'apps') push({ id: 'apps', f: { i: 0 }, scroll: 0 });
    refreshCatalog();
  }
  V.apps = {
    norm: function (t) { t.f.i = clamp(t.f.i, 0, Math.max(0, gridLayout().cells.length - 1)); },
    key: function (t, k) {
      var cells = gridLayout().cells, i = t.f.i, c = cells[i];
      if (k === 'back') { pop(); return; }
      if (!c) { if ((k === 'ok' || k === 'hold') && catalog.error) refreshCatalog(true); return; }
      if (k === 'left') { if (c.col > 0) t.f.i--; }
      else if (k === 'right') { if (cells[i + 1] && cells[i + 1].y === c.y) t.f.i++; }
      else if (k === 'up') t.f.i = gridMove(cells, i, -1);
      else if (k === 'down') t.f.i = gridMove(cells, i, 1);
      else if (k === 'ok') launch(c.id);
      else if (k === 'hold') openMenu(c.id, 'apps');
    },
    point: function (t, z, i) {
      var cells = gridLayout().cells;
      if (z === 'retry') refreshCatalog(true);
      else if (z === 'gt' && cells[i]) { t.f.i = i; launch(cells[i].id); }
    },
    hover: function (t, z, i) {
      if (z !== 'gt' || t.f.i === i || !gridLayout().cells[i]) return false;
      t.f.i = i; return true;
    },
    page: function (t, d) {
      var cells = gridLayout().cells, n;
      for (n = 0; n < PAGE_ROWS; n++) t.f.i = gridMove(cells, t.f.i, d);
    }
  };

  /* ---------- Wallpaper: focus previews a photo, OK uses it ---------- */
  function cancelWallpaperTimer(t) {
    clearTimeout(t.previewTimer); t.previewTimer = 0; t.previewDue = null;
  }
  function failWallpaper(t, id, apply, bundle) {
    t.applyPending = null; t.failedId = id; t.failedApply = apply; t.retryBundle = bundle || null;
    restoreLook();
    if (!bundle) S.wallError = id;
  }
  function applyWallpaper(t, prepared) {
    var w = WALLS[t.i], c, bundle = prepared || S.previewBundle;
    if (!prepared && (S.wallPending || t.previewDue || S.wallShown !== w.id || S.wallError)) {
      t.applyPending = w.id;
      if (t.previewDue || S.wallPending !== w.id) { cancelWallpaperTimer(t); loadWallpaperPreview(t); }
      return;
    }
    t.applyPending = null;
    if (w.id === S.c.wall) { S.err = null; t.failedId = null; t.failedApply = false; t.retryBundle = null; return; }
    if (!bundle || bundle.key !== bundleKey({ wall: w.id, material: S.c.material })) { t.applyPending = w.id; loadWallpaperPreview(t); return; }
    c = next(S.c.home.slice(), S.c.recent.slice()); c.wall = w.id;
    if (!write(c, 'Wallpaper ' + w.name)) { failWallpaper(t, w.id, true, bundle); return; }
    installBundle(bundle, c); committedBundle = bundle; S.previewBundle = null;
    t.failedId = null; t.failedApply = false; t.retryBundle = null;
  }
  function loadWallpaperPreview(t) {
    var id = WALLS[t.i].id;
    cancelWallpaperTimer(t);
    showWall(id, function (ok) {
      if (top() !== t || WALLS[t.i].id !== id) return;
      if (!ok) failWallpaper(t, id, t.applyPending === id, null);
      else if (t.applyPending === id) applyWallpaper(t);
      render(); syncRotation();
    });
  }
  function previewWallpaper(t, index, apply, immediate) {
    var id, target;
    cancelWallpaperTimer(t); cancelLook();
    t.i = index; id = WALLS[index].id;
    t.applyPending = apply ? id : null; t.failedId = null; t.failedApply = false; t.retryBundle = null;
    S.err = null; S.wallError = null;
    if (id === S.c.wall && committedBundle) {
      installBundle(committedBundle, S.c, true); S.previewBundle = null;
      if (apply) applyWallpaper(t);
      return;
    }
    if (S.wallShown === id && S.previewBundle && S.previewBundle.key === bundleKey({ wall: id, material: S.c.material })) {
      if (apply) applyWallpaper(t);
      return;
    }
    if (apply || immediate) { loadWallpaperPreview(t); return; }
    target = lookOf(S.c); target.wall = id;
    S.pending = { patch: { wall: id }, target: target, row: 'bg', preview: true, transient: false, deferred: true };
    t.previewDue = id;
    t.previewTimer = setTimeout(function () { if (top() === t && WALLS[t.i].id === id) loadWallpaperPreview(t); }, WALL_DELAY);
  }
  function retryWallpaper(t) {
    var apply = t.failedApply, bundle = t.retryBundle;
    if (bundle && apply) applyWallpaper(t, bundle);
    else previewWallpaper(t, t.i, apply, true);
  }
  // Leaving the photos puts the saved look back.
  function leaveWalls(t) {
    cancelWallpaperTimer(t);
    t.applyPending = null; t.failedId = null; t.failedApply = false; t.retryBundle = null; S.err = null;
    restoreLook(); t.i = wallIndex(S.c.wall);
  }

  /* ---------- Settings: categories on the left, their rows beside them, Home previewed live ---------- */
  var CATS = [
    { id: 'wall', name: 'Wallpaper', icon: 'art' },
    { id: 'layout', name: 'Layout', icon: 'layout', help: 'Where your apps and the three controls sit on Home.' },
    { id: 'style', name: 'Style', icon: 'type', help: 'The typeface, the focus highlight and the glass.' },
    { id: 'clock', name: 'Clock', icon: 'clock', help: 'The clock sits in a top corner of Home and a bottom corner in Picture mode.' },
    { id: 'picture', name: 'Picture mode', icon: 'frame', help: 'Clears Home away so the TV shows the photo like a frame on the wall.' },
    { id: 'home', name: 'Home apps', icon: 'home' },
    { id: 'tv', name: 'TV', icon: 'tv', help: 'CleanFrame sits on top of the LG system. These open the LG screens.' }
  ];
  var SHOW = ['both', 'icons', 'text'], DETAIL_NAMES = { clock: 'Time format', date: 'Date', idle: 'Picture mode timer', shift: 'Screen shift' };
  function catIndex(id) { for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return i; return -1; }
  function isOption(axis) { return axis === 'mode' || OPTIONS.hasOwnProperty(axis); }
  function valueName(axis, v) {
    var i;
    if (axis === 'font') return FONTS[v].name;
    if (axis === 'mode') { for (i = 0; i < MODES.length; i++) if (MODES[i].id === v) return MODES[i].name; }
    return OPTION_NAMES[axis] ? OPTION_NAMES[axis][v] : VALUE_NAMES[v];
  }
  // A value on its way in (a photo or typeface still loading) reads as chosen at once.
  function shownValue(axis) { var p = S.pending; return p && !p.preview && p.patch.hasOwnProperty(axis) ? p.patch[axis] : S.c[axis]; }
  // The focusable rows of a category. `off` rows are dimmed, or hidden, and skipped.
  function settingsRows(cat) {
    var photo = S.c.bg === 'photo';
    if (cat === 'wall') return [
      { id: 'bg', kind: 'seg', label: 'Background', axis: 'bg', values: ['photo', 'light', 'dark'] },
      { id: 'walls', kind: 'walls', label: 'Photo', off: !photo, hidden: !photo },
      { id: 'mode', kind: 'cyc', label: 'Change photo', axis: 'mode', values: MODES.map(function (m) { return m.id; }), off: !photo, hidden: !photo }
    ];
    if (cat === 'layout') return [
      { id: 'layout', kind: 'tall', label: 'Home layout', axis: 'layout', values: ['dock', 'list'], help: 'Dock keeps your apps in a row along the bottom. List sets them as large names down the left.' },
      { id: 'apps', kind: 'seg', label: 'Apps show', axis: 'apps', values: SHOW, help: 'What each app shows on Home. With icons alone, the name appears beside the app in focus.' },
      { id: 'controls', kind: 'seg', label: 'Controls show', axis: 'controls', values: SHOW, help: 'How Inputs, All apps and Settings appear. With icons alone, the one in focus still shows its name.' }
    ];
    if (cat === 'style') return [
      { id: 'font', kind: 'cards', label: 'Typeface', axis: 'font', values: LOOK_VALUES.font.slice(), help: 'Sets the clock and the app names on Home. Menus stay in Manrope so they always read the same.' },
      { id: 'focus', kind: 'seg', label: 'Focus highlight', axis: 'focus', values: ['glass', 'type'], help: 'Glass plate puts a pane of glass behind the app in focus. Type only brightens and enlarges it.' },
      { id: 'material', kind: 'seg', label: photo ? 'Glass' : 'Glass · needs the Photo background', axis: 'material', values: ['soft', 'frost', 'tint'], off: !photo, help: 'How much the dock and the controls blur and tint the photo behind them.' }
    ];
    if (cat === 'clock') return [
      { id: 'clock', kind: 'seg', label: 'Time format', axis: 'clock', values: ['24', '12'] },
      { id: 'date', kind: 'toggle', axis: 'date', title: 'Show the date', desc: 'Day and month under the time.', tight: true },
      { id: 'shift', kind: 'toggle', axis: 'shift', title: 'Screen shift', desc: 'Moves Home a few pixels now and then to protect OLED panels.' }
    ];
    if (cat === 'picture') return [
      { id: 'start', kind: 'action', action: 'picture.start', lead: 'play', title: 'Start Picture mode', desc: 'Only the photo, its name and a small clock.' },
      { id: 'idle', kind: 'seg', label: 'Start by itself after', axis: 'idle', values: ['off', '5', '15', '30'] }
    ];
    if (cat === 'tv') return [
      { id: 'lghome', kind: 'action', action: 'tv.home', lead: 'home', title: 'LG Home', desc: 'Open the standard LG home screen.', tight: true },
      { id: 'lgsettings', kind: 'action', action: 'tv.settings', lead: 'sliders', title: 'TV settings', desc: 'Picture, sound, network and more.' }
    ];
    return [];
  }
  function rowStep(rows, from, d) { for (var j = from + d; j >= 0 && j < rows.length; j += d) if (!rows[j].off) return j; return -1; }
  function rowOf(rows, kind) { for (var j = 0; j < rows.length; j++) if (rows[j].kind === kind) return j; return -1; }
  function currentRow(t) { return t.f.zone === 'detail' && t.f.cat !== 'home' ? settingsRows(t.f.cat)[t.f.row] || null : null; }
  function leaveRow(t) { var r = currentRow(t); if (r && r.kind === 'walls') leaveWalls(t); else if (!S.pending) S.lookError = null; }
  function setRow(t, j) { leaveRow(t); t.f.row = j; t.f.zone = 'detail'; t.i = wallIndex(S.c.wall); }
  function setCat(t, id) { leaveRow(t); t.lifted = null; t.f.cat = id; t.f.row = 0; t.f.zone = 'rail'; t.e.rm = false; }
  function toRail(t) { leaveRow(t); t.f.zone = 'rail'; t.e.rm = false; }
  function enterDetail(t) {
    var rows = settingsRows(t.f.cat), j;
    if (t.f.cat === 'home') { t.f.zone = 'detail'; return; }
    j = rows[t.f.row] && !rows[t.f.row].off ? t.f.row : rowStep(rows, -1, 1);
    if (j >= 0) setRow(t, j);
  }
  function applyOption(axis, value) {
    var c, patch = {};
    if (axis === 'mode' && S.c.bg !== 'photo') return;
    S.err = null; S.lookError = null;
    if (value === S.c[axis]) return;
    c = next(S.c.home.slice(), S.c.recent.slice()); c[axis] = value; patch[axis] = value;
    if (!write(c, axis === 'mode' ? 'Wallpaper rotation' : DETAIL_NAMES[axis] || 'Option')) S.lookError = { type: 'save', patch: patch, row: axis, transient: false };
  }
  function choose(r, value) {
    var patch = {};
    if (isOption(r.axis)) applyOption(r.axis, value);
    else { patch[r.axis] = value; setLook(patch, { row: r.axis }); }
  }
  function settingsRetry(t) {
    var error = S.lookError;
    if (t.failedId) retryWallpaper(t);
    else if (error && isOption(error.row)) applyOption(error.row, error.patch[error.row]);
    else if (error) setLook(error.patch, { row: error.row });
  }
  function settingsAction(action) {
    function again() { settingsAction(action); }
    if (action === 'picture.start') startPicture();
    else if (action === 'tv.home') perform('Couldn’t open LG Home', function (done) { FrameDevice.home(done); }, again);
    else if (action === 'tv.settings') perform('Couldn’t open TV settings', function (done) { FrameDevice.settings(done); }, again);
  }
  function rowKey(t, r, k) {
    var i;
    if (r.kind === 'toggle' || r.kind === 'action') {
      if (k === 'left') toRail(t);
      else if (k === 'ok' && r.kind === 'toggle') applyOption(r.axis, S.c[r.axis] === 'on' ? 'off' : 'on');
      else if (k === 'ok') settingsAction(r.action);
      return;
    }
    i = r.values.indexOf(shownValue(r.axis));
    if (k === 'left') { if (i > 0) choose(r, r.values[i - 1]); else toRail(t); }
    else if (k === 'right') { if (i < r.values.length - 1) choose(r, r.values[i + 1]); }
    else if (k === 'ok' && S.lookError && S.lookError.row === r.axis) settingsRetry(t);
  }
  function wallsKey(t, k, rows) {
    var n = WALLS.length, i = t.i, col = i % WALL_COLS, to = -1, j = -1;
    if (k === 'ok') { if (t.failedId === WALLS[i].id) retryWallpaper(t); else previewWallpaper(t, i, true); return; }
    if (k === 'left') { if (col > 0) to = i - 1; else { toRail(t); return; } }
    else if (k === 'right') { if (col < WALL_COLS - 1 && i + 1 < n) to = i + 1; }
    else if (k === 'up') { if (i >= WALL_COLS) to = i - WALL_COLS; else j = rowStep(rows, t.f.row, -1); }
    else if (k === 'down') {
      if (i + WALL_COLS < n) to = i + WALL_COLS;
      else if (Math.floor(i / WALL_COLS) < Math.floor((n - 1) / WALL_COLS)) to = n - 1;
      else j = rowStep(rows, t.f.row, 1);
    }
    if (to >= 0) previewWallpaper(t, to, false);
    else if (j >= 0) setRow(t, j);
  }

  /* Home apps: the apps on Home in order, then every other app the TV has. */
  function otherList() {
    var rec = S.c.recent.filter(function (id) { return !onHome(id) && app(id); });
    return rec.concat(ALPHA.filter(function (id) { return !onHome(id) && rec.indexOf(id) < 0; }));
  }
  function editorItems(t) {
    var home = (t.lifted ? t.lifted.order : S.c.home).map(function (id) { return { id: id, kind: 'home' }; });
    return home.concat(otherList().map(function (id) { return { id: id, kind: 'more' }; }), catalog.error ? [{ id: '@retry', kind: 'retry' }] : []);
  }
  function editorKey(t, k) {
    var items = editorItems(t), e = t.e, it = items[e.i];
    if (k === 'up') { if (e.i > 0) { e.i--; e.rm = false; } }
    else if (k === 'down') { if (e.i < items.length - 1) { e.i++; e.rm = false; } }
    else if (k === 'left' || k === 'back') { if (e.rm) e.rm = false; else toRail(t); }
    else if (k === 'right') { if (it.kind === 'home') e.rm = true; }
    else if (k !== 'ok') return;
    else if (it.kind === 'retry') refreshCatalog(true);
    else if (it.kind === 'more') { if (homeAdd(it.id)) e.i = Math.min(e.i + 1, editorItems(t).length - 1); }
    else if (e.rm) homeRemove(it.id);
    else if (S.c.home.length > 1) t.lifted = { id: it.id, order: S.c.home.slice() };
  }
  function openSettings(cat) {
    var t;
    closeOverlays();
    t = base();
    if (t.id !== 'settings') t = push({ id: 'settings', f: { zone: 'rail', cat: CATS[0].id, row: 0 }, e: { i: 0, rm: false }, etop: 0, i: wallIndex(S.c.wall), wtop: 0, lifted: null });
    if (cat && catIndex(cat) >= 0) { setCat(t, cat); enterDetail(t); }
    refreshCatalog();
  }
  V.settings = {
    norm: function (t) {
      var rows, n;
      if (catIndex(t.f.cat) < 0) t.f.cat = CATS[0].id;
      if (t.f.zone !== 'detail') t.f.zone = 'rail';
      t.i = clamp(t.i, 0, WALLS.length - 1); n = Math.floor(t.i / WALL_COLS);
      t.wtop = clamp(clamp(t.wtop, n - WALL_ROWS + 1, n), 0, Math.max(0, Math.ceil(WALLS.length / WALL_COLS) - WALL_ROWS));
      if (t.f.cat === 'home') {
        if (t.lifted && (S.c.home.indexOf(t.lifted.id) < 0 || t.lifted.order.length !== S.c.home.length)) t.lifted = null;
        rows = editorItems(t);
        t.e.i = clamp(t.e.i, 0, rows.length - 1);
        if (rows[t.e.i].kind !== 'home' || t.lifted || t.f.zone !== 'detail') t.e.rm = false;
        return;
      }
      t.lifted = null;
      rows = settingsRows(t.f.cat);
      t.f.row = clamp(t.f.row, 0, rows.length - 1);
      if (rows[t.f.row].off) { n = rowStep(rows, -1, 1); if (n < 0) t.f.zone = 'rail'; else t.f.row = n; }
    },
    key: function (t, k) {
      var ci = catIndex(t.f.cat), rows, r, j;
      if (t.lifted) { j = liftKey(t, k, 'up', 'down'); t.e.i = (t.lifted ? t.lifted.order : S.c.home).indexOf(j); return; }
      if (t.f.zone === 'rail') {
        if (k === 'up') { if (ci > 0) setCat(t, CATS[ci - 1].id); }
        else if (k === 'down') { if (ci < CATS.length - 1) setCat(t, CATS[ci + 1].id); }
        else if (k === 'right' || k === 'ok') enterDetail(t);
        else if (k === 'back') pop();
        return;
      }
      if (t.f.cat === 'home') { editorKey(t, k); return; }
      rows = settingsRows(t.f.cat); r = rows[t.f.row];
      if (k === 'back') toRail(t);
      else if (r.kind === 'walls') wallsKey(t, k, rows);
      else if (k === 'up' || k === 'down') { j = rowStep(rows, t.f.row, k === 'up' ? -1 : 1); if (j >= 0) setRow(t, j); }
      else rowKey(t, r, k);
    },
    point: function (t, z, i, id) {
      var rows = settingsRows(t.f.cat), r = rows[i], j;
      if (z === 'retry') { settingsRetry(t); return; }
      if (t.lifted) { j = liftKey(t, 'ok'); t.e.i = S.c.home.indexOf(j); return; }
      if (z === 'cat') { if (t.f.cat !== id) setCat(t, id); else toRail(t); return; }
      if (z === 'ed' || z === 'edrm') {
        if (t.f.cat !== 'home' || !editorItems(t)[i]) return;
        t.f.zone = 'detail'; t.e.i = i; t.e.rm = z === 'edrm'; editorKey(t, 'ok');
        return;
      }
      if (z === 'wall') {
        j = rowOf(rows, 'walls');
        if (j < 0 || !WALLS[i]) return;
        if (t.f.zone !== 'detail' || t.f.row !== j) setRow(t, j);
        if (t.failedId === WALLS[i].id) { t.i = i; retryWallpaper(t); } else previewWallpaper(t, i, true);
        return;
      }
      if (!r || r.off || z !== 'opt' && z !== 'cyc' && z !== 'tg') return;
      if (t.f.zone !== 'detail' || t.f.row !== i) setRow(t, i);
      if (z === 'opt') choose(r, id);
      else if (z === 'cyc') choose(r, r.values[(r.values.indexOf(shownValue(r.axis)) + 1) % r.values.length]);
      else rowKey(t, r, 'ok');
    },
    hover: function (t, z, i, id) {
      var rows = settingsRows(t.f.cat), detail = t.f.zone === 'detail', j;
      if (t.lifted) return false;
      if (z === 'cat') {
        if (!detail && t.f.cat === id) return false;
        if (t.f.cat !== id) setCat(t, id); else toRail(t);
        return true;
      }
      if (z === 'ed' || z === 'edrm') {
        if (t.f.cat !== 'home' || !editorItems(t)[i] || detail && t.e.i === i && t.e.rm === (z === 'edrm')) return false;
        t.f.zone = 'detail'; t.e.i = i; t.e.rm = z === 'edrm';
        return true;
      }
      if (z === 'wall') {
        j = rowOf(rows, 'walls');
        if (j < 0 || !WALLS[i] || detail && t.f.row === j && t.i === i) return false;
        if (!detail || t.f.row !== j) setRow(t, j);
        previewWallpaper(t, i, false);
        return true;
      }
      if (z !== 'opt' && z !== 'cyc' && z !== 'tg' || !rows[i] || rows[i].off || detail && t.f.row === i) return false;
      setRow(t, i);
      return true;
    },
    page: function (t, d) {
      if (t.f.zone === 'detail' && t.f.cat === 'home' && !t.lifted) { t.e.i = clamp(t.e.i + d * PAGE_ITEMS, 0, editorItems(t).length - 1); t.e.rm = false; }
    }
  };

  /* ---------- Dispatch ---------- */
  function norm() { S.stack.forEach(function (t) { var v = V[t.id]; if (v.norm) v.norm(t); }); }
  /* Channel Up/Down page through the open list; digits and colour keys act only on Home.
     While the launch screen shows, Back dismisses it and every other key waits. */
  function press(k) {
    var t, v;
    if (S.launching) { if (k === 'back') { endLaunch(); render(); } return; }
    norm();
    t = top(); v = V[t.id];
    if (k === 'pageup' || k === 'pagedown') { if (v.page) v.page(t, k === 'pageup' ? -1 : 1); }
    else if (!SHORTCUT.test(k) || t.id === 'home') v.key(t, k);
    norm();
    render();
    syncRotation();
  }

  /* ---------- Rendering ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), homeEl = $('home'), caption = $('caption'), utilsEl = $('utils'), utilBtns = $('utilBtns'), utField = $('utField');
  var dock = $('dock'), track = $('track'), plate = $('plate'), matScrim = $('matScrim'), appFocusName = $('appFocusName'), moveHint = $('moveHint'), placard = $('placard');
  var phRows = $('phRows'), phPlates = [$('phPlate'), $('phPlateAlt')], phFields = [$('phField'), $('phFieldAlt')], photoPlateIndex = 0, photoPlateKey = null;
  var sheetEl = $('sheet'), sheetView = $('sheetView'), overlaysEl = $('overlays'), launchEl = $('launch'), toastEl = $('toast'), focusStatus = $('focusStatus');
  var IMG = { photo: $('photo'), mat: $('matImg'), bg: $('sheetBg'), field: $('phFieldImg'), fieldAlt: $('phFieldImgAlt'), utility: $('utFieldImg') };
  var sheetKey = '', slots = {}, utilKey = '', focusName = '', appliedFont = null, appliedFontMetrics = null, appVersion = '';

  function keycap(c) { return '<span class="key">' + c + '</span>'; }
  var KEYCAPS = { ok: keycap('OK'), hold: keycap('Hold OK'), back: keycap(icon('back', 20)), zero: keycap('0'), right: keycap(icon('right', 18)),
    lr: keycap(icon('left', 18)) + keycap(icon('right', 18)), ud: keycap(icon('up', 18)) + keycap(icon('down', 18)) };
  function legend(items) { return items.map(function (it) { return '<span class="legend-item">' + KEYCAPS[it[0]] + it[1] + '</span>'; }).join(''); }
  function button(cls, z, i, action, name, inner, id) {
    return '<div role="button" class="' + cls + '" data-z="' + z + '" data-i="' + i + '" data-action="' + esc(action) + '"' + (id ? ' data-id="' + esc(id) + '"' : '') + ' aria-label="' + esc(name) + '">' + inner + '</div>';
  }

  function render() {
    var t = top(), b = base(), shown = wall(S.shown ? S.shown.wall : S.c.wall) || WALLS[0], font = homeFont();
    stage.className = 'stage bg-' + S.c.bg + ' l-' + S.c.layout + ' m-' + (materialApplies() ? S.c.material : 'none') + ' f-' + S.c.focus + ' a-' + S.c.apps + ' u-' + S.c.controls
      + ' tone-' + shown.tone + frostClass(shown) + ' at-' + b.id + (t !== b ? ' has-overlay ov-' + t.id : '') + ' font-' + font + (font !== 'manrope' ? ' font-custom' : '')
      + (S.fontSwitch ? ' is-font-switch' : '') + (registeredMaterial(shown.id) ? ' registered-material' : '') + (S.reflow ? ' is-reflow' : '');
    focusName = '';
    applyHomeFont(); applyShift();
    sheetEl.hidden = b.id !== 'apps' && b.id !== 'settings';
    if (b.id !== 'apps') renderHome(b);
    renderSheet(b);
    renderOverlays();
    renderLaunch(); renderToast();
    if (focusStatus._text !== focusName) { focusStatus._text = focusName; focusStatus.textContent = focusName; }
  }

  /* Screen shift moves the whole Home layer with one transform. Glass fields counter-move by the
     same offset (fieldTransform, renderDock), so the registered material stays aligned with the photo. */
  var shiftXY = [0, 0], shiftOn = false;
  function shiftNow() { return S.c.shift === 'on' ? SHIFTS[Math.floor(Date.now() / (SHIFT_MIN * QA.minuteMs)) % SHIFTS.length] : null; }
  function applyShift() {
    var s = shiftNow(), x = s ? s[0] : 0, y = s ? s[1] : 0;
    if (x === shiftXY[0] && y === shiftXY[1] && !!s === shiftOn) return;
    shiftXY = [x, y]; shiftOn = !!s;
    homeEl.style.transform = s ? 'translate(' + x + 'px,' + y + 'px)' : '';
    phFields.concat([utField]).forEach(function (el) { var p = el._placement; if (p) fieldTransform(el, p.x, p.y, p.width, p.height); });
  }
  // The Home typeface reaches the clock and the app names through variables; shifts are in em so one value serves every size.
  function applyHomeFont() {
    var id = homeFont(), f = FONTS[id], primary = fontRole(id, 'primary'), ui = fontRole(id, 'ui'), metrics = fontMetrics[id], values;
    if (appliedFont === id && appliedFontMetrics === metrics) return;
    appliedFont = id; appliedFontMetrics = metrics;
    values = { 'display-family': '"' + f.family + '"', 'ui-family': '"' + ui.family + '"', 'primary-family': '"' + primary.family + '"', 'display-weight': f.display, 'ui-weight': ui.weight, 'primary-weight': primary.weight, 'clock-weight': f.clock,
      'clock-shift': (fontShift('clock', 48) / 48).toFixed(4), 'display-shift': (fontShift('display', 76) / 76).toFixed(4), 'primary-shift': (fontShift('primary', 30) / 30).toFixed(4),
      'clock-digit': metrics && metrics.digitCell ? (metrics.digitCell / 48).toFixed(4) : '.6' };
    Object.keys(values).forEach(function (key) { homeEl.style.setProperty('--font-' + key, String(values[key])); });
  }

  // What Home shows: live when it takes keys, held under an overlay, and a still preview inside Settings.
  function homeState(b) {
    var h = S.stack[0], s = b.id === 'settings' ? b : null, lift = h.lifted || s && s.lifted, order = lift ? lift.order : S.c.home, live = top() === h, sel, it;
    ensureSel(); sel = S.sel;
    // In Settings the preview marks the app the Home apps list has in focus.
    if (s && s.f.cat === 'home' && s.f.zone === 'detail') { it = editorItems(s)[s.e.i]; if (it && it.kind === 'home') sel = it.id; }
    return { items: order.map(function (id) { return { key: id, id: id }; }), i: Math.max(0, order.indexOf(sel)), u: h.f.u, live: live, preview: !!s,
      zone: b.id === 'home' ? h.f.zone : b.id === 'settings' ? 'apps' : null, lifted: live && !!h.lifted };
  }
  function renderHome(b) {
    var hs = homeState(b), g = null;
    renderCaption();
    renderUtils(hs);
    if (S.c.layout === 'list') renderList(hs); else g = renderDock(hs);
    renderAppFocusName(hs, g);
    renderMoveHint(hs, g);
    if (b.id === 'picture') renderPlacard();
  }

  // 12-hour has no AM/PM; 24-hour pads the hour (09:05). The date is built by hand: Wednesday 23 December.
  function clockText() {
    var d = new Date(), h = d.getHours(), m = d.getMinutes();
    h = S.c.clock === '24' ? (h < 10 ? '0' : '') + h : h % 12 || 12;
    return h + ':' + (m < 10 ? '0' : '') + m;
  }
  function dateText() { var d = new Date(); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  function clockHtml() {
    var text = clockText(), metrics = fontMetrics[homeFont()];
    if (!metrics || !metrics.digitCell) return text;
    return text.replace(/[0-9]/g, function (digit) { return '<span class="clock-digit">' + digit + '</span>'; });
  }
  function renderCaption() {
    setHTML(caption, '<span class="clock">' + clockHtml() + '</span>' + (S.c.date === 'on' ? '<span class="clock-date">' + dateText() + '</span>' : ''));
  }
  function renderPlacard() {
    var w = wall(S.wallShown || S.c.wall) || WALLS[0];
    setHTML(placard, '<div class="placard-name">' + esc(w.name) + '</div><div class="placard-hint">' + keycap(icon('left', 16)) + keycap(icon('right', 16)) + '<span>Change photo. Any other button returns to Home.</span></div>');
  }

  /* Controls: one glass pill. Its field is registered to the pill's measured box, read again only
     when the pill's content or place changes. */
  function renderUtils(hs) {
    var html = UTILS.map(function (id, i) {
      var on = hs.zone === 'util' && i === hs.u, focus = on && hs.live, name = UTIL[id][0];
      if (focus) focusName = name;
      return '<div role="button" class="cbtn' + (focus ? ' is-focus' : on ? ' is-open' : '') + '"' + (hs.zone === null || hs.preview ? '' : ' data-z="util" data-i="' + i + '" data-action="util.' + id + '"')
        + ' aria-label="' + name + '">' + icon(UTIL[id][1], 28) + '<span class="cbtn-label">' + name + '</span></div>';
    }).join(''), key = html + '|' + S.c.layout + '|' + S.c.controls + '|' + fontsReady;
    setHTML(utilBtns, html);
    if (key === utilKey) return;
    utilKey = key;
    fieldTransform(utField, utilsEl.offsetLeft, utilsEl.offsetTop, utilsEl.offsetWidth, utilsEl.offsetHeight);
  }

  /* Dock: every Home app is visible at once, so the tile width narrows as the dock fills. */
  function dockGeom(n) {
    var tw = S.c.apps === 'icons' ? 148 : n <= 6 ? 216 : n === 7 ? 204 : n === 8 ? 196 : 184, th = S.c.apps === 'both' ? 166 : S.c.apps === 'icons' ? 132 : 96;
    var w = n * tw + (n - 1) * 4 + 24, h = th + 24;
    return { tw: tw, th: th, pitch: tw + 4, w: w, h: h, x: Math.round((1920 - w) / 2), y: 1080 - 60 - h };
  }
  function dockTileHtml(a, g, size) {
    var name = '<span class="tile-name" style="max-width:' + (g.tw - 20) + 'px;font-size:' + size + 'px">' + esc(nameOf(a)) + '</span>';
    if (S.c.apps === 'text') return name;
    if (S.c.apps === 'icons') return appMark(a, 108, 84, 68);
    return appMark(a, Math.min(g.tw - 44, 150), 76, 62) + name;
  }
  function renderDock(hs) {
    var items = hs.items, n = items.length, g = dockGeom(n), focusOn = (hs.live || hs.preview) && hs.zone === 'apps';
    dock.style.left = g.x + 'px'; dock.style.top = g.y + 'px'; dock.style.width = g.w + 'px'; dock.style.height = g.h + 'px';
    IMG.mat.style.left = (-g.x - shiftXY[0]) + 'px'; IMG.mat.style.top = (-g.y - shiftXY[1]) + 'px';
    IMG.mat.style.transformOrigin = (960 + shiftXY[0]) + 'px ' + (g.y + shiftXY[1] + g.h / 2) + 'px';
    matScrim.style.left = (-g.x - shiftXY[0]) + 'px'; matScrim.style.top = (SCRIM_Y - g.y - shiftXY[1]) + 'px';
    keyed(track, items, function (el, it, i) {
      var a = app(it.id), size = dockLabel(it.id, g.tw), at = i === hs.i, lifted = hs.lifted && at, focus = focusOn && at;
      setContent(el, [it.id, nameOf(a), size, g.tw, S.c.bg, S.c.apps, homeFont()].join('|'), '<span class="tile-content">' + dockTileHtml(a, g, size) + '</span>');
      el.className = 'tile' + (lifted ? ' is-focus is-lift' : focus ? ' is-focus' : at && hs.zone !== null ? ' is-held' : '');
      el.style.width = g.tw + 'px'; el.style.height = g.th + 'px';
      el.style.transform = 'translate3d(' + (12 + i * g.pitch) + 'px,12px,0)';
      el.setAttribute('role', 'button'); el.setAttribute('aria-label', nameOf(a));
      if (hs.preview) { el.removeAttribute('data-z'); el.removeAttribute('data-action'); } else attrs(el, 'app', i, 'home.app.' + it.id);
      if (focus) focusName = nameOf(a);
    });
    plate.style.width = g.tw + 'px'; plate.style.height = g.th + 'px';
    plate.style.transform = 'translate3d(' + (12 + hs.i * g.pitch) + 'px,12px,0)';
    plate.className = 'plate' + (hs.lifted ? ' is-lift' : focusOn ? ' is-on' : hs.zone !== null ? ' is-held' : '');
    return g;
  }
  // With icons alone, the app in focus shows its name: above its dock tile, or beside its list row.
  function renderAppFocusName(hs, g) {
    var it = hs.items[hs.i], on = S.c.apps === 'icons' && (hs.live || hs.preview) && hs.zone === 'apps' && !!it, s = appFocusName.style;
    appFocusName.className = 'app-focus-name' + (on ? ' is-on' : '');
    if (!on) return;
    if (appFocusName._text !== label(it.id)) { appFocusName._text = label(it.id); appFocusName.textContent = label(it.id); }
    if (g) { s.left = (g.x + 12 + hs.i * g.pitch + g.tw / 2) + 'px'; s.top = (g.y - 54 - (hs.lifted ? 14 : 0)) + 'px'; s.transform = 'translateX(-50%)'; }
    else { s.left = (PH_X + 180) + 'px'; s.top = (PH_TOP + PH_PAD + (hs.i - scroll.photo) * PH_PITCH + PH_PITCH / 2 - 15) + 'px'; s.transform = ''; }
  }
  function renderMoveHint(hs, g) {
    var s = moveHint.style;
    moveHint.className = 'movehint' + (hs.lifted ? ' is-on' : '');
    if (!hs.lifted) return;
    setHTML(moveHint, '<span class="legend">' + legend([[g ? 'lr' : 'ud', 'Move'], ['ok', 'Place'], ['back', 'Cancel']]) + '</span>');
    if (g) { s.left = '960px'; s.top = (g.y - 104 - (S.c.apps === 'icons' ? 54 : 0)) + 'px'; s.transform = 'translateX(-50%)'; }
    else { s.left = '96px'; s.top = '84px'; s.transform = ''; }
  }

  /* List: large names down the left. One glass plate follows the focus; two plates crossfade so
     neither has to resize in view. */
  function renderList(hs) {
    var items = hs.items, n = items.length, at = hs.i, focusOn = (hs.live || hs.preview) && hs.zone === 'apps', first, state;
    first = clamp(clamp(scroll.photo, at - PH_VISIBLE + 2, at - 1), 0, Math.max(0, n - PH_VISIBLE));
    scroll.photo = first;
    keyed(phRows, items, function (row, it, i) {
      var a = app(it.id), size = listLabel(it.id).size, lifted = hs.lifted && i === at, focus = focusOn && i === at, body = '';
      if (S.c.apps !== 'text') body += '<span class="ph-ico">' + appMark(a, 96, 72, 60) + '</span>';
      if (S.c.apps !== 'icons') body += '<span class="ph-name' + (size < 76 ? ' is-small' : '') + '">' + esc(nameOf(a)) + '</span>';
      setContent(row, [it.id, nameOf(a), size, S.c.bg, S.c.apps, homeFont()].join('|'), '<span class="ph-group">' + body + '</span>');
      row.className = 'ph-row' + (lifted ? ' is-focus is-lift' : focus ? ' is-focus' : i === at && hs.zone !== null ? ' is-held' : '');
      row.style.transform = 'translate3d(0,' + (i * PH_PITCH) + 'px,0)';
      row.setAttribute('role', 'button'); row.setAttribute('aria-label', nameOf(a));
      if (hs.preview) { row.removeAttribute('data-z'); row.removeAttribute('data-action'); } else attrs(row, 'app', i, 'home.app.' + it.id);
      if (focus) focusName = nameOf(a);
    });
    phRows.style.transform = 'translate3d(0,' + (-first * PH_PITCH) + 'px,0)';
    state = hs.zone === null || !n ? '' : hs.lifted ? 'on-focus is-lift' : S.c.focus !== 'glass' ? '' : focusOn ? 'on-focus' : 'on-sel';
    renderPhotoPlate(items[at] ? items[at].id : '', items[at] ? listPlateWidth(items[at].id) : 360, 100, PH_TOP + PH_PAD + 8 + (at - first) * PH_PITCH, state);
  }
  function renderPhotoPlate(id, width, height, y, state) {
    var key = id + '|' + width + '|' + height + '|' + y, plateEl, fieldEl;
    if (key !== photoPlateKey) {
      phPlates[photoPlateIndex].className = phPlates[photoPlateIndex].className.replace(' is-current', '') + ' is-outgoing';
      photoPlateIndex = 1 - photoPlateIndex;
      plateEl = phPlates[photoPlateIndex]; fieldEl = phFields[photoPlateIndex];
      plateEl.className = 'ph-plate is-preparing';
      plateEl.style.width = width + 'px'; plateEl.style.height = height + 'px';
      plateEl.style.transform = 'translate3d(0,' + y + 'px,0)';
      fieldTransform(fieldEl, PH_X, y, width, height);
      plateEl.offsetWidth; // Establish zero opacity before the incoming crossfade.
      photoPlateKey = key;
    }
    fieldTransform(phFields[photoPlateIndex], PH_X, y, width, height);
    phPlates[photoPlateIndex].className = 'ph-plate is-current' + (state ? ' ' + state : '');
  }
  // x and y are Home coordinates; the screen shift is added so the field stays registered to the stage.
  function fieldTransform(el, x, y, width, height) {
    var sx = x + shiftXY[0], sy = y + shiftXY[1];
    el._placement = { x: x, y: y, width: width, height: height };
    el.style.transformOrigin = (sx + width / 2) + 'px ' + (sy + height / 2) + 'px';
    el.style.transform = 'translate3d(' + (-sx) + 'px,' + (-sy) + 'px,0)' + (S.c.bg === 'photo' && S.c.material === 'tint' && !REDUCED_MOTION ? ' scale(1.04)' : '');
  }

  /* Sheets: a frame is built once per view; the fill functions update it in place, so focus
     and scrolling move by class and transform instead of rebuilding. */
  function renderSheet(b) {
    if (b.id !== 'apps' && b.id !== 'settings') return;
    if (sheetKey !== b.id) {
      sheetKey = b.id;
      sheetView.setAttribute('aria-label', b.id === 'apps' ? 'All apps' : 'Settings');
      if (b.id === 'apps') {
        sheetView.innerHTML = '<h1 class="aa-title">All apps</h1><div class="aa-sub"></div><div class="gridwin"><div class="grid"><div class="g-heads"></div></div></div><div class="aa-state"></div>'
          + '<div class="legend aa-legend"></div>';
        slots = { legend: sheetView.querySelector('.aa-legend'), sub: sheetView.querySelector('.aa-sub'), grid: sheetView.querySelector('.grid'), heads: sheetView.querySelector('.g-heads'), state: sheetView.querySelector('.aa-state') };
      } else {
        sheetView.innerHTML = '<div class="console"><div class="rail"><h1>Settings</h1>' + CATS.map(function (c, i) {
          return button('cat', 'cat', i, 'settings.group.' + c.id, c.name, icon(c.icon, 28) + '<span>' + c.name + '</span>', c.id);
        }).join('') + '<div class="rail-foot"></div></div><div class="detail"></div></div><div class="pmeta"></div><div class="legend set-legend"></div>';
        slots = { cats: sheetView.querySelectorAll('.cat'), foot: sheetView.querySelector('.rail-foot'), detail: sheetView.querySelector('.detail'), pmeta: sheetView.querySelector('.pmeta'), legend: sheetView.querySelector('.set-legend') };
      }
    }
    if (b.id === 'apps') fillApps(b); else fillSettings(b);
  }

  function plural(n, one) { return n + ' ' + one + (n === 1 ? '' : 's'); }
  function fillApps(t) {
    var L = gridLayout(), cells = L.cells, active = top() === t, c = cells[t.f.i], inputs = 0, state = '', s = t.scroll || 0;
    cells.forEach(function (cell) { if (cell.input) inputs++; });
    if (catalog.error) {
      state = '<h2>Couldn’t read the TV’s apps</h2><p>' + esc(catalog.error) + '</p>' + button('dbtn' + (active ? ' is-focus' : ''), 'retry', 0, 'apps.retry', 'Try again', 'Try again');
      if (active) focusName = 'Try again';
    } else if (!catalog.loaded) state = '<h2>Finding your apps</h2><p>Asking the TV for its apps and inputs.</p>';
    else if (!cells.length) state = '<h2>No apps found</h2><p>The TV did not list any apps.</p>';
    setHTML(slots.state, state); slots.state.hidden = !state;
    setHTML(slots.sub, state ? '' : '<span>' + plural(cells.length - inputs, 'app') + ' and ' + plural(inputs, 'input') + '</span><span class="aa-key"><span class="gt-pin">' + icon('check', 18) + '</span>On Home · ' + S.c.home.length + ' of ' + CAP + '</span>');
    setHTML(slots.legend, legend(state ? (catalog.error ? [['ok', 'Try again'], ['back', 'Home']] : [['back', 'Home']]) : [['ok', 'Open'], ['hold', 'Add to Home, rename'], ['back', 'Home']]));
    setHTML(slots.heads, L.heads.map(function (h) { return '<div class="eyebrow g-head" style="top:' + h.y + 'px">' + h.name + '</div>'; }).join(''));
    // Keep the focused row, and its section heading when it is the first row, inside the window.
    if (c) s = clamp(s, c.y + 208 - GRID_VIEW, c.y - (c.first ? GRID_HEAD : 18));
    t.scroll = clamp(s, 0, Math.max(0, L.height - GRID_GAP + 18 - GRID_VIEW));
    keyed(slots.grid, cells.map(function (cell) { return { key: cell.id, cell: cell }; }), function (el, it, i) {
      var a = app(it.cell.id), at = i === t.f.i, focus = at && active, name = nameOf(a);
      setContent(el, [a.id, name, a.name, onHome(a.id), S.c.bg].join('|'), appMark(a, 150, 76, 62) + '<span class="gt-name">' + esc(name) + '</span>'
        + (name !== a.name ? '<span class="gt-sub">' + esc(a.name) + '</span>' : '') + (onHome(a.id) ? '<span class="gt-pin">' + icon('check', 18) + '</span>' : ''));
      el.className = 'gt' + (focus ? ' is-focus' : at ? ' is-held' : '');
      el.style.transform = 'translate3d(' + it.cell.x + 'px,' + it.cell.y + 'px,0)' + (focus ? ' scale(1.055)' : '');
      el.setAttribute('role', 'button'); el.setAttribute('aria-label', name + (onHome(a.id) ? ', on Home' : ''));
      attrs(el, 'gt', i, 'apps.open.' + a.id);
      if (focus) focusName = name;
    });
    slots.grid.style.transform = 'translate3d(0,' + (-t.scroll) + 'px,0)';
  }

  var DIAGRAM = {
    dock: '<span class="dia"><i style="left:14px;top:13px;width:38px;height:9px"></i><i style="right:14px;top:13px;width:48px;height:9px;opacity:.5;border-radius:5px"></i><i class="box" style="left:36px;bottom:12px;width:134px;height:30px"></i>'
      + [0, 1, 2, 3, 4].map(function (i) { return '<i style="left:' + (46 + i * 24) + 'px;bottom:20px;width:14px;height:14px;opacity:' + (i ? .5 : 1) + '"></i>'; }).join('') + '</span>',
    list: '<span class="dia"><i style="right:14px;top:13px;width:38px;height:9px"></i>'
      + [92, 76, 104, 64].map(function (w, i) { return '<i style="left:14px;top:' + (16 + i * 23) + 'px;width:' + w + 'px;height:12px;opacity:' + (i ? .45 : 1) + '"></i>'; }).join('')
      + '<i style="right:14px;bottom:13px;width:48px;height:9px;opacity:.5;border-radius:5px"></i></span>'
  };
  function rowHtml(r, ri) {
    var body;
    if (r.kind === 'seg' || r.kind === 'tall') body = '<div class="seg' + (r.kind === 'tall' ? ' is-tall' : '') + '"><div class="seg-thumb"></div>' + r.values.map(function (v) {
      var name = valueName(r.axis, v);
      return button('opt', 'opt', ri, 'choice.' + r.axis + '.' + v, name, r.kind === 'tall' ? DIAGRAM[v] + '<span class="opt-cap">' + name + '</span>' : name, v);
    }).join('') + '</div>';
    else if (r.kind === 'cards') body = '<div class="cards">' + r.values.map(function (v) {
      var f = FONTS[v];
      return button('card', 'opt', ri, 'choice.' + r.axis + '.' + v, f.name, '<span class="card-face" style="font-family:\'' + f.family + '\',Manrope,sans-serif;font-weight:' + f.clock + '">Aa</span><span class="card-cap">' + f.name + '</span>', v);
    }).join('') + '</div>';
    else if (r.kind === 'cyc') body = button('cyc', 'cyc', ri, 'rotation.' + S.c.mode, r.label, icon('left', 26) + '<span class="cyc-v"></span>' + icon('right', 26));
    else if (r.kind === 'walls') body = '<div class="wallwin" style="height:' + (Math.min(WALL_ROWS, Math.ceil(WALLS.length / WALL_COLS)) * WALL_Y + 6) + 'px"><div class="walls">' + WALLS.map(function (w, i) {
      return '<div role="button" class="wt" data-z="wall" data-i="' + i + '" data-action="wallpaper.choose.' + w.id + '" aria-label="' + esc(w.name) + '"><img alt="" src="' + WP + w.id + '-thumb.jpg"><span class="wt-tick">' + icon('check', 18) + '</span></div>';
    }).join('') + '</div></div>';
    else body = button('tg', 'tg', ri, r.kind === 'toggle' ? 'toggle.' + r.axis : r.action, r.title, (r.lead ? '<span class="tg-lead">' + icon(r.lead, 28) + '</span>' : '')
      + '<div class="tg-text"><div class="tg-title">' + r.title + '</div><div class="tg-desc">' + r.desc + '</div></div>' + (r.kind === 'toggle' ? '<span class="sw"><i></i></span>' : icon('right', 26)));
    return '<div class="row" data-row="' + ri + '">' + (r.label ? '<div class="row-label"></div>' : '') + body + '</div>';
  }
  function detailHtml(cat, rows) {
    var html = rows.map(rowHtml).join('');
    if (cat === 'home') return '<div class="edwin"><div class="ed"></div></div>';
    if (cat === 'picture') html += '<div class="note">Press 0 on Home to start it at any time.</div>';
    if (cat === 'wall') html += '<div class="note wall-note">Choose Photo to pick a different picture, or to change it on a schedule.</div>';
    if (cat === 'tv') html += '<div class="about"><span class="about-logo">' + icon('frame', 30) + '</span><div><div class="about-name">CleanFrame' + (appVersion ? ' ' + esc(appVersion) : '') + '</div><div class="about-line">A calm home screen for LG webOS TVs.</div></div></div>';
    return html + (CATS[catIndex(cat)].help ? '<div class="help"></div>' : '');
  }
  function fillWalls(el, t, on) {
    each(el.querySelectorAll('.wt'), function (w, i) {
      var focus = on && i === t.i;
      w.className = 'wt' + (WALLS[i].id === S.c.wall ? ' is-used' : '') + (focus ? ' is-focus' : '');
      w.style.transform = 'translate3d(' + ((i % WALL_COLS) * WALL_X) + 'px,' + (Math.floor(i / WALL_COLS) * WALL_Y) + 'px,0)' + (focus ? ' scale(1.05)' : '');
      if (focus) focusName = WALLS[i].name;
    });
    el.querySelector('.walls').style.transform = 'translate3d(0,' + (-t.wtop * WALL_Y) + 'px,0)';
  }
  function fillRows(t, rows, active) {
    each(slots.detail.querySelectorAll('.row'), function (el) {
      var ri = +el.getAttribute('data-row'), r = rows[ri], on = active && t.f.zone === 'detail' && ri === t.f.row, value, idx, btn, icons, thumb, lab;
      if (!r) return;
      el.className = 'row' + (r.tight ? ' is-tight' : '') + (r.hidden ? ' is-hidden' : r.off ? ' is-off' : '') + (on ? ' is-active' : '');
      lab = el.querySelector('.row-label');
      if (lab) setHTML(lab, r.label);
      if (r.hidden) return;
      if (r.kind === 'walls') { fillWalls(el, t, on); return; }
      if (r.kind === 'toggle' || r.kind === 'action') {
        btn = el.querySelector('.tg'); btn.className = 'tg' + (on ? ' is-focus' : '');
        if (r.kind === 'toggle') { el.querySelector('.sw').className = 'sw' + (S.c[r.axis] === 'on' ? ' is-on' : ''); btn.setAttribute('aria-pressed', String(S.c[r.axis] === 'on')); }
        if (on) focusName = r.title + (r.kind === 'action' ? '' : S.c[r.axis] === 'on' ? ', on' : ', off');
        return;
      }
      value = shownValue(r.axis); idx = r.values.indexOf(value);
      if (on) focusName = r.label + ', ' + valueName(r.axis, value);
      if (r.kind === 'cyc') {
        btn = el.querySelector('.cyc'); btn.className = 'cyc' + (on ? ' is-focus' : ''); btn.setAttribute('data-action', 'rotation.' + value);
        el.querySelector('.cyc-v').textContent = valueName(r.axis, value);
        icons = btn.querySelectorAll('.ico');
        icons[0].setAttribute('class', 'ico' + (idx <= 0 ? ' is-end' : '')); icons[1].setAttribute('class', 'ico' + (idx >= r.values.length - 1 ? ' is-end' : ''));
        return;
      }
      each(el.querySelectorAll(r.kind === 'cards' ? '.card' : '.opt'), function (opt, j) {
        opt.className = (r.kind === 'cards' ? 'card' : 'opt') + (j === idx ? ' is-on' + (on ? ' is-focus' : '') : '');
      });
      thumb = el.querySelector('.seg-thumb');
      if (thumb) { thumb.style.width = 'calc((100% - 10px) / ' + r.values.length + ')'; thumb.style.transform = 'translateX(' + (Math.max(0, idx) * 100) + '%)'; thumb.style.opacity = idx < 0 ? '0' : ''; }
    });
  }
  function fillEditor(t, active) {
    var ed = slots.detail.querySelector('.ed'), items = editorItems(t), list = [{ key: '@on', head: 'On Home · ' + S.c.home.length + ' of ' + CAP, y: 0 }], y = ED_HEAD, more = false, at = 0;
    items.forEach(function (it, i) {
      if (it.kind !== 'home' && !more) { more = true; y += ED_GAP; list.push({ key: '@more', head: 'More apps', y: y }); y += ED_HEAD; }
      if (i === t.e.i) at = y;
      list.push({ key: it.id, it: it, i: i, y: y });
      y += it.kind === 'retry' ? 150 : ED_ROW;
    });
    if (!more) {
      y += ED_GAP; list.push({ key: '@more', head: 'More apps', y: y }); y += ED_HEAD;
      list.push({ key: '@none', note: !catalog.loaded ? 'Finding the apps on this TV…' : 'Every app on this TV is already on Home.', y: y }); y += 60;
    }
    t.etop = clamp(clamp(t.etop, at + ED_ROW + 8 - ED_VIEW, at - ED_HEAD), 0, Math.max(0, y - ED_VIEW));
    keyed(ed, list, function (el, row) {
      var it = row.it, a, name, at, lifted, pill;
      el.style.transform = 'translate3d(0,' + row.y + 'px,0)';
      if (!it) { el.className = row.head ? 'ed-head' : 'ed-empty'; setHTML(el, esc(row.head || row.note)); return; }
      at = active && t.f.zone === 'detail' && row.i === t.e.i;
      if (it.kind === 'retry') {
        el.className = 'ed-empty';
        setHTML(el, '<div>' + esc(catalog.error) + '</div>' + button('dbtn' + (at ? ' is-focus' : ''), 'ed', row.i, 'editor.retry', 'Try again', 'Try again'));
        if (at) focusName = 'Try again';
        return;
      }
      a = app(it.id); name = nameOf(a); lifted = !!t.lifted && t.lifted.id === it.id;
      setContent(el, [it.kind, it.id, name, row.i, S.c.bg].join('|'), it.kind === 'home'
        ? '<span class="hr-n">' + (row.i + 1) + '</span><span class="hr-ico">' + appMark(a, 50, 36, 30) + '</span><span class="hr-name">' + esc(name) + '</span>'
          + '<span role="button" class="hr-rm" data-z="edrm" data-i="' + row.i + '" data-action="editor.remove.' + it.id + '" aria-label="Remove ' + esc(name) + '">Remove</span>'
        : '<span class="hr-n"></span><span class="hr-ico">' + appMark(a, 50, 36, 30) + '</span><span class="hr-name">' + esc(name) + '</span><span class="hr-add">' + icon('plus', 18) + 'Add</span>');
      el.className = 'hr' + (lifted ? ' is-focus is-lift' : at && t.e.rm ? ' is-rm' : at ? ' is-focus' : '');
      el.setAttribute('role', 'button'); el.setAttribute('aria-label', name);
      attrs(el, 'ed', row.i, (it.kind === 'home' ? 'editor.move.' : 'editor.add.') + it.id);
      pill = el.querySelector('.hr-rm');
      if (pill) pill.className = 'hr-rm' + (at && t.e.rm && !lifted ? ' is-focus' : '');
      if (at) focusName = t.e.rm ? 'Remove ' + name : name;
    });
    ed.style.transform = 'translate3d(0,' + (-t.etop) + 'px,0)';
  }
  function settingsLegend(t) {
    var r, it;
    if (t.lifted) return legend([['ud', 'Move'], ['ok', 'Place'], ['back', 'Cancel']]);
    if (t.f.zone === 'rail') return legend([['ud', 'Choose'], ['ok', 'Open'], ['back', 'Home']]);
    if (t.f.cat === 'home') {
      it = editorItems(t)[t.e.i];
      if (it.kind !== 'home') return legend([['ok', it.kind === 'retry' ? 'Try again' : 'Add to Home'], ['back', 'Back']]);
      return legend(t.e.rm ? [['ok', 'Remove from Home'], ['back', 'Back']] : [['ok', 'Move'], ['right', 'Remove'], ['back', 'Back']]);
    }
    r = currentRow(t);
    if (r.kind === 'walls') return legend([['ok', 'Use this photo'], ['back', 'Back']]);
    if (r.kind === 'toggle') return legend([['ok', S.c[r.axis] === 'on' ? 'Turn off' : 'Turn on'], ['back', 'Back']]);
    if (r.kind === 'action') return legend([['ok', r.action === 'picture.start' ? 'Start' : 'Open'], ['back', 'Back']]);
    return legend([['lr', 'Change'], ['back', 'Back']]);
  }
  // Under the preview: what it shows, and whether it is the saved look, a photo being tried, or a failure.
  function previewMeta(t) {
    var w = wall(S.wallShown || S.c.wall) || WALLS[0], photo = S.c.bg === 'photo', r = currentRow(t), err = S.lookError, name = 'Your Home', line = 'Every change shows here straight away.', chip;
    if (t.f.cat === 'wall') { name = photo ? w.name : VALUE_NAMES[S.c.bg] + ' background'; line = photo ? 'Photo ' + (wallIndex(w.id) + 1) + ' of ' + WALLS.length : 'A plain backdrop. Picture mode still shows your photo.'; }
    else if (t.f.cat === 'picture') { name = 'Picture mode'; line = 'Shows ' + w.name + ' with a small clock.'; }
    else if (t.f.cat === 'home') { name = 'Home apps'; line = S.c.home.length > 1 ? 'Number keys 1 to ' + S.c.home.length + ' open these from Home.' : 'Number key 1 opens it from Home.'; }
    if (t.failedId || S.wallError || err) chip = button('pchip is-error', 'retry', 0, 'settings.retry', 'Try again', icon('alert', 20) + (t.retryBundle || err && err.type === 'save' ? 'Couldn’t save. OK to try again' : err && err.type === 'font' ? 'Typeface unavailable' : 'Couldn’t load the photo'));
    else if (S.pending) chip = '<div class="pchip">Loading…</div>';
    else if (r && r.kind === 'walls' && S.wallShown !== S.c.wall) chip = '<div class="pchip">Preview. OK to use</div>';
    else chip = '<div class="pchip is-live">' + icon('check', 20) + 'Saved</div>';
    return '<div class="pmeta-text"><div class="pmeta-name">' + esc(name) + '</div><div class="pmeta-line">' + esc(line) + '</div></div>' + chip;
  }
  function fillSettings(t) {
    var active = top() === t, cat = CATS[catIndex(t.f.cat)], rows = settingsRows(t.f.cat), r = currentRow(t), sig, help;
    each(slots.cats, function (el, i) {
      var on = CATS[i].id === t.f.cat, focus = on && active && t.f.zone === 'rail';
      el.className = 'cat' + (focus ? ' is-focus' : on ? ' is-open' : '');
      if (focus) focusName = CATS[i].name;
    });
    setHTML(slots.foot, 'CleanFrame' + (appVersion ? ' ' + esc(appVersion) : ''));
    sig = t.f.cat + '|' + rows.map(function (row) { return row.id + ':' + (row.values || []).join(','); }).join('|') + '|' + appVersion;
    if (slots.detail._sig !== sig) { slots.detail._sig = sig; slots.detail.innerHTML = detailHtml(t.f.cat, rows); }
    if (t.f.cat === 'home') fillEditor(t, active); else fillRows(t, rows, active);
    help = slots.detail.querySelector('.help');
    if (help) setHTML(help, esc(r && r.help || cat.help));
    setHTML(slots.pmeta, previewMeta(t));
    setHTML(slots.legend, settingsLegend(t));
  }

  /* Overlays: one layer per open overlay, in stack order. A layer's frame is built once; focus
     moves by class. The catch layer behind each panel takes a pointer click as Back. */
  function inputRowHtml(id, i) {
    var a = entry(id), name, sub;
    if (!a) return button('irow', 'input', i, 'inputs.retry', 'Try again', '<span class="irow-ico">' + icon('alert', 34) + '</span><span class="irow-name">Couldn’t read the inputs</span><span class="irow-sub">Try again</span>');
    name = nameOf(a); sub = name !== a.name ? a.name : onHome(id) ? 'On Home' : '';
    return button('irow', 'input', i, 'inputs.open.' + id, name, '<span class="irow-ico">' + appMark(a, 60, 44, 38) + '</span><span class="irow-name">' + esc(name) + '</span>' + (sub ? '<span class="irow-sub">' + esc(sub) + '</span>' : ''));
  }
  function focusRows(el, selector, cls, index, active) {
    each(el.querySelectorAll(selector), function (row, i) {
      row.className = cls + (i !== index ? '' : active ? ' is-focus' : ' is-held');
      if (i === index && active) focusName = row.getAttribute('aria-label');
    });
  }
  var OVERLAY = {
    inputs: function (el, t, active) {
      var items = inputItems(), wait = catalog.loading && !catalog.loaded;
      setContent(el, ['inputs', wait, catalog.error, S.c.bg].concat(items.map(function (id) { var a = entry(id); return id + (a ? nameOf(a) + onHome(id) : ''); })).join('|'),
        '<div class="ov-catch" data-z="dismiss"></div><div class="pop"><div class="eyebrow">Inputs</div><div class="irows' + (items.length > IN_VISIBLE ? ' is-scroll' : '') + '" style="height:' + (Math.min(items.length, IN_VISIBLE) * IN_ROW) + 'px">'
        + '<div class="irows-in">' + items.map(inputRowHtml).join('') + '</div></div>' + (wait ? '<div class="irow is-note">Finding inputs…</div>' : '')
        + '<div class="legend">' + legend([['ok', 'Switch'], ['hold', 'Rename or add to Home']]) + '</div></div>');
      focusRows(el, '.irows-in .irow', 'irow', t.f.i, active);
      el.querySelector('.irows-in').style.transform = 'translate3d(0,' + (-t.top * IN_ROW) + 'px,0)';
    },
    menu: function (el, t, active) {
      var a = app(t.target), name = nameOf(a), sub = name !== a.name ? a.name : onHome(t.target) ? 'On Home' : isInput(a) ? 'Input' : 'Not on Home';
      setContent(el, ['menu', t.target, name, sub, t.x, t.y].concat(t.items.map(function (m) { return m.id; })).join('|'),
        '<div class="ov-catch is-dim" data-z="dismiss"></div><div class="menu" style="left:' + t.x + 'px;top:' + t.y + 'px"><div class="menu-head"><span class="menu-ico">' + appMark(a, 52, 40, 34) + '</span>'
        + '<div class="menu-text"><div class="menu-name">' + esc(name) + '</div><div class="menu-sub">' + esc(sub) + '</div></div></div><div class="menu-div"></div>'
        + t.items.map(function (m, i) { return button('mi', 'mi', i, 'menu.' + m.id, m.name, icon(m.icon, 28) + '<span>' + m.name + '</span>'); }).join('') + '</div>');
      focusRows(el, '.mi', 'mi', t.f.i, active);
    },
    rename: function (el, t, active) {
      var a = app(t.target), current = S.c.inputNames[a.appId] || '';
      setContent(el, ['rename', t.target, current].join('|'),
        '<div class="ov-catch is-dim" data-z="dismiss"></div><div class="dlg"><div class="dlg-head"><span class="dlg-ico">' + appMark(a, 60, 44, 38) + '</span><div><h2>Rename ' + esc(a.name) + '</h2><p>Pick the name Home, Inputs and All apps show for it.</p></div></div>'
        + '<div class="chips">' + NAME_CHOICES.map(function (name, j) {
          return button('chip', 'chip', j, 'rename.choose.' + j, name || a.name, '<span class="chip-name">' + esc(name || a.name) + '</span>' + (name ? '' : '<span class="chip-tag">TV name</span>') + (name === current ? icon('check', 24) : ''));
        }).join('') + '</div><div class="legend">' + legend([['ok', 'Use this name'], ['back', 'Cancel']]) + '</div></div>');
      focusRows(el, '.chip', 'chip', t.f.j, active);
    },
    message: function (el, t, active) {
      var list = messageButtons(t);
      setContent(el, ['message', t.title, t.line, t.note].concat(list.map(function (b) { return b.id; })).join('|'),
        '<div class="ov-catch is-dim" data-z="dismiss"></div><div class="dlg is-msg"><div class="dlg-head"><span class="dlg-ico is-warn">' + icon('alert', 40) + '</span><div><h2>' + esc(t.title) + '</h2><p>' + esc(t.line) + '</p>'
        + (t.note ? '<p class="dlg-note">' + esc(t.note) + '</p>' : '') + '</div></div><div class="dlg-btns">' + list.map(function (b, i) { return button('dbtn', 'act', i, 'message.' + b.id, b.name, b.name); }).join('') + '</div></div>');
      focusRows(el, '.dbtn', 'dbtn', t.f.i, active);
    }
  };
  function renderOverlays() {
    var layers = [];
    S.stack.forEach(function (e) { if (V[e.id].overlay) layers.push({ key: 'ov' + e.k, e: e }); });
    keyed(overlaysEl, layers, function (el, it) {
      el.className = 'ov ov-' + it.e.id + (it.e.id === 'rename' || it.e.id === 'message' ? ' is-center' : '');
      el.setAttribute('role', 'dialog');
      OVERLAY[it.e.id](el, it.e, it.e === top());
    });
  }
  function renderLaunch() {
    var s = S.launching;
    if (s) setContent(launchEl, s.id + '|' + s.text, '<div class="launch-ico">' + appMark(entry(s.id), 220, 150, 124) + '</div><div class="launch-text">' + esc(s.text) + '</div><div class="launch-bar"><i></i></div>');
    launchEl.className = 'launch' + (s ? ' is-on' : '');
  }
  function renderToast() {
    var s = S.toast;
    if (s) setHTML(toastEl, '<div class="toast-in">' + icon(s.warn ? 'alert' : 'check', 26) + '<span>' + esc(s.text) + '</span></div>');
    toastEl.className = 'toast' + (s && s.on ? ' is-on' : '') + (s && s.warn ? ' is-warn' : '');
  }

  /* ---------- Atomic appearance bundles ---------- */
  var wallToken = 0, committedBundle = null, reflowToken = 0, fontSwitchToken = 0;
  function registeredMaterial(id) { return S.c.bg === 'photo' && S.c.material === 'soft' && !!wall(id); }
  function matSrc(id, material) { return 'assets/materials/' + id + (material === 'soft' ? '-study-soft.jpg' : material === 'tint' ? '-field-clear.jpg' : '-field-frost.jpg'); }
  function fieldSrc(id, material) { return 'assets/materials/' + id + (material === 'soft' ? '-field-blur.jpg' : material === 'tint' ? '-field-clear.jpg' : '-field-frost.jpg'); }
  function makeImg(cls, src) { var im = document.createElement('img'); im.className = cls; im.alt = ''; im._src = src; im.src = src; return im; }
  function whenReady(im, done) {
    var fin = false, timer = setTimeout(function () { finish(false); }, 8000);
    function finish(ok) { if (fin) return; fin = true; clearTimeout(timer); im.onload = im.onerror = null; done(ok); }
    function ready() { if (im.decode) im.decode().then(function () { finish(true); }, function () { finish(false); }); else finish(true); }
    if (im.complete) { if (im.naturalWidth) ready(); else finish(false); }
    else { im.onload = ready; im.onerror = function () { finish(false); }; }
  }
  function swapImg(k, im) {
    var old = IMG[k]; if (old === im) return;
    im.style.cssText = old.style.cssText; if (old.id) im.id = old.id; old.parentNode.replaceChild(im, old); IMG[k] = im;
    if (k === 'photo' && base().id === 'picture' && old.getAttribute('src')) fadePhoto(old, im);
  }
  // Picture mode crossfades: the outgoing photo, already decoded, fades out over the new one, then leaves.
  function fadePhoto(old, im) {
    old.removeAttribute('id'); old.className = 'photo photo-out';
    im.parentNode.insertBefore(old, im.nextSibling);
    old.offsetWidth;
    old.className = 'photo photo-out is-fading';
    setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, REDUCED_MOTION ? 0 : 1300);
  }
  function bundleKey(look) { return look.wall + '|' + look.material; }
  function loadBundle(look, token, done) {
    var imgs = { photo: makeImg('photo', WP + look.wall + '.jpg'), bg: makeImg('sheet-bg', WP + look.wall + '-panel.jpg') }, keys, left, allOk = true;
    imgs.mat = makeImg('mat-img', matSrc(look.wall, look.material));
    imgs.field = makeImg('ph-field-img', fieldSrc(look.wall, look.material));
    imgs.fieldAlt = makeImg('ph-field-img', fieldSrc(look.wall, look.material));
    imgs.utility = makeImg('ph-field-img', fieldSrc(look.wall, look.material));
    // The focus and control images share a source. Frost and Clear also share it with the Dock.
    keys = ['photo', 'bg', 'mat'];
    if (imgs.field._src !== imgs.mat._src) keys.push('field');
    left = keys.length;
    keys.forEach(function (k) { whenReady(imgs[k], function (ok) {
      allOk = allOk && ok;
      if (--left || token !== wallToken) return;
      done(allOk ? { key: bundleKey(look), imgs: imgs } : null);
    }); });
  }
  // Keep the visible Home layers ready while webOS runs another app.
  function releaseArtwork() {
    if (base().id !== 'home' || S.pending || S.previewBundle || !committedBundle) return;
    IMG.bg.removeAttribute('src');
    if (IMG.mat._src === IMG.field._src) return;
    if (S.c.layout === 'list') IMG.mat.removeAttribute('src');
    else { IMG.field.removeAttribute('src'); IMG.fieldAlt.removeAttribute('src'); }
  }
  function restoreArtwork() {
    Object.keys(IMG).forEach(function (k) {
      var im = IMG[k];
      if (im._src && !im.hasAttribute('src')) im.src = im._src;
    });
  }
  function installBundle(bundle, look, previewOnly) {
    if (bundle) {
      Object.keys(bundle.imgs).forEach(function (k) { if (!previewOnly || k !== 'bg') swapImg(k, bundle.imgs[k]); });
      S.bundleKey = bundle.key;
    }
    S.shown = { bg: look.bg, wall: look.wall, material: look.material, font: look.font };
    phFields.concat([utField]).forEach(function (el) { var p = el._placement; if (p) fieldTransform(el, p.x, p.y, p.width, p.height); });
    S.wallShown = look.wall; S.wallPending = null; S.wallError = null;
  }
  function cleanPatch(patch) {
    var out = {}, k;
    if (!patch || typeof patch !== 'object') throw new Error('look needs an appearance patch');
    for (k in patch) if (patch.hasOwnProperty(k)) {
      if (k === 'wall') { if (!wall(patch[k])) throw new Error('Unknown wallpaper: ' + patch[k]); }
      else if (k === 'font') { if (!FONTS[patch[k]] || patch[k] !== 'manrope' && PRIVATE_FONTS.indexOf(patch[k]) < 0) throw new Error('Unavailable font: ' + patch[k]); }
      else if (!LOOK_VALUES[k] || LOOK_VALUES[k].indexOf(patch[k]) < 0) throw new Error('Invalid appearance value: ' + k);
      out[k] = patch[k];
    }
    return out;
  }
  function cancelLook() { wallToken++; S.pending = null; S.wallPending = null; S.lookError = null; }
  function setLook(patch, options) {
    var opts = options || {}, changes = cleanPatch(patch), target = lookOf(S.c), k, token, needs, needsFont, changed, loadedBundle = null, imageDone, fontDone, failed = false;
    for (k in changes) if (changes.hasOwnProperty(k)) target[k] = changes[k];
    changed = Object.keys(target).some(function (key) { return target[key] !== S.c[key]; });
    cancelLook(); S.err = null; token = wallToken;
    function finish(bundle) {
      var c = next(S.c.home.slice(), S.c.recent.slice()), fontChanged = target.font !== S.c.font, reflow = target.apps !== S.c.apps || target.controls !== S.c.controls || fontChanged, frame, fontFrame;
      Object.keys(target).forEach(function (key) { c[key] = target[key]; });
      S.pending = null; S.wallPending = null;
      if (!opts.transient && changed && !write(c, 'Appearance')) { S.lookError = { type: 'save', patch: changes, row: opts.row || 'bg', transient: false }; render(); syncRotation(); return; }
      if (opts.transient) S.c = c;
      if (reflow) { S.reflow = true; frame = ++reflowToken; }
      if (fontChanged) { S.fontSwitch = true; fontFrame = ++fontSwitchToken; }
      installBundle(bundle, target);
      if (bundle) committedBundle = bundle;
      S.lookError = null; S.previewBundle = null;
      render(); syncRotation();
      if (reflow) window.requestAnimationFrame(function () { window.requestAnimationFrame(function () {
        if (frame !== reflowToken) return;
        S.reflow = false; stage.className = stage.className.replace(/\s+is-reflow/g, '');
      }); });
      if (fontChanged) setTimeout(function () {
        if (fontFrame !== fontSwitchToken) return;
        S.fontSwitch = false; stage.className = stage.className.replace(/\s+is-font-switch/g, '');
      }, REDUCED_MOTION ? 130 : 170);
    }
    function fail(type, reason) {
      if (token !== wallToken || failed) return;
      failed = true; S.pending = null; S.wallPending = null;
      if (type === 'load') S.wallError = target.wall;
      S.lookError = { type: type, reason: reason || null, patch: changes, row: opts.row || (type === 'font' ? 'font' : 'bg'), transient: !!opts.transient, wall: target.wall, font: target.font };
      if (type === 'font') log((opts.startup ? 'font fallback: ' : 'Font kept: ') + (opts.startup ? target.font : FONTS[S.c.font].name) + (opts.startup ? '' : ' (' + reason + ')'));
      if (type === 'font' && opts.startup && target.font !== 'manrope') { setLook({ font: 'manrope' }, { transient: true }); return; }
      render(); syncRotation();
    }
    function complete() {
      if (!imageDone || !fontDone || failed || token !== wallToken) return;
      window.requestAnimationFrame(function () { if (!failed && token === wallToken) finish(loadedBundle); });
    }
    // Picture mode shows the photo on any background, so it loads the same bundle.
    needs = (target.bg === 'photo' || !!inStack('picture')) && S.bundleKey !== bundleKey(target) && (!S.shown || S.shown.bg !== 'photo' || target.wall !== S.c.wall || materialApplies(target));
    needsFont = !fontMetrics[target.font]; imageDone = !needs; fontDone = !needsFont;
    if (!needs && !needsFont) { finish(null); return; }
    S.pending = { patch: changes, target: target, row: opts.row || (needsFont ? 'font' : 'bg'), transient: !!opts.transient, preview: false };
    if (needs) {
      S.wallPending = target.wall;
      loadBundle(target, token, function (bundle) {
        if (!bundle) { fail('load'); return; }
        loadedBundle = bundle; imageDone = true; complete();
      });
    }
    if (needsFont) ensureFont(target.font, function (ok, reason) {
      if (!ok) { fail('font', reason); return; }
      fontDone = true; complete();
    });
    render();
  }
  function showWall(id, done) {
    var target = lookOf(S.c), token;
    target.bg = 'photo'; target.wall = id;
    cancelLook(); token = wallToken; S.wallError = null;
    S.pending = { patch: { wall: id }, target: target, row: 'bg', preview: true, transient: false }; S.wallPending = id;
    loadBundle(target, token, function (bundle) {
      S.pending = null; S.wallPending = null;
      if (!bundle) { S.wallError = id; done(false); return; }
      S.previewBundle = bundle; installBundle(bundle, target, true); done(true);
    });
    render();
  }
  function restoreLook() {
    cancelLook(); S.previewBundle = null;
    if (S.c.bg === 'photo' && committedBundle && committedBundle.key === bundleKey(S.c)) installBundle(committedBundle, S.c);
    else if (S.c.bg !== 'photo' || S.bundleKey === bundleKey(S.c)) installBundle(null, S.c);
    else setLook({}, { transient: true });
  }

  /* ---------- Lifecycle and remote input ---------- */
  var clockTimer = 0, rotationTimer = 0, activeSince = 0, activeMs = 0, rotationKey = '';
  // Timed rotation counts visible Photo Home time and Picture mode time, on any background.
  function rotationActive() { return !document.hidden && (top().id === 'home' && S.c.bg === 'photo' || top().id === 'picture') && !S.pending && mode().min > 0; }
  function pauseRotation() {
    if (activeSince) { activeMs += Date.now() - activeSince; activeSince = 0; }
    clearTimeout(rotationTimer); rotationTimer = 0;
  }
  function resetRotation() { pauseRotation(); activeMs = 0; rotationKey = ''; }
  // Rotation, idle and screen-shift timers all follow view and visibility changes, so they sync together.
  function syncRotation() {
    var key = S.c.wall + '|' + S.c.mode;
    pauseRotation(); syncIdle(); syncShift();
    if (key !== rotationKey) { activeMs = 0; rotationKey = key; }
    if (!rotationActive()) return;
    activeSince = Date.now();
    rotationTimer = setTimeout(function () {
      pauseRotation(); activeMs = 0;
      if (rotationActive()) setLook({ wall: WALLS[(wallIndex(S.c.wall) + 1) % WALLS.length].id }, { row: 'bg' });
    }, Math.max(10, mode().min * QA.minuteMs - activeMs));
  }
  /* Idle: Picture mode starts after the chosen time without remote or pointer input, counted only
     while Home is open and CleanFrame is visible. Each return to Home starts a new count. */
  var idleTimer = 0, idleAt = 0, idleArmed = false, shiftTimer = 0;
  function syncIdle() {
    var min = S.c.idle === 'off' ? 0 : Number(S.c.idle);
    clearTimeout(idleTimer); idleTimer = 0;
    if (document.hidden || base().id !== 'home' || !min) { idleArmed = false; return; }
    if (!idleArmed) { idleArmed = true; idleAt = Date.now(); }
    idleTimer = setTimeout(function () {
      idleTimer = 0;
      if (!document.hidden && base().id === 'home' && !busy) { startPicture(); norm(); render(); syncRotation(); }
    }, Math.max(10, idleAt + min * QA.minuteMs - Date.now()));
  }
  function touched() { idleAt = Date.now(); if (idleArmed) syncIdle(); }
  // Screen shift changes at fixed 30-minute boundaries of the TV's clock.
  function syncShift() {
    var period = SHIFT_MIN * QA.minuteMs;
    clearTimeout(shiftTimer); shiftTimer = 0;
    if (document.hidden || S.c.shift !== 'on') return;
    shiftTimer = setTimeout(function () { shiftTimer = 0; render(); syncShift(); }, period - Date.now() % period + 30);
  }
  function updateClock() {
    clearTimeout(clockTimer);
    if (document.hidden) return;
    if (base().id !== 'apps') renderCaption();
    clockTimer = setTimeout(updateClock, 60000 - (Date.now() % 60000) + 30);
  }
  function focusStage() { try { stage.focus({ preventScroll: true }); } catch (e) { stage.focus(); } }
  function after() { norm(); render(); syncRotation(); }
  function goScene(name) {
    var s = inStack('settings');
    if (s) cancelWallpaperTimer(s);
    endLaunch();
    S.stack = [S.stack[0]]; S.stack[0].f.zone = 'apps'; S.stack[0].lifted = null; clearSession(); restoreLook();
    if (name === 'apps') openApps();
    else if (name === 'inputs') openInputs();
    else if (name === 'picture') startPicture();
    else if (name === 'settings') openSettings();
    else if (name === 'appearance') openSettings('wall');
    else if (name === 'editor') openSettings('home');
    after();
  }
  function fit() {
    var scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = 'scale(' + scale + ')';
    stage.style.left = ((window.innerWidth - 1920 * scale) / 2) + 'px';
    stage.style.top = ((window.innerHeight - 1080 * scale) / 2) + 'px';
  }
  function renderedAction(el) {
    return el.getClientRects().length > 0 && window.getComputedStyle(el).visibility !== 'hidden';
  }
  // The layer that takes keys: the top overlay, the open sheet, or Home.
  function activeRoot() { var b = base(); return top() !== b ? overlaysEl.lastChild : b.id === 'apps' || b.id === 'settings' ? sheetEl : homeEl; }
  function focusedEl() {
    var els = activeRoot().querySelectorAll('.is-focus[data-action]'), i;
    for (i = 0; i < els.length; i++) if (renderedAction(els[i])) return els[i];
    return null;
  }
  function focusedAction() { var el = focusedEl(); return el ? el.getAttribute('data-action') : null; }
  // The focused element's box in stage coordinates, whatever the window's scale.
  function focusRect() {
    var el = focusedEl(), r, s, k;
    if (!el) return { x: 760, y: 440, w: 400, h: 200 };
    r = el.getBoundingClientRect(); s = stage.getBoundingClientRect(); k = 1920 / s.width;
    return { x: (r.left - s.left) * k, y: (r.top - s.top) * k, w: r.width * k, h: r.height * k };
  }
  function activate(action) {
    var els = activeRoot().querySelectorAll('[data-action]'), i;
    for (i = 0; i < els.length; i++) if (renderedAction(els[i]) && els[i].getAttribute('data-action') === action) { pointAt(els[i]); return true; }
    return false;
  }
  function pointAt(el) {
    var t = top(), v = V[t.id];
    norm();
    if (v.point) v.point(t, el.getAttribute('data-z'), +el.getAttribute('data-i'), el.getAttribute('data-id'));
    norm();
    render();
    syncRotation();
  }

  function pointTarget(el) {
    while (el && el !== stage && !(el.getAttribute && el.getAttribute('data-z'))) el = el.parentNode;
    return el && el !== stage ? el : null;
  }
  stage.addEventListener('click', function (ev) {
    var el = pointTarget(ev.target);
    focusStage(); touched();
    if (holdFired) { holdFired = false; return; }
    if (S.launching) { press('back'); return; }
    if (base().id === 'picture') { press('wake'); return; }
    if (el) pointAt(el);
  });
  /* Magic Remote: the pointer moves focus without OK. Movement, not mouseover, drives it, so a
     list that scrolls under a resting or hidden pointer (webOS hides it when an arrow key is
     used) cannot take focus from the remote's keys. */
  var pointerX = -1, pointerY = -1, wheelAt = 0;
  stage.addEventListener('mousemove', function (ev) {
    var el, t = top(), v = V[t.id];
    if (ev.screenX === pointerX && ev.screenY === pointerY) return;
    pointerX = ev.screenX; pointerY = ev.screenY; touched();
    // A moved pointer leaves Picture mode, after a short grace for the click that started it.
    if (t.id === 'picture') { if (Date.now() - pictureAt > PICTURE_GRACE) press('wake'); return; }
    el = pointTarget(ev.target);
    if (!el || !v.hover || S.launching) return;
    norm();
    if (v.hover(t, el.getAttribute('data-z'), +el.getAttribute('data-i'), el.getAttribute('data-id'))) { norm(); render(); }
  });
  // The wheel steps through the focused list, at most one item per WHEEL_MS.
  stage.addEventListener('wheel', function (ev) {
    var t = top(), across = t.id === 'home' && S.c.layout === 'dock', now = Date.now();
    ev.preventDefault(); touched();
    if (t.id === 'picture') { wheelAt = now + 3 * WHEEL_MS; press('wake'); return; }
    if (!ev.deltaY || now - wheelAt < WHEEL_MS) return;
    wheelAt = now; clearHold();
    press(ev.deltaY < 0 ? across ? 'left' : 'up' : across ? 'right' : 'down');
  });
  /* Hold OK opens the menu for an app or an input, so on those views OK acts on release. A
     pointer gets the same menu from a long press or the secondary button. */
  var heldKeys = {}, woken = {}, okTimer = 0, okCode = 0, pressTimer = 0, holdFired = false;
  function holdable() {
    var t = top();
    return !S.launching && (t.id === 'home' && t.f.zone === 'apps' && !t.lifted || t.id === 'inputs' || t.id === 'apps');
  }
  function clearHold() { clearTimeout(okTimer); okTimer = 0; clearTimeout(pressTimer); pressTimer = 0; }
  function pointHold(target) {
    var el = pointTarget(target), t = top(), z = el && el.getAttribute('data-z');
    if (!holdable() || z !== 'app' && z !== 'input' && z !== 'gt') return false;
    norm();
    if (V[t.id].hover(t, z, +el.getAttribute('data-i'), el.getAttribute('data-id'))) { norm(); render(); }
    press('hold');
    return true;
  }
  stage.addEventListener('mousedown', function (ev) {
    var target = ev.target;
    clearTimeout(pressTimer); holdFired = false;
    if (ev.button) return;
    pressTimer = setTimeout(function () { pressTimer = 0; holdFired = pointHold(target); }, QA.holdMs);
  });
  stage.addEventListener('mouseup', function () { clearTimeout(pressTimer); pressTimer = 0; });
  stage.addEventListener('contextmenu', function (ev) { ev.preventDefault(); clearTimeout(pressTimer); pressTimer = 0; touched(); pointHold(ev.target); });
  document.addEventListener('keydown', function (ev) {
    var code = ev.keyCode, k = KEYS[code];
    if (code === 9) { ev.preventDefault(); return; }
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    touched();
    // In Picture mode Left and Right change the photo and any other key returns to Home. That key,
    // and its repeats until release, do nothing else. A key still held from starting Picture mode
    // (0 or OK) is not a new press.
    if (woken[code] || base().id === 'picture' && !heldKeys[code] && k !== 'left' && k !== 'right') {
      if (k) ev.preventDefault();
      if (!woken[code]) { woken[code] = true; press('wake'); }
      return;
    }
    if (!k) return;
    ev.preventDefault();
    if (k === 'ok' || k === 'back' || SHORTCUT.test(k)) { if (ev.repeat || heldKeys[code]) return; heldKeys[code] = true; }
    if (k === 'ok' && holdable()) {
      okCode = code;
      okTimer = setTimeout(function () { okTimer = 0; press('hold'); }, QA.holdMs);
      return;
    }
    clearHold();
    press(k);
  });
  document.addEventListener('keyup', function (ev) {
    if (okTimer && ev.keyCode === okCode) { clearTimeout(okTimer); okTimer = 0; press('ok'); }
    delete heldKeys[ev.keyCode]; delete woken[ev.keyCode];
  });
  window.addEventListener('blur', function () { heldKeys = {}; woken = {}; clearHold(); });
  window.addEventListener('focus', function () { release(); focusStage(); after(); updateClock(); });
  /* webOS keeps CleanFrame running behind a launched app. When it is shown again after being
     hidden, "Each time Home opens" advances once; window focus alone does not count. */
  var wasHidden = false;
  function reopened() {
    if (!wasHidden || document.hidden) return;
    wasHidden = false;
    if (S.c.mode === 'open' && S.c.bg === 'photo' && !S.pending && base().id !== 'settings') setLook({ wall: WALLS[(wallIndex(S.c.wall) + 1) % WALLS.length].id }, { row: 'bg' });
  }
  document.addEventListener('visibilitychange', function () {
    heldKeys = {}; woken = {}; clearHold();
    // Picture mode and the launch screen end when CleanFrame is hidden, so a return shows Home.
    if (document.hidden) {
      wasHidden = true;
      if (top().id === 'picture') pop();
      endLaunch();
      pauseRotation(); syncIdle(); syncShift(); clearTimeout(clockTimer);
      render();
      releaseArtwork();
    } else {
      restoreArtwork(); release(); reopened(); after(); updateClock(); focusStage();
    }
  });
  document.addEventListener('webOSRelaunch', function () {
    clearHold(); release();
    if (top().id !== 'home' || top().lifted) goScene('home');
    else after();
    reopened();
  });
  window.addEventListener('resize', fit);

  /* Readable browser checks use the real state and actions, without fake outcomes. */
  var NAV = { left: 'left', right: 'right', up: 'up', down: 'down', ok: 'ok', enter: 'ok', hold: 'hold', back: 'back', escape: 'back', pageup: 'pageup', pagedown: 'pagedown', red: 'red', green: 'green', yellow: 'yellow', blue: 'blue' };
  for (digit = 0; digit <= 9; digit++) NAV[digit] = String(digit);
  QA.state = function () {
    var out = serialise(S.c), t = top(), b = base(), s = inStack('settings'), lift = S.stack[0].lifted || s && s.lifted, row = s ? currentRow(s) : null;
    function ids(list) { return list.map(function (it) { return it.id; }); }
    out.committed = S.c; out.shown = S.shown; out.pending = S.pending; out.view = t.id; out.base = b.id; out.selected = S.sel;
    out.focusAction = focusedAction(); out.writes = S.writes; out.failedWrites = S.failed; out.error = S.err;
    out.catalog = { loading: catalog.loading, loaded: catalog.loaded, error: catalog.error, ids: ALPHA.slice() };
    out.fonts = { available: LOOK_VALUES.font.slice(), loaded: Object.keys(fontMetrics).filter(function (id) { return !fontMetrics[id].fallback; }), baselineFallback: !!(fontMetrics.manrope && fontMetrics.manrope.fallback), error: S.lookError && S.lookError.type === 'font' ? S.lookError : null };
    out.rotation = { activeMs: activeMs + (activeSince ? Date.now() - activeSince : 0), active: !!activeSince };
    out.draft = lift ? { id: lift.id, order: lift.order.slice() } : null;
    out.settings = s ? { zone: s.f.zone, category: s.f.cat, row: row ? row.id : null, editor: s.f.cat === 'home' ? { index: s.e.i, item: (editorItems(s)[s.e.i] || {}).id || null, remove: s.e.rm, top: s.etop } : null } : null;
    out.settingsGroup = s ? s.f.cat : null;
    out.lookError = S.lookError ? { type: S.lookError.type, row: S.lookError.row } : null;
    out.wallpaperPicker = s && s.f.cat === 'wall' ? { candidate: WALLS[s.i].id, applied: S.c.wall, shown: S.wallShown, pending: s.previewDue || S.wallPending,
      queuedApplying: !!s.applyPending, applyPending: s.applyPending, failed: s.failedId, top: s.wtop, visible: WALL_ROWS * WALL_COLS, backdrop: IMG.bg.src } : null;
    out.grid = b.id === 'apps' ? { ids: ids(gridLayout().cells), index: b.f.i, scroll: b.scroll } : null;
    out.inputs = t.id === 'inputs' ? { items: inputItems(), index: t.f.i, top: t.top } : null;
    out.menu = t.id === 'menu' ? { target: t.target, context: t.ctx, items: ids(t.items), index: t.f.i, x: t.x, y: t.y } : null;
    out.rename = t.id === 'rename' ? { input: t.target, choice: NAME_CHOICES[t.f.j] } : null;
    out.message = t.id === 'message' ? { title: t.title, line: t.line, note: t.note, buttons: ids(messageButtons(t)), index: t.f.i } : null;
    out.toast = S.toast && S.toast.on ? { text: S.toast.text, warn: S.toast.warn } : null;
    out.launching = S.launching ? S.launching.text : null;
    out.storageOk = storageOk;
    out.picture = b.id === 'picture'; out.idleTimer = { armed: idleArmed, running: !!idleTimer };
    out.screenShift = { on: shiftOn, x: shiftXY[0], y: shiftXY[1], transform: homeEl.style.transform };
    return JSON.parse(JSON.stringify(out));
  };
  QA.where = function () {
    var action = focusedAction(), active = stage.querySelectorAll('.is-focus[data-action]'), count = 0, name = '', s = inStack('settings');
    each(active, function (el) { if (renderedAction(el)) { count++; if (el.getAttribute('data-action') === action) name = el.getAttribute('aria-label') || el.textContent.replace(/\s+/g, ' ').trim(); } });
    return { view: top().id, base: base().id, settingsGroup: s ? s.f.cat : null, focus: name, focusAction: action, focusCount: count, wallpaper: S.wallShown, zone: top().f.zone || null };
  };
  QA.ready = function () { return fontsReady && !S.pending && !!S.shown && S.shown.bg === S.c.bg && S.shown.wall === S.c.wall && S.shown.font === S.c.font; };
  QA.nav = function () { var keys = arguments.length === 1 && Array.isArray(arguments[0]) ? arguments[0] : Array.prototype.slice.call(arguments); keys.forEach(function (key) { if (!NAV[key]) throw new Error('Unknown key'); press(NAV[key]); }); return QA.state(); };
  QA.look = function (patch) { setLook(patch, {}); return QA.state(); };
  QA.scene = function (name) { if (['home', 'apps', 'inputs', 'settings', 'picture', 'appearance', 'editor'].indexOf(name) < 0) throw new Error('Unknown view'); goScene(name); return QA.state(); };
  QA.activate = function (action) { return activate(action) ? QA.state() : null; };
  QA.actions = function () { return Array.prototype.filter.call(activeRoot().querySelectorAll('[data-action]'), renderedAction).map(function (el) { return el.getAttribute('data-action'); }); };

  /* ---------- Start ---------- */
  // The version shown in Settings comes from the package's own manifest.
  function loadVersion() {
    var x = new XMLHttpRequest();
    x.onload = function () {
      var v = '';
      try { v = String(JSON.parse(x.responseText).version || ''); } catch (e) { v = ''; }
      if (/^[0-9][0-9A-Za-z.-]{0,20}$/.test(v)) { appVersion = v; render(); }
    };
    try { x.open('GET', 'appinfo.json'); x.send(); } catch (e) { appVersion = ''; }
  }
  initialise();
  setLook({}, { transient: true, startup: true });
  norm(); render(); fit(); focusStage(); updateClock(); syncRotation(); loadVersion();
})();
