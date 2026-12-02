/*
 * Learn: a training path from "Playing the Game" to "Advanced", app style.
 * Lessons come from web/data/lessons.json (built by tools/build_lessons.py).
 * Each lesson: intro (coach + example) -> challenges -> "Lesson Complete!".
 */
(function () {
  'use strict';
  var C = PSChess;
  var DATA = null;
  var S = null;
  var STEP = 112;
  var PRAISE = ['You\'re getting stronger!', 'Excellent choice!', 'Great find!', 'Well done!', 'That\'s the idea!', 'Perfect!'];
  var GOOD_TAGS = ['Exactly!', 'That\'s it!', 'Got it!', 'Correct!'];

  function progress() { var p = Store.get('learn', null) || {}; p.done = p.done || {}; return p; }
  function saveProgress(p) { p._t = Date.now(); Store.set('learn', p); }
  function load() {
    if (DATA) return Promise.resolve(DATA);
    return fetch('data/lessons.json').then(function (r) { if (!r.ok) throw new Error('missing'); return r.json(); }).then(function (d) {
      DATA = d;
      DATA.flat = [];
      d.sections.forEach(function (sec, si) { sec.lessons.forEach(function (l) { l.section = si; DATA.flat.push(l); }); });
      return d;
    });
  }
  function nextIndex(p) {
    for (var i = 0; i < DATA.flat.length; i++) if (!p.done[DATA.flat[i].id]) return i;
    return DATA.flat.length;
  }

  App.register('learn', {
    enter: function (main, args) {
      S = { token: 0, main: main };
      main.innerHTML = '<div class="app-screen"><div class="app-head">' + UI.icon('learn') + 'Learn</div><div class="empty">Loading lessons...</div></div>';
      load().then(function () {
        if (!S) return;
        if (args && args[0] === 'lesson') openLesson(args[1]);
        else renderMap();
      }).catch(function () {
        main.innerHTML = '<div class="page"><div class="empty">Lessons file not found. Run <code>python3 tools/build_lessons.py</code>.</div></div>';
      });
    },
    leave: function () {
      if (!S) return;
      S.token++;
      if (S.board) S.board.destroy();
      S = null;
    }
  });

  // ------------------------------------------------------------------ map
  function renderMap() {
    var p = progress();
    var lessons = DATA.flat, n = lessons.length;
    var nextI = nextIndex(p);
    var main = S.main;
    main.innerHTML = '';
    var screen = UI.el('<div class="app-screen" style="background:#1b241e"></div>');
    var cur = lessons[Math.min(nextI, n - 1)];
    screen.innerHTML = '<div class="app-head">' + UI.icon('learn') + 'Learn</div>' +
      '<div class="map-scroll"><div class="map board"></div></div>' +
      '<div class="coach-float"><div class="av">' + PSBots.avatarSvg(PSBots.COACH_LOOK, 62) + '</div><div class="bubble"></div></div>' +
      '<div class="app-bottom"><div class="inner">' +
      '<div class="app-stats"><span class="rating-big" style="font-size:18px">' + Object.keys(p.done).length + ' / ' + n + ' lessons</span><div class="prog green"><div style="width:' + (Object.keys(p.done).length / n * 100) + '%"></div></div><span class="chest">' + PSPath.GRAD_CAP + '</span></div>' +
      '<div class="app-actions"><button class="btn btn-list" title="All lessons">' + listSvg() + '</button><button class="btn btn-primary btn-cta">' + (nextI >= n ? 'All lessons complete!' : 'Next Lesson') + '</button></div>' +
      '</div></div>';
    main.appendChild(screen);
    var scroll = screen.querySelector('.map-scroll');
    var map = screen.querySelector('.map');
    var W = scroll.clientWidth || 900;
    // positions: lessons bottom-up, sections separated by a gap with a title
    var gaps = DATA.sections.length;
    var H = n * STEP + gaps * 150 + 380;
    map.style.height = H + 'px';
    var cx = W / 2, A = Math.min(130, W * 0.18);
    var y = H - 220, pos = [], labels = [];
    var idx = 0;
    DATA.sections.forEach(function (sec, si) {
      sec.lessons.forEach(function (l, li) {
        var x = cx + A * Math.sin((idx + 0.5) * 1.05);
        pos.push({ x: x, y: y });
        y -= STEP;
        idx++;
      });
      labels.push({ y: y + STEP * 0.35, sec: sec });
      y -= 150;
    });
    var rnd = PSPath.mulberry(11);
    var html = '';
    for (var i = 0; i < n - 1; i++) {
      if (lessons[i].section !== lessons[i + 1].section) continue;
      for (var k = 1; k <= 2; k++) {
        var t = k / 3;
        html += '<i class="map-step" style="left:' + (pos[i].x + (pos[i + 1].x - pos[i].x) * t).toFixed(0) + 'px;top:' + (pos[i].y + (pos[i + 1].y - pos[i].y) * t + 8).toFixed(0) + 'px"></i>';
      }
    }
    // decorative giant pieces beside the path
    var pieces = ['wP', 'wN', 'wB', 'wR', 'wQ', 'wK', 'bP', 'bN'];
    for (var d = 0; d < n; d += 2) {
      var side = Math.sin((d + 0.5) * 1.05) > 0 ? -1 : 1;
      var px = cx + side * (A + 130 + rnd() * 70);
      var code = pieces[Math.floor(rnd() * pieces.length)];
      var sz = 80 + rnd() * 40;
      html += '<div class="map-piece" style="left:' + px.toFixed(0) + 'px;top:' + (pos[d].y + 40).toFixed(0) + 'px;width:' + sz.toFixed(0) + 'px;height:' + sz.toFixed(0) + 'px;background-image:url(\'' + PSPieces.uri('shaded', code) + '\');opacity:.92"></div>';
      if (W > 820) {
        var fx = cx - side * (A + 330 + rnd() * Math.max(40, W / 2 - A - 420));
        var fcode = pieces[Math.floor(rnd() * pieces.length)];
        var fsz = 60 + rnd() * 40;
        html += '<div class="map-piece" style="left:' + fx.toFixed(0) + 'px;top:' + (pos[d].y + 20).toFixed(0) + 'px;width:' + fsz.toFixed(0) + 'px;height:' + fsz.toFixed(0) + 'px;background-image:url(\'' + PSPieces.uri('shaded', fcode) + '\');opacity:.55"></div>';
      }
    }
    labels.forEach(function (lb, si) {
      html += '<div class="section-label" style="top:' + lb.y.toFixed(0) + 'px"><div class="k">' + (si === 0 ? 'Start here' : 'Section ' + (si + 1)) + '</div><div class="v">' + UI.esc(lb.sec.name) + '</div></div>';
    });
    lessons.forEach(function (l, i) {
      var st = p.done[l.id] ? 'done' : i === nextI ? 'current' : 'locked';
      html += '<button class="map-tile lesson ' + st + '" data-i="' + i + '" style="width:120px;height:100px;left:' + pos[i].x.toFixed(0) + 'px;top:' + pos[i].y.toFixed(0) + 'px;background-image:' + PSPath.lessonTile(st, l.icon) + '" title="' + UI.esc(l.title) + '">' +
        (st === 'current' ? '<span class="next-label">Next</span>' : '') + '</button>';
    });
    map.innerHTML = html;
    var coach = screen.querySelector('.coach-float .bubble');
    coach.textContent = nextI >= n ? 'You completed every lesson. Amazing work!' : cur.desc;
    map.querySelectorAll('.map-tile').forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.i, l = lessons[i];
        if (b.classList.contains('locked')) { coach.textContent = 'This lesson is locked. Complete all prior lessons to unlock it.'; PSSound.play('illegal'); return; }
        coach.textContent = l.desc;
        App.go('#/learn/lesson/' + l.id);
      };
      b.onmouseenter = function () { var l = lessons[+b.dataset.i]; coach.textContent = (b.classList.contains('locked') ? '🔒 ' : '') + l.title + ': ' + l.desc; };
    });
    screen.querySelector('.btn-cta').onclick = function () { if (nextI < n) App.go('#/learn/lesson/' + lessons[nextI].id); };
    screen.querySelector('.btn-list').onclick = function () { lessonList(p, nextI); };
    var target = pos[Math.min(nextI, n - 1)].y - scroll.clientHeight * 0.6;
    scroll.scrollTop = Math.max(0, target);
  }

  function listSvg() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor"/></svg>'; }

  function lessonList(p, nextI) {
    var html = '';
    var i = 0;
    DATA.sections.forEach(function (sec) {
      html += '<tr><td colspan="3" style="padding-top:14px"><b style="font-size:15px">' + UI.esc(sec.name) + '</b> <span class="faint">' + UI.esc(sec.level || '') + '</span></td></tr>';
      sec.lessons.forEach(function (l) {
        var done = !!p.done[l.id], open = done || i <= nextI;
        html += '<tr class="' + (i === nextI ? 'cur' : '') + '"><td>' + UI.esc(l.title) + '<div class="faint" style="font-size:12px">' + l.challenges.length + ' challenges</div></td><td>' + (done ? '<span class="tag" style="color:#8bd65e">Done</span>' : i === nextI ? '<span class="tag">Next</span>' : '<span class="faint">locked</span>') + '</td><td style="text-align:right">' + (open ? '<button class="btn btn-sm" data-id="' + l.id + '">' + (done ? 'Replay' : 'Start') + '</button>' : '') + '</td></tr>';
        i++;
      });
    });
    var m = UI.modal({ html: '<div class="modal-top"><button class="btn icon-btn modal-x" data-close>' + UI.icon('cross') + '</button><h2 style="font-size:22px">All lessons</h2><p>' + Object.keys(p.done).length + ' of ' + DATA.flat.length + ' complete</p></div><div class="list-sheet"><table>' + html + '</table></div>' });
    m.el.style.width = '460px';
    m.el.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { m.close(); App.go('#/learn/lesson/' + b.dataset.id); }; });
  }

  // ------------------------------------------------------------------ lesson player
  function openLesson(id) {
    var p = progress();
    var li = -1;
    for (var i = 0; i < DATA.flat.length; i++) if (DATA.flat[i].id === id) li = i;
    if (li < 0) { App.go('#/learn'); return; }
    var nextI = nextIndex(p);
    if (li > nextI && !p.done[id]) { UI.toast('This lesson is locked. Complete all prior lessons first.'); App.go('#/learn'); return; }
    var lesson = DATA.flat[li];
    S.lesson = lesson; S.li = li;
    var main = S.main;
    main.innerHTML = '';
    var screen = UI.el('<div class="solve"></div>');
    screen.innerHTML = '<div class="app-head"><button class="back" title="Back to Learn">' + UI.icon('prev') + '</button><span>' + UI.esc(lesson.title) + '</span><button class="gear" title="Settings">' + UI.icon('settings') + '</button></div>' +
      '<div class="solve-body"><div class="solve-board theme-lesson"></div><div class="solve-side">' +
      '<div class="solve-coach"><div class="av">' + PSBots.avatarSvg(PSBots.COACH_LOOK, 66) + '</div><div class="bubble"><div class="b-title" data-bt-row><span class="cb-box"></span><span data-bt></span></div><div class="b-text" data-bx></div></div></div>' +
      '<div class="solve-foot"><div class="row"><span class="lbl" data-lbl></span><span class="meta" data-meta>' + UI.esc(DATA.sections[lesson.section].name) + '</span></div><div class="prog green"><div style="width:0"></div></div></div>' +
      '<div class="solve-actions"></div></div></div>';
    main.appendChild(screen);
    S.screen = screen;
    screen.querySelector('.back').onclick = function () { App.go('#/learn'); };
    screen.querySelector('.gear').onclick = function () { App.go('#/settings'); };
    S.board = App.newBoard(screen.querySelector('.solve-board'), { onMove: onUserMove });
    showIntro();
  }

  function q(sel) { return S.screen.querySelector(sel); }
  function bubble(state, title, text) {
    var row = q('[data-bt-row]');
    row.style.display = title ? '' : 'none';
    var box = q('.cb-box');
    box.className = 'cb-box' + (state ? ' ' + state : '');
    box.style.display = state === 'none' ? 'none' : '';
    box.innerHTML = state === 'ok' ? UI.icon('check') : state === 'bad' ? UI.icon('cross') : '';
    q('[data-bt]').textContent = title || '';
    q('[data-bx]').textContent = text;
  }
  function actions(html, handlers) {
    var box = q('.solve-actions');
    box.innerHTML = html;
    Object.keys(handlers || {}).forEach(function (k) { var b = box.querySelector('[data-a="' + k + '"]'); if (b) b.onclick = handlers[k]; });
  }

  function showIntro() {
    var L = S.lesson;
    S.token++;
    S.ci = -1;
    var g = new C.Game(L.intro.fen);
    S.board.setOrientation(g.turn());
    S.board.setPosition(g.pieces(), { animate: false, lastMove: null, check: null });
    S.board.setMovable(null, {});
    S.board.setBadges([]); S.board.setHint(null); S.board.clearTags();
    S.board.setArrows((L.intro.arrows || []).map(function (a) { return { from: a[0], to: a[1], color: 'rgba(240,190,60,0.9)' }; }));
    bubble('none', null, L.intro.text);
    q('[data-lbl]').textContent = L.challenges.length + ' challenges';
    q('.solve-foot .prog > div').style.width = '0%';
    actions('<button class="btn btn-primary btn-big big" data-a="start">Start</button>', { start: function () { startChallenge(0); } });
  }

  function startChallenge(i) {
    var L = S.lesson;
    S.token++;
    S.ci = i;
    var ch = L.challenges[i];
    S.ch = ch;
    S.game = new C.Game(ch.fen);
    S.idx = 0; S.hint = 0; S.wrong = null; S.busy = false; S.done = false;
    S.solver = S.game.turn();
    S.board.setOrientation(S.solver);
    var lm = ch.last ? [ch.last.slice(0, 2), ch.last.slice(2, 4)] : null;
    S.board.setPosition(S.game.pieces(), { animate: i > 0, lastMove: lm, check: S.game.inCheck() ? S.game.kingSquare(S.game.turn()) : null });
    S.board.setArrows([]); S.board.setHint(null); S.board.setBadges([]); S.board.clearTags();
    S.board.setMovable(S.solver, S.game.legalDests());
    bubble(null, (S.solver === 'w' ? 'White' : 'Black') + ' to Move', ch.text || L.task || 'Find the best move.');
    q('[data-lbl]').textContent = 'Challenge ' + (i + 1) + '/' + L.challenges.length;
    q('.solve-foot .prog > div').style.width = (i / L.challenges.length * 100) + '%';
    toolActions();
  }

  function toolActions() {
    actions('<button class="tool-btn" data-a="hint">' + UI.icon('hint') + 'Hint</button>', { hint: hint });
  }

  function accepted(ch, idx, m, game) {
    if (idx === 0 && ch.accept && ch.accept.indexOf(m.uci) >= 0) return true;
    if (ch.moves[idx] === m.uci) return true;
    if (ch.anyMate && idx === ch.moves.length - 1 && game.isCheckmate()) return true;
    if (ch.anyCheck && idx === 0 && game.inCheck()) return true;
    return false;
  }

  function onUserMove(from, to, promo) {
    if (!S || S.ci < 0 || S.busy || S.done || S.wrong) return false;
    var ch = S.ch;
    var m = S.game.move({ from: from, to: to, promotion: promo });
    if (!m) return false;
    var ok = accepted(ch, S.idx, m, S.game);
    S.board.setPosition(S.game.pieces(), { animate: true, lastMove: [m.from, m.to], check: S.game.inCheck() ? S.game.kingSquare(S.game.turn()) : null });
    S.board.setHint(null); S.board.setArrows([]);
    S.board.setMovable(null, {});
    var token = S.token;
    if (ok) {
      PSSound.forMove(m);
      S.idx++;
      var finished = S.idx >= ch.moves.length || (ch.accept && S.idx === 1 && ch.moves.length <= 1) || (ch.anyCheck && S.idx === 1) || (ch.anyMate && S.game.isCheckmate());
      if (finished) {
        S.done = true;
        S.board.tag(m.to, '<span class="pill">' + GOOD_TAGS[Math.floor(Math.random() * GOOD_TAGS.length)] + '</span><span class="plus">+1</span>');
        PSSound.play('correct');
        bubble('ok', m.san + ' is correct', ch.success || PRAISE[Math.floor(Math.random() * PRAISE.length)]);
        q('.solve-foot .prog > div').style.width = ((S.ci + 1) / S.lesson.challenges.length * 100) + '%';
        var last = S.ci === S.lesson.challenges.length - 1;
        actions('<button class="btn btn-primary btn-big big" data-a="next">' + UI.icon('next').replace('<svg', '<svg width="22" height="22"') + (last ? 'Finish' : 'Next') + '</button>', { next: function () { if (last) complete(); else startChallenge(S.ci + 1); } });
        return true;
      }
      // multi-move challenge: opponent answers
      S.board.tag(m.to, '<span class="pill">' + GOOD_TAGS[Math.floor(Math.random() * GOOD_TAGS.length)] + '</span>', '', 1000);
      bubble('ok', m.san + ' is correct', 'Keep going...');
      S.busy = true;
      setTimeout(function () {
        if (!S || token !== S.token) return;
        var r = S.game.move(ch.moves[S.idx]);
        S.idx++;
        S.board.setPosition(S.game.pieces(), { animate: true, lastMove: [r.from, r.to], check: S.game.inCheck() ? S.game.kingSquare(S.game.turn()) : null });
        PSSound.forMove(r);
        S.busy = false;
        S.board.setMovable(S.solver, S.game.legalDests());
        bubble(null, (S.solver === 'w' ? 'White' : 'Black') + ' to Move', 'Now finish it.');
      }, 650);
    } else {
      S.wrong = m;
      S.board.flashBadge(m.to, UI.badBadge());
      PSSound.play('wrong');
      bubble('bad', m.san + ' is incorrect', ch.wrong || S.lesson.wrong || 'That is not it. Look again.');
      actions('<button class="btn btn-big big btn-retry" data-a="retry">' + UI.icon('retry').replace('<svg', '<svg width="22" height="22"') + 'Retry</button>', { retry: retry });
    }
    return true;
  }

  function retry() {
    if (!S.wrong) return;
    S.game.undo();
    S.wrong = null;
    var h = S.game.history, lm = h[h.length - 1];
    S.board.setBadges([]);
    S.board.setPosition(S.game.pieces(), { animate: true, lastMove: lm ? [lm.from, lm.to] : (S.ch.last ? [S.ch.last.slice(0, 2), S.ch.last.slice(2, 4)] : null), check: S.game.inCheck() ? S.game.kingSquare(S.game.turn()) : null });
    S.board.setMovable(S.solver, S.game.legalDests());
    bubble(null, (S.solver === 'w' ? 'White' : 'Black') + ' to Move', S.ch.text || 'Try again.');
    toolActions();
  }

  function hint() {
    if (S.busy || S.done || S.wrong) return;
    var exp = S.ch.moves[S.idx] || (S.ch.accept && S.ch.accept[0]);
    if (!exp) return;
    S.hint++;
    S.board.setHint(exp.slice(0, 2));
    if (S.hint > 1) S.board.setArrows([{ from: exp.slice(0, 2), to: exp.slice(2, 4), color: 'hint' }]);
    bubble(null, 'Hint', S.ch.hint && S.hint === 1 ? S.ch.hint : S.hint > 1 ? 'Play the move shown by the arrow.' : 'Look at the highlighted piece.');
  }

  function complete() {
    var p = progress();
    p.done[S.lesson.id] = { t: Date.now() };
    saveProgress(p);
    PSSound.play('solved');
    PSPath.confetti(document.body);
    var name = 'friend';
    var nextL = DATA.flat[S.li + 1];
    var md = UI.modal({ dismissable: false, html: '<div class="done-modal"><div class="art">' + PSPath.GRAD_CAP + '</div><h2>Lesson Complete!</h2>' +
      '<p>Great job, ' + name + '. You\'ve mastered <b>' + UI.esc(S.lesson.title) + '</b>.</p>' +
      '<button class="btn btn-primary btn-big" data-fin>Finish</button>' + (nextL ? '<button class="btn btn-ghost" data-next style="margin-top:8px;width:100%">Next lesson: ' + UI.esc(nextL.title) + '</button>' : '') + '</div>' });
    md.el.querySelector('[data-fin]').onclick = function () { md.close(); App.go('#/learn'); };
    if (nextL) md.el.querySelector('[data-next]').onclick = function () { md.close(); App.go('#/learn/lesson/' + nextL.id); };
  }
})();
