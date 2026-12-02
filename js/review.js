/*
 * Game Review: engine analysis, move classification, accuracy, estimated game rating, coach comments,
 * and the review page UI.
 *
 * Classification uses expected points (EP, 0..1, from a logistic model of the engine score):
 *   best = engine's top move; excellent < 0.02 EP lost; good < 0.05; inaccuracy < 0.10; mistake < 0.20; blunder >= 0.20
 *   book = opening theory; forced = only legal move
 *   great = best move when every alternative loses a lot (only good move)
 *   brilliant = best (or nearly) move that sacrifices material, leaves you fine, and wasn't needed just to stay winning
 *   miss = failing to punish the opponent's mistake (or missing a forced mate)
 * Accuracy uses the open win-percentage formula (per-move accuracy + volatility-weighted game accuracy).
 */
var PSReview = (function () {
  'use strict';
  var C = PSChess, E = PSEngine;
  var VERSION = 7;
  var PIECE_NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

  function ep(cp) { return E.expectedPoints(cp); }
  function wp(cp) { return E.winPercent(cp); }

  function moveAccuracy(before, after) {
    if (after >= before) return 100;
    var raw = 103.1668100711649 * Math.exp(-0.04354415386753951 * (before - after)) - 3.166924740191411 + 1;
    return Math.max(0, Math.min(100, raw));
  }
  function stddev(xs) {
    var m = xs.reduce(function (a, b) { return a + b; }, 0) / xs.length;
    return Math.sqrt(xs.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / xs.length);
  }

  // Elo estimate from accuracy (piecewise; a rough community-style mapping).
  var ACC_TABLE = [[30, 100], [40, 200], [50, 400], [60, 600], [70, 900], [76, 1150], [81, 1400], [85, 1650], [88, 1900], [91, 2150], [94, 2450], [96.5, 2750], [98.5, 3050]];
  function ratingFromAccuracy(acc, moves) {
    if (acc === null || acc === undefined || isNaN(acc)) return null;
    var t = ACC_TABLE, r;
    if (acc <= t[0][0]) r = t[0][1];
    else if (acc >= t[t.length - 1][0]) r = t[t.length - 1][1];
    else for (var i = 1; i < t.length; i++) if (acc <= t[i][0]) { r = t[i - 1][1] + (acc - t[i - 1][0]) / (t[i][0] - t[i - 1][0]) * (t[i][1] - t[i - 1][1]); break; }
    // short games say little: pull toward the middle
    if (moves < 15) r = 1200 + (r - 1200) * (0.4 + 0.04 * moves);
    return Math.round(r / 50) * 50;
  }

  // ------------------------------------------------------------------ analysis
  function analyze(game, opts, onProgress) {
    opts = opts || {};
    var T = opts.movetime || 800;
    var hist = game.history;
    var N = hist.length;
    var startFen = game.startFen;
    var uci = hist.map(function (h) { return h.uci; });
    var fens = [startFen].concat(hist.map(function (h) { return h.fenAfter; }));
    var positions = fens.map(function (f) { return new C.Position(f); });
    var outcome = game.outcome();
    var report = function (p, label) { if (onProgress) onProgress(Math.min(1, p), label); };

    // terminal positions
    var evalSTM = new Array(N + 1), best = new Array(N + 1), pvs = new Array(N + 1), second = new Array(N + 1);
    var jobs = [], idx = [];
    for (var i = 0; i <= N; i++) {
      var pos = positions[i];
      var legal = pos.legalMoves();
      if (!legal.length) { evalSTM[i] = pos.inCheck() ? -E.MATE : 0; continue; }
      if (pos.insufficientMaterial()) { evalSTM[i] = 0; continue; }
      if (i === N && outcome && !outcome.winner && outcome.reason !== 'stalemate') { evalSTM[i] = 0; }
      jobs.push({ fen: startFen, moves: uci.slice(0, i), movetime: T, multipv: 2 });
      idx.push(i);
    }
    var done = 0, total = jobs.length;
    var CHUNK = 6;
    var chain = Promise.resolve();
    for (var c = 0; c < jobs.length; c += CHUNK) {
      (function (start) {
        chain = chain.then(function () {
          var part = jobs.slice(start, start + CHUNK);
          return E.batch(part).then(function (res) {
            for (var j = 0; j < res.length; j++) {
              var k = idx[start + j];
              var r = res[j];
              var s = E.scoreOf(positions[k], r);
              if (evalSTM[k] === undefined) evalSTM[k] = s;
              best[k] = r.move || null;
              pvs[k] = r.pv || [];
              if (r.lines && r.lines.length > 1) second[k] = { uci: r.lines[1].move, score: E.lineScore(r.lines[1]) };
            }
            done += part.length;
            report(0.62 * done / total, 'Evaluating positions');
          });
        });
      })(c);
    }

    var plies = [];
    return chain.then(function () {
      // repair unknown scores with a longer search
      var fix = [], fixIdx = [];
      for (var k = 0; k <= N; k++) if (evalSTM[k] === null || evalSTM[k] === undefined) { fix.push({ fen: startFen, moves: uci.slice(0, k), movetime: T * 2 }); fixIdx.push(k); }
      return E.batch(fix).then(function (res) {
        res.forEach(function (r, j) { var k = fixIdx[j]; var s = E.scoreOf(positions[k], r); evalSTM[k] = s === null ? 0 : s; best[k] = best[k] || r.move; pvs[k] = pvs[k] && pvs[k].length ? pvs[k] : (r.pv || []); });
      });
    }).then(function () {
      // per-move raw metrics
      var bookOn = startFen === C.START_FEN && typeof PSOpenings !== 'undefined';
      for (var i = 0; i < N; i++) {
        var h = hist[i];
        var pos = positions[i];
        var legal = pos.legalMoves();
        var sBest = evalSTM[i];
        var sAfter = -evalSTM[i + 1];
        if (evalSTM[i + 1] === -E.MATE) sAfter = E.MATE; // delivered mate
        var isBest = best[i] === h.uci;
        var inBook = bookOn && PSOpenings.isBook(positions[i + 1].key());
        if (bookOn && !inBook) bookOn = false;
        plies.push({
          i: i, san: h.san, uci: h.uci, color: h.color, from: h.from, to: h.to, legalCount: legal.length,
          sBest: sBest, sAfter: isBest ? sBest : sAfter, isBest: isBest, book: inBook,
          bestUci: best[i], pv: pvs[i] || [], replyPv: pvs[i + 1] || [],
          secondBest: isBest ? (second[i] ? second[i].score : null) : sBest
        });
      }
      // refine suspicious moves: evaluate best child and played child with more time
      var jobs2 = [], map2 = [];
      plies.forEach(function (p) {
        if (p.book || p.isBest || !p.bestUci) return;
        var loss = ep(p.sBest) - ep(p.sAfter);
        if (loss < 0.04) return;
        var T2 = Math.max(T * 2, 1100);
        jobs2.push({ fen: startFen, moves: uci.slice(0, p.i).concat([p.bestUci]), movetime: T2 });
        jobs2.push({ fen: startFen, moves: uci.slice(0, p.i + 1), movetime: T2 });
        map2.push(p);
      });
      report(0.64, 'Double-checking mistakes');
      return batchChunks(jobs2, 12, function (f) { report(0.64 + 0.14 * f, 'Double-checking mistakes'); }).then(function (res) {
        map2.forEach(function (p, j) {
          var rb = res[2 * j], rp = res[2 * j + 1];
          var posB = positions[p.i].clone();
          var mb = posB.parseMove(p.bestUci);
          if (!mb) return;
          posB.makeMove(mb);
          var sb = childScore(posB, rb);
          var sp = childScore(positions[p.i + 1], rp);
          if (sb !== null && sp !== null) {
            p.sBest = Math.max(p.sBest, sb);
            p.sAfter = sp;
            if (rp && rp.pv && rp.pv.length) p.replyPv = rp.pv;
            if (rb && rb.pv && rb.pv.length) p.bestPvAfter = rb.pv;
          }
        });
      });
    }).then(function () {
      // second-best scores come from the MultiPV search; only compute sacrifice candidates here
      plies.forEach(function (p) {
        if (p.book || p.legalCount < 2) return;
        var loss = ep(p.sBest) - ep(p.sAfter);
        if (p.isBest || loss <= 0.02) p.sacCand = PSReview.isSacrifice(positions[p.i], p.uci);
      });
      report(0.97, 'Looking for great moves');
    }).then(function () {
      classify(plies, positions);
      var summary = summarize(plies, evalSTM, positions, game);
      report(1, 'Done');
      return {
        v: VERSION, movetime: T, plies: plies, evalsWhite: evalSTM.map(function (s, k) { return positions[k].turn === C.WHITE ? s : -s; }),
        summary: summary
      };
    });
  }

  function childScore(pos, r) { var s = E.scoreOf(pos, r); return s === null ? null : -s; }

  function batchChunks(jobs, size, onFrac) {
    var out = [], chain = Promise.resolve();
    for (var i = 0; i < jobs.length; i += size) {
      (function (start) {
        chain = chain.then(function () {
          return E.batch(jobs.slice(start, start + size)).then(function (r) { out = out.concat(r); if (onFrac) onFrac(Math.min(1, (start + size) / jobs.length)); });
        });
      })(i);
    }
    return chain.then(function () { return out; });
  }

  // ------------------------------------------------------------------ classification
  function isSacrifice(pos, uci) {
    var p = pos.clone();
    var m = p.parseMove(uci);
    if (!m) return null;
    var moverType = C.TYPE_CHARS.charAt(m.piece & 7);
    var seeOwn = (m.flags & C.F_CAPTURE) ? p.see(m) : 0;
    var took = ((m.flags & C.F_EP) ? C.VALUE[C.PAWN] : (m.captured ? C.VALUE[m.captured & 7] : 0)) + (m.promotion ? C.VALUE[m.promotion] - C.VALUE[C.PAWN] : 0);
    p.makeMove(m);
    var caps = p.legalMoves(true);
    var bestGain = 0, piece = null, sq = null;
    for (var i = 0; i < caps.length; i++) {
      var c = caps[i];
      if (!(c.flags & C.F_CAPTURE)) continue;
      var t = c.captured & 7;
      if (t === C.PAWN || t === C.KING) continue;
      var g = p.see(c);
      if (g > bestGain) { bestGain = g; piece = C.TYPE_CHARS.charAt(t); sq = C.sqName(c.to); }
    }
    var net = bestGain - took;   // material the opponent can win back, minus what this move just took
    if (seeOwn <= -150 && moverType !== 'p' && moverType !== 'k' && -seeOwn > net) { net = -seeOwn; piece = moverType; sq = C.sqName(m.to); }
    return net >= 100 && piece ? { gain: net, piece: piece, square: sq } : null;
  }

  function classify(plies, positions) {
    for (var i = 0; i < plies.length; i++) {
      var p = plies[i];
      classifyPly(p, i > 0 ? plies[i - 1] : null, positions[p.i]);
      p.comment = comment(p, positions, plies);
    }
  }

  // Classify one move. p: {uci, to, legalCount, sBest, sAfter, isBest, book, secondBest, sacCand?}
  // prev: the opponent's previous move {to, loss, sBest} or null; pos: position before the move.
  function classifyPly(p, prev, pos) {
      var epBest = ep(p.sBest), epAfter = ep(p.sAfter);
      var loss = Math.max(0, epBest - epAfter);
      if (p.isBest) loss = 0;
      p.loss = loss;
      p.epBest = epBest; p.epAfter = epAfter;
      var wpBefore = wp(p.sBest), wpAfter = p.isBest ? wpBefore : wp(p.sAfter);
      p.acc = (p.book || p.legalCount === 1) ? 100 : moveAccuracy(wpBefore, wpAfter);
      var cls;
      if (p.legalCount === 1) cls = 'forced';
      else if (p.book) cls = 'book';
      else if (p.isBest) cls = 'best';
      else if (loss < 0.02) cls = 'excellent';
      else if (loss < 0.05) cls = 'good';
      else if (loss < 0.10) cls = 'inaccuracy';
      else if (loss < 0.20) cls = 'mistake';
      else cls = 'blunder';

      var mv = pos.parseMove(p.uci);
      var trivialRecapture = !!(prev && mv && (mv.flags & C.F_CAPTURE) && prev.to === p.to && pos.see(mv) >= 0);
      var freePiece = !!(mv && (mv.flags & C.F_CAPTURE) && pos.see(mv) >= C.VALUE[mv.captured & 7] - 1);

      if ((cls === 'best' || cls === 'excellent') && p.legalCount > 1) {
        var sac = p.sacCand !== undefined ? p.sacCand : isSacrifice(pos, p.uci);
        var secondEp = p.secondBest !== null && p.secondBest !== undefined ? ep(p.secondBest) : null;
        if (sac && epAfter >= 0.5 && (secondEp === null ? epBest < 0.97 : secondEp < 0.9) && !trivialRecapture) {
          cls = 'brilliant';
          p.sac = sac;
        } else if (secondEp !== null && epBest - secondEp >= 0.18 && epAfter >= 0.3 && !trivialRecapture && !freePiece && cls === 'best' && !(E.isMate(p.sAfter) && p.sAfter >= E.MATE)) {
          cls = 'great';
          p.gap = epBest - secondEp;
        }
      }
      // forced mates: allowing one, or letting one slip
      var bestMateFor = E.isMate(p.sBest) && p.sBest > 0, bestMateAgainst = E.isMate(p.sBest) && p.sBest < 0;
      var afterMateFor = E.isMate(p.sAfter) && p.sAfter > 0, afterMateAgainst = E.isMate(p.sAfter) && p.sAfter < 0;
      if (!p.isBest && !p.book && p.legalCount > 1) {
        if (afterMateAgainst && !bestMateAgainst) {
          cls = p.sBest < -999 ? 'inaccuracy' : p.sBest < -700 ? 'mistake' : 'blunder';
        } else if (bestMateFor && !afterMateFor) {
          cls = p.sAfter >= 700 ? 'miss' : p.sAfter >= 300 ? 'mistake' : 'blunder';
        }
      }
      // missed opportunities
      if (cls === 'inaccuracy' || cls === 'mistake' || cls === 'blunder') {
        if (bestMateFor || afterMateAgainst) { /* handled above */ }
        else if (prev && prev.loss >= 0.1 && loss >= 0.1) {
          var beforeTheirError = ep(-prev.sBest); // our EP before their mistake
          if (epBest - beforeTheirError >= 0.1 && epAfter >= beforeTheirError - 0.06) cls = 'miss';
        }
      }
      p.cls = cls;
  }

  // Live classification of a single move (used for move feedback during bot games).
  // o: {posBefore, posAfter, uci, san, color, legalCount, sBest, bestUci, secondBest, sAfter, book, prev, pv, replyPv}
  function classifyMove(o) {
    var isBest = o.uci === o.bestUci;
    var p = { i: 0, uci: o.uci, san: o.san, color: o.color, from: o.uci.slice(0, 2), to: o.uci.slice(2, 4), legalCount: o.legalCount,
      sBest: o.sBest, sAfter: isBest ? o.sBest : o.sAfter, isBest: isBest, book: !!o.book, bestUci: o.bestUci,
      pv: o.pv || [], replyPv: o.replyPv || [], secondBest: isBest ? o.secondBest : o.sBest };
    if (!p.book && p.legalCount > 1 && (isBest || ep(p.sBest) - ep(p.sAfter) <= 0.02)) p.sacCand = isSacrifice(o.posBefore, o.uci);
    classifyPly(p, o.prev || null, o.posBefore);
    p.comment = comment(p, [o.posBefore, o.posAfter], [p]);
    return p;
  }

  // ------------------------------------------------------------------ coach comments
  function sanOf(pos, uci) {
    var m = pos.parseMove(uci);
    return m ? pos.san(m) : uci;
  }
  // Replay a SAN pv from a position; returns {sans, positions}
  function replay(pos, sans, max) {
    var p = pos.clone(), out = [];
    for (var i = 0; i < Math.min(sans.length, max || 8); i++) {
      var m = p.parseMove(sans[i]);
      if (!m) break;
      out.push(p.san(m));
      p.makeMove(m);
    }
    return { sans: out, end: p };
  }
  function materialFor(pos, color) { var m = pos.material(); return color === 'w' ? m.w - m.b : m.b - m.w; }
  function pvLine(pos, firstUci, pv) {
    var p = pos.clone();
    var m = p.parseMove(firstUci);
    if (!m) return '';
    var parts = [], moveNo = p.fullmove, white = p.turn === C.WHITE;
    parts.push((white ? moveNo + '. ' : moveNo + '... ') + p.san(m));
    p.makeMove(m);
    var rest = pv && pv[0] && sameMove(pos, firstUci, pv[0]) ? pv.slice(1) : (pv || []);
    for (var i = 0; i < Math.min(rest.length, 5); i++) {
      var mm = p.parseMove(rest[i]);
      if (!mm) break;
      var w = p.turn === C.WHITE;
      parts.push((w ? p.fullmove + '. ' : '') + p.san(mm));
      p.makeMove(mm);
    }
    return parts.join(' ');
  }
  function sameMove(pos, uci, san) { var m = pos.parseMove(san); return !!m && m.uci() === uci; }

  function comment(p, positions, plies) {
    var pos = positions[p.i], after = positions[p.i + 1];
    var bestSan = p.bestUci ? sanOf(pos, p.bestUci) : null;
    var you = p.color === 'w' ? 'White' : 'Black';
    var out = { headline: '', text: '', line: '' };
    var mateBest = E.isMate(p.sBest) && p.sBest > 0 ? E.mateIn(p.sBest) : null;
    var oppMate = E.isMate(p.sAfter) && p.sAfter < 0 ? -E.mateIn(p.sAfter) : null;
    var name = function (k) { return { brilliant: 'brilliant', great: 'a great move', best: 'the best move', excellent: 'excellent', good: 'good', book: 'a book move', inaccuracy: 'an inaccuracy', mistake: 'a mistake', miss: 'a miss', blunder: 'a blunder', forced: 'forced' }[k]; };
    out.headline = p.san + ' is ' + name(p.cls);
    var t = '';
    switch (p.cls) {
      case 'book':
        var op = typeof PSOpenings !== 'undefined' ? PSOpenings.nameFor(collectKeys(positions, p.i + 1)) : null;
        t = op ? 'This is opening theory: ' + op.name + '.' : 'A well-known opening move.';
        break;
      case 'forced': t = 'It was the only legal move.'; break;
      case 'brilliant':
        t = 'Giving up the ' + PIECE_NAMES[p.sac.piece] + ' is the strongest continuation. Sacrifices like this are hard to see!';
        break;
      case 'great':
        t = p.epAfter >= 0.75 ? 'The only move that keeps your advantage. Everything else lets it slip.' :
          p.epAfter >= 0.4 ? 'The only move that holds the balance. Well found!' : 'The only move that keeps you in the game.';
        break;
      case 'best':
        if (mateBest) t = 'It leads to a forced checkmate.';
        else if (E.isMate(p.sAfter) && p.sAfter >= E.MATE) t = 'Checkmate!';
        else t = randomPick(['That is exactly what the engine wanted.', 'Spot on.', 'The strongest move in the position.', 'Perfect.'], p.i);
        break;
      case 'excellent':
        t = 'Almost as strong as ' + bestSan + '.';
        break;
      case 'good':
        t = 'A decent move, but ' + bestSan + ' was stronger.';
        break;
      default:
        t = reason(p, pos, after, bestSan, mateBest, oppMate);
    }
    if (E.isMate(p.sAfter) && p.sAfter >= E.MATE && p.cls !== 'best') t = 'Checkmate!';
    out.text = t;
    if (p.bestUci && !p.isBest && p.cls !== 'book' && p.cls !== 'forced') out.line = 'Best: ' + pvLine(pos, p.bestUci, p.pv);
    void you; void plies;
    return out;
  }

  function reason(p, pos, after, bestSan, mateBest, oppMate) {
    var parts = [];
    if (p.cls === 'miss') {
      if (mateBest) parts.push('You had a forced mate in ' + mateBest + ' starting with ' + bestSan + '.');
      else parts.push('Your opponent slipped, but this lets them off the hook. ' + bestSan + ' would have kept the advantage.');
      return parts.join(' ');
    }
    if (oppMate) parts.push('It allows checkmate in ' + oppMate + '.');
    else if (mateBest) parts.push('It misses a forced mate in ' + mateBest + '.');
    else {
      // what does the opponent win?
      var hang = after.hangingPieces(p.color === 'w' ? C.WHITE : C.BLACK);
      var reply = p.replyPv && p.replyPv[0] ? after.parseMove(p.replyPv[0]) : null;
      var hung = null;
      if (reply && (reply.flags & C.F_CAPTURE)) {
        hang.forEach(function (hp) { if (hp.square === reply.to) hung = hp; });
      }
      if (hung && (hung.piece & 7) !== C.PAWN) parts.push('It leaves your ' + PIECE_NAMES[C.TYPE_CHARS.charAt(hung.piece & 7)] + ' on ' + C.sqName(hung.square) + ' unprotected.');
      else {
        var r = replay(after, p.replyPv || [], 5);
        var lost = materialFor(after, p.color) - materialFor(r.end, p.color);
        if (lost >= 2) parts.push('It loses material' + (lost >= 9 ? ' (your queen)' : lost >= 5 ? ' (a rook)' : lost >= 3 ? ' (a piece)' : '') + ' after ' + r.sans.slice(0, 3).join(' ') + '.');
        else if (p.epAfter < 0.3 && p.epBest >= 0.5) parts.push('Your position falls apart after this.');
        else if (p.epBest >= 0.7 && p.epAfter < 0.6) parts.push('It throws away a winning advantage.');
        else parts.push('It worsens your position.');
      }
    }
    if (bestSan) {
      var bm = pos.parseMove(p.bestUci);
      var gainTxt = '';
      if (bm && (bm.flags & C.F_CAPTURE) && pos.see(bm) > 50) gainTxt = ', winning material';
      parts.push('Better was ' + bestSan + gainTxt + '.');
    }
    return parts.join(' ');
  }
  function randomPick(arr, seed) { return arr[seed % arr.length]; }
  function collectKeys(positions, upto) { var k = []; for (var i = 0; i <= upto; i++) k.push(positions[i].key()); return k; }

  // ------------------------------------------------------------------ summary
  function summarize(plies, evalSTM, positions, game) {
    var N = plies.length;
    var white = evalSTM.map(function (s, k) { return positions[k].turn === C.WHITE ? s : -s; });
    var wps = white.map(function (s) { return wp(s); });
    var windowSize = Math.max(2, Math.min(8, Math.floor(N / 10)));
    var windows = [];
    for (var a = 0; a < windowSize - 2; a++) windows.push(wps.slice(0, windowSize));
    for (var s = 0; s + windowSize <= wps.length; s++) windows.push(wps.slice(s, s + windowSize));
    var weights = windows.map(function (xs) { return Math.max(0.5, Math.min(12, stddev(xs))); });
    var per = { w: [], b: [] };
    plies.forEach(function (p, k) {
      var wgt = weights[Math.min(k, weights.length - 1)] || 1;
      per[p.color].push({ acc: p.acc, w: wgt });
    });
    var accuracy = {};
    ['w', 'b'].forEach(function (c) {
      var arr = per[c];
      if (!arr.length) { accuracy[c] = null; return; }
      var ws = arr.reduce(function (t, x) { return t + x.w; }, 0);
      var wm = arr.reduce(function (t, x) { return t + x.acc * x.w; }, 0) / ws;
      var hm = arr.length / arr.reduce(function (t, x) { return t + 1 / Math.max(1, x.acc); }, 0);
      accuracy[c] = Math.round(((wm + hm) / 2) * 10) / 10;
    });
    var counts = { w: {}, b: {} };
    UI.CLS_ORDER.concat(['forced']).forEach(function (k) { counts.w[k] = 0; counts.b[k] = 0; });
    plies.forEach(function (p) { counts[p.color][p.cls]++; });
    var gameRating = {
      w: ratingFromAccuracy(accuracy.w, per.w.length),
      b: ratingFromAccuracy(accuracy.b, per.b.length)
    };
    // phases
    var phases = { opening: { w: [], b: [] }, middlegame: { w: [], b: [] }, endgame: { w: [], b: [] } };
    var inOpening = true;
    plies.forEach(function (p, k) {
      var pos = positions[k];
      var nonPawn = 0, queens = 0;
      var b = pos.board;
      for (var sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        var t = b[sq] & 7;
        if (!b[sq] || t === C.KING || t === C.PAWN) continue;
        nonPawn += C.MATERIAL_POINTS[t];
        if (t === C.QUEEN) queens++;
      }
      var phase;
      if (inOpening && (p.book || k < 16) && nonPawn > 50) phase = 'opening';
      else { inOpening = false; phase = (nonPawn <= 26 || (queens === 0 && nonPawn <= 34)) ? 'endgame' : 'middlegame'; }
      phases[phase][p.color].push(p);
    });
    var phaseInfo = {};
    Object.keys(phases).forEach(function (ph) {
      phaseInfo[ph] = {};
      ['w', 'b'].forEach(function (c) {
        var arr = phases[ph][c];
        if (!arr.length) { phaseInfo[ph][c] = null; return; }
        var allBook = arr.every(function (p) { return p.cls === 'book' || p.cls === 'forced'; });
        var acc = arr.reduce(function (t, p) { return t + p.acc; }, 0) / arr.length;
        phaseInfo[ph][c] = allBook ? 'book' : acc >= 92 ? 'best' : acc >= 85 ? 'excellent' : acc >= 75 ? 'good' : acc >= 62 ? 'inaccuracy' : acc >= 50 ? 'mistake' : 'blunder';
      });
    });
    var opening = game.startFen === C.START_FEN && typeof PSOpenings !== 'undefined' ? PSOpenings.nameFor(game.keys) : null;
    return { accuracy: accuracy, counts: counts, gameRating: gameRating, phases: phaseInfo, opening: opening };
  }

  return { analyze: analyze, VERSION: VERSION, ratingFromAccuracy: ratingFromAccuracy, moveAccuracy: moveAccuracy, isSacrifice: isSacrifice, classifyMove: classifyMove };
})();

