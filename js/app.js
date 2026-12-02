/* App shell: storage, settings, router, shared UI helpers, Home / Games / Settings pages. */
var Store = (function () {
  'use strict';
  var PREFIX = 'ps:';
  function get(key, def) {
    try { var v = localStorage.getItem(PREFIX + key); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
  }
  function set(key, val, noSync) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); } catch (e) { console.warn('storage full', e); }
    if (!noSync) push(key, val);
  }
  function del(key) { localStorage.removeItem(PREFIX + key); push(key, null); }
  var timers = {};
  function push(key, val) {
    if (window.PS_STATIC) return;
    clearTimeout(timers[key]);
    timers[key] = setTimeout(function () {
      fetch('/api/kv/' + encodeURIComponent(key), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value: val }) }).catch(function () {});
    }, 400);
  }
  // Restore from the server copy when the browser copy is missing or older.
  function pull(keys) {
    if (window.PS_STATIC) return Promise.resolve();
    return Promise.all(keys.map(function (key) {
      return fetch('/api/kv/' + encodeURIComponent(key)).then(function (r) { return r.json(); }).then(function (j) {
        var remote = j && j.value, local = get(key, null);
        if (remote && (!local || (remote._t || 0) > (local._t || 0))) set(key, remote, true);
      }).catch(function () {});
    }));
  }
  return { get: get, set: set, del: del, pull: pull };
})();

var Settings = (function () {
  'use strict';
  var DEFAULTS = { theme: 'green', pieces: 'modern', sound: true, volume: 0.7, showDests: true, coords: true,
    highlight: true, animation: 180, autoQueen: false, reviewTime: 800 };
  var s = migrate(Object.assign({}, DEFAULTS, Store.get('settings', {})));
  // one-time switch to the new "Modern" piece set
  function migrate(o) {
    if (!o.piecesV2) { o.pieces = 'modern'; o.piecesV2 = true; o._t = Date.now(); Store.set('settings', o); }
    return o;
  }
  function get(k) { return s[k]; }
  function set(k, v) { s[k] = v; s._t = Date.now(); Store.set('settings', s); apply(); }
  function apply() {
    PSPieces.apply(s.pieces);
    PSSound.setEnabled(s.sound);
    PSSound.setVolume(s.volume);
  }
  function reload() { s = migrate(Object.assign({}, DEFAULTS, Store.get('settings', {}))); apply(); }
  return { get: get, set: set, apply: apply, reload: reload, DEFAULTS: DEFAULTS };
})();

