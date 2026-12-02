/*
 * Bots: roster with Elo ratings, generated SVG avatars, and move selection.
 *  - Beginner bots use a small JavaScript engine (shallow search + noise): they hang pieces like real beginners.
 *  - Club bots score every legal move with very short Sjeng searches and pick with a rating-based temperature.
 *  - Strong bots use full Sjeng searches with more time as the rating rises.
 */
var PSBots = (function () {
  'use strict';
  var C = PSChess;

  var CATEGORIES = [
    { id: 'beginner', name: 'Beginner' },
    { id: 'intermediate', name: 'Intermediate' },
    { id: 'advanced', name: 'Advanced' },
    { id: 'master', name: 'Master' },
    { id: 'engine', name: 'Engine' }
  ];

  // look: avatar recipe {bg, skin, hair, hairStyle, shirt, extra}
  var BOTS = [
    { id: 'pip', name: 'Pip', elo: 250, cat: 'beginner', flag: '🇮🇪',
      bio: "Hi, I'm Pip! I learned how the pieces move yesterday. Please go easy on me!",
      look: { bg: '#f4b860', skin: '#f1c8a5', hair: '#7a4a24', hairStyle: 'cap', shirt: '#e05a47', cap: '#3d7dd8' },
      engine: 'js', depth: 1, q: false, noise: 260, pRandom: 0.42, mateAware: 0.4, bookPlies: 2 },
    { id: 'lola', name: 'Lola', elo: 400, cat: 'beginner', flag: '🇪🇸',
      bio: 'I love pushing pawns. Mostly because they are cute.',
      look: { bg: '#f7a8b8', skin: '#e9b48e', hair: '#2b1d14', hairStyle: 'pigtails', shirt: '#7a5cd6' },
      engine: 'js', depth: 1, q: false, noise: 190, pRandom: 0.26, mateAware: 0.6, bookPlies: 3 },
    { id: 'benny', name: 'Benny', elo: 550, cat: 'beginner', flag: '🇨🇦',
      bio: 'I attack the queen whenever I can. That counts as a strategy, right?',
      look: { bg: '#8fd0c4', skin: '#c98e62', hair: '#1c1c1c', hairStyle: 'curly', shirt: '#f2c14e' },
      engine: 'js', depth: 1, q: true, qDepth: 1, noise: 150, pRandom: 0.16, mateAware: 0.8, bookPlies: 4 },
    { id: 'kira', name: 'Kira', elo: 700, cat: 'beginner', flag: '🇯🇵',
      bio: "I'm getting better every day. Watch out for my knights!",
      look: { bg: '#b7a6f2', skin: '#f3d2b4', hair: '#151515', hairStyle: 'bob', shirt: '#2fa37a' },
      engine: 'js', depth: 2, q: false, noise: 120, pRandom: 0.1, mateAware: 0.9, bookPlies: 5 },
    { id: 'oskar', name: 'Oskar', elo: 850, cat: 'beginner', flag: '🇩🇪',
      bio: "Pins? Forks? I've read about them, in a book I didn't finish.",
      look: { bg: '#9cc3e8', skin: '#f0c7a6', hair: '#d8b25a', hairStyle: 'spiky', shirt: '#3b4f8f', glasses: true },
      engine: 'js', depth: 2, q: true, qDepth: 2, noise: 85, pRandom: 0.06, mateAware: 1, bookPlies: 6 },
    { id: 'ines', name: 'Ines', elo: 1000, cat: 'intermediate', flag: '🇵🇹',
      bio: "Club night every Thursday. Let's see what you've got.",
      look: { bg: '#f0c987', skin: '#d9a47c', hair: '#5a2e1a', hairStyle: 'long', shirt: '#c2414b' },
      engine: 'js', depth: 2, q: true, qDepth: 4, noise: 70, pRandom: 0.045, mateAware: 1, bookPlies: 8 },
    { id: 'theo', name: 'Theo', elo: 1100, cat: 'intermediate', flag: '🇫🇷',
      bio: 'I play fast and I play to win. Coffee helps.',
      look: { bg: '#a9d18e', skin: '#f2cfb0', hair: '#8b5a2b', hairStyle: 'side', shirt: '#2f6db5', beard: true },
      engine: 'mix', depth: 8, temp: 0.03, pRandom: 0.014, bookPlies: 8 },
    { id: 'amara', name: 'Amara', elo: 1250, cat: 'intermediate', flag: '🇳🇬',
      bio: 'Solid openings, then we fight in the middlegame.',
      look: { bg: '#f6b48f', skin: '#8d5a3b', hair: '#1a1210', hairStyle: 'bun', shirt: '#1f8a8a', earrings: true },
      engine: 'mix', depth: 9, temp: 0.02, pRandom: 0.01, bookPlies: 10 },
    { id: 'felix', name: 'Felix', elo: 1400, cat: 'intermediate', flag: '🇨🇭',
      bio: "Tactics are my thing. Don't leave anything hanging.",
      look: { bg: '#c3b1e1', skin: '#f5d0b5', hair: '#c0392b', hairStyle: 'short', shirt: '#2d2d2d', glasses: true },
      engine: 'sf', elo: 1400, ms: 400, bookPlies: 10 },
    { id: 'rosa', name: 'Rosa', elo: 1550, cat: 'advanced', flag: '🇮🇹',
      bio: "Endgames decide games. I'm very patient.",
      look: { bg: '#e8a0a0', skin: '#eab993', hair: '#3a2318', hairStyle: 'long', shirt: '#ffffff', earrings: true },
      engine: 'sf', elo: 1550, ms: 450, bookPlies: 12 },
    { id: 'jonas', name: 'Jonas', elo: 1700, cat: 'advanced', flag: '🇸🇪',
      bio: 'A slow positional squeeze is my favorite dish.',
      look: { bg: '#93c6d6', skin: '#f3d6be', hair: '#e7d18a', hairStyle: 'side', shirt: '#4c6b3c', beard: true },
      engine: 'sf', elo: 1700, ms: 500, bookPlies: 14 },
    { id: 'lena', name: 'Lena', elo: 1850, cat: 'advanced', flag: '🇦🇹',
      bio: "Tournament player. I don't hand out gifts.",
      look: { bg: '#b5d99c', skin: '#f0cdb1', hair: '#6b3f22', hairStyle: 'ponytail', shirt: '#5b3fa8' },
      engine: 'sf', elo: 1850, ms: 500, bookPlies: 14 },
    { id: 'viktor', name: 'Viktor', elo: 2000, cat: 'master', flag: '🇺🇦',
      bio: 'Expert strength. Every tempo counts.',
      look: { bg: '#9fb4d8', skin: '#efc9aa', hair: '#2e2e2e', hairStyle: 'short', shirt: '#1d2b4f', beard: true, glasses: true },
      engine: 'sf', elo: 2000, ms: 600, bookPlies: 16 },
    { id: 'mei', name: 'Mei', elo: 2150, cat: 'master', flag: '🇹🇼',
      bio: 'I prepare my openings deep. Try to surprise me.',
      look: { bg: '#f2c0d9', skin: '#f6d9bf', hair: '#121212', hairStyle: 'bob', shirt: '#c43c6b', glasses: true },
      engine: 'sf', elo: 2150, ms: 700, bookPlies: 18 },
    { id: 'nadia', name: 'Nadia', elo: 2300, cat: 'master', flag: '🇬🇪',
      bio: 'FIDE Master strength. Can you hold the draw?',
      look: { bg: '#d6c08a', skin: '#e8b996', hair: '#2a1a12', hairStyle: 'bun', shirt: '#203b36', earrings: true },
      engine: 'sf', elo: 2300, ms: 800, bookPlies: 20 },
    { id: 'orion', name: 'Orion', elo: 2500, cat: 'master', flag: '🇳🇱',
      bio: 'International Master. I will punish every loose move.',
      look: { bg: '#8fa9c9', skin: '#f1cdb0', hair: '#5b4636', hairStyle: 'short', shirt: '#2b2b2b', beard: true },
      engine: 'sf', elo: 2500, ms: 900, bookPlies: 22 },
    { id: 'sjeng', name: 'Mac Chess', elo: 2450, cat: 'engine', flag: '🍎',
      bio: "Sjeng, the engine inside your Mac's Chess app, thinking 1.5 seconds per move.",
      look: { robot: true, bg: '#4a5568', body: '#c9d1dc', eye: '#7cf0a0' },
      engine: 'sjeng', ms: 1500, bookPlies: 20 },
    { id: 'sf2800', name: 'Stockfish I', elo: 2800, cat: 'engine', flag: '🐟',
      bio: 'Stockfish 19 held back to 2800 Elo. Super-grandmaster level.',
      look: { robot: true, bg: '#1f6f8b', body: '#d9e4ec', eye: '#ffd166' },
      engine: 'sf', elo: 2800, ms: 1000, bookPlies: 24 },
    { id: 'sf3200', name: 'Stockfish II', elo: 3200, cat: 'engine', flag: '🐟',
      bio: 'Stockfish 19 at 3200. Stronger than any human.',
      look: { robot: true, bg: '#2d3748', body: '#e2b04a', eye: '#ff6b6b' },
      engine: 'sf', elo: 3200, ms: 1200, bookPlies: 24 },
    { id: 'sfmax', name: 'Stockfish Max', elo: 3600, cat: 'engine', flag: '🐟',
      bio: 'Full strength Stockfish 19, 2 seconds per move. Good luck!',
      look: { robot: true, bg: '#111827', body: '#9ca3af', eye: '#60a5fa' },
      engine: 'sf', ms: 2000, bookPlies: 24 }
  ];
  // The web/phone build has no Sjeng (it comes from the Mac's Chess.app).
  if (window.PS_STATIC) BOTS = BOTS.filter(function (b) { return b.engine !== 'sjeng'; });

  function byId(id) { for (var i = 0; i < BOTS.length; i++) if (BOTS[i].id === id) return BOTS[i]; return null; }

  // ------------------------------------------------------------------ avatars
  function hairSvg(style, color) {
    switch (style) {
      case 'cap': return '';
      case 'pigtails': return '<path d="M28 40c0-14 8-22 22-22s22 8 22 22v4c-6-8-14-11-22-11s-16 3-22 11z" fill="' + color + '"/><circle cx="24" cy="50" r="7" fill="' + color + '"/><circle cx="76" cy="50" r="7" fill="' + color + '"/>';
      case 'curly': return '<g fill="' + color + '"><circle cx="34" cy="32" r="8"/><circle cx="44" cy="25" r="8"/><circle cx="56" cy="25" r="8"/><circle cx="66" cy="32" r="8"/><circle cx="30" cy="42" r="6"/><circle cx="70" cy="42" r="6"/></g>';
      case 'bob': return '<path d="M27 48c-2-18 8-30 23-30s25 12 23 30l-2 10h-6V40c-6 4-24 4-30 0v18h-6z" fill="' + color + '"/>';
      case 'spiky': return '<path d="M30 38l2-12 6 6 4-10 6 8 5-10 4 9 6-7 2 9 6-3-2 12c-8-5-30-5-39-2z" fill="' + color + '"/>';
      case 'long': return '<path d="M27 46c-1-17 9-28 23-28s24 11 23 28l2 30H64V42c-6 3-22 3-28 0v34H25z" fill="' + color + '"/>';
      case 'side': return '<path d="M29 40c1-14 10-21 23-21 12 0 20 7 20 19-10-6-24-8-43 2z" fill="' + color + '"/>';
      case 'bun': return '<circle cx="50" cy="16" r="8" fill="' + color + '"/><path d="M29 40c0-13 9-21 21-21s21 8 21 21c-9-6-33-6-42 0z" fill="' + color + '"/>';
      case 'ponytail': return '<path d="M29 40c0-13 9-21 21-21s21 8 21 21c-9-6-33-6-42 0z" fill="' + color + '"/><path d="M70 34c10 4 12 18 6 28-2-10-5-16-9-20z" fill="' + color + '"/>';
      case 'short':
      default: return '<path d="M29 40c0-14 9-21 21-21s21 7 21 21c-5-4-12-6-21-6s-16 2-21 6z" fill="' + color + '"/>';
    }
  }

  function avatarSvg(look, size) {
    size = size || 64;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' + size + '" height="' + size + '">';
    s += '<rect width="100" height="100" rx="12" fill="' + look.bg + '"/>';
    if (look.robot) {
      s += '<rect x="22" y="78" width="56" height="30" rx="10" fill="' + shade(look.body, -30) + '"/>';
      s += '<line x1="50" y1="12" x2="50" y2="24" stroke="' + look.body + '" stroke-width="4"/><circle cx="50" cy="10" r="5" fill="' + look.eye + '"/>';
      s += '<rect x="24" y="24" width="52" height="46" rx="12" fill="' + look.body + '"/>';
      s += '<rect x="31" y="34" width="38" height="18" rx="9" fill="#1d2330"/>';
      s += '<circle cx="41" cy="43" r="4.5" fill="' + look.eye + '"/><circle cx="59" cy="43" r="4.5" fill="' + look.eye + '"/>';
      s += '<rect x="40" y="58" width="20" height="4" rx="2" fill="' + shade(look.body, -45) + '"/>';
      s += '<rect x="18" y="38" width="6" height="16" rx="3" fill="' + shade(look.body, -25) + '"/><rect x="76" y="38" width="6" height="16" rx="3" fill="' + shade(look.body, -25) + '"/>';
      return s + '</svg>';
    }
    if (look.hairStyle === 'long') s += hairSvg('long', look.hair);
    s += '<path d="M18 100c2-16 15-26 32-26s30 10 32 26z" fill="' + look.shirt + '"/>';
    s += '<rect x="44" y="62" width="12" height="14" rx="5" fill="' + shade(look.skin, -18) + '"/>';
    s += '<ellipse cx="50" cy="46" rx="21" ry="23" fill="' + look.skin + '"/>';
    s += '<ellipse cx="29" cy="48" rx="3.5" ry="5" fill="' + shade(look.skin, -12) + '"/><ellipse cx="71" cy="48" rx="3.5" ry="5" fill="' + shade(look.skin, -12) + '"/>';
    if (look.hairStyle !== 'long') s += hairSvg(look.hairStyle, look.hair);
    else s += '<path d="M29 40c0-13 9-21 21-21s21 8 21 21c-9-6-33-6-42 0z" fill="' + look.hair + '"/>';
    if (look.hairStyle === 'cap') {
      s += '<path d="M28 40c0-13 9-21 22-21s22 8 22 21z" fill="' + (look.cap || '#333') + '"/><path d="M50 36h30c-2 4-8 6-14 6H50z" fill="' + shade(look.cap || '#333', -25) + '"/>';
    }
    s += '<ellipse cx="42" cy="48" rx="2.6" ry="3.2" fill="#2a1f1a"/><ellipse cx="58" cy="48" rx="2.6" ry="3.2" fill="#2a1f1a"/>';
    s += '<path d="M38 42q4-3 8 0M54 42q4-3 8 0" stroke="' + shade(look.hair || '#333', -10) + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
    if (look.glasses) s += '<g fill="none" stroke="#222" stroke-width="2"><circle cx="42" cy="48" r="6.5"/><circle cx="58" cy="48" r="6.5"/><path d="M48.5 48h3"/></g>';
    if (look.beard) s += '<path d="M30 52c2 14 10 20 20 20s18-6 20-20c-4 6-10 8-20 8s-16-2-20-8z" fill="' + look.hair + '" opacity="0.9"/>';
    s += '<path d="M43 58q7 6 14 0" stroke="#7a3b2e" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    if (look.earrings) s += '<circle cx="29" cy="56" r="2.2" fill="#f5c542"/><circle cx="71" cy="56" r="2.2" fill="#f5c542"/>';
    return s + '</svg>';
  }

  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  var COACH_LOOK = { bg: '#2f6f4f', skin: '#efc9a6', hair: '#6d6d6d', hairStyle: 'side', shirt: '#f2f2f2', glasses: true, beard: true };
  var YOU_LOOK = { bg: '#5d6b7a', skin: '#e9c3a2', hair: '#3b2a20', hairStyle: 'short', shirt: '#7fa650' };

  function avatar(botOrLook, size) {
    var look = botOrLook && botOrLook.look ? botOrLook.look : botOrLook;
    return avatarSvg(look || YOU_LOOK, size);
  }

  // ------------------------------------------------------------------ small JS engine (beginner bots + offline fallback)
  var PV = [0, 100, 300, 320, 500, 900, 0];
  // Piece-square tables from White's view, a1..h8 (index = rank*8 + file).
  var PST = {
    1: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, -20, -20, 10, 10, 5, 5, -5, -10, 0, 0, -10, -5, 5, 0, 0, 0, 20, 20, 0, 0, 0,
      5, 5, 10, 25, 25, 10, 5, 5, 10, 10, 20, 30, 30, 20, 10, 10, 50, 50, 50, 50, 50, 50, 50, 50, 0, 0, 0, 0, 0, 0, 0, 0],
    2: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 5, 5, 0, -20, -40, -30, 5, 10, 15, 15, 10, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30,
      -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 10, 15, 15, 10, 0, -30, -40, -20, 0, 0, 0, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    3: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 5, 0, 0, 0, 0, 5, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 0, 10, 10, 10, 10, 0, -10,
      -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    4: [0, 0, 0, 5, 5, 0, 0, 0, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 5, 10, 10, 10, 10, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    5: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 5, 0, 0, 0, 0, -10, -10, 5, 5, 5, 5, 5, 0, -10, 0, 0, 5, 5, 5, 5, 0, -5,
      -5, 0, 5, 5, 5, 5, 0, -5, -10, 0, 5, 5, 5, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    6: [20, 30, 10, 0, 0, 10, 30, 20, 20, 20, 0, 0, 0, 0, 20, 20, -10, -20, -20, -20, -20, -20, -20, -10, -20, -30, -30, -40, -40, -30, -30, -20,
      -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30]
  };
  var JS_MATE = 30000;

  function evaluate(pos) {
    var b = pos.board, s = 0;
    for (var sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq];
      if (!p) continue;
      var t = p & 7, idx = (sq >> 4) * 8 + (sq & 7);
      if (p & 8) s -= PV[t] + PST[t][(7 - (sq >> 4)) * 8 + (sq & 7)];
      else s += PV[t] + PST[t][idx];
    }
    return pos.turn === C.WHITE ? s : -s;
  }

  function orderMoves(moves) {
    return moves.sort(function (a, b) {
      var va = a.captured ? PV[a.captured & 7] * 10 - PV[a.piece & 7] : (a.promotion ? 800 : -1000);
      var vb = b.captured ? PV[b.captured & 7] * 10 - PV[b.piece & 7] : (b.promotion ? 800 : -1000);
      return vb - va;
    });
  }

  function qsearch(pos, alpha, beta, depth, st) {
    st.nodes++;
    var stand = evaluate(pos);
    if (depth <= 0) return stand;
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    var caps = orderMoves(pos.legalMoves(true).filter(function (m) { return m.flags & C.F_CAPTURE || m.promotion; }));
    for (var i = 0; i < caps.length; i++) {
      pos.makeMove(caps[i]);
      var sc = -qsearch(pos, -beta, -alpha, depth - 1, st);
      pos.undoMove();
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }

  function search(pos, depth, alpha, beta, opts, ply, st) {
    st.nodes++;
    var moves = pos.legalMoves();
    if (!moves.length) return pos.inCheck() ? (opts.mateAware ? -JS_MATE + ply : -200) : 0;
    if (depth <= 0) return opts.q ? qsearch(pos, alpha, beta, opts.qDepth || 4, st) : evaluate(pos);
    orderMoves(moves);
    for (var i = 0; i < moves.length; i++) {
      pos.makeMove(moves[i]);
      var sc = -search(pos, depth - 1, -beta, -alpha, opts, ply + 1, st);
      pos.undoMove();
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }

  // Scores of every root move with the JS engine, best first.
  function jsRootScores(pos, opts) {
    var moves = pos.legalMoves(), out = [], st = { nodes: 0 };
    for (var i = 0; i < moves.length; i++) {
      pos.makeMove(moves[i]);
      var sc = -search(pos, opts.depth - 1, -JS_MATE - 1, JS_MATE + 1, opts, 1, st);
      pos.undoMove();
      out.push({ move: moves[i], uci: moves[i].uci(), score: sc });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }

  function gaussian(rand) {
    var u = 1 - rand(), v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function jsChoose(bot, pos, rand) {
    var legal = pos.legalMoves();
    if (rand() < bot.pRandom) {
      var m = legal[Math.floor(rand() * legal.length)];
      return { uci: m.uci(), how: 'random' };
    }
    var opts = { depth: bot.depth, q: bot.q, qDepth: bot.qDepth, mateAware: rand() < (bot.mateAware === undefined ? 1 : bot.mateAware) };
    var scores = jsRootScores(pos, opts);
    var best = null, bestV = -Infinity;
    scores.forEach(function (s) {
      var v = s.score + gaussian(rand) * bot.noise;
      if (v > bestV) { bestV = v; best = s; }
    });
    return { uci: best.uci, how: 'js', eval: scores[0].score };
  }

  // Softmax pick over engine root scores, measured in expected points lost (so a dropped piece in an
  // equal position counts as a big error while small slips in won positions don't matter).
  function softPick(scores, temp, rand) {
    var top = PSEngine.expectedPoints(scores[0].score);
    var ws = scores.map(function (s) { return Math.exp(-(top - PSEngine.expectedPoints(s.score)) / temp); });
    var tot = ws.reduce(function (a, b) { return a + b; }, 0);
    var r = rand() * tot;
    for (var i = 0; i < scores.length; i++) { r -= ws[i]; if (r <= 0) return scores[i]; }
    return scores[0];
  }

  // ------------------------------------------------------------------ move choice
  // Returns Promise<{uci, how, eval}>; eval = bot's view of its best option (centipawns, bot's side) when known.
  function chooseMove(bot, game, rand) {
    rand = rand || Math.random;
    var pos = game.pos.clone();
    var legal = pos.legalMoves();
    if (!legal.length) return Promise.resolve(null);
    if (legal.length === 1) return Promise.resolve({ uci: legal[0].uci(), how: 'forced' });
    if (game.startFen === C.START_FEN && game.ply() < (bot.bookPlies || 0) && typeof PSOpenings !== 'undefined') {
      var bm = PSOpenings.pick(pos, rand);
      if (bm) return Promise.resolve({ uci: bm, how: 'book' });
    }
    var hist = game.uciMoves();
    var fallback = function () {
      var r = jsChoose({ depth: 2, q: true, qDepth: 4, noise: 20, pRandom: 0 }, pos, rand);
      r.how = 'offline';
      return r;
    };
    if (bot.engine === 'js') return Promise.resolve(jsChoose(bot, pos, rand));
    if (bot.engine === 'mix') {
      if (rand() < bot.pRandom) {
        var m = legal[Math.floor(rand() * legal.length)];
        return Promise.resolve({ uci: m.uci(), how: 'careless' });
      }
      return PSEngine.allMoves(game.startFen, hist, pos, { depth: bot.depth }).then(function (scores) {
        var pick = softPick(scores, bot.temp, rand);
        return { uci: pick.uci, how: 'mix', eval: scores[0].score };
      }).catch(fallback);
    }
    var opts = bot.engine === 'sjeng' ? { engine: 'sjeng' } : (bot.elo && bot.elo < 3500 ? { elo: Math.min(3190, bot.elo) } : {});
    return PSEngine.search(game.startFen, hist, bot.ms, opts).then(function (r) {
      if (!r.move) return fallback();
      return { uci: r.move, how: 'engine', eval: PSEngine.scoreOf(pos, r) };
    }).catch(fallback);
  }

  // Thinking delay so bots don't move instantly (ms).
  function humanDelay(bot, rand) {
    var base = bot.engine === 'sf' || bot.engine === 'sjeng' ? 250 : 450;
    return base + (rand || Math.random)() * 900;
  }

  // ------------------------------------------------------------------ chat
  var LINES = {
    blunderGift: ['Oh, thank you!', "I'll take that, thanks.", 'Was that on purpose?', 'Ooh, a free piece!', 'Nice gift!'],
    botBlunder: ['Oops...', 'Hmm, I think I messed up.', 'That was not my best move.', 'Wait, can I take that back?'],
    winning: ['I like my position.', 'Things are going my way.', 'Feeling good about this one.'],
    losing: ['This is getting tough.', "You're playing well!", 'Hmm, I need a plan.'],
    check: ['Check!', 'Check.', 'Watch your king!'],
    winGame: ['Good game! Want a rematch?', 'GG! That was fun.', 'Thanks for the game!'],
    loseGame: ['Well played! You got me.', 'Nice win, congratulations!', "GG, you earned that one."],
    drawGame: ['A draw. Fair result!', 'Peace! Good game.', 'Nobody wins today.'],
    thinking: ['Hmm, interesting.', 'Let me think...', 'Tricky position.']
  };
  function line(kind, rand) { var a = LINES[kind]; return a ? a[Math.floor((rand || Math.random)() * a.length)] : ''; }

  return {
    CATEGORIES: CATEGORIES, BOTS: BOTS, byId: byId, avatar: avatar, avatarSvg: avatarSvg,
    COACH_LOOK: COACH_LOOK, YOU_LOOK: YOU_LOOK,
    chooseMove: chooseMove, humanDelay: humanDelay, line: line,
    jsRootScores: jsRootScores, evaluate: evaluate
  };
})();