// ------------------------------------------------------------------ Review page
(function () {
  'use strict';
  var C = PSChess, E = PSEngine;
  var S = null;

  App.register('review', {
    enter: function (main, args) {
      S = { token: 0 };
      var id = args && args[0];
      var meta = id ? Games.get(id) : null;
      if (!meta) return chooser(main);
      var game;
      try { game = C.parsePgn(meta.pgn); } catch (e) { main.innerHTML = '<div class="page"><div class="empty">Could not read this game: ' + UI.esc(e.message) + '</div></div>'; return; }
      S.meta = meta; S.game = game;
      var page = UI.el('<div class="page-board side-layout has-eval"></div>');
      main.appendChild(page);
      var top = UI.el('<div></div>'), bottom = UI.el('<div></div>');
      var row = UI.el('<div class="board-row"></div>');
      var evalEl = UI.el('<div></div>');
      var wrap = App.boardWrap();
      row.appendChild(evalEl); row.appendChild(wrap);
      var panel = UI.el('<div class="panel"></div>');
      var side = UI.el('<div class="side-col"></div>');
      side.appendChild(top); side.appendChild(panel); side.appendChild(bottom);
      page.appendChild(row); page.appendChild(side);
      S.dom = { panel: panel, top: UI.playerBar(top), bottom: UI.playerBar(bottom) };
      S.evalBar = UI.evalBar(evalEl);
      S.orientation = meta.userColor === 'b' ? 'b' : 'w';
      S.board = App.newBoard(wrap, { onMove: onRetryMove, orientation: S.orientation });
      S.ply = -1;
      setPlayers();
      S.keyHandler = function (e) {
        if (!S || !S.analysis || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.key === 'ArrowRight') { go(S.ply + 1); e.preventDefault(); }
        else if (e.key === 'ArrowLeft') { go(S.ply - 1); e.preventDefault(); }
        else if (e.key === 'ArrowUp') { go(-1); e.preventDefault(); }
        else if (e.key === 'ArrowDown') { go(S.game.ply() - 1); e.preventDefault(); }
        else if (e.key === 'f') { S.board.flip(); setPlayers(); show(S.ply); }
      };
      window.addEventListener('keydown', S.keyHandler);
      showPosition(-1);
      var cached = Store.get('review-' + id, null);
      if (cached && cached.v === PSReview.VERSION && cached.plies && cached.plies.length === game.ply()) { S.analysis = cached; summaryView(); }
      else {
        // maybe the review was made in another browser / the app: use the backup copy before re-analysing
        Store.pull(['review-' + id]).then(function () {
          if (!S) return;
          var c2 = Store.get('review-' + id, null);
          if (c2 && c2.v === PSReview.VERSION && c2.plies && c2.plies.length === game.ply()) { S.analysis = c2; summaryView(); }
          else runAnalysis();
        });
      }
    },
    leave: function () {
      if (!S) return;
      S.token++;
      if (S.keyHandler) window.removeEventListener('keydown', S.keyHandler);
      if (S.board) S.board.destroy();
      S = null;
    }
  });

  function chooser(main) {
    var page = UI.el('<div class="page"><h1>Game Review</h1></div>');
    main.appendChild(page);
    var games = Games.all();
    var c = UI.el('<div class="cards" style="grid-template-columns:1fr 1fr"></div>');
    page.appendChild(c);
    var recent = UI.el('<div class="card"><h3>Review one of your games</h3></div>');
    if (!games.length) recent.insertAdjacentHTML('beforeend', '<p class="muted">No games yet. <a href="#/play">Play a bot</a> first, or paste a PGN.</p>');
    games.slice(0, 12).forEach(function (g) {
      var bot = PSBots.byId(g.botId);
      var r = UI.el('<a href="#/review/' + g.id + '" style="display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--line);color:var(--text);text-decoration:none"><span class="mini-av">' + PSBots.avatar(bot || PSBots.YOU_LOOK, 28) + '</span><b>' + UI.esc(g.opponent) + '</b><span class="res ' + (g.userResult || 'D') + '">' + UI.esc(g.result) + '</span><span class="faint" style="margin-left:auto">' + UI.timeAgo(g.date) + '</span></a>');
      recent.appendChild(r);
    });
    c.appendChild(recent);
    var imp = UI.el('<div class="card"><h3>Paste a PGN</h3><textarea class="pgn" placeholder="1. e4 e5 2. Nf3 Nc6 ..."></textarea><div style="margin-top:10px"><button class="btn btn-primary">Review</button></div></div>');
    c.appendChild(imp);
    imp.querySelector('button').onclick = function () { var id = importPgn(imp.querySelector('textarea').value); if (id) App.go('#/review/' + id); };
  }

  function names() {
    var m = S.meta, bot = PSBots.byId(m.botId);
    var w = { name: m.white || 'White', rating: m.whiteRating && m.whiteRating !== '?' ? m.whiteRating : '', avatar: PSBots.avatar(PSBots.YOU_LOOK, 40), look: PSBots.YOU_LOOK };
    var b = { name: m.black || 'Black', rating: m.blackRating && m.blackRating !== '?' ? m.blackRating : '', avatar: PSBots.avatar(PSBots.YOU_LOOK, 40), look: PSBots.YOU_LOOK };
    if (bot) {
      var botSide = m.userColor === 'w' ? b : w;
      botSide.avatar = PSBots.avatar(bot, 40); botSide.look = bot.look; botSide.rating = bot.elo; botSide.name = bot.name;
    } else if (m.imported) {
      w.avatar = PSBots.avatarSvg({ bg: '#d8d4cc', skin: '#efcaa8', hair: '#6b4a2b', hairStyle: 'short', shirt: '#ffffff' }, 40);
      b.avatar = PSBots.avatarSvg({ bg: '#3c3a37', skin: '#d6a27c', hair: '#1b1b1b', hairStyle: 'side', shirt: '#222222' }, 40);
    }
    return { w: w, b: b };
  }

  function setPlayers() {
    var n = names();
    var bottomColor = S.board.orientation(), topColor = bottomColor === 'w' ? 'b' : 'w';
    S.dom.top.set({ avatar: n[topColor].avatar, name: n[topColor].name, rating: n[topColor].rating, flag: '' });
    S.dom.bottom.set({ avatar: n[bottomColor].avatar, name: n[bottomColor].name, rating: n[bottomColor].rating, flag: '' });
  }

  function coachHtml(head, text, line, cls) {
    return '<div class="coach"><div class="av">' + PSBots.avatarSvg(PSBots.COACH_LOOK, 56) + '</div><div class="bubble">' +
      (head ? '<div class="headline">' + (cls ? UI.classIcon(cls) : '') + '<span>' + UI.esc(head) + '</span></div>' : '') +
      '<div>' + UI.esc(text) + '</div>' + (line ? '<div class="line">' + UI.esc(line) + '</div>' : '') + '</div></div>';
  }

  // ------------------------------------------------------------------ analysis run
  function runAnalysis() {
    var token = ++S.token;
    var p = S.dom.panel;
    p.innerHTML = '<div class="panel-head">' + UI.icon('review') + 'Game Review</div>' + coachHtml('', 'Give me a moment, I am going through your game move by move...', '') +
      '<div class="panel-body"><div class="field-label" data-lbl>Evaluating positions</div><div class="progress"><div></div></div><p class="hint-text" style="margin-top:12px">Engine: Stockfish 19 · ' + Settings.get('reviewTime') + ' ms per position. You can change the depth in Settings.</p></div>';
    var bar = p.querySelector('.progress > div'), lbl = p.querySelector('[data-lbl]');
    PSReview.analyze(S.game, { movetime: Settings.get('reviewTime') }, function (f, label) {
      if (!S || token !== S.token) return;
      bar.style.width = Math.round(f * 100) + '%';
      lbl.textContent = label + ' · ' + Math.round(f * 100) + '%';
    }).then(function (an) {
      if (!S || token !== S.token) return;
      an.id = S.meta.id;
      S.analysis = an;
      Store.set('review-' + S.meta.id, an);
      var userAcc = S.meta.userColor ? an.summary.accuracy[S.meta.userColor] : null;
      Games.update(S.meta.id, { accuracy: userAcc !== null && userAcc !== undefined ? userAcc.toFixed(1) : (an.summary.accuracy.w + ' / ' + an.summary.accuracy.b) });
      PSSound.play('notify');
      summaryView();
    }).catch(function (e) {
      if (!S || token !== S.token) return;
      p.querySelector('.panel-body').innerHTML = '<div class="empty">Analysis failed: ' + UI.esc(e.message) + '<br>Is the server running? Start it with <code>python3 server.py</code>.</div><button class="btn btn-primary" data-retry>Try again</button>';
      p.querySelector('[data-retry]').onclick = runAnalysis;
    });
  }

  // ------------------------------------------------------------------ summary
  function summaryView() {
    S.mode = 'summary';
    var an = S.analysis, sm = an.summary, n = names();
    var p = S.dom.panel;
    var userColor = S.meta.userColor;
    var acc = userColor ? sm.accuracy[userColor] : null;
    var msg;
    if (acc === null || acc === undefined) msg = 'Here is how both sides played.';
    else if (acc >= 90) msg = 'Outstanding game! You played like a master.';
    else if (acc >= 80) msg = 'Well played! Let\'s look at the key moments.';
    else if (acc >= 65) msg = 'A solid effort, with a few moments worth reviewing.';
    else msg = 'Tough game. Let\'s find out where things went wrong.';
    var table = '<table class="cls-table">';
    UI.CLS_ORDER.forEach(function (k, i) {
      var cw = sm.counts.w[k], cb = sm.counts.b[k];
      var col = UI.CLS[k].color;
      table += '<tr' + (i === 6 ? ' class="sep"' : '') + '><td class="lbl">' + UI.CLS[k].label + '</td><td class="n" style="color:' + (cw ? col : 'var(--faint)') + '">' + cw + '</td><td class="ic">' + UI.classIcon(k) + '</td><td class="n" style="color:' + (cb ? col : 'var(--faint)') + '">' + cb + '</td></tr>';
    });
    table += '</table>';
    var ph = function (name, key) {
      var a = sm.phases[key];
      if (!a.w && !a.b) return '';
      return '<div class="phase-row"><span>' + name + '</span><span class="pi">' + (a.w ? UI.classIcon(a.w) : '') + '</span><span class="pi">' + (a.b ? UI.classIcon(a.b) : '') + '</span></div>';
    };
    p.innerHTML = '<div class="panel-head">' + UI.icon('review') + 'Game Review</div>' +
      coachHtml('', msg + (sm.opening ? ' Opening: ' + sm.opening.name + '.' : ''), '') +
      '<div class="graph" data-graph></div>' +
      '<div class="panel-body" style="padding-top:6px">' +
      '<div class="players-row"><div><div class="av">' + n.w.avatar.replace(/width="40" height="40"/, 'width="56" height="56"') + '</div><div class="nm">' + UI.esc(n.w.name) + '</div></div><div><div class="av">' + n.b.avatar.replace(/width="40" height="40"/, 'width="56" height="56"') + '</div><div class="nm">' + UI.esc(n.b.name) + '</div></div></div>' +
      '<div class="acc-row"><div class="acc-box w"><div class="l">Accuracy</div><div class="v">' + fmtAcc(sm.accuracy.w) + '</div></div><div class="acc-box b"><div class="l">Accuracy</div><div class="v">' + fmtAcc(sm.accuracy.b) + '</div></div></div>' +
      table +
      '<div class="game-rating"><span>Game Rating</span><span class="gr">' + (sm.gameRating.w || '-') + '</span><span class="gr b">' + (sm.gameRating.b || '-') + '</span></div>' +
      ph('Opening', 'opening') + ph('Middlegame', 'middlegame') + ph('Endgame', 'endgame') +
      '<p class="hint-text">Game rating is an estimate from accuracy. Analysis: Stockfish 19, ' + an.movetime + ' ms per position.</p>' +
      '</div>' +
      '<div class="panel-foot" style="flex-direction:column"><button class="btn btn-primary btn-big" data-start>Start Review</button><button class="btn btn-sm btn-ghost" data-rerun>Re-run analysis (' + Settings.get('reviewTime') + ' ms)</button></div>';
    drawGraph(p.querySelector('[data-graph]'));
    p.querySelector('[data-start]').onclick = function () { stepView(0); };
    p.querySelector('[data-rerun]').onclick = function () { Store.del('review-' + S.meta.id); runAnalysis(); };
    showPosition(S.game.ply() - 1);
  }
  function fmtAcc(a) { return a === null || a === undefined ? '-' : a.toFixed(1); }

  function drawGraph(el) {
    if (!el) return;
    var ev = S.analysis.evalsWhite, n = ev.length - 1;
    var W = 440, H = 86;
    var pts = ev.map(function (s, k) {
      var pct = E.isMate(s) ? (s > 0 ? 1 : 0) : (E.winChance(s) + 1) / 2;
      return [n ? k / n * W : 0, H - pct * H];
    });
    var area = 'M0,' + H + ' ' + pts.map(function (p) { return 'L' + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + ' L' + W + ',' + H + ' Z';
    var dots = '';
    S.analysis.plies.forEach(function (p, k) {
      if (['brilliant', 'great', 'miss', 'mistake', 'blunder'].indexOf(p.cls) < 0) return;
      var pt = pts[k + 1];
      dots += '<circle cx="' + pt[0].toFixed(1) + '" cy="' + pt[1].toFixed(1) + '" r="3.6" fill="' + UI.CLS[p.cls].color + '" stroke="#222" stroke-width="0.8"/>';
    });
    var cur = S.ply >= -1 ? (n ? (S.ply + 1) / n * W : 0) : -10;
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><path d="' + area + '" fill="#f1efea"/><line x1="0" y1="' + H / 2 + '" x2="' + W + '" y2="' + H / 2 + '" stroke="#8a8680" stroke-width="0.7" stroke-dasharray="3 3"/>' +
      '<line x1="' + cur + '" y1="0" x2="' + cur + '" y2="' + H + '" stroke="#5b9bd5" stroke-width="1.6"/>' + dots + '</svg>';
    el.onclick = function (e) {
      var r = el.getBoundingClientRect();
      var k = Math.round((e.clientX - r.left) / r.width * n) - 1;
      if (S.mode !== 'step') stepView(Math.max(0, k)); else go(k);
    };
  }

  // ------------------------------------------------------------------ step-by-step review
  function stepView(k) {
    S.mode = 'step';
    var p = S.dom.panel;
    p.innerHTML = '<div class="panel-head">' + UI.icon('review') + 'Game Review<button class="btn btn-sm btn-ghost" style="margin-left:auto" data-sum>Summary</button></div>' +
      '<div data-coach></div><div class="graph" data-graph></div>' +
      '<div class="panel-body" style="padding:0" data-moves></div>' +
      '<div class="panel-tools"><div class="tools-l"><button class="btn icon-btn" data-a="flip" title="Flip board (F)">' + UI.icon('flip') + '</button><button class="btn btn-sm" data-a="best" title="Show the best move">Best</button><button class="btn btn-sm" data-a="retry" title="Try to find a better move">' + UI.icon('retry').replace('<svg', '<svg width="15" height="15"') + 'Retry</button><button class="btn icon-btn" data-a="key" title="Next key moment">' + UI.icon('key') + '</button></div>' +
      '<div><button class="btn icon-btn" data-a="first">' + UI.icon('first') + '</button><button class="btn icon-btn" data-a="prev">' + UI.icon('prev') + '</button><button class="btn icon-btn" data-a="next">' + UI.icon('next') + '</button><button class="btn icon-btn" data-a="last">' + UI.icon('last') + '</button></div></div>';
    p.querySelector('[data-sum]').onclick = summaryView;
    p.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var a = b.dataset.a;
        if (a === 'first') go(-1);
        else if (a === 'prev') go(S.ply - 1);
        else if (a === 'next') go(S.ply + 1);
        else if (a === 'last') go(S.game.ply() - 1);
        else if (a === 'flip') { S.board.flip(); setPlayers(); show(S.ply); }
        else if (a === 'best') { S.showBest = !S.showBest; show(S.ply); }
        else if (a === 'retry') startRetry();
        else if (a === 'key') nextKey();
      };
    });
    S.showBest = true;
    go(k);
  }

  function go(k) {
    var n = S.game.ply();
    k = Math.max(-1, Math.min(n - 1, k));
    var moved = k !== S.ply;
    S.ply = k;
    S.retry = null;
    show(k, moved);
  }

  function show(k, sound) {
    showPosition(k, sound);
    if (S.mode !== 'step') return;
    var p = S.dom.panel;
    var an = S.analysis;
    var coach = p.querySelector('[data-coach]');
    if (k < 0) coach.innerHTML = coachHtml('Starting position', 'Use the arrows (or your keyboard) to walk through the game.', '');
    else {
      var pl = an.plies[k];
      coach.innerHTML = coachHtml(pl.comment.headline, pl.comment.text, pl.comment.line, pl.cls);
    }
    drawGraph(p.querySelector('[data-graph]'));
    var classes = an.plies.map(function (x) { return x.cls; });
    UI.renderMoves(p.querySelector('[data-moves]'), S.game.history, { cur: k, classes: classes, onClick: go, startFen: S.game.startFen });
  }

  function showPosition(k, sound) {
    var g = S.game;
    var fen = k < 0 ? g.startFen : g.history[k].fenAfter;
    var tmp = new C.Game(fen);
    var mv = k >= 0 ? g.history[k] : null;
    var an = S.analysis;
    var pl = an && k >= 0 ? an.plies[k] : null;
    var tints = {};
    if (mv && pl && S.mode === 'step') {
      var col = UI.CLS[pl.cls] ? UI.CLS[pl.cls].color : null;
      if (col) { tints[mv.from] = hexA(col, 0.5); tints[mv.to] = hexA(col, 0.62); }
    }
    S.board.setPosition(tmp.pieces(), { animate: true, lastMove: mv ? [mv.from, mv.to] : null, check: tmp.inCheck() ? tmp.kingSquare(tmp.turn()) : null });
    S.board.setTints(tints);
    S.board.setMovable(null, {});
    var badges = [];
    if (pl && S.mode === 'step') badges.push({ square: mv.to, html: UI.classIcon(pl.cls) });
    S.board.setBadges(badges);
    var arrows = [];
    if (pl && S.mode === 'step' && S.showBest && pl.bestUci && !pl.isBest && pl.cls !== 'book' && pl.cls !== 'forced') {
      arrows.push({ from: pl.bestUci.slice(0, 2), to: pl.bestUci.slice(2, 4), color: 'best' });
    }
    S.board.setArrows(arrows);
    if (an) S.evalBar.set(an.evalsWhite[k + 1], S.board.orientation());
    if (sound && mv) PSSound.forMove(mv);
  }
  function hexA(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }

  function nextKey() {
    var an = S.analysis;
    for (var k = S.ply + 1; k < an.plies.length; k++) {
      var c = an.plies[k].cls;
      if (c === 'blunder' || c === 'mistake' || c === 'miss' || c === 'brilliant' || c === 'great' || c === 'inaccuracy') {
        if (!S.meta.userColor || an.plies[k].color === S.meta.userColor || c === 'brilliant' || c === 'great') { go(k); return; }
      }
    }
    UI.toast('No more key moments');
  }

  // ------------------------------------------------------------------ retry: find a better move yourself
  function startRetry() {
    var k = S.ply;
    if (k < 0) return;
    var pl = S.analysis.plies[k];
    if (pl.isBest || pl.cls === 'book' || pl.cls === 'forced') { UI.toast('This move was already the best. Try a mistake instead.'); return; }
    var fen = S.game.history[k].fenBefore;
    var tmp = new C.Game(fen);
    S.retry = { k: k, game: tmp, pl: pl };
    S.board.setPosition(tmp.pieces(), { animate: true, lastMove: k > 0 ? [S.game.history[k - 1].from, S.game.history[k - 1].to] : null, check: tmp.inCheck() ? tmp.kingSquare(tmp.turn()) : null });
    S.board.setTints({}); S.board.setBadges([]); S.board.setArrows([]);
    S.board.setMovable(tmp.turn(), tmp.legalDests());
    var coach = S.dom.panel.querySelector('[data-coach]');
    coach.innerHTML = coachHtml('Retry', 'Find a better move than ' + pl.san + ' for ' + (tmp.turn() === 'w' ? 'White' : 'Black') + '.', '');
  }

  function onRetryMove(from, to, promo) {
    if (!S || !S.retry) return false;
    var r = S.retry, g = r.game;
    var m = g.move({ from: from, to: to, promotion: promo });
    if (!m) return false;
    S.board.setPosition(g.pieces(), { animate: true, lastMove: [m.from, m.to], check: g.inCheck() ? g.kingSquare(g.turn()) : null });
    S.board.setMovable(null, {});
    PSSound.forMove(m);
    var coach = S.dom.panel.querySelector('[data-coach]');
    var finish = function (ok, text) {
      S.board.flashBadge(m.to, ok ? UI.okBadge() : UI.badBadge());
      PSSound.play(ok ? 'correct' : 'wrong');
      coach.innerHTML = coachHtml(ok ? 'Well done!' : 'Not quite', text, '');
      setTimeout(function () { if (S && S.retry === r) { if (ok) go(r.k); else startRetry(); } }, ok ? 1600 : 1300);
    };
    if (m.uci === r.pl.bestUci) { finish(true, m.san + ' is the best move.'); return true; }
    if (g.isCheckmate()) { finish(true, 'Checkmate! That works too.'); return true; }
    coach.innerHTML = coachHtml('Checking...', 'Let me look at ' + m.san + '.', '');
    E.search(g.startFen, [], Math.max(400, S.analysis.movetime)).then(function (res) {
      if (!S || S.retry !== r) return;
      var s = E.scoreOf(g.pos, res);
      var mine = s === null ? null : -s;
      var loss = mine === null ? 1 : E.expectedPoints(r.pl.sBest) - E.expectedPoints(mine);
      if (loss < 0.03) finish(true, m.san + ' is also excellent. The engine liked ' + (r.pl.comment.line ? r.pl.comment.line.replace('Best: ', '') : 'it') + '.');
      else finish(false, m.san + ' is not better. Try again!');
    }).catch(function () { finish(false, 'Engine offline.'); });
    return true;
  }
})();