var UI = (function () {
  'use strict';
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var ICONS = {
    home: '<svg viewBox="0 0 40 40"><path d="M20 6 5 18.5h4.5V33h8.5v-9h4v9h8.5V18.5H35z" fill="#d9d4cc"/><path d="M20 6 5 18.5h4.5L20 9.8l10.5 8.7H35z" fill="#8bbd5f"/></svg>',
    logo: '<svg viewBox="0 0 40 40"><path d="M20 3.5a6.2 6.2 0 0 0-3.7 11.2C13.4 16.3 11.7 19 11.7 22.2c0 2 .8 3.8 2.1 5-2.7 1.5-5.3 4.8-5.3 9.6h23c0-4.8-2.6-8.1-5.3-9.6 1.3-1.2 2.1-3 2.1-5 0-3.2-1.7-5.9-4.6-7.5A6.2 6.2 0 0 0 20 3.5z" fill="#8bbd5f"/><path d="M22.6 13.2l-5.4 9.4h4.2l-2.3 8.6 6.6-10.8h-4.3l2.6-7.2z" fill="#ffd54a"/></svg>',
    play: '<svg viewBox="0 0 45 45"><path fill="#f0a64a" stroke="#7a4a12" stroke-width="1.5" stroke-linejoin="round" d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path fill="#f0a64a" stroke="#7a4a12" stroke-width="1.5" stroke-linejoin="round" d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/></svg>',
    puzzles: '<svg viewBox="0 0 24 24"><path fill="#5fa7e8" d="M10 3a2.5 2.5 0 0 1 2.45 3H16a1 1 0 0 1 1 1v3.55A2.5 2.5 0 1 1 17 15.45V19a1 1 0 0 1-1 1h-3.55a2.5 2.5 0 1 0-4.9 0H4a1 1 0 0 1-1-1v-3.55a2.5 2.5 0 1 0 0-4.9V7a1 1 0 0 1 1-1h3.55A2.5 2.5 0 0 1 10 3z"/></svg>',
    review: '<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5" fill="none" stroke="#8bbd5f" stroke-width="2.4"/><path d="M15 15l5.5 5.5" stroke="#8bbd5f" stroke-width="2.8" stroke-linecap="round"/><path d="M7 12l2-2.5 1.8 1.5L13 8" stroke="#ffd54a" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    learn: '<svg viewBox="0 0 24 24"><path d="M12 4 L23 9 L12 14 L1 9Z" fill="#4aa3ff"/><path d="M5.5 11.5 v4.5 c0 2 3 3.5 6.5 3.5 s6.5 -1.5 6.5 -3.5 V11.5 L12 14.5Z" fill="#2b7bd4"/><path d="M21 10 v6" stroke="#ffd54a" stroke-width="1.6"/><circle cx="21" cy="17" r="1.4" fill="#ffd54a"/></svg>',
    games: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2.5" fill="#b99be8"/><path d="M8 9h8M8 12.5h8M8 16h5" stroke="#2a2440" stroke-width="1.8" stroke-linecap="round"/></svg>',
    settings: '<svg viewBox="0 0 24 24"><path fill="#a8a49c" d="M13.5 2.5l.5 2.3a7.6 7.6 0 0 1 1.9.8l2-1.3 2.1 2.1-1.3 2a7.6 7.6 0 0 1 .8 1.9l2.3.5v3l-2.3.5a7.6 7.6 0 0 1-.8 1.9l1.3 2-2.1 2.1-2-1.3a7.6 7.6 0 0 1-1.9.8l-.5 2.3h-3l-.5-2.3a7.6 7.6 0 0 1-1.9-.8l-2 1.3-2.1-2.1 1.3-2a7.6 7.6 0 0 1-.8-1.9l-2.3-.5v-3l2.3-.5a7.6 7.6 0 0 1 .8-1.9l-1.3-2 2.1-2.1 2 1.3a7.6 7.6 0 0 1 1.9-.8l.5-2.3zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>',
    flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v14M7 18l-3-3M7 18l3-3M17 20V6M17 6l-3 3M17 6l3 3"/></svg>',
    first: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 5v14M18 6l-7 6 7 6"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    last: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 5v14M6 6l7 6-7 6"/></svg>',
    hint: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5a7 7 0 0 0-4 12.7V18h8v-2.8a7 7 0 0 0-4-12.7zM9 19.5h6V21a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z"/></svg>',
    undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
    flag: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 2.5h2v19H5zM8 3.5h10l-2.5 4 2.5 4H8z"/></svg>',
    retry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4.5h4.5"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    cross: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.8V17h3v3H8v-3h3v-2.2A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3zm10 4v3a2 2 0 0 0 1-1.7V7zM6 7v1.3A2 2 0 0 0 7 10V7z"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 6.9H21l-5.3 4.1 2 7L12 15.8 6.3 20l2-7L3 8.9h6.6z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    white: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#f2f0eb" stroke="#999" stroke-width="1"/></svg>',
    black: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#151413" stroke="#777" stroke-width="1"/></svg>',
    random: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 1 0 18z" fill="#151413"/><path d="M12 3a9 9 0 0 0 0 18z" fill="#f2f0eb"/><circle cx="12" cy="12" r="9" fill="none" stroke="#999" stroke-width="1"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>'
  };
  function icon(name) { return ICONS[name] || ''; }

  var CLS = {
    brilliant: { color: '#1fb8a6', label: 'Brilliant', g: 'txt', t: '!!' },
    great: { color: '#5a8fcd', label: 'Great', g: 'txt', t: '!' },
    best: { color: '#78b042', label: 'Best', g: 'star' },
    excellent: { color: '#92bd4f', label: 'Excellent', g: 'thumb' },
    good: { color: '#94b48a', label: 'Good', g: 'check' },
    book: { color: '#a98a6a', label: 'Book', g: 'book' },
    inaccuracy: { color: '#e9b93c', label: 'Inaccuracy', g: 'txt', t: '?!' },
    mistake: { color: '#f08b3a', label: 'Mistake', g: 'txt', t: '?' },
    miss: { color: '#ee6a5e', label: 'Miss', g: 'x' },
    blunder: { color: '#d9362c', label: 'Blunder', g: 'txt', t: '??' },
    forced: { color: '#8d8a85', label: 'Forced', g: 'arrow' }
  };
  var CLS_ORDER = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];
  function classIcon(kind) {
    var c = CLS[kind];
    if (!c) return '';
    var g = '';
    switch (c.g) {
      case 'txt': g = '<text x="12" y="16.6" text-anchor="middle" font-size="' + (c.t.length > 1 ? 11.5 : 14) + '" font-weight="900" fill="#fff" font-family="Arial, Helvetica, sans-serif" letter-spacing="-0.5">' + c.t + '</text>'; break;
      case 'star': g = '<polygon points="12,5.2 13.9,9.6 18.6,9.9 15,13 16.1,17.6 12,15.1 7.9,17.6 9,13 5.4,9.9 10.1,9.6" fill="#fff"/>'; break;
      case 'thumb': g = '<path d="M6.8 11h2.6v6.6H6.8zM10.4 17.6V11l2.9-4.4c.4-.6 1.3-.4 1.5.2.2.5.1 1.1-.1 1.6l-.8 2.1h3.1c.9 0 1.5.8 1.3 1.6l-1.1 4.3c-.2.7-.8 1.2-1.5 1.2z" fill="#fff"/>'; break;
      case 'check': g = '<path d="M7 12.5l3.2 3.2L17 9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; break;
      case 'book': g = '<path d="M5.8 7.4c2.1-.9 4.2-.8 6.2.7 2-1.5 4.1-1.6 6.2-.7v9.2c-2.1-.9-4.2-.8-6.2.7-2-1.5-4.1-1.6-6.2-.7z" fill="#fff"/><path d="M12 8.1v9.2" stroke="' + c.color + '" stroke-width="1.1"/>'; break;
      case 'x': g = '<path d="M8.3 8.3l7.4 7.4M15.7 8.3l-7.4 7.4" stroke="#fff" stroke-width="2.7" stroke-linecap="round"/>'; break;
      case 'arrow': g = '<path d="M7 12h9M12.5 8.3L16.2 12l-3.7 3.7" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; break;
    }
    return '<svg viewBox="0 0 24 24" class="cls-ico"><circle cx="12" cy="12" r="11" fill="' + c.color + '" stroke="rgba(255,255,255,.85)" stroke-width="1.1"/>' + g + '</svg>';
  }
  function okBadge() { return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#78b042" stroke="#fff" stroke-width="1.1"/><path d="M7 12.5l3.2 3.2L17 9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  function badBadge() { return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#d9362c" stroke="#fff" stroke-width="1.1"/><path d="M8.3 8.3l7.4 7.4M15.7 8.3l-7.4 7.4" stroke="#fff" stroke-width="2.7" stroke-linecap="round"/></svg>'; }

  function toast(msg, ms) {
    var t = el('<div class="toast">' + esc(msg) + '</div>');
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, ms || 2200);
  }

  // Simple modal: returns {close}. opts: {html, cls, onClose}
  function modal(opts) {
    var back = el('<div class="modal-back"></div>');
    var box = el('<div class="modal"></div>');
    box.innerHTML = opts.html;
    back.appendChild(box);
    document.body.appendChild(back);
    function close() { if (back.parentNode) back.parentNode.removeChild(back); if (opts.onClose) opts.onClose(); }
    back.addEventListener('pointerdown', function (e) { if (e.target === back && opts.dismissable !== false) close(); });
    box.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', close); });
    return { el: box, close: close };
  }

  function confirmBox(title, text, okLabel) {
    return new Promise(function (resolve) {
      var m = modal({ html: '<div class="modal-top"><h2 style="font-size:22px">' + esc(title) + '</h2><p>' + esc(text) + '</p></div><div class="modal-body"><div class="modal-row"><button class="btn" data-no>Cancel</button><button class="btn btn-primary" data-yes>' + esc(okLabel || 'OK') + '</button></div></div>',
        onClose: function () { resolve(false); } });
      m.el.querySelector('[data-no]').onclick = function () { m.close(); };
      m.el.querySelector('[data-yes]').onclick = function () { resolve(true); m.close(); };
    });
  }

  // ---- captured pieces & material
  var START_COUNT = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  function captured(game) {
    var count = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
    game.pieces().forEach(function (p) { if (p.type !== 'k') count[p.color][p.type]++; });
    var mat = game.pos.material();
    var res = { w: [], b: [], adv: mat.w - mat.b };  // res.w = black pieces captured by white
    ['p', 'n', 'b', 'r', 'q'].forEach(function (t) {
      for (var i = count.b[t]; i < START_COUNT[t]; i++) res.w.push('b' + t.toUpperCase());
      for (var j = count.w[t]; j < START_COUNT[t]; j++) res.b.push('w' + t.toUpperCase());
    });
    return res;
  }

  // Player bar: {el, set(opts)}
  function playerBar(container) {
    container.classList.add('player');
    container.innerHTML = '<div class="av"></div><div style="min-width:0"><div class="pname"><span class="nm"></span><span class="prating"></span><span class="flag"></span><span class="thinking"><i></i><i></i><i></i></span></div><div class="caps"></div></div><div class="clock" style="display:none"></div>';
    var q = function (s) { return container.querySelector(s); };
    return {
      el: container,
      set: function (o) {
        if (o.avatar !== undefined) q('.av').innerHTML = o.avatar;
        if (o.name !== undefined) q('.nm').textContent = o.name;
        if (o.rating !== undefined) q('.prating').textContent = o.rating ? '(' + o.rating + ')' : '';
        if (o.flag !== undefined) q('.flag').textContent = o.flag || '';
        if (o.thinking !== undefined) q('.thinking').classList.toggle('on', !!o.thinking);
        if (o.caps !== undefined) {
          var html = '', prev = null;
          o.caps.forEach(function (c) { html += '<div class="cp pcimg ' + c + (prev && prev !== c.charAt(1) ? ' gap' : '') + '"></div>'; prev = c.charAt(1); });
          if (o.adv > 0) html += '<span class="adv">+' + o.adv + '</span>';
          q('.caps').innerHTML = html;
        }
        if (o.clock !== undefined) {
          var c = q('.clock');
          if (o.clock === null) c.style.display = 'none';
          else { c.style.display = ''; c.textContent = fmtClock(o.clock); c.classList.toggle('run', !!o.running); c.classList.toggle('low', o.clock < 20000); }
        }
      }
    };
  }
  function fmtClock(ms) {
    ms = Math.max(0, ms);
    var s = Math.ceil(ms / 1000);
    if (ms < 10000) return (Math.floor(ms / 1000)) + '.' + Math.floor((ms % 1000) / 100);
    var m = Math.floor(s / 60);
    s = s % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  // Move list. opts: {cur: ply index of current move (-1 = start), classes: [kind per ply], onClick(ply), startFen}
  function renderMoves(container, history, opts) {
    opts = opts || {};
    var fenParts = (opts.startFen || PSChess.START_FEN).split(' ');
    var moveNo = parseInt(fenParts[5], 10) || 1;
    var blackFirst = fenParts[1] === 'b';
    var html = '<div class="moves">';
    var i = 0;
    if (blackFirst && history.length) {
      html += '<div class="row"><span class="no">' + moveNo + '.</span><span></span>' + mvHtml(0) + '</div>';
      i = 1; moveNo++;
    }
    for (; i < history.length; i += 2) {
      html += '<div class="row"><span class="no">' + moveNo + '.</span>' + mvHtml(i) + (i + 1 < history.length ? mvHtml(i + 1) : '<span></span>') + '</div>';
      moveNo++;
    }
    html += '</div>';
    function mvHtml(k) {
      var c = opts.classes && opts.classes[k];
      return '<span class="mv' + (opts.cur === k ? ' cur' : '') + '" data-ply="' + k + '">' + (c ? '<span class="ci">' + classIcon(c) + '</span>' : '') + figurine(history[k].san) + '</span>';
    }
    container.innerHTML = html;
    container.querySelectorAll('.mv').forEach(function (m) {
      m.addEventListener('click', function () { if (opts.onClick) opts.onClick(+m.dataset.ply); });
    });
    var cur = container.querySelector('.mv.cur');
    if (cur && opts.scroll !== false) {
      var top = cur.offsetTop - container.clientHeight / 2;
      container.scrollTop = Math.max(0, top);
    } else if (opts.scroll !== false && opts.cur === history.length - 1) container.scrollTop = container.scrollHeight;
  }
  function figurine(san) { return esc(san); }

  // Eval bar
  function evalBar(container) {
    container.classList.add('evalbar');
    container.innerHTML = '<div class="white" style="height:50%"></div><div class="lbl top"></div><div class="lbl bot"></div>';
    var white = container.querySelector('.white'), top = container.querySelector('.top'), bot = container.querySelector('.bot');
    return {
      set: function (cpWhite, orientation) {
        container.classList.toggle('flipped', orientation === 'b');
        if (cpWhite === null || cpWhite === undefined) { white.style.height = '50%'; top.textContent = ''; bot.textContent = ''; return; }
        var pct = PSEngine.isMate(cpWhite) ? (cpWhite > 0 ? 100 : 0) : 50 + 50 * PSEngine.winChance(cpWhite * 0.9);
        pct = Math.max(3, Math.min(97, pct));
        if (PSEngine.isMate(cpWhite)) pct = cpWhite > 0 ? 100 : 0;
        white.style.height = pct + '%';
        var txt = PSEngine.formatScore(cpWhite).replace('+', '').replace('-M', 'M');
        if (PSEngine.isMate(cpWhite) && PSEngine.mateIn(cpWhite) === 0) txt = cpWhite > 0 ? '1-0' : '0-1';
        if (cpWhite >= 0) { bot.textContent = txt; top.textContent = ''; } else { top.textContent = txt.replace('-', ''); bot.textContent = ''; }
      }
    };
  }

  function timeAgo(t) {
    var d = (Date.now() - t) / 1000;
    if (d < 60) return 'just now';
    if (d < 3600) return Math.floor(d / 60) + ' min ago';
    if (d < 86400) return Math.floor(d / 3600) + ' h ago';
    return new Date(t).toLocaleDateString();
  }

  return { el: el, esc: esc, icon: icon, classIcon: classIcon, CLS: CLS, CLS_ORDER: CLS_ORDER, okBadge: okBadge, badBadge: badBadge,
    toast: toast, modal: modal, confirmBox: confirmBox, captured: captured, playerBar: playerBar, renderMoves: renderMoves,
    evalBar: evalBar, timeAgo: timeAgo, fmtClock: fmtClock };
})();

