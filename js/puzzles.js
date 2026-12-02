/*
 * Puzzles, app style: a Puzzle Path map (levels on a winding path, scenery, clouds over the locked part)
 * and a solve screen (coach bubble, board, Hint / Retry / Next).
 * Every level is a different verified puzzle; you must play the best move to go forward.
 */
(function () {
  'use strict';
  var C = PSChess;
  var DATA = null;
  var S = null;
  var STEP = 86;          // vertical distance between levels on the map
  var CHAPTER = 10;
  var COACH_LINES = ['Never skip puzzle day!', 'Ready for the next one?', 'Tactics win games. Let\'s train!', 'Look for checks, captures and threats.', 'One puzzle a day keeps blunders away.'];
  var GOOD_TAGS = ['Exactly!', 'That\'s it!', 'Got it!', 'Correct!', 'Nice!'];

  function progress() {
    var p = Store.get('puzzles', null) || {};
    p.levels = p.levels || {};
    if (p.rating === undefined) p.rating = 800;
    p.streak = p.streak || 0;
    return p;
  }
  function saveProgress(p) { p._t = Date.now(); Store.set('puzzles', p); }
  function firstUnsolved(p) {
    var k = 0;
    while (DATA && k < DATA.levels.length && p.levels[DATA.levels[k].id]) k++;
    return k;
  }
  function load() {
    if (DATA) return Promise.resolve(DATA);
    return fetch('data/puzzles.json').then(function (r) { if (!r.ok) throw new Error('missing'); return r.json(); }).then(function (d) { DATA = d; return d; });
  }

  App.register('puzzles', {
    enter: function (main, args) {
      S = { token: 0, main: main };
      main.innerHTML = '<div class="app-screen"><div class="app-head">' + UI.icon('puzzles') + 'Puzzles</div><div class="empty">Loading puzzles...</div></div>';
      load().then(function () {
        if (!S) return;
        if (args && args[0] === 'play') openSolve(Math.max(0, (+args[1] || 1) - 1));
        else renderMap();
      }).catch(function () {
        main.innerHTML = '<div class="page"><div class="empty">Puzzle file not found. Run <code>python3 tools/build_ladder.py</code>.</div></div>';
      });
    },
    leave: function () {
      if (!S) return;
      S.token++;
      if (S.keyHandler) window.removeEventListener('keydown', S.keyHandler);
      if (S.board) S.board.destroy();
      S = null;
    }
  });

  // ------------------------------------------------------------------ map
  function tri(i) {
    var t = (i / 5) % 2;
    return t < 1 ? t * 2 - 1 : 3 - t * 2;
  }

  function renderMap() {
    if (S.board) { S.board.destroy(); S.board = null; }
    var p = progress();
    var n = DATA.levels.length;
    var cur = Math.min(firstUnsolved(p), n - 1);
    var allDone = firstUnsolved(p) >= n;
    var shown = Math.min(n, cur + 26);
    var main = S.main;
    main.innerHTML = '';
    var screen = UI.el('<div class="app-screen"></div>');
    screen.innerHTML = '<div class="app-head">' + UI.icon('puzzles') + 'Puzzles</div>' +
      '<div class="map-scroll"><div class="map grass"></div></div>' +
      '<div class="coach-float"><div class="av">' + PSBots.avatarSvg(PSBots.COACH_LOOK, 62) + '</div><div class="bubble"></div></div>' +
      '<button class="map-jump" title="Back to your level">' + UI.icon('next').replace('<svg', '<svg style="transform:rotate(90deg)"') + '</button>' +
      '<div class="app-bottom"><div class="inner">' +
      '<div class="app-stats"><span class="rating-big">' + p.rating + '</span><span class="flame">' + flameSvg() + (p.streak || 0) + '</span><div class="prog"><div></div></div><span class="chest">' + PSPath.TROPHY + '</span></div>' +
      '<div class="app-actions"><button class="btn btn-list" title="All levels">' + listSvg() + '</button><button class="btn btn-primary btn-cta">' + (allDone ? 'All levels solved!' : 'Solve Puzzles') + '</button></div>' +
      '</div></div>';
    main.appendChild(screen);
    var scroll = screen.querySelector('.map-scroll');
    var map = screen.querySelector('.map');
    var W = scroll.clientWidth || 900;
    var H = (shown + 5) * STEP + 300;
    map.style.height = H + 'px';
    var cx = W / 2, A = Math.min(150, W * 0.2);
    var xy = function (i) { return { x: cx + A * tri(i + 2.5), y: H - 200 - i * STEP }; };
    var rnd = PSPath.mulberry(7);
    var html = '';
    // stepping stones between tiles
    for (var i = 0; i < shown - 1; i++) {
      var a = xy(i), b = xy(i + 1);
      for (var k = 1; k <= 2; k++) {
        var t = k / 3;
        html += '<i class="map-step" style="left:' + (a.x + (b.x - a.x) * t).toFixed(0) + 'px;top:' + (a.y + (b.y - a.y) * t + 14).toFixed(0) + 'px"></i>';
      }
    }
    // scenery on both sides
    var kinds = ['tree', 'bench', 'tree', 'pond', 'pine', 'cabin', 'bush', 'statue', 'tree', 'rocks', 'pine', 'bush'];
    var sizes = { tree: [120, 150], pine: [90, 150], bush: [90, 60], flowers: [60, 30], pond: [190, 126], bench: [150, 110], cabin: [190, 190], statue: [110, 156], rocks: [90, 50] };
    for (var d = 0; d < shown + 4; d += 2) {
      var base = xy(Math.min(d, shown));
      var side = tri(d + 2.5) > 0 ? -1 : 1;
      var kind = kinds[(d / 2) % kinds.length];
      var sz = sizes[kind];
      var x = cx + side * (A + 150 + rnd() * 90);
      html += deco(kind, x, base.y + 40, sz);
      // far scenery to fill wide screens
      if (W > 760) {
        var far = cx - side * (A + 330 + rnd() * Math.max(40, W / 2 - A - 420));
        var fk = ['tree', 'pine', 'bush', 'rocks', 'tree', 'flowers'][Math.floor(rnd() * 6)];
        html += deco(fk, far, base.y + 10 + rnd() * 40, sizes[fk]);
      }
      if (rnd() < 0.7) html += deco('flowers', base.x + (rnd() - 0.5) * 220, base.y + 60, sizes.flowers);
    }
    // tiles
    var unlocked = firstUnsolved(p);
    for (var j = 0; j < shown; j++) {
      var pt = xy(j);
      var lv = DATA.levels[j];
      var st = p.levels[lv.id] ? 'done' : j === unlocked ? 'current' : 'locked';
      html += '<button class="map-tile ' + st + '" data-k="' + j + '" style="left:' + pt.x.toFixed(0) + 'px;top:' + pt.y.toFixed(0) + 'px;background-image:' + PSPath.tile(st) + '" title="Level ' + (j + 1) + ' · rating ' + lv.rating + '">' +
        '<span class="num">' + (j + 1) + '</span>' + (st === 'current' ? '<span class="next-label">Level ' + (j + 1) + '</span>' : '') + '</button>';
    }
    // clouds over the locked part
    var fogFrom = xy(Math.min(shown - 1, unlocked + 4)).y + 60;
    html += '<div class="map-fog" style="top:0;height:' + Math.max(0, fogFrom) + 'px"></div>';
    for (var c = unlocked + 4; c < shown + 6; c += 2) {
      var cy = xy(Math.min(c, shown)).y;
      for (var q = 0; q < 3; q++) {
        var w = 260 + rnd() * 220;
        html += '<div class="map-cloud" style="left:' + (W * (0.15 + q * 0.35) + (rnd() - 0.5) * 160).toFixed(0) + 'px;top:' + (cy + (rnd() - 0.5) * 60).toFixed(0) + 'px;width:' + w.toFixed(0) + 'px;height:' + (w * 0.56).toFixed(0) + 'px;background-image:' + PSPath.cloud(1 + (c * 3 + q) % 9) + '"></div>';
      }
    }
    map.innerHTML = html;
    function deco(kind, x, y, sz) {
      return '<div class="map-deco" style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px;width:' + sz[0] + 'px;height:' + sz[1] + 'px;background-image:' + PSPath.art(kind) + '"></div>';
    }
    // interactions
    map.querySelectorAll('.map-tile').forEach(function (b) {
      b.onclick = function () {
        var k = +b.dataset.k;
        if (b.classList.contains('locked')) { coachSay('Solve level ' + (unlocked + 1) + ' first to unlock this one.'); PSSound.play('illegal'); return; }
        App.go('#/puzzles/play/' + (k + 1));
      };
    });
    screen.querySelector('.btn-cta').onclick = function () { if (!allDone) App.go('#/puzzles/play/' + (unlocked + 1)); };
    screen.querySelector('.btn-list').onclick = function () { levelList(p, unlocked); };
    // chapter progress: solved levels within the current group of 10
    var chStart = Math.floor(unlocked / CHAPTER) * CHAPTER, solvedIn = 0;
    for (var z = chStart; z < Math.min(n, chStart + CHAPTER); z++) if (p.levels[DATA.levels[z].id]) solvedIn++;
    screen.querySelector('.prog > div').style.width = (solvedIn / CHAPTER * 100) + '%';
    coachSay(p.streak >= 3 ? 'You are on a ' + p.streak + '-puzzle streak. Keep it going!' : COACH_LINES[Math.floor(Math.random() * COACH_LINES.length)]);
    function coachSay(t) { screen.querySelector('.coach-float .bubble').textContent = t; }
    // scroll to the current level
    var target = xy(Math.min(unlocked, shown - 1)).y - scroll.clientHeight * 0.62;
    scroll.scrollTop = Math.max(0, target);
    var jump = screen.querySelector('.map-jump');
    scroll.addEventListener('scroll', function () { jump.classList.toggle('on', Math.abs(scroll.scrollTop - target) > scroll.clientHeight * 0.8); });
    jump.onclick = function () { scroll.scrollTo({ top: target, behavior: 'smooth' }); };
  }

  function flameSvg() { return '<svg viewBox="0 0 24 24"><path fill="#ff9f1c" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z"/></svg>'; }
  function listSvg() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor"/></svg>'; }

  function levelList(p, unlocked) {
    var rows = DATA.levels.map(function (lv, k) {
      var st = p.levels[lv.id];
      var open = st || k <= unlocked;
      return '<tr class="' + (k === unlocked ? 'cur' : '') + '"><td><b>Level ' + (k + 1) + '</b></td><td class="muted">' + lv.rating + '</td><td>' +
        (st ? '<span class="stars" style="font-size:14px">' + '★★★'.slice(0, st.stars) + '</span>' : k === unlocked ? '<span class="tag">Next</span>' : '<span class="faint">locked</span>') + '</td><td style="text-align:right">' +
        (open ? '<button class="btn btn-sm" data-k="' + k + '">' + (st ? 'Replay' : 'Play') + '</button>' : '') + '</td></tr>';
    }).join('');
    var m = UI.modal({ html: '<div class="modal-top"><button class="btn icon-btn modal-x" data-close>' + UI.icon('cross') + '</button><h2 style="font-size:22px">All levels</h2><p>' + Object.keys(p.levels).length + ' of ' + DATA.levels.length + ' solved</p></div><div class="list-sheet"><table>' + rows + '</table></div>' });
    m.el.style.width = '440px';
    m.el.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { m.close(); App.go('#/puzzles/play/' + (+b.dataset.k + 1)); }; });
    var curRow = m.el.querySelector('tr.cur');
    if (curRow) curRow.scrollIntoView({ block: 'center' });
  }

  // ------------------------------------------------------------------ solve screen
  function openSolve(k) {
    var p = progress();
    var unlocked = firstUnsolved(p);
    k = Math.min(k, DATA.levels.length - 1);
    if (k > unlocked && !p.levels[DATA.levels[k].id]) { UI.toast('Solve level ' + (unlocked + 1) + ' first'); App.go('#/puzzles'); return; }
    var main = S.main;
    main.innerHTML = '';
    var screen = UI.el('<div class="solve"></div>');
    screen.innerHTML = '<div class="app-head"><button class="back" title="Back to the path">' + UI.icon('prev') + '</button><span data-title></span><button class="gear" title="Settings">' + UI.icon('settings') + '</button></div>' +
      '<div class="solve-body"><div class="solve-board"></div><div class="solve-side">' +
      '<div class="solve-coach"><div class="av">' + PSBots.avatarSvg(PSBots.COACH_LOOK, 66) + '</div><div class="bubble"><div class="b-title"><span class="cb-box"></span><span data-bt></span></div><div class="b-text" data-bx></div></div></div>' +
      '<div class="solve-foot"><div class="row"><span class="lbl" data-lvl></span><span class="meta" data-meta></span></div><div class="prog green"><div style="width:0"></div></div></div>' +
      '<div class="solve-actions"></div></div></div>';
    main.appendChild(screen);
    screen.querySelector('.back').onclick = function () { App.go('#/puzzles'); };
    screen.querySelector('.gear').onclick = function () { App.go('#/settings'); };
    var wrap = screen.querySelector('.solve-board');
    wrap.classList.add('theme-' + Settings.get('theme'));
    S.board = App.newBoard(wrap, { onMove: onUserMove });
    S.screen = screen;
    S.keyHandler = function (e) { if (e.key === 'ArrowRight' && S.solved) nextLevel(); };
    window.addEventListener('keydown', S.keyHandler);
    startLevel(k);
  }

  function q(sel) { return S.screen.querySelector(sel); }

  function startLevel(k) {
    S.token++;
    var token = S.token;
    var lv = DATA.levels[k];
    S.k = k; S.lv = lv;
    S.game = new C.Game(lv.fen);
    S.idx = 0; S.attempts = 0; S.hint = 0; S.usedHelp = false; S.solved = false; S.busy = true; S.wrong = null;
    S.solverColor = S.game.turn() === 'w' ? 'b' : 'w';
    S.solverMoves = Math.ceil((lv.moves.length - 1) / 2);
    q('[data-title]').textContent = 'Puzzle ' + (k + 1);
    q('[data-lvl]').textContent = 'Level ' + (k + 1);
    var p = progress();
    q('[data-meta]').textContent = 'Puzzle rating ' + lv.rating + ' · You ' + p.rating;
    S.board.setOrientation(S.solverColor);
    S.board.setPosition(S.game.pieces(), { animate: false, lastMove: null, check: null });
    S.board.setMovable(null, {});
    S.board.setArrows([]); S.board.setHint(null); S.board.setBadges([]); S.board.clearTags();
    bubble(null, colorName() + ' to Move', 'Watch your opponent\'s move...');
    setProgress();
    actions('hint');
    setTimeout(function () { if (S && token === S.token) playAuto(); }, 700);
  }

  function colorName() { return S.solverColor === 'w' ? 'White' : 'Black'; }
  function setProgress() {
    var done = Math.floor(S.idx / 2);
    q('.solve-foot .prog > div').style.width = (S.solved ? 100 : done / S.solverMoves * 100) + '%';
  }
  function bubble(state, title, text) {
    var box = q('.cb-box');
    box.className = 'cb-box' + (state ? ' ' + state : '');
    box.innerHTML = state === 'ok' ? UI.icon('check') : state === 'bad' ? UI.icon('cross') : '';
    q('[data-bt]').textContent = title;
    q('[data-bx]').textContent = text;
  }

  // buttons under the board: 'hint' tools, 'retry' after a wrong move, 'next' after solving
  function actions(mode) {
    var box = q('.solve-actions');
    if (mode === 'retry') {
      box.innerHTML = '<button class="btn btn-big big btn-retry">' + UI.icon('retry').replace('<svg', '<svg width="22" height="22"') + 'Retry</button>';
      box.querySelector('button').onclick = retryMove;
    } else if (mode === 'next') {
      box.innerHTML = '<button class="btn btn-primary btn-big big">' + UI.icon('next').replace('<svg', '<svg width="22" height="22"') + 'Next Puzzle</button>';
      box.querySelector('button').onclick = nextLevel;
    } else {
      box.innerHTML = '<button class="tool-btn" data-a="hint">' + UI.icon('hint') + 'Hint</button>' +
        '<button class="tool-btn" data-a="sol"' + (S.attempts ? '' : ' disabled') + '>' + UI.icon('eye') + 'Solution</button>' +
        '<button class="tool-btn" data-a="restart">' + UI.icon('retry') + 'Restart</button>';
      box.querySelector('[data-a="hint"]').onclick = hint;
      box.querySelector('[data-a="sol"]').onclick = showSolution;
      box.querySelector('[data-a="restart"]').onclick = function () { startLevel(S.k); };
    }
  }

  function playAuto() {
    var m = S.game.move(S.lv.moves[S.idx]);
    S.idx++;
    S.board.setPosition(S.game.pieces(), { animate: true, lastMove: [m.from, m.to], check: S.game.inCheck() ? S.game.kingSquare(S.game.turn()) : null });
    PSSound.forMove(m);
    S.busy = false;
    S.board.setMovable(S.solverColor, S.game.legalDests());
    if (S.idx === 1) bubble(null, colorName() + ' to Move', 'Find the best move for ' + colorName() + '.');
    setProgress();
  }

  function onUserMove(from, to, promo) {
    if (!S || S.busy || S.solved || S.wrong) return false;
    var expected = S.lv.moves[S.idx];
    var m = S.game.move({ from: from, to: to, promotion: promo });
    if (!m) return false;
    var last = S.idx === S.lv.moves.length - 1;
    var correct = m.uci === expected || (last && S.lv.mate && S.game.isCheckmate());
    S.board.setPosition(S.game.pieces(), { animate: true, lastMove: [m.from, m.to], check: S.game.inCheck() ? S.game.kingSquare(S.game.turn()) : null });
    S.board.setHint(null); S.board.setArrows([]);
    S.board.setMovable(null, {});
    var token = S.token;
    if (correct) {
      PSSound.forMove(m);
      S.idx++;
      S.hint = 0;
      if (S.idx >= S.lv.moves.length) { S.board.tag(m.to, '<span class="pill">' + GOOD_TAGS[Math.floor(Math.random() * GOOD_TAGS.length)] + '</span><span class="plus">+1</span>'); solved(m); return true; }
      S.board.tag(m.to, '<span class="pill">' + GOOD_TAGS[Math.floor(Math.random() * GOOD_TAGS.length)] + '</span>', '', 1100);
      PSSound.play('correct');
      bubble('ok', m.san + ' is correct', 'Keep going...');
      S.busy = true;
      setProgress();
      setTimeout(function () { if (S && token === S.token) playAuto(); }, 650);
    } else {
      S.attempts++;
      S.wrong = m;
      S.board.flashBadge(m.to, UI.badBadge());
      PSSound.play('wrong');
      bubble('bad', m.san + ' is incorrect', S.attempts === 1 ? 'That is not the best move. Try again.' : 'Still not it. Use a hint if you need one.');
      actions('retry');
    }
    return true;
  }

  function retryMove() {
    if (!S.wrong) return;
    S.game.undo();
    S.wrong = null;
    var h = S.game.history, lm = h[h.length - 1];
    S.board.setBadges([]);
    S.board.setPosition(S.game.pieces(), { animate: true, lastMove: lm ? [lm.from, lm.to] : null, check: S.game.inCheck() ? S.game.kingSquare(S.game.turn()) : null });
    S.board.setMovable(S.solverColor, S.game.legalDests());
    bubble(null, colorName() + ' to Move', 'Find the best move for ' + colorName() + '.');
    actions('hint');
  }

  function hint() {
    if (S.busy || S.solved || S.wrong) return;
    var exp = S.lv.moves[S.idx];
    S.usedHelp = true;
    S.hint++;
    S.board.setHint(exp.slice(0, 2));
    if (S.hint > 1) S.board.setArrows([{ from: exp.slice(0, 2), to: exp.slice(2, 4), color: 'hint' }]);
    bubble(null, 'Hint', S.hint > 1 ? 'Play the move shown by the arrow.' : 'Look at the highlighted piece.');
  }

  function showSolution() {
    if (S.busy || S.solved || S.wrong) return;
    S.usedHelp = true;
    S.shown = true;
    var exp = S.lv.moves[S.idx];
    S.board.setHint(exp.slice(0, 2));
    S.board.setArrows([{ from: exp.slice(0, 2), to: exp.slice(2, 4), color: 'hint' }]);
    var m = S.game.pos.parseMove(exp);
    bubble(null, 'Solution', 'The best move is ' + (m ? S.game.pos.san(m) : exp) + '. Play it to continue.');
  }

  function solved(m) {
    S.solved = true;
    S.busy = true;
    setProgress();
    var p = progress();
    var clean = S.attempts === 0 && !S.usedHelp;
    var stars = clean ? 3 : (!S.shown && S.attempts <= 1) ? 2 : 1;
    var prev = p.levels[S.lv.id];
    var firstTime = !prev;
    p.levels[S.lv.id] = { stars: Math.max(stars, prev ? prev.stars : 0), t: Date.now(), attempts: S.attempts };
    var delta = null;
    if (firstTime) {
      var expected = 1 / (1 + Math.pow(10, (S.lv.rating - p.rating) / 400));
      delta = Math.round(28 * ((clean ? 1 : 0) - expected));
      p.rating = Math.max(100, p.rating + delta);
      p.streak = clean ? (p.streak || 0) + 1 : 0;
    }
    saveProgress(p);
    PSSound.play('solved');
    bubble('ok', m.san + ' is correct', clean ? 'Perfect! You solved it on the first try.' : 'Solved! Well done.');
    actions('next');
    var themes = (S.lv.themes || []).map(themeName).filter(Boolean);
    setTimeout(function () {
      if (!S || !S.solved) return;
      PSPath.confetti(document.body);
      var md = UI.modal({ html: '<div class="done-modal"><button class="btn icon-btn modal-x" data-close>' + UI.icon('cross') + '</button><div class="art">' + PSPath.TROPHY + '</div><h2>Puzzle Solved!</h2>' +
        '<div class="stars-big">' + '★★★'.slice(0, stars) + '<span style="color:#55524d">' + '★★★'.slice(0, 3 - stars) + '</span></div>' +
        (delta !== null ? '<div class="delta ' + (delta >= 0 ? 'up' : 'down') + '">Puzzle rating ' + p.rating + ' (' + (delta >= 0 ? '+' : '') + delta + ')</div>' : '<div class="delta">Replay complete</div>') +
        (themes.length ? '<div class="theme-tags" style="justify-content:center">' + themes.map(function (t) { return '<span class="tag">' + UI.esc(t) + '</span>'; }).join('') + '</div>' : '') +
        '<button class="btn btn-primary btn-big" data-next>Next Puzzle</button><button class="btn btn-ghost" data-path style="margin-top:8px;width:100%">Back to the path</button></div>' });
      md.el.querySelector('[data-next]').onclick = function () { md.close(); nextLevel(); };
      md.el.querySelector('[data-path]').onclick = function () { md.close(); App.go('#/puzzles'); };
    }, 600);
  }

  function nextLevel() {
    if (!S) return;
    if (S.k + 1 >= DATA.levels.length) { UI.toast('You finished every level!'); App.go('#/puzzles'); return; }
    App.go('#/puzzles/play/' + (S.k + 2));
  }

  var THEME_NAMES = { hangingPiece: 'Hanging piece', fork: 'Fork', quietMove: 'Quiet move', sacrifice: 'Sacrifice', promotion: 'Promotion',
    endgame: 'Endgame', mateIn1: 'Mate in 1', mateIn2: 'Mate in 2', mateIn3: 'Mate in 3', mateIn4: 'Mate in 4', mateIn5: 'Mate in 5',
    long: 'Long combination', pin: 'Pin', skewer: 'Skewer', discoveredAttack: 'Discovered attack', backRankMate: 'Back-rank mate', trap: null };
  function themeName(t) { return THEME_NAMES[t] === undefined ? t : THEME_NAMES[t]; }
})();
