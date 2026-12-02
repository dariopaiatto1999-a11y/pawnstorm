/* Play vs bots page. */
(function () {
  'use strict';
  var C = PSChess;
  var MODES = {
    challenge: { label: 'Challenge', desc: 'No hints, no takebacks. Just you vs the bot.' },
    friendly: { label: 'Friendly', desc: 'Hints and takebacks are allowed.' },
    assisted: { label: 'Assisted', desc: 'Hints, takebacks and a live evaluation bar.' }
  };
  var TIMES = [['none', 'No timer'], ['60+0', '1 min'], ['180+2', '3 | 2'], ['300+0', '5 min'], ['600+0', '10 min'], ['900+10', '15 | 10'], ['1800+0', '30 min']];

  var S = null; // page state

  function fresh() {
    var prefs = Store.get('playPrefs', {}) || {};
    return { phase: 'setup', botId: prefs.botId || 'ines', color: prefs.color || 'w', mode: prefs.mode || 'friendly', time: prefs.time || 'none',
      feedback: prefs.feedback !== false, fb: newFb(),
      game: new C.Game(), userColor: 'w', token: 0, viewPly: null, clocks: null, timer: null, hintStep: 0, lastBotEval: null, evalToken: 0 };
  }

  App.register('play', {
    enter: function (main) {
      S = fresh();
      var page = UI.el('<div class="page-board side-layout"></div>');
      main.appendChild(page);
      var top = UI.el('<div></div>'), bottom = UI.el('<div></div>');
      var row = UI.el('<div class="board-row"></div>');
      var evalEl = UI.el('<div style="display:none"></div>');
      var wrap = App.boardWrap();
      row.appendChild(evalEl); row.appendChild(wrap);
      var panel = UI.el('<div class="panel"></div>');
      var side = UI.el('<div class="side-col"></div>');
      side.appendChild(top); side.appendChild(panel); side.appendChild(bottom);
      page.appendChild(row); page.appendChild(side);
      S.dom = { page: page, top: UI.playerBar(top), bottom: UI.playerBar(bottom), panel: panel, evalEl: evalEl, wrap: wrap };
      S.evalBar = UI.evalBar(evalEl);
      S.board = App.newBoard(wrap, { onMove: onUserMove });
      S.keyHandler = function (e) { onKey(e); };
      window.addEventListener('keydown', S.keyHandler);
      var live = Store.get('live', null);
      if (live && live.moves && !live.over) resume(live);
      else showSetup();
    },
    leave: function () {
      if (!S) return;
      S.token++;
      stopClock();
      window.removeEventListener('keydown', S.keyHandler);
      if (S.board) S.board.destroy();
      S = null;
    }
  });

  // ------------------------------------------------------------------ setup
  function showSetup() {
    S.phase = 'setup';
    S.game = new C.Game();
    var bot = PSBots.byId(S.botId) || PSBots.BOTS[0];
    S.userColor = S.color === 'b' ? 'b' : 'w';
    S.board.setOrientation(S.userColor);
    S.board.setPosition(S.game.pieces(), { animate: false, lastMove: null, check: null });
    S.board.setMovable(null, {});
    S.board.setArrows([]);
    S.dom.evalEl.style.display = 'none';
    S.dom.page.classList.remove('has-eval');
    setBars();
    var p = S.dom.panel;
    p.innerHTML = '<div class="panel-head">' + UI.icon('play') + 'Play Bots</div><div class="panel-body"></div><div class="panel-foot"><button class="btn btn-primary btn-big" data-go>Play</button></div>';
    var body = p.querySelector('.panel-body');
    var hero = UI.el('<div class="bot-hero"><div class="big-av"></div><div style="flex:1"><div class="bot-title"></div><div class="bubble"></div></div></div>');
    body.appendChild(hero);
    function renderHero() {
      var b = PSBots.byId(S.botId);
      hero.querySelector('.big-av').innerHTML = PSBots.avatar(b, 104);
      hero.querySelector('.bot-title').innerHTML = UI.esc(b.name) + '<span class="r">' + b.elo + '</span> <span style="font-size:18px">' + (b.flag || '') + '</span>';
      hero.querySelector('.bubble').textContent = b.bio;
      setBars();
    }
    PSBots.CATEGORIES.forEach(function (cat) {
      var bots = PSBots.BOTS.filter(function (b) { return b.cat === cat.id; });
      var lo = bots[0].elo, hi = bots[bots.length - 1].elo;
      var sec = UI.el('<div class="cat"><div class="cat-name"><span>' + cat.name + '</span><span>' + lo + (hi !== lo ? '-' + hi : '') + '</span></div><div class="bot-grid"></div></div>');
      var grid = sec.querySelector('.bot-grid');
      bots.forEach(function (b) {
        var t = UI.el('<button class="bot-tile' + (b.id === S.botId ? ' sel' : '') + '" title="' + UI.esc(b.name) + ' (' + b.elo + ')">' + PSBots.avatar(b, 60) + '<span class="elo">' + b.elo + '</span></button>');
        t.onclick = function () {
          S.botId = b.id;
          body.querySelectorAll('.bot-tile').forEach(function (x) { x.classList.remove('sel'); });
          t.classList.add('sel');
          renderHero();
          savePrefs();
        };
        t.ondblclick = function () { startGame(); };
        grid.appendChild(t);
      });
      body.appendChild(sec);
    });
    var colorSeg = UI.el('<div><div class="field-label">I play as</div><div class="seg"></div></div>');
    [['w', 'White', 'white'], ['r', 'Random', 'random'], ['b', 'Black', 'black']].forEach(function (c) {
      var btn = UI.el('<button class="' + (S.color === c[0] ? 'on' : '') + '">' + UI.icon(c[2]).replace('<svg', '<svg width="20" height="20"') + c[1] + '</button>');
      btn.onclick = function () {
        S.color = c[0];
        colorSeg.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        btn.classList.add('on');
        S.userColor = c[0] === 'b' ? 'b' : 'w';
        S.board.setOrientation(S.userColor);
        setBars();
        savePrefs();
      };
      colorSeg.querySelector('.seg').appendChild(btn);
    });
    body.appendChild(colorSeg);
    var modeSeg = UI.el('<div><div class="field-label">Mode</div><div class="seg"></div><div class="hint-text"></div></div>');
    Object.keys(MODES).forEach(function (k) {
      var btn = UI.el('<button class="' + (S.mode === k ? 'on' : '') + '">' + MODES[k].label + '</button>');
      btn.onclick = function () {
        S.mode = k;
        modeSeg.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        btn.classList.add('on');
        modeSeg.querySelector('.hint-text').textContent = MODES[k].desc;
        savePrefs();
      };
      modeSeg.querySelector('.seg').appendChild(btn);
    });
    modeSeg.querySelector('.hint-text').textContent = MODES[S.mode].desc;
    body.appendChild(modeSeg);
    var fbRow = UI.el('<div class="toggle" style="margin-top:8px"><span><b>Move Feedback</b><div class="hint-text" style="margin-top:2px">Stockfish classifies every move you make: Brilliant, Great, Best, Book, Mistake...</div></span><button class="switch' + (S.feedback ? ' on' : '') + '"></button></div>');
    fbRow.querySelector('button').onclick = function () { S.feedback = !S.feedback; this.classList.toggle('on', S.feedback); savePrefs(); };
    body.appendChild(fbRow);
    var timeSel = UI.el('<div><div class="field-label">Time control</div><select class="select"></select></div>');
    TIMES.forEach(function (t) { timeSel.querySelector('select').insertAdjacentHTML('beforeend', '<option value="' + t[0] + '">' + t[1] + '</option>'); });
    timeSel.querySelector('select').value = S.time;
    timeSel.querySelector('select').onchange = function () { S.time = this.value; savePrefs(); setBars(); };
    body.appendChild(timeSel);
    renderHero();
    p.querySelector('[data-go]').onclick = startGame;
  }

  function savePrefs() { Store.set('playPrefs', { botId: S.botId, color: S.color, mode: S.mode, time: S.time, feedback: S.feedback }, true); }
  function newFb() { return { cache: {}, classes: [], pending: null, shownAt: 0, last: null }; }

  function setBars() {
    var bot = PSBots.byId(S.botId);
    var botSide = S.userColor === 'w' ? 'b' : 'w';
    var cap = UI.captured(S.game);
    var adv = cap.adv;
    S.dom.top.set({ avatar: PSBots.avatar(bot, 40), name: bot.name, rating: bot.elo, flag: bot.flag, caps: cap[botSide], adv: botSide === 'w' ? adv : -adv });
    S.dom.bottom.set({ avatar: PSBots.avatar(PSBots.YOU_LOOK, 40), name: 'You', rating: Rating.display(), flag: '', caps: cap[S.userColor], adv: S.userColor === 'w' ? adv : -adv });
    if (S.clocks) {
      var turn = S.game.turn(), running = S.phase === 'playing';
      S.dom.top.set({ clock: S.clocks[botSide], running: running && turn === botSide });
      S.dom.bottom.set({ clock: S.clocks[S.userColor], running: running && turn === S.userColor });
    } else {
      S.dom.top.set({ clock: null }); S.dom.bottom.set({ clock: null });
    }
  }

  // ------------------------------------------------------------------ game
  function startGame() {
    S.userColor = S.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : S.color;
    S.game = new C.Game();
    S.phase = 'playing';
    S.viewPly = null;
    S.hintStep = 0;
    S.helpUsed = false;
    S.lastBotEval = null;
    S.clocks = S.time === 'none' ? null : (function () { var t = S.time.split('+'); var ms = +t[0] * 1000; return { w: ms, b: ms, inc: +t[1] * 1000 }; })();
    S.startedAt = Date.now();
    S.fb = newFb();
    S.board.setOrientation(S.userColor);
    S.board.setPosition(S.game.pieces(), { animate: false, lastMove: null, check: null });
    S.board.setTints({}); S.board.setBadges([]);
    PSSound.play('start');
    renderGamePanel();
    say(PSBots.byId(S.botId).bio);
    saveLive();
    afterPosition(null, true);
  }

  function resume(live) {
    S.botId = live.botId; S.mode = live.mode; S.time = live.time; S.userColor = live.userColor; S.color = live.color || live.userColor;
    S.game = new C.Game(live.startFen || undefined);
    (live.moves || []).forEach(function (u) { S.game.move(u); });
    S.clocks = live.clocks || null;
    S.helpUsed = !!live.helpUsed;
    S.startedAt = live.startedAt || Date.now();
    S.fb = newFb();
    if (live.feedback !== undefined) S.feedback = live.feedback;
    if (live.fbClasses) S.fb.classes = live.fbClasses.slice(0, S.game.ply());
    S.phase = 'playing';
    S.board.setOrientation(S.userColor);
    var h = S.game.history, lm = h.length ? h[h.length - 1] : null;
    S.board.setPosition(S.game.pieces(), { animate: false, lastMove: lm ? [lm.from, lm.to] : null, check: S.game.inCheck() ? S.game.kingSquare(S.game.turn()) : null });
    renderGamePanel();
    say(live.chat || "Let's continue our game!");
    afterPosition(null, true);
  }

  function saveLive() {
    if (!S || S.phase !== 'playing') return;
    Store.set('live', { botId: S.botId, mode: S.mode, time: S.time, userColor: S.userColor, color: S.color, moves: S.game.uciMoves(),
      clocks: S.clocks, startedAt: S.startedAt, chat: S.chatText, over: false, feedback: S.feedback, fbClasses: S.fb.classes, helpUsed: S.helpUsed }, true);
  }

  function renderGamePanel() {
    var bot = PSBots.byId(S.botId);
    var p = S.dom.panel;
    var allowHelp = S.mode !== 'challenge';
    p.innerHTML =
      '<div class="panel-head">' + UI.icon('play') + '<span>vs ' + UI.esc(bot.name) + ' <span class="muted" style="font-weight:600">(' + bot.elo + ')</span></span><span class="tag" style="margin-left:auto" data-rated></span><span class="tag">' + MODES[S.mode].label + '</span></div>' +
      '<div class="chat"><div class="av">' + PSBots.avatar(bot, 44) + '</div><div class="bubble"></div></div>' +
      (S.feedback ? '<div class="fb-row" data-fb><span class="fb-ic"></span><div class="fb-txt"><b>Move Feedback is on</b><span>Stockfish will classify each of your moves.</span></div></div>' : '') +
      '<div class="opening-name"></div>' +
      '<div class="panel-body" style="padding:0" data-moves></div>' +
      '<div class="panel-tools">' +
      '<div><button class="btn icon-btn" data-act="resign" title="Resign">' + UI.icon('flag') + '</button>' +
      (allowHelp ? '<button class="btn icon-btn" data-act="takeback" title="Takeback">' + UI.icon('undo') + '</button><button class="btn icon-btn" data-act="hint" title="Hint">' + UI.icon('hint') + '</button>' : '') +
      '<button class="btn icon-btn" data-act="flip" title="Flip board (F)">' + UI.icon('flip') + '</button></div>' +
      '<div><button class="btn icon-btn" data-act="first">' + UI.icon('first') + '</button><button class="btn icon-btn" data-act="prev">' + UI.icon('prev') + '</button><button class="btn icon-btn" data-act="next">' + UI.icon('next') + '</button><button class="btn icon-btn" data-act="last">' + UI.icon('last') + '</button></div>' +
      '</div>' +
      '<div class="panel-foot" data-foot style="display:none"></div>';
    p.querySelectorAll('[data-act]').forEach(function (b) { b.onclick = function () { action(b.dataset.act); }; });
    showRated();
    S.dom.evalEl.style.display = S.mode === 'assisted' ? '' : 'none';
    S.dom.page.classList.toggle('has-eval', S.mode === 'assisted');
    renderMoves();
  }

  function say(text) {
    S.chatText = text;
    var b = S.dom.panel.querySelector('.chat .bubble');
    if (b) b.textContent = text;
  }

  function renderMoves() {
    var box = S.dom.panel.querySelector('[data-moves]');
    if (!box) return;
    var h = S.game.history;
    var cur = S.viewPly === null ? h.length - 1 : S.viewPly;
    UI.renderMoves(box, h, { cur: cur, onClick: function (k) { view(k); }, startFen: S.game.startFen, classes: S.feedback ? S.fb.classes : null });
    var on = S.dom.panel.querySelector('.opening-name');
    var name = S.game.startFen === C.START_FEN ? PSOpenings.nameFor(S.game.keys) : null;
    if (on) on.innerHTML = name ? '<b>' + UI.esc(name.eco) + '</b> ' + UI.esc(name.name) : '&nbsp;';
  }

  function onUserMove(from, to, promo) {
    if (!S || S.phase !== 'playing' || S.viewPly !== null) return false;
    if (S.game.turn() !== S.userColor) return false;
    var m = S.game.move({ from: from, to: to, promotion: promo });
    if (!m) { PSSound.play('illegal'); return false; }
    S.hintStep = 0;
    S.board.setHint(null);
    S.board.setArrows([]);
    applyClockAfterMove(S.userColor);
    afterPosition(m, false);
    if (S.feedback) fbClassify(m);
    return true;
  }

  // Update board/UI after a move was made (or at start), then let the bot move if it's its turn.
  function afterPosition(m, initial) {
    var g = S.game;
    S.viewPly = null;
    var check = g.inCheck() ? g.kingSquare(g.turn()) : null;
    if (m) {
      S.board.setTints({}); S.board.setBadges([]);
      S.board.setPosition(g.pieces(), { animate: true, lastMove: [m.from, m.to], check: check });
      PSSound.forMove(m);
    } else S.board.setCheck(check);
    setBars();
    renderMoves();
    saveLive();
    var oc = g.outcome();
    if (oc) { finish(oc); return; }
    startClock();
    if (S.mode === 'assisted') updateEval();
    if (g.turn() === S.userColor) {
      S.board.setMovable(S.userColor, g.legalDests());
      if (S.feedback) fbAnalyze(g.ply()).catch(function () {});
    } else {
      S.board.setMovable(null, {});
      botMove();
    }
    void initial;
  }

  function botMove() {
    var bot = PSBots.byId(S.botId);
    var token = ++S.token;
    var t0 = Date.now();
    S.dom.top.set({ thinking: true });
    PSBots.chooseMove(bot, S.game, Math.random).then(function (res) {
      if (!S || token !== S.token || !res) return;
      var shown = S.feedback && S.fb.pending ? Promise.race([S.fb.pending, new Promise(function (r) { setTimeout(r, 2500); })]) : Promise.resolve();
      return shown.then(function () { return res; });
    }).then(function (res) {
      if (!S || token !== S.token || !res) return;
      var wait = Math.max(0, PSBots.humanDelay(bot) - (Date.now() - t0));
      if (S.feedback && S.fb.shownAt) wait = Math.max(wait, 900 - (Date.now() - S.fb.shownAt));
      if (S.clocks) wait = Math.min(wait, Math.max(0, S.clocks[S.game.turn()] / 30));
      setTimeout(function () {
        if (!S || token !== S.token) return;
        S.dom.top.set({ thinking: false });
        var m = S.game.move(res.uci);
        if (!m) { console.warn('bot move rejected', res); return; }
        botTalk(res, m);
        applyClockAfterMove(S.game.turn() === 'w' ? 'b' : 'w');
        afterPosition(m, false);
      }, wait);
    }).catch(function (e) { console.error(e); if (S) S.dom.top.set({ thinking: false }); });
  }

  function botTalk(res, m) {
    var ev = res.eval;
    var prev = S.lastBotEval;
    if (ev !== undefined && ev !== null) S.lastBotEval = ev;
    var r = Math.random();
    if (ev !== undefined && ev !== null && prev !== null && prev !== undefined) {
      if (ev - prev >= 280 && ev >= 220 && r < 0.6) return say(PSBots.line('blunderGift'));
      if (prev - ev >= 280 && ev <= -150 && r < 0.5) return say(PSBots.line('losing'));
    }
    if (m.captured === 'q' && r < 0.7) return say('Got your queen!');
    if (m.san.indexOf('+') >= 0 && r < 0.25) return say(PSBots.line('check'));
    if (S.game.ply() % 14 === 0 && r < 0.4) say(ev > 250 ? PSBots.line('winning') : ev < -250 ? PSBots.line('losing') : PSBots.line('thinking'));
  }

  function updateEval() {
    var tok = ++S.evalToken;
    var g = S.game;
    PSEngine.search(g.startFen, g.uciMoves(), 250).then(function (r) {
      if (!S || tok !== S.evalToken) return;
      var s = PSEngine.scoreOf(g.pos, r);
      if (s === null) return;
      var white = g.turn() === 'w' ? s : -s;
      S.evalBar.set(white, S.board.orientation());
    }).catch(function () {});
  }

  // ------------------------------------------------------------------ clocks
  function startClock() {
    stopClock();
    if (!S.clocks || S.phase !== 'playing') return;
    var last = Date.now();
    S.timer = setInterval(function () {
      var now = Date.now(), side = S.game.turn();
      S.clocks[side] -= now - last;
      last = now;
      if (S.clocks[side] <= 0) {
        S.clocks[side] = 0;
        stopClock();
        var other = side === 'w' ? 'b' : 'w';
        // flag: the other side wins unless it cannot mate
        var g = S.game, oc;
        if (insufficientFor(g, other)) oc = { result: '1/2-1/2', winner: null, reason: 'timeout vs insufficient material' };
        else oc = { result: other === 'w' ? '1-0' : '0-1', winner: other, reason: 'timeout' };
        g.setResult(oc.result, oc.winner, oc.reason);
        S.token++;
        finish(oc);
      }
      setBars();
    }, 100);
  }
  function stopClock() { if (S && S.timer) { clearInterval(S.timer); S.timer = null; } }
  function applyClockAfterMove(side) { if (S.clocks) S.clocks[side] += S.clocks.inc; }
  function insufficientFor(g, color) {
    var pcs = g.pieces().filter(function (p) { return p.color === color && p.type !== 'k'; });
    if (!pcs.length) return true;
    return pcs.length === 1 && (pcs[0].type === 'n' || pcs[0].type === 'b');
  }

  // ------------------------------------------------------------------ actions
  function action(a) {
    if (!S) return;
    if (a === 'flip') { S.board.flip(); setBars(); if (S.mode === 'assisted') updateEval(); return; }
    if (a === 'first') return view(-1);
    if (a === 'prev') return view((S.viewPly === null ? S.game.ply() - 1 : S.viewPly) - 1);
    if (a === 'next') return view((S.viewPly === null ? S.game.ply() - 1 : S.viewPly) + 1);
    if (a === 'last') return view(S.game.ply() - 1);
    if (S.phase !== 'playing') return;
    if (a === 'resign') {
      if (S.game.ply() < 2) { abort(); return; }
      UI.confirmBox('Resign?', 'Are you sure you want to resign this game?', 'Resign').then(function (ok) {
        if (!ok || !S || S.phase !== 'playing') return;
        var botSide = S.userColor === 'w' ? 'b' : 'w';
        var oc = { result: botSide === 'w' ? '1-0' : '0-1', winner: botSide, reason: 'resignation' };
        S.game.setResult(oc.result, oc.winner, oc.reason);
        S.token++;
        finish(oc);
      });
      return;
    }
    if (a === 'takeback') {
      if (!S.game.ply()) return;
      S.helpUsed = true;
      showRated();
      S.token++;
      S.dom.top.set({ thinking: false });
      if (S.game.turn() === S.userColor) { S.game.undo(); if (S.game.ply() && S.game.turn() !== S.userColor) S.game.undo(); }
      else S.game.undo();
      if (S.game.turn() !== S.userColor && S.game.ply()) S.game.undo();
      S.viewPly = null;
      S.fb.classes.length = Math.min(S.fb.classes.length, S.game.ply());
      S.fb.pending = null; S.fb.shownAt = 0;
      S.board.setTints({}); S.board.setBadges([]);
      var h = S.game.history, lm = h.length ? h[h.length - 1] : null;
      S.board.setPosition(S.game.pieces(), { animate: true, lastMove: lm ? [lm.from, lm.to] : null, check: S.game.inCheck() ? S.game.kingSquare(S.game.turn()) : null });
      S.board.setArrows([]); S.board.setHint(null); S.hintStep = 0;
      say('Sure, take it back.');
      afterPosition(null, false);
      return;
    }
    if (a === 'hint') {
      if (S.game.turn() !== S.userColor || S.viewPly !== null) return;
      S.helpUsed = true;
      showRated();
      var g = S.game;
      var step = ++S.hintStep;
      PSEngine.search(g.startFen, g.uciMoves(), 700).then(function (r) {
        if (!S || !r.move || S.game.ply() !== g.ply()) return;
        var from = r.move.slice(0, 2), to = r.move.slice(2, 4);
        if (step === 1) { S.board.setHint(from); UI.toast('Hint: move this piece. Press hint again for the full move.'); }
        else { S.board.setHint(from); S.board.setArrows([{ from: from, to: to, color: 'hint' }]); }
      }).catch(function () { UI.toast('Engine offline'); });
    }
  }

  function view(k) {
    var n = S.game.ply();
    if (n === 0) return;
    k = Math.max(-1, Math.min(n - 1, k));
    if (k === n - 1) {
      S.viewPly = null;
      var lm = S.game.history[n - 1];
      S.board.setPosition(S.game.pieces(), { animate: true, lastMove: [lm.from, lm.to], check: S.game.inCheck() ? S.game.kingSquare(S.game.turn()) : null });
      if (S.phase === 'playing' && S.game.turn() === S.userColor) S.board.setMovable(S.userColor, S.game.legalDests());
    } else {
      S.viewPly = k;
      var fen = k < 0 ? S.game.startFen : S.game.history[k].fenAfter;
      var tmp = new C.Game(fen);
      var mv = k >= 0 ? S.game.history[k] : null;
      S.board.setPosition(tmp.pieces(), { animate: true, lastMove: mv ? [mv.from, mv.to] : null, check: tmp.inCheck() ? tmp.kingSquare(tmp.turn()) : null });
      S.board.setMovable(null, {});
      if (mv) PSSound.forMove(mv);
    }
    markMove(k);
    renderMoves();
  }

  // Show the feedback icon of move k (if it was classified) on the board.
  function markMove(k) {
    var cls = S.feedback && k >= 0 ? S.fb.classes[k] : null;
    var mv = k >= 0 ? S.game.history[k] : null;
    if (!cls || !mv || !UI.CLS[cls]) { S.board.setTints({}); S.board.setBadges([]); return; }
    var col = UI.CLS[cls].color, t = {};
    t[mv.from] = hexA(col, 0.45); t[mv.to] = hexA(col, 0.6);
    S.board.setTints(t);
    S.board.setBadges([{ square: mv.to, html: UI.classIcon(cls) }]);
  }

  function onKey(e) {
    if (!S || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (e.key === 'ArrowLeft') { action('prev'); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { action('next'); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { action('first'); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { action('last'); e.preventDefault(); }
    else if (e.key === 'f' || e.key === 'F') action('flip');
  }

  function abort() {
    S.token++;
    stopClock();
    S.phase = 'setup';
    Store.set('live', null, true);
    UI.toast('Game aborted');
    showSetup();
  }

  // ------------------------------------------------------------------ live move feedback (same classifier as Game Review)
  var FB_MS = 450;
  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // Engine view of the position after the first n moves (cached per move sequence).
  function fbAnalyze(n) {
    var g = S.game;
    var hist = g.uciMoves().slice(0, n);
    var key = g.startFen + '|' + hist.join(' ');
    if (S.fb.cache[key]) return S.fb.cache[key];
    var fen = n === 0 ? g.startFen : g.history[n - 1].fenAfter;
    var pos = new C.Position(fen);
    var pr;
    if (!pos.legalMoves().length) pr = Promise.resolve({ score: pos.inCheck() ? -PSEngine.MATE : 0, best: null, second: null, pv: [], terminal: true });
    else pr = PSEngine.search(g.startFen, hist, FB_MS, { multipv: 2 }).then(function (r) {
      var lines = r.lines || [];
      return { score: PSEngine.scoreOf(pos, r), best: r.move || null, second: lines.length > 1 ? PSEngine.lineScore(lines[1]) : null, pv: r.pv || [] };
    });
    S.fb.cache[key] = pr;
    pr.catch(function () { delete S.fb.cache[key]; });
    return pr;
  }

  function inBookThrough(g, n) {
    if (g.startFen !== C.START_FEN) return false;
    for (var i = 0; i <= n; i++) if (!PSOpenings.isBook(g.keys[i + 1])) return false;
    return true;
  }

  function fbClassify(m) {
    var g = S.game, n = m.ply;
    var posBefore = new C.Position(m.fenBefore), posAfter = new C.Position(m.fenAfter);
    var legalCount = posBefore.legalMoves().length;
    var book = inBookThrough(g, n);
    var drawNow = g.outcome() && !g.outcome().winner;
    S.fb.shownAt = 0;
    S.fb.pending = Promise.all([fbAnalyze(n), fbAnalyze(n + 1), n >= 1 ? fbAnalyze(n - 1) : Promise.resolve(null)]).then(function (res) {
      if (!S || S.game !== g || g.history[n] !== m) return null;
      var pre = res[0], post = res[1], prevPre = res[2];
      if (pre.score === null || post.score === null) return null;
      var sAfter = post.terminal && post.score <= -PSEngine.MATE ? PSEngine.MATE : drawNow ? 0 : -post.score;
      var prev = null;
      if (n >= 1 && prevPre && prevPre.score !== null) {
        var pm = g.history[n - 1];
        var lossPrev = pm.uci === prevPre.best ? 0 : Math.max(0, PSEngine.expectedPoints(prevPre.score) - PSEngine.expectedPoints(-pre.score));
        prev = { to: pm.to, loss: lossPrev, sBest: prevPre.score };
      }
      var p = PSReview.classifyMove({ posBefore: posBefore, posAfter: posAfter, uci: m.uci, san: m.san, color: m.color, legalCount: legalCount,
        sBest: pre.score, bestUci: pre.best, secondBest: pre.second, sAfter: sAfter, book: book, prev: prev, pv: pre.pv, replyPv: post.pv });
      S.fb.classes[n] = p.cls;
      S.fb.last = { n: n, p: p };
      showFeedback(p, m);
      saveLive();
      return p;
    }).catch(function (e) { console.warn('feedback', e); return null; });
  }

  function hexA(hex, a) { var v = parseInt(hex.slice(1), 16); return 'rgba(' + (v >> 16) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + a + ')'; }

  function showFeedback(p, m) {
    var c = UI.CLS[p.cls];
    if (!c) return;
    S.fb.shownAt = Date.now();
    var h = S.game.history;
    // only mark the board while this move is still the last one played and we are looking at the live position
    if (S.viewPly === null && h[h.length - 1] === m) {
      var tints = {};
      tints[m.from] = hexA(c.color, 0.45);
      tints[m.to] = hexA(c.color, 0.6);
      S.board.setTints(tints);
      S.board.setBadges([{ square: m.to, html: UI.classIcon(p.cls) }]);
    }
    if (p.cls === 'brilliant' || p.cls === 'great') PSSound.play('correct');
    var row = S.dom.panel.querySelector('[data-fb]');
    if (row) {
      row.querySelector('.fb-ic').innerHTML = UI.classIcon(p.cls);
      row.querySelector('b').textContent = p.comment.headline;
      var detail = p.comment.text || '';
      if (p.comment.line && ['inaccuracy', 'mistake', 'miss', 'blunder', 'good', 'excellent'].indexOf(p.cls) >= 0) detail += (detail ? ' ' : '') + p.comment.line;
      row.querySelector('span:not(.fb-ic)').textContent = detail;
      row.style.borderLeftColor = c.color;
    }
    renderMoves();
  }

  // ------------------------------------------------------------------ rating
  function isRated() { return S.mode !== 'assisted' && !S.helpUsed; }
  function unratedReason() { return S.mode === 'assisted' ? 'Assisted mode games are not rated' : 'You used a hint or a takeback, so this game is not rated'; }
  function showRated() {
    var t = S.dom.panel.querySelector('[data-rated]');
    if (!t) return;
    var rated = isRated();
    t.textContent = rated ? 'Rated' : 'Unrated';
    t.title = rated ? 'Your rating ' + Rating.display() + ' will change with the result' : unratedReason();
    t.style.color = rated ? '#8bd65e' : '';
  }

  // ------------------------------------------------------------------ game over
  function finish(oc) {
    stopClock();
    S.phase = 'over';
    S.board.setMovable(null, {});
    S.dom.top.set({ thinking: false });
    setBars();
    var bot = PSBots.byId(S.botId);
    var userWon = oc.winner === S.userColor, draw = !oc.winner;
    var g = S.game;
    g.headers = {
      Event: 'Pawnstorm vs Bot', Site: 'Pawnstorm (local)', Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'), Round: '-',
      White: S.userColor === 'w' ? 'You' : bot.name, Black: S.userColor === 'b' ? 'You' : bot.name,
      WhiteElo: S.userColor === 'w' ? '?' : String(bot.elo), BlackElo: S.userColor === 'b' ? '?' : String(bot.elo),
      TimeControl: S.time === 'none' ? '-' : S.time.replace('+', '+'), Termination: oc.reason
    };
    var meta = null, rc = null;
    if (g.ply() >= 2) {
      var rated = isRated();
      var myBefore = Rating.value();
      if (S.userColor === 'w') g.headers.WhiteElo = String(myBefore); else g.headers.BlackElo = String(myBefore);
      if (rated) rc = Rating.update(bot.elo, draw ? 0.5 : userWon ? 1 : 0, { opponent: bot.name });
      meta = Games.add({ id: Games.newId(), date: Date.now(), pgn: g.pgn(), botId: bot.id, opponent: bot.name, opponentRating: bot.elo,
        userColor: S.userColor, result: oc.result, reason: oc.reason, userResult: draw ? 'D' : userWon ? 'W' : 'L', plies: g.ply(), mode: S.mode,
        white: g.headers.White, black: g.headers.Black, whiteRating: g.headers.WhiteElo, blackRating: g.headers.BlackElo,
        rated: rated, ratingBefore: myBefore, ratingAfter: rc ? rc.after : myBefore, ratingDelta: rc ? rc.delta : 0 });
      setBars();
    }
    var ratingLine = rc ? '<div class="rating-change ' + (rc.delta > 0 ? 'up' : rc.delta < 0 ? 'down' : '') + '">Your rating <b>' + rc.after + (rc.provisional ? '?' : '') + '</b> <span>(' + (rc.delta > 0 ? '+' : '') + rc.delta + ')</span></div>'
      : (g.ply() >= 2 ? '<div class="rating-change">Unrated game: ' + UI.esc(unratedReason().replace(/^You /, 'you ').replace(', so this game is not rated', '')) + '</div>' : '');
    S.lastGameId = meta && meta.id;
    Store.set('live', null, true);
    say(draw ? PSBots.line('drawGame') : userWon ? PSBots.line('loseGame') : PSBots.line('winGame'));
    PSSound.play(userWon ? 'win' : 'end');
    var foot = S.dom.panel.querySelector('[data-foot]');
    if (foot) {
      foot.style.display = '';
      foot.style.flexDirection = 'column';
      foot.innerHTML = ratingLine + (meta ? '<button class="btn btn-primary btn-big" data-rv>' + UI.icon('review').replace('<svg', '<svg width="28" height="28"') + 'Game Review</button>' : '') +
        '<div class="modal-row" style="width:100%"><button class="btn" data-new>New Bot</button><button class="btn" data-re>Rematch</button></div>';
      if (meta) foot.querySelector('[data-rv]').onclick = function () { App.go('#/review/' + meta.id); };
      foot.querySelector('[data-new]').onclick = showSetup;
      foot.querySelector('[data-re]').onclick = startGame;
    }
    var title = draw ? 'Draw' : userWon ? 'You Won!' : bot.name + ' Won';
    var reason = oc.reason === 'checkmate' ? 'by checkmate' : oc.reason === 'resignation' ? 'by resignation' : oc.reason === 'timeout' ? 'on time' : 'by ' + oc.reason;
    var you = '<div class="av' + (userWon ? ' winner' : '') + '">' + PSBots.avatar(PSBots.YOU_LOOK, 66) + '</div>';
    var them = '<div class="av' + (!draw && !userWon ? ' winner' : '') + '">' + PSBots.avatar(bot, 66) + '</div>';
    setTimeout(function () {
      if (!S || S.phase !== 'over') return;
      var m = UI.modal({ html: '<div class="modal-top ' + (draw ? 'draw' : userWon ? 'win' : 'loss') + '"><button class="btn icon-btn modal-x" data-close>' + UI.icon('cross') + '</button><h2>' + UI.esc(title) + '</h2><p>' + UI.esc(reason) + '</p></div>' +
        '<div class="modal-vs">' + you + '<span class="vs">vs</span>' + them + '</div>' +
        '<div class="modal-body">' + ratingLine + (meta ? '<button class="btn btn-primary btn-big" data-rv>Game Review</button>' : '') +
        '<div class="modal-row"><button class="btn" data-new>New Bot</button><button class="btn" data-re>Rematch</button></div></div>' });
      if (meta) m.el.querySelector('[data-rv]').onclick = function () { m.close(); App.go('#/review/' + meta.id); };
      m.el.querySelector('[data-new]').onclick = function () { m.close(); showSetup(); };
      m.el.querySelector('[data-re]').onclick = function () { m.close(); startGame(); };
    }, 650);
  }
})();