// Saved games archive.
var Games = (function () {
  'use strict';
  function all() { var g = Store.get('games', null); return g && g.list ? g.list : []; }
  function save(list) { Store.set('games', { _t: Date.now(), list: list }); }
  function add(meta) {
    var list = all();
    list.unshift(meta);
    if (list.length > 300) list = list.slice(0, 300);
    save(list);
    return meta;
  }
  function get(id) { var l = all(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function update(id, patch) { var l = all(); l.forEach(function (g) { if (g.id === id) Object.assign(g, patch); }); save(l); }
  function remove(id) { save(all().filter(function (g) { return g.id !== id; })); Store.del('review-' + id); }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  return { all: all, add: add, get: get, update: update, remove: remove, newId: newId };
})();

// Your rating in games against bots (Glicko, like the big chess sites).
var Rating = (function () {
  'use strict';
  var Q = Math.log(10) / 400, BOT_RD = 60, MIN_RD = 60, MAX_RD = 350, START = 800, START_RD = 230;
  function g(rd) { return 1 / Math.sqrt(1 + 3 * Q * Q * rd * rd / (Math.PI * Math.PI)); }
  function get() {
    var r = Store.get('rating', null) || {};
    if (r.r === undefined) { r.r = START; r.rd = START_RD; r.games = 0; r.w = 0; r.l = 0; r.d = 0; r.peak = START; r.history = []; r.last = 0; }
    return r;
  }
  // rating deviation grows slowly while you don't play: a settled rating (RD 60) turns
  // provisional again after about 6 months away, like on the big sites
  function aged(r) {
    if (!r.last) return r.rd;
    var days = (Date.now() - r.last) / 864e5;
    return Math.min(MAX_RD, Math.sqrt(r.rd * r.rd + 47 * days));
  }
  function expected(r, oppR) { return 1 / (1 + Math.pow(10, -g(BOT_RD) * (r - oppR) / 400)); }
  // score: 1 win, 0.5 draw, 0 loss. Returns {before, after, delta, provisional}
  function update(oppR, score, info) {
    var cur = get();
    var rd = aged(cur);
    var E = expected(cur.r, oppR), gg = g(BOT_RD);
    var d2 = 1 / (Q * Q * gg * gg * E * (1 - E));
    var denom = 1 / (rd * rd) + 1 / d2;
    var newR = Math.max(100, cur.r + Q / denom * gg * (score - E));
    var newRd = Math.max(MIN_RD, Math.sqrt(1 / denom));
    var before = Math.round(cur.r), after = Math.round(newR);
    cur.r = newR; cur.rd = newRd; cur.games++; cur.last = Date.now();
    if (score === 1) cur.w++; else if (score === 0) cur.l++; else cur.d++;
    cur.peak = Math.max(cur.peak || START, after);
    cur.history = (cur.history || []).concat([{ t: Date.now(), r: after, delta: after - before, opp: info && info.opponent, oppR: oppR, s: score }]).slice(-300);
    cur._t = Date.now();
    Store.set('rating', cur);
    return { before: before, after: after, delta: after - before, provisional: newRd > 110 };
  }
  function value() { return Math.round(get().r); }
  function provisional() { var c = get(); return aged(c) > 110; }
  function display() { return value() + (provisional() ? '?' : ''); }
  function reset() { Store.set('rating', { _t: Date.now(), r: START, rd: START_RD, games: 0, w: 0, l: 0, d: 0, peak: START, history: [], last: 0 }); }
  // small SVG chart of the rating history
  function sparkline(w, h) {
    var hist = get().history || [];
    var pts = [START].concat(hist.map(function (x) { return x.r; }));
    if (pts.length < 2) return '';
    var lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts), span = Math.max(20, hi - lo);
    var path = pts.map(function (v, i) { return (i ? 'L' : 'M') + (i / (pts.length - 1) * w).toFixed(1) + ' ' + (h - 4 - (v - lo) / span * (h - 8)).toFixed(1); }).join(' ');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '" preserveAspectRatio="none"><path d="' + path + '" fill="none" stroke="#8bbd5f" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
  }
  return { get: get, update: update, value: value, display: display, provisional: provisional, reset: reset, expected: expected, sparkline: sparkline };
})();

var App = (function () {
  'use strict';
  var pages = {}, current = null, main = null;

  function register(name, page) { pages[name] = page; }

  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    var name = parts[0] || 'home';
    var page = pages[name] || pages.home;
    if (current && current.leave) { try { current.leave(); } catch (e) { console.error(e); } }
    main.innerHTML = '';
    main.scrollTop = 0;
    current = page;
    document.querySelectorAll('.nav a').forEach(function (a) { a.classList.toggle('active', a.dataset.nav === name); });
    page.enter(main, parts.slice(1));
  }

  function boardWrap(extraClass) {
    var w = UI.el('<div class="board-wrap theme-' + Settings.get('theme') + (extraClass ? ' ' + extraClass : '') + '"></div>');
    return w;
  }
  function newBoard(wrap, opts) {
    return new PSBoard.Board(wrap, Object.assign({
      showDests: Settings.get('showDests'), coordinates: Settings.get('coords'), animation: Settings.get('animation'),
      autoQueen: Settings.get('autoQueen'), highlightLast: Settings.get('highlight')
    }, opts || {}));
  }

  function checkEngine() {
    PSEngine.status().then(function (s) {
      var dot = document.getElementById('engineDot'), txt = document.getElementById('engineTxt');
      dot.className = 'engine-dot ' + (s.warming ? '' : s.ok ? 'on' : 'off');
      txt.textContent = s.warming ? 'Engine starting...' : s.ok ? (s.engine || 'Engine') + ' on' : 'Engine offline';
      if (s.warming) setTimeout(checkEngine, 2000);
    });
  }

  function start() {
    main = document.getElementById('main');
    document.querySelector('.logo').insertAdjacentHTML('afterbegin', UI.icon('logo'));
    document.querySelectorAll('.nav a').forEach(function (a) { a.insertAdjacentHTML('afterbegin', UI.icon(a.dataset.nav)); });
    Settings.apply();
    document.addEventListener('pointerdown', function () { PSSound.unlock(); }, { once: true });
    window.addEventListener('hashchange', route);
    checkEngine();
    setInterval(checkEngine, 15000);
    Store.pull(['settings', 'games', 'puzzles', 'learn', 'rating']).then(function () { Settings.reload(); route(); });
  }

  return { register: register, start: start, boardWrap: boardWrap, newBoard: newBoard, route: route, go: function (h) { location.hash = h; } };
})();

