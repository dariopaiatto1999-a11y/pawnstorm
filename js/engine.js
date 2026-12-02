/* Client for the local engine server (Mac) or in-page Stockfish WASM (phone/web build) + score helpers shared by bots, puzzles and review. */
var PSEngine = (function () {
  'use strict';
  var MATE = 100000;
  var online = null;

  // ---- Static (phone / web) mode: Stockfish 19 WASM in Web Workers, no server needed ----
  var STATIC = !!window.PS_STATIC;
  var SF_URL = 'engine/stockfish-19-lite-single.js';
  var INFO_RE = /^info .*?\bdepth (\d+).*?\bscore (cp|mate) (-?\d+)( lowerbound| upperbound)?.*?(?: pv (.*))?$/;
  var workers = [], queue = [];
  function poolSize() { var c = navigator.hardwareConcurrency || 2; return c >= 6 ? 2 : 1; }
  function makeWorker() {
    var w = { busy: false, ready: null, onLine: null };
    w.ready = new Promise(function (res, rej) {
      try { w.wk = new Worker(SF_URL); } catch (e) { rej(e); return; }
      w.wk.onmessage = function (ev) {
        var line = typeof ev.data === 'string' ? ev.data : (ev.data && ev.data.data) || '';
        if (line === 'uciok') { w.wk.postMessage('setoption name Hash value 16'); w.wk.postMessage('isready'); }
        else if (line === 'readyok' && !w.inited) { w.inited = true; res(w); }
        else if (w.onLine) w.onLine(line);
      };
      w.wk.onerror = function (e) { rej(e); };
      w.wk.postMessage('uci');
    });
    return w;
  }
  function ensurePool() {
    if (!workers.length) for (var i = 0; i < poolSize(); i++) workers.push(makeWorker());
    return Promise.all(workers.map(function (w) { return w.ready; }));
  }
  function runLocal(w, j) {
    return new Promise(function (resolve) {
      var lines = {}, t0 = Date.now(), wk = w.wk, timer;
      var mpv = Math.max(1, Math.min(64, j.multipv || 1));
      wk.postMessage('setoption name MultiPV value ' + mpv);
      if (j.elo) { wk.postMessage('setoption name UCI_LimitStrength value true'); wk.postMessage('setoption name UCI_Elo value ' + Math.max(1320, Math.min(3190, j.elo | 0))); }
      else wk.postMessage('setoption name UCI_LimitStrength value false');
      wk.postMessage('position fen ' + j.fen + (j.moves && j.moves.length ? ' moves ' + j.moves.join(' ') : ''));
      var go = j.depth ? 'go depth ' + Math.min(40, j.depth) : j.nodes ? 'go nodes ' + j.nodes : 'go movetime ' + Math.max(1, j.movetime || 100);
      if (j.depth && j.movetime) go += ' movetime ' + j.movetime;
      var limit = j.depth || j.nodes ? 60000 : (j.movetime || 100) + 10000;
      timer = setTimeout(function () { wk.postMessage('stop'); }, limit);
      w.onLine = function (line) {
        if (line.indexOf('info') === 0 && line.indexOf(' score ') > 0) {
          var m = INFO_RE.exec(line); if (!m) return;
          var km = / multipv (\d+)/.exec(line), k = km ? +km[1] : 1;
          if (m[4] && lines[k]) return;
          var pv = (m[5] || '').trim().split(/\s+/).filter(Boolean), val = +m[3];
          lines[k] = { depth: +m[1], score: m[2] === 'cp' ? val : null, mate: m[2] === 'mate' ? val : null, pv: pv, move: pv[0] || null };
        } else if (line.indexOf('bestmove') === 0) {
          clearTimeout(timer); w.onLine = null;
          var parts = line.split(/\s+/), best = parts[1] && parts[1] !== '(none)' ? parts[1] : null;
          var ordered = Object.keys(lines).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return lines[k]; });
          var top = ordered[0] || { depth: 0, score: null, mate: null, pv: [] };
          resolve({ move: best, score: top.score, mate: top.mate, depth: top.depth, pv: top.pv, lines: ordered, time: Date.now() - t0, engine: 'sf' });
        }
      };
      wk.postMessage(go);
    });
  }
  function pump() {
    workers.forEach(function (w) {
      if (w.busy || !w.inited || !queue.length) return;
      var item = queue.shift(); w.busy = true;
      runLocal(w, item.job).then(function (r) { w.busy = false; item.resolve(r); pump(); });
    });
  }
  function localSearch(j) {
    return ensurePool().then(function () { return new Promise(function (resolve) { queue.push({ job: j, resolve: resolve }); pump(); }); });
  }

  function post(url, body) {
    if (STATIC) {
      if (url === '/api/search') return localSearch(body);
      if (url === '/api/batch') return Promise.all(body.jobs.map(localSearch)).then(function (r) { return { results: r }; });
    }
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status)); return j; }); });
  }

  function status() {
    if (STATIC) return ensurePool().then(function () { online = true; return { ok: true, engine: 'Stockfish 19' }; },
      function () { online = false; return { ok: false }; });
    return fetch('/api/status').then(function (r) { return r.json(); })
      .then(function (j) { online = !!j.ok; return j; })
      .catch(function () { online = false; return { ok: false }; });
  }

  // opts: {multipv, depth, nodes, elo, engine: 'sf' | 'sjeng'}
  function job(fen, moves, movetime, opts) {
    var j = { fen: fen, moves: moves || [] };
    opts = opts || {};
    if (movetime) j.movetime = Math.round(movetime);
    ['multipv', 'depth', 'nodes', 'elo', 'engine'].forEach(function (k) { if (opts[k]) j[k] = opts[k]; });
    if (!j.movetime && !j.depth && !j.nodes) j.movetime = 500;
    return j;
  }
  function search(fen, moves, movetime, opts) {
    return post('/api/search', job(fen, moves, movetime, opts));
  }

  function batch(jobs) {
    if (!jobs.length) return Promise.resolve([]);
    return post('/api/batch', { jobs: jobs.map(function (j) { return job(j.fen, j.moves, j.movetime, j); }) })
      .then(function (r) { return r.results; });
  }

  // Score of one MultiPV line (side to move's view, mates encoded like scoreOf).
  function lineScore(l) {
    if (l.mate !== null && l.mate !== undefined) return l.mate > 0 ? MATE - l.mate : -MATE - l.mate;
    return l.score;
  }

  // Every legal move scored by one MultiPV search: [{move, uci, score, pv}] best first (mover's view).
  function allMoves(startFen, historyUci, pos, opts) {
    opts = opts || {};
    var legal = pos.legalMoves();
    var n = Math.min(64, legal.length);
    return search(startFen, historyUci, opts.movetime || null, { multipv: n, depth: opts.depth || (opts.movetime ? null : 8) }).then(function (r) {
      var byUci = {};
      (r.lines || []).forEach(function (l) { if (l.move) byUci[l.move] = l; });
      var out = legal.map(function (m) {
        var l = byUci[m.uci()];
        return { move: m, uci: m.uci(), score: l ? lineScore(l) : -MATE + 1, pv: l ? l.pv : [] };
      });
      out.sort(function (a, b) { return b.score - a.score; });
      return out;
    });
  }

  // Score of an engine result from the side to move's view; mates as +/-(MATE - n). Null if unknown.
  function scoreOf(pos, r) {
    if (!r) return null;
    if (r.mate !== null && r.mate !== undefined) return r.mate > 0 ? MATE - r.mate : -MATE - r.mate;
    if (r.score !== null && r.score !== undefined) return r.score;
    if (r.move && pos) {
      var m = pos.parseMove(r.move);
      if (m) {
        pos.makeMove(m);
        var mate = pos.inCheck() && pos.legalMoves().length === 0;
        pos.undoMove();
        if (mate) return MATE - 1;
      }
    }
    return null;
  }

  function isMate(s) { return s !== null && s !== undefined && Math.abs(s) >= MATE - 1000; }
  function mateIn(s) { return isMate(s) ? (s > 0 ? MATE - s : -(MATE + s)) : null; }

  // Winning chances in [-1, 1] (logistic model on centipawns, as used by open-source analysis tools).
  function winChance(cp) {
    if (cp === null || cp === undefined) return 0;
    if (cp >= MATE - 1000) return 1;
    if (cp <= -MATE + 1000) return -1;
    cp = Math.max(-2000, Math.min(2000, cp));
    return 2 / (1 + Math.exp(-0.00368208 * cp)) - 1;
  }
  // Expected points (0..1) for the side the score belongs to.
  function expectedPoints(cp) { return (winChance(cp) + 1) / 2; }
  function winPercent(cp) { return 50 + 50 * winChance(cp); }

  function formatScore(cpWhite) {
    if (cpWhite === null || cpWhite === undefined) return '';
    if (isMate(cpWhite)) {
      var n = mateIn(cpWhite);
      return (n > 0 ? 'M' : '-M') + Math.abs(n);
    }
    var v = cpWhite / 100;
    return (v > 0 ? '+' : '') + v.toFixed(Math.abs(v) >= 10 ? 0 : 1);
  }

  // Evaluate every legal move of a position with short searches (children searched in parallel).
  // Returns [{move, uci, score}] sorted best first, score from the mover's view.
  function rootScores(startFen, historyUci, pos, movetime, opts) {
    opts = opts || {};
    var legal = pos.legalMoves();
    var entries = [], jobs = [], idx = [];
    for (var i = 0; i < legal.length; i++) {
      var m = legal[i];
      pos.makeMove(m);
      var replies = pos.legalMoves().length;
      var e = { move: m, uci: m.uci(), score: null };
      if (!replies) e.score = pos.inCheck() ? MATE - 1 : 0;
      else if (pos.insufficientMaterial()) e.score = 0;
      pos.undoMove();
      entries.push(e);
      if (e.score === null) {
        jobs.push({ fen: startFen, moves: historyUci.concat([e.uci]), movetime: movetime });
        idx.push(i);
      }
    }
    return batch(jobs).then(function (res) {
      for (var j = 0; j < res.length; j++) {
        var en = entries[idx[j]];
        pos.makeMove(en.move);
        var s = scoreOf(pos, res[j]);
        pos.undoMove();
        en.score = s === null ? 0 : -s;
        if (res[j] && res[j].pv) en.pv = res[j].pv;
      }
      entries.sort(function (a, b) { return b.score - a.score; });
      return entries;
    });
  }

  function isOnline() { return online; }

  return {
    MATE: MATE, status: status, search: search, batch: batch, scoreOf: scoreOf, isMate: isMate, mateIn: mateIn,
    lineScore: lineScore, allMoves: allMoves,
    winChance: winChance, expectedPoints: expectedPoints, winPercent: winPercent, formatScore: formatScore,
    rootScores: rootScores, isOnline: isOnline
  };
})();
