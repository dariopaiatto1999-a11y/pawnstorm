/*
 * Artwork and helpers for the app-style "path" screens (Puzzle path and Learn path).
 * Everything is drawn here as SVG (original art made for Pawnstorm).
 */
var PSPath = (function () {
  'use strict';
  var cache = {};
  function uri(svg) { return "url('data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg).replace(/'/g, '%27') + "')"; }
  function cached(key, fn) { if (!cache[key]) cache[key] = fn(); return cache[key]; }

  // ---------- puzzle path tiles (isometric wooden / grass stones)
  function tileSvg(kind, n) {
    var top, mid, side1, side2, ring;
    if (kind === 'done') { top = '#86d65a'; mid = '#6cbf3f'; side1 = '#4f9a2b'; side2 = '#3b7c1f'; ring = '#9be36f'; }
    else if (kind === 'current') { top = '#f6cf86'; mid = '#e8ab5c'; side1 = '#b8763a'; side2 = '#935a26'; ring = '#d79a52'; }
    else { top = '#d8b27a'; mid = '#c69454'; side1 = '#9a6a37'; side2 = '#7b5128'; ring = '#b98448'; }
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 92">';
    s += '<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + top + '"/><stop offset="1" stop-color="' + mid + '"/></linearGradient></defs>';
    s += '<ellipse cx="60" cy="80" rx="50" ry="10" fill="rgba(0,0,0,.22)"/>';
    s += '<path d="M8 38 L60 66 L60 84 L8 56 Z" fill="' + side1 + '" stroke="' + side2 + '" stroke-width="2" stroke-linejoin="round"/>';
    s += '<path d="M112 38 L60 66 L60 84 L112 56 Z" fill="' + side2 + '" stroke="' + side2 + '" stroke-width="2" stroke-linejoin="round"/>';
    s += '<path d="M60 8 L112 38 L60 66 L8 38 Z" fill="url(#t)" stroke="' + side2 + '" stroke-width="3" stroke-linejoin="round"/>';
    if (kind !== 'done') {
      s += '<ellipse cx="60" cy="37" rx="34" ry="18" fill="none" stroke="' + ring + '" stroke-width="2" opacity=".7"/>';
      s += '<ellipse cx="60" cy="37" rx="20" ry="10" fill="none" stroke="' + ring + '" stroke-width="2" opacity=".6"/>';
    } else {
      s += '<path d="M43 37 l11 9 l24 -19" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    s += '</svg>';
    return s;
  }
  function tile(kind) { return cached('tile-' + kind, function () { return uri(tileSvg(kind)); }); }

  // ---------- scenery
  var ART = {
    tree: function () {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150"><ellipse cx="62" cy="140" rx="40" ry="9" fill="rgba(0,0,0,.25)"/>' +
        '<path d="M54 92 h14 l3 46 h-20z" fill="#7a4b26"/><path d="M61 92 h7 l3 46 h-8z" fill="#5f391b"/>' +
        '<circle cx="60" cy="62" r="40" fill="#3f9442"/><circle cx="38" cy="78" r="24" fill="#37883a"/><circle cx="84" cy="76" r="26" fill="#2f7c34"/>' +
        '<circle cx="60" cy="40" r="26" fill="#4ca94d"/><circle cx="46" cy="52" r="12" fill="#63bd5c" opacity=".7"/><circle cx="70" cy="34" r="8" fill="#7fd46f" opacity=".6"/></svg>';
    },
    pine: function () {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 150"><ellipse cx="46" cy="142" rx="30" ry="7" fill="rgba(0,0,0,.25)"/><rect x="39" y="112" width="12" height="30" fill="#6b4122"/>' +
        '<path d="M45 6 L80 70 H10Z" fill="#2f7a3a"/><path d="M45 34 L86 104 H4Z" fill="#2a6e35"/><path d="M45 66 L88 122 H2Z" fill="#256230"/><path d="M45 6 L58 30 H32Z" fill="#4a9b4f"/></svg>';
    },
    bush: function () {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60"><ellipse cx="45" cy="52" rx="38" ry="7" fill="rgba(0,0,0,.2)"/><circle cx="28" cy="34" r="18" fill="#3c8f3f"/><circle cx="52" cy="28" r="22" fill="#47a049"/><circle cx="70" cy="38" r="14" fill="#388a3a"/>' +
        '<circle cx="36" cy="22" r="3" fill="#fff"/><circle cx="58" cy="18" r="3" fill="#ffd54a"/><circle cx="66" cy="32" r="3" fill="#fff"/></svg>';
    },
    flowers: function () {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 30"><g fill="#fff"><circle cx="8" cy="20" r="3"/><circle cx="20" cy="12" r="3"/><circle cx="34" cy="22" r="3"/><circle cx="50" cy="14" r="3"/></g><g fill="#ffd54a"><circle cx="8" cy="20" r="1.2"/><circle cx="20" cy="12" r="1.2"/><circle cx="34" cy="22" r="1.2"/><circle cx="50" cy="14" r="1.2"/></g></svg>';
    },
    pond: function () {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120"><ellipse cx="90" cy="64" rx="84" ry="50" fill="#2f6f3b"/><ellipse cx="90" cy="60" rx="78" ry="45" fill="#3a88c9"/><ellipse cx="80" cy="52" rx="54" ry="26" fill="#58a6e0" opacity=".7"/>' +
        '<path d="M50 70 a14 8 0 1 0 18 -6 l-10 3z" fill="#3fa34a"/><path d="M112 46 a12 7 0 1 0 16 -5 l-9 2z" fill="#3fa34a"/><path d="M96 84 a10 6 0 1 0 14 -4 l-8 2z" fill="#47b052"/>' +
        '<circle cx="58" cy="64" r="5" fill="#ff6b8b"/><circle cx="58" cy="64" r="2" fill="#ffd54a"/><circle cx="120" cy="42" r="4" fill="#ff8fab"/>' +
        '<g fill="#e7e2d6"><ellipse cx="160" cy="40" rx="12" ry="8"/><ellipse cx="22" cy="86" rx="10" ry="7"/><ellipse cx="150" cy="96" rx="9" ry="6"/></g></svg>';
    },
    bench: function () {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 110"><ellipse cx="76" cy="98" rx="62" ry="9" fill="rgba(0,0,0,.22)"/>' +
        '<g stroke="#5c3a1c" stroke-width="5" stroke-linecap="round"><line x1="30" y1="70" x2="30" y2="96"/><line x1="118" y1="56" x2="118" y2="84"/><line x1="58" y1="80" x2="58" y2="98"/></g>' +
        '<path d="M16 62 L110 34 L136 48 L42 78Z" fill="#a9733d" stroke="#6b4321" stroke-width="3" stroke-linejoin="round"/><path d="M16 62 L42 78 L42 86 L16 70Z" fill="#7d5128"/><path d="M42 78 L136 48 L136 56 L42 86Z" fill="#8f5e2f"/>' +
        '<path d="M20 40 L108 12 L110 30 L20 58Z" fill="#b98146" stroke="#6b4321" stroke-width="3" stroke-linejoin="round"/>' +
        '<g transform="translate(58 44) skewX(-25) scale(1 .55)"><rect x="0" y="0" width="40" height="40" fill="#f1ecdc"/>' +
        '<g fill="#5a8a3c"><rect x="10" y="0" width="10" height="10"/><rect x="30" y="0" width="10" height="10"/><rect x="0" y="10" width="10" height="10"/><rect x="20" y="10" width="10" height="10"/><rect x="10" y="20" width="10" height="10"/><rect x="30" y="20" width="10" height="10"/><rect x="0" y="30" width="10" height="10"/><rect x="20" y="30" width="10" height="10"/></g></g></svg>';
    },
    cabin: function () {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 190"><ellipse cx="98" cy="170" rx="82" ry="14" fill="rgba(0,0,0,.25)"/>' +
        '<path d="M30 92 L96 128 L96 170 L30 134Z" fill="#b7793d"/><path d="M96 128 L162 92 L162 134 L96 170Z" fill="#94602d"/>' +
        '<g stroke="#7d4f24" stroke-width="2" opacity=".6"><line x1="30" y1="104" x2="96" y2="140"/><line x1="30" y1="118" x2="96" y2="154"/><line x1="96" y1="140" x2="162" y2="104"/><line x1="96" y1="154" x2="162" y2="118"/></g>' +
        '<path d="M110 132 L130 121 L130 155 L110 166Z" fill="#5e3a1a"/><circle cx="114" cy="150" r="2" fill="#f5c542"/>' +
        '<path d="M46 112 L70 125 L70 141 L46 128Z" fill="#9fd8ff" stroke="#5e3a1a" stroke-width="3"/>' +
        '<path d="M20 96 L96 50 L172 96 L96 140Z" fill="#8a4b2b"/><path d="M20 96 L96 140 L96 148 L20 104Z" fill="#6b3920"/><path d="M96 140 L172 96 L172 104 L96 148Z" fill="#5a2f1a"/>' +
        '<path d="M58 74 L96 51 L134 74" fill="none" stroke="#a65d36" stroke-width="3" opacity=".7"/>' +
        '<rect x="128" y="44" width="16" height="30" fill="#7d7d7d"/><rect x="126" y="40" width="20" height="6" fill="#5f5f5f"/>' +
        '<circle cx="138" cy="30" r="7" fill="#e9eef2" opacity=".8"/><circle cx="146" cy="18" r="9" fill="#e9eef2" opacity=".6"/><circle cx="158" cy="6" r="6" fill="#e9eef2" opacity=".45"/></svg>';
    },
    statue: function () {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 170"><ellipse cx="60" cy="158" rx="46" ry="9" fill="rgba(0,0,0,.25)"/>' +
        '<path d="M16 128 L60 104 L104 128 L60 152Z" fill="#c8b28f"/><path d="M16 128 L60 152 L60 162 L16 138Z" fill="#a38c69"/><path d="M60 152 L104 128 L104 138 L60 162Z" fill="#8b7555"/>' +
        '<g transform="translate(16 18) scale(1.95)"><path fill="#3f9a4a" stroke="#22652b" stroke-width="1.5" d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"/>' +
        '<path d="M20 13 a3 3 0 0 1 3 -3" stroke="#8fdc8f" stroke-width="1.2" fill="none"/></g></svg>';
    },
    rocks: function () {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 50"><ellipse cx="45" cy="42" rx="38" ry="6" fill="rgba(0,0,0,.2)"/><ellipse cx="30" cy="30" rx="22" ry="14" fill="#9aa1a6"/><ellipse cx="26" cy="25" rx="14" ry="7" fill="#b9c0c4"/><ellipse cx="62" cy="34" rx="16" ry="10" fill="#868d92"/><ellipse cx="60" cy="30" rx="9" ry="5" fill="#a7aeb2"/></svg>';
    }
  };
  function art(name) { return cached('art-' + name, function () { return uri(ART[name]()); }); }

  function cloudSvg(seed) {
    var r = mulberry(seed || 1), s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 170">';
    var blobs = [];
    for (var i = 0; i < 7; i++) blobs.push([40 + r() * 220, 70 + r() * 50, 38 + r() * 36]);
    s += '<g fill="#bcd9ee">';
    blobs.forEach(function (b) { s += '<circle cx="' + b[0].toFixed(0) + '" cy="' + (b[1] + 10).toFixed(0) + '" r="' + b[2].toFixed(0) + '"/>'; });
    s += '</g><g fill="#f4f9fd">';
    blobs.forEach(function (b) { s += '<circle cx="' + b[0].toFixed(0) + '" cy="' + b[1].toFixed(0) + '" r="' + b[2].toFixed(0) + '"/>'; });
    s += '</g></svg>';
    return s;
  }
  function cloud(seed) { return cached('cloud-' + seed, function () { return uri(cloudSvg(seed)); }); }

  function mulberry(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  // ---------- learn path: diamond lesson tiles with icons
  var LESSON_ICONS = {
    cap: '<path d="M60 26 L96 42 L60 58 L24 42Z" fill="#2b7bd4"/><path d="M38 48 v14 c0 6 10 10 22 10 s22 -4 22 -10 V48 L60 58Z" fill="#1d5fa8"/><path d="M90 45 v18" stroke="#f5c542" stroke-width="3"/><circle cx="90" cy="65" r="3.5" fill="#f5c542"/>',
    capture: '<path d="M40 70 L80 30 M74 28 L82 28 L82 36" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="44" cy="66" r="9" fill="#fff"/>',
    scale: '<path d="M60 24 V72 M34 34 H86 M34 34 L24 56 H44Z M86 34 L76 56 H96Z" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M44 74 H76" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    check: '<path d="M60 22 v10 M54 27 h12" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M42 70 c0 -16 6 -24 18 -30 c12 6 18 14 18 30z" fill="#fff"/><path d="M38 74 h44" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    mate: '<text x="60" y="68" text-anchor="middle" font-size="44" font-weight="900" font-family="Arial" fill="#fff">#</text>',
    fork: '<path d="M60 72 V44 M60 44 L40 26 M60 44 L80 26 M60 44 V22" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    pin: '<circle cx="60" cy="38" r="13" fill="#fff"/><path d="M60 50 V76" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    skewer: '<path d="M26 66 L94 30" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="53" r="9" fill="#fff"/><circle cx="74" cy="40" r="7" fill="#fff"/>',
    discover: '<path d="M30 70 L60 40 L90 70" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="60" cy="30" r="8" fill="#fff"/>',
    shield: '<path d="M60 22 L86 32 V50 C86 64 74 72 60 78 C46 72 34 64 34 50 V32Z" fill="#fff"/>',
    pawn: '<path transform="translate(26 14) scale(1.5)" fill="#fff" d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"/>',
    crown: '<path d="M32 66 L28 34 L46 48 L60 28 L74 48 L92 34 L88 66Z" fill="#fff"/><rect x="32" y="68" width="56" height="7" rx="3" fill="#fff"/>',
    target: '<circle cx="60" cy="50" r="24" fill="none" stroke="#fff" stroke-width="6"/><circle cx="60" cy="50" r="11" fill="none" stroke="#fff" stroke-width="6"/><circle cx="60" cy="50" r="3" fill="#fff"/>',
    bolt: '<path d="M66 20 L40 56 H58 L52 82 L82 42 H64Z" fill="#fff"/>',
    book: '<path d="M30 32 c10 -4 20 -4 30 3 c10 -7 20 -7 30 -3 v40 c-10 -4 -20 -4 -30 3 c-10 -7 -20 -7 -30 -3z" fill="#fff"/><path d="M60 35 v40" stroke="#7a59c9" stroke-width="3"/>',
    flag: '<path d="M40 76 V24" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M42 26 H82 L72 40 L82 54 H42Z" fill="#fff"/>',
    king: '<path d="M60 20 v12 M53 26 h14" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M40 72 c-6 -14 4 -28 20 -32 c16 4 26 18 20 32z" fill="#fff"/>'
  };
  function lessonTileSvg(state, icon, color) {
    var base = state === 'done' ? (color || '#62b043') : state === 'current' ? '#8ed65f' : '#33493a';
    var dark = state === 'done' ? '#3e7d28' : state === 'current' ? '#5aa53a' : '#22322a';
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100">';
    s += '<ellipse cx="60" cy="90" rx="46" ry="8" fill="rgba(0,0,0,.3)"/>';
    s += '<path d="M60 6 L112 46 L60 86 L8 46Z" fill="' + dark + '" transform="translate(0 6)"/>';
    s += '<path d="M60 6 L112 46 L60 86 L8 46Z" fill="' + base + '" stroke="' + dark + '" stroke-width="3" stroke-linejoin="round"/>';
    s += '<g transform="translate(0 -4)" opacity="' + (state === 'locked' ? '.35' : '1') + '">' + (LESSON_ICONS[icon] || LESSON_ICONS.cap) + '</g>';
    return s + '</svg>';
  }
  function lessonTile(state, icon) { return cached('lt-' + state + icon, function () { return uri(lessonTileSvg(state, icon)); }); }

  // ---------- confetti + celebration
  function confetti(host) {
    var c = document.createElement('div');
    c.className = 'confetti';
    var colors = ['#ff6b6b', '#ffd54a', '#4dabf7', '#69db7c', '#b197fc', '#ff922b'];
    for (var i = 0; i < 70; i++) {
      var p = document.createElement('i');
      p.style.left = (Math.random() * 100) + '%';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random() * 0.6) + 's';
      p.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
      p.style.transform = 'rotate(' + (Math.random() * 360) + 'deg)';
      c.appendChild(p);
    }
    host.appendChild(c);
    setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 3600);
  }

  var GRAD_CAP = '<svg viewBox="0 0 120 110"><ellipse cx="60" cy="96" rx="40" ry="8" fill="#123a5c" opacity=".5"/><path d="M60 14 L112 38 L60 62 L8 38Z" fill="#3aa0ff"/><path d="M60 62 L112 38 L112 44 L60 68 L8 44 L8 38Z" fill="#1f78d1"/>' +
    '<path d="M30 50 v20 c0 10 14 16 30 16 s30 -6 30 -16 V50 L60 64Z" fill="#1d63b0"/><path d="M102 42 v26" stroke="#ffd54a" stroke-width="4"/><circle cx="102" cy="72" r="5" fill="#ffd54a"/></svg>';
  var TROPHY = '<svg viewBox="0 0 120 120"><ellipse cx="60" cy="108" rx="34" ry="6" fill="rgba(0,0,0,.3)"/><path d="M36 14 h48 v20 c0 22 -10 34 -24 38 c-14 -4 -24 -16 -24 -38z" fill="#ffc83d"/><path d="M36 22 h-14 c0 16 8 24 16 26 M84 22 h14 c0 16 -8 24 -16 26" fill="none" stroke="#ffc83d" stroke-width="6"/>' +
    '<rect x="52" y="72" width="16" height="16" fill="#e6a817"/><rect x="38" y="88" width="44" height="14" rx="3" fill="#8a5a1a"/><path d="M50 26 l6 10 h-12z" fill="#fff3c4" opacity=".7"/></svg>';

  return { tile: tile, art: art, cloud: cloud, lessonTile: lessonTile, confetti: confetti, mulberry: mulberry,
    GRAD_CAP: GRAD_CAP, TROPHY: TROPHY, LESSON_ICONS: LESSON_ICONS };
})();