// ------------------------------------------------------------------ Home
App.register('home', {
  enter: function (main) {
    var pz = Store.get('puzzles', {}) || {};
    var games = Games.all();
    var last = games[0];
    var wins = games.filter(function (g) { return g.userResult === 'W'; }).length;
    var page = UI.el('<div class="page"></div>');
    page.innerHTML =
      '<div class="hero"><div class="hero-board"></div><div>' +
      '<h1>Play chess.<br>Get better.</h1><p>Bots from 250 to full-strength Stockfish, a puzzle path that gets harder every level, lessons from beginner to advanced, and a free game review with every move classified.</p>' +
      '<div class="stack">' +
      '<a class="btn btn-primary btn-big" href="#/play">' + UI.icon('play') + 'Play vs Bots</a>' +
      '<a class="btn btn-big" href="#/puzzles">' + UI.icon('puzzles') + 'Solve Puzzles</a>' +
      '<a class="btn btn-big" href="#/learn">' + UI.icon('learn') + 'Learn Chess</a>' +
      '<a class="btn btn-big" href="#/review">' + UI.icon('review') + 'Game Review</a>' +
      '</div></div></div>' +
      '<div class="cards">' +
      (function () {
        var rt = Rating.get();
        return '<div class="card"><h3>Your rating</h3><div class="big">' + Rating.display() + '</div><div class="muted">' + rt.games + ' rated game' + (rt.games === 1 ? '' : 's') + ' · ' + rt.w + 'W ' + rt.l + 'L ' + rt.d + 'D · peak ' + Math.round(rt.peak || 800) + '</div>' +
          '<div style="margin-top:8px">' + (Rating.sparkline(240, 46) || '<span class="faint">Play a rated game against a bot to start your rating.</span>') + '</div></div>';
      })() +
      '<div class="card"><h3>Puzzle ladder</h3><div class="big">Level ' + ((pz.current || 0) + 1) + '</div><div class="muted">Puzzle rating ' + (pz.rating || 800) + ' · ' + Object.keys(pz.levels || {}).length + ' solved</div></div>' +
      '<div class="card"><h3>Games played</h3><div class="big">' + games.length + '</div><div class="muted">' + wins + ' wins</div></div>' +
      '<div class="card"><h3>Last game</h3>' + (last ? '<div style="display:flex;align-items:center;margin:6px 0"><span class="mini-av">' + PSBots.avatar(PSBots.byId(last.botId) || PSBots.YOU_LOOK, 28) + '</span><b>' + UI.esc(last.opponent) + '</b>&nbsp;<span class="res ' + (last.userResult || 'D') + '">' + (last.userColor ? last.userResult : UI.esc(last.result)) + '</span></div><a class="btn btn-sm" href="#/review/' + last.id + '">Review this game</a>' : '<div class="muted">No games yet. Challenge a bot!</div>') + '</div>' +
      '</div>';
    main.appendChild(page);
    var wrap = App.boardWrap();
    page.querySelector('.hero-board').appendChild(wrap);
    var board = App.newBoard(wrap, { coordinates: true, allowDrawing: true });
    var demo = new PSChess.Game('r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7');
    board.setPosition(demo.pieces(), { animate: false });
    board.setArrows([{ from: 'c3', to: 'd5', color: 'best' }]);
    this.board = board;
  },
  leave: function () { if (this.board) this.board.destroy(); }
});

// ------------------------------------------------------------------ Games archive
App.register('games', {
  enter: function (main) {
    var page = UI.el('<div class="page"><h1>Games</h1></div>');
    main.appendChild(page);
    var games = Games.all();
    var list = UI.el('<div class="list"></div>');
    if (!games.length) list.innerHTML = '<div class="empty">No games yet. <a href="#/play">Play a bot</a> or import a PGN below.</div>';
    else {
      var rows = games.map(function (g) {
        var bot = PSBots.byId(g.botId);
        return '<tr><td><span class="mini-av">' + PSBots.avatar(bot || PSBots.YOU_LOOK, 28) + '</span><b>' + UI.esc(g.opponent) + '</b> <span class="faint">' + (g.opponentRating || '') + '</span></td>' +
          '<td>' + (g.userColor === 'w' ? 'White' : g.userColor === 'b' ? 'Black' : '-') + '</td>' +
          '<td><span class="res ' + (g.userResult || 'D') + '">' + UI.esc(g.result) + '</span> <span class="faint">' + UI.esc(g.reason || '') + '</span></td>' +
          '<td>' + Math.ceil((g.plies || 0) / 2) + '</td>' +
          '<td>' + (g.rated ? g.ratingAfter + ' <span style="font-weight:800;color:' + (g.ratingDelta > 0 ? '#8bd65e' : g.ratingDelta < 0 ? '#f08b80' : 'var(--muted)') + '">' + (g.ratingDelta > 0 ? '+' : '') + g.ratingDelta + '</span>' : '<span class="faint">' + (g.botId ? 'unrated' : '-') + '</span>') + '</td>' +
          '<td>' + (g.accuracy ? '<b>' + g.accuracy + '</b>' : '<span class="faint">-</span>') + '</td>' +
          '<td class="faint">' + UI.timeAgo(g.date) + '</td>' +
          '<td style="white-space:nowrap"><a class="btn btn-sm btn-primary" href="#/review/' + g.id + '">Review</a> <button class="btn btn-sm btn-ghost" data-dl="' + g.id + '" title="Download PGN">' + UI.icon('download').replace('<svg', '<svg width="16" height="16"') + '</button> <button class="btn btn-sm btn-ghost" data-del="' + g.id + '" title="Delete">' + UI.icon('trash').replace('<svg', '<svg width="16" height="16"') + '</button></td></tr>';
      }).join('');
      list.innerHTML = '<table><thead><tr><th>Opponent</th><th>Color</th><th>Result</th><th>Moves</th><th>Rating</th><th>Accuracy</th><th>Date</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>';
    }
    page.appendChild(list);
    list.querySelectorAll('[data-dl]').forEach(function (b) {
      b.onclick = function () {
        var g = Games.get(b.dataset.dl);
        var blob = new Blob([g.pgn], { type: 'application/x-chess-pgn' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'pawnstorm-' + g.id + '.pgn';
        a.click();
      };
    });
    list.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () {
        UI.confirmBox('Delete game?', 'The game and its review will be removed from this archive.', 'Delete').then(function (ok) { if (ok) { Games.remove(b.dataset.del); App.route(); } });
      };
    });
    var imp = UI.el('<div class="card" style="margin-top:18px"><h3>Import a game for review</h3><p class="muted" style="margin:0 0 8px">Paste a PGN (from any site or app). It will be saved here and reviewed for free.</p><textarea class="pgn" placeholder="[Event &quot;...&quot;]\n\n1. e4 e5 2. Nf3 ..."></textarea><div style="margin-top:10px;display:flex;gap:8px"><button class="btn btn-primary">Import and review</button></div></div>');
    page.appendChild(imp);
    imp.querySelector('button').onclick = function () {
      var txt = imp.querySelector('textarea').value;
      var id = importPgn(txt);
      if (id) App.go('#/review/' + id);
    };
  }
});

function importPgn(txt) {
  try {
    var g = PSChess.parsePgn(txt);
    if (!g.ply()) { UI.toast('No moves found in that PGN'); return null; }
    var oc = g.outcome();
    var h = g.headers;
    var meta = {
      id: Games.newId(), date: Date.now(), pgn: g.pgn(), white: h.White || 'White', black: h.Black || 'Black',
      whiteRating: h.WhiteElo || '', blackRating: h.BlackElo || '', result: oc ? oc.result : (h.Result || '*'), reason: oc ? oc.reason : '',
      plies: g.ply(), userColor: null, userResult: null, opponent: (h.White || 'White') + ' vs ' + (h.Black || 'Black'), imported: true
    };
    Games.add(meta);
    return meta.id;
  } catch (e) { UI.toast(e.message, 4000); return null; }
}

// ------------------------------------------------------------------ Settings
App.register('settings', {
  enter: function (main) {
    var page = UI.el('<div class="page"><h1>Settings</h1><div class="settings-grid"></div></div>');
    main.appendChild(page);
    var grid = page.querySelector('.settings-grid');
    var themes = ['green', 'brown', 'blue', 'gray', 'purple', 'coral', 'ice', 'walnut'];
    var boardCard = UI.el('<div class="card"><h3>Board</h3><div class="swatches"></div><div class="field-label">Pieces</div><div class="seg" data-pieces></div><div class="preview-board" style="margin-top:14px"></div></div>');
    grid.appendChild(boardCard);
    var sw = boardCard.querySelector('.swatches');
    themes.forEach(function (t) {
      var b = UI.el('<button class="swatch theme-' + t + (Settings.get('theme') === t ? ' on' : '') + '" title="' + t + '"><i></i><i></i><i></i><i></i></button>');
      b.onclick = function () { Settings.set('theme', t); App.route(); };
      sw.appendChild(b);
    });
    var seg = boardCard.querySelector('[data-pieces]');
    [['modern', 'Modern'], ['shaded', 'Shaded'], ['classic', 'Classic']].forEach(function (p) {
      var b = UI.el('<button class="' + (Settings.get('pieces') === p[0] ? 'on' : '') + '">' + p[1] + '</button>');
      b.onclick = function () { Settings.set('pieces', p[0]); App.route(); };
      seg.appendChild(b);
    });
    var pv = App.boardWrap();
    pv.style.setProperty('--bs', '300px');
    boardCard.querySelector('.preview-board').appendChild(pv);
    this.board = App.newBoard(pv, {});
    this.board.setPosition(new PSChess.Game('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4').pieces(), { animate: false, lastMove: ['g8', 'f6'] });

    var prefs = UI.el('<div class="card"><h3>Gameplay</h3></div>');
    grid.appendChild(prefs);
    [['sound', 'Sounds'], ['showDests', 'Show legal moves'], ['coords', 'Show coordinates'], ['highlight', 'Highlight last move'], ['autoQueen', 'Always promote to queen']].forEach(function (o) {
      var row = UI.el('<div class="toggle"><span>' + o[1] + '</span><button class="switch' + (Settings.get(o[0]) ? ' on' : '') + '"></button></div>');
      row.querySelector('button').onclick = function () { Settings.set(o[0], !Settings.get(o[0])); this.classList.toggle('on'); if (o[0] === 'sound' && Settings.get('sound')) PSSound.play('move'); };
      prefs.appendChild(row);
    });
    var anim = UI.el('<div class="toggle"><span>Piece animation</span><select class="select" style="width:150px"><option value="0">Off</option><option value="110">Fast</option><option value="180">Normal</option><option value="300">Slow</option></select></div>');
    anim.querySelector('select').value = String(Settings.get('animation'));
    anim.querySelector('select').onchange = function () { Settings.set('animation', +this.value); };
    prefs.appendChild(anim);
    var rt = UI.el('<div class="toggle"><span>Game Review depth</span><select class="select" style="width:150px"><option value="350">Fast</option><option value="800">Standard</option><option value="1800">Deep</option></select></div>');
    rt.querySelector('select').value = String(Settings.get('reviewTime'));
    rt.querySelector('select').onchange = function () { Settings.set('reviewTime', +this.value); };
    prefs.appendChild(rt);
    var vol = UI.el('<div class="toggle"><span>Volume</span><input type="range" min="0" max="1" step="0.05" style="width:150px"></div>');
    vol.querySelector('input').value = Settings.get('volume');
    vol.querySelector('input').oninput = function () { Settings.set('volume', +this.value); };
    vol.querySelector('input').onchange = function () { PSSound.play('capture'); };
    prefs.appendChild(vol);

    var data = UI.el('<div class="card"><h3>Your data</h3><p class="muted" style="margin:0 0 10px">Games, puzzle progress and settings are stored in this browser' + (window.PS_STATIC ? ' on this device.' : ' and backed up to the Pawnstorm folder on your Mac.') + '</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-sm" data-reset-rt>Reset bot rating</button><button class="btn btn-sm" data-reset-pz>Reset puzzle progress</button><button class="btn btn-sm btn-danger" data-reset-all>Delete all games</button></div></div>');
    grid.appendChild(data);
    data.querySelector('[data-reset-rt]').onclick = function () {
      UI.confirmBox('Reset your rating?', 'Your bot-game rating goes back to 800 (provisional) and its history is cleared. Your games stay in the archive.', 'Reset').then(function (ok) { if (ok) { Rating.reset(); UI.toast('Rating reset to 800'); } });
    };
    data.querySelector('[data-reset-pz]').onclick = function () {
      UI.confirmBox('Reset puzzles?', 'You will start again from level 1.', 'Reset').then(function (ok) { if (ok) { Store.set('puzzles', { _t: Date.now(), levels: {}, current: 0, rating: 800 }); UI.toast('Puzzle progress reset'); } });
    };
    data.querySelector('[data-reset-all]').onclick = function () {
      UI.confirmBox('Delete all games?', 'Every saved game and review will be removed.', 'Delete all').then(function (ok) {
        if (ok) { Games.all().forEach(function (g) { Store.del('review-' + g.id); }); Store.set('games', { _t: Date.now(), list: [] }); UI.toast('All games deleted'); }
      });
    };
    var about = UI.el('<div class="card"><h3>About</h3><p class="muted" style="margin:0">Pawnstorm runs entirely on your Mac. Engines: <b>Stockfish 19</b> (GPL, official release) for analysis, puzzles, hints and most bots, and <b>Sjeng 11.2</b> from macOS Chess.app for the "Mac Chess" bot. Piece set "Classic" by Colin M.L. Burnett (CC BY-SA 3.0); "Shaded" is derived from it. Puzzles and lessons were generated locally and verified move by move with Stockfish. All artwork is original.</p></div>');
    grid.appendChild(about);
  },
  leave: function () { if (this.board) this.board.destroy(); }
});
