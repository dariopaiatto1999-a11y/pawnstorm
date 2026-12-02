/*
 * Chessboard component: rendering, click-to-move, drag and drop, animations,
 * right-click arrows and marks, promotion chooser, highlights and badges.
 */
var PSBoard = (function () {
  'use strict';
  var FILES = 'abcdefgh';

  function Board(host, opts) {
    this.host = host;
    host.innerHTML = '';
    this.el = document.createElement('div');
    host.appendChild(this.el);
    var el = this.el;
    this.opts = Object.assign({
      orientation: 'w', coordinates: true, showDests: true, animation: 180,
      movableColor: null, dests: {}, onMove: null, onSelect: null, autoQueen: false,
      allowDrawing: true, highlightLast: true
    }, opts || {});
    this.pieces = {};      // square -> code (e.g. 'wK')
    this.els = {};         // square -> element
    this.selected = null;
    this.lastMove = null;
    this.checkSq = null;
    this.userArrows = [];  // drawn with right click
    this.userMarks = {};
    this.autoArrows = [];  // set by the page (best move, hints)
    this.badges = [];
    this.tints = {};
    this.hintSq = null;
    this._build();
  }

  Board.prototype._build = function () {
    var el = this.el;
    el.classList.add('cb');
    el.innerHTML = '';
    this.sqLayer = div('cb-sqs');
    this.coordLayer = div('cb-coords');
    this.pcLayer = div('cb-pcs');
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('class', 'cb-svg');
    this.svg.setAttribute('viewBox', '0 0 8 8');
    this.badgeLayer = div('cb-badges');
    this.promoLayer = div('cb-promo');
    el.appendChild(this.sqLayer);
    el.appendChild(this.coordLayer);
    el.appendChild(this.pcLayer);
    el.appendChild(this.svg);
    el.appendChild(this.badgeLayer);
    el.appendChild(this.promoLayer);
    this.sqEls = {};
    for (var i = 0; i < 64; i++) {
      var s = div('sq');
      this.sqLayer.appendChild(s);
    }
    this._layoutSquares();
    var self = this;
    this._down = function (e) { self._onDown(e); };
    this._move = function (e) { self._onMove(e); };
    this._up = function (e) { self._onUp(e); };
    el.addEventListener('pointerdown', this._down);
    window.addEventListener('pointermove', this._move);
    window.addEventListener('pointerup', this._up);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };

  function div(cls) { var d = document.createElement('div'); d.className = cls; return d; }

  Board.prototype.destroy = function () {
    window.removeEventListener('pointermove', this._move);
    window.removeEventListener('pointerup', this._up);
    this.el.removeEventListener('pointerdown', this._down);
    this.host.innerHTML = '';
  };

  // ---- geometry
  Board.prototype._colRow = function (sq) {
    var f = FILES.indexOf(sq.charAt(0)), r = +sq.charAt(1) - 1;
    return this.opts.orientation === 'w' ? { col: f, row: 7 - r } : { col: 7 - f, row: r };
  };
  Board.prototype._sqAt = function (col, row) {
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    return this.opts.orientation === 'w' ? FILES.charAt(col) + (8 - row) : FILES.charAt(7 - col) + (row + 1);
  };
  Board.prototype._sqFromEvent = function (e) {
    var rect = this.el.getBoundingClientRect();
    var col = Math.floor((e.clientX - rect.left) / rect.width * 8);
    var row = Math.floor((e.clientY - rect.top) / rect.height * 8);
    return this._sqAt(col, row);
  };

  Board.prototype._layoutSquares = function () {
    var kids = this.sqLayer.children;
    this.sqEls = {};
    for (var row = 0; row < 8; row++) {
      for (var col = 0; col < 8; col++) {
        var sq = this._sqAt(col, row);
        var s = kids[row * 8 + col];
        var f = FILES.indexOf(sq.charAt(0)), r = +sq.charAt(1) - 1;
        s.className = 'sq ' + ((f + r) % 2 ? 'l' : 'd');
        s.dataset.sq = sq;
        this.sqEls[sq] = s;
      }
    }
    // coordinates
    this.coordLayer.innerHTML = '';
    if (this.opts.coordinates) {
      for (var i = 0; i < 8; i++) {
        var rankSq = this._sqAt(0, i), fileSq = this._sqAt(i, 7);
        var rl = div('co rank ' + this._squareShade(rankSq));
        rl.textContent = rankSq.charAt(1);
        rl.style.top = (i * 12.5) + '%';
        this.coordLayer.appendChild(rl);
        var fl = div('co file ' + this._squareShade(fileSq));
        fl.textContent = fileSq.charAt(0);
        fl.style.left = (i * 12.5) + '%';
        this.coordLayer.appendChild(fl);
      }
    }
  };
  Board.prototype._squareShade = function (sq) {
    var f = FILES.indexOf(sq.charAt(0)), r = +sq.charAt(1) - 1;
    return (f + r) % 2 ? 'on-l' : 'on-d';
  };

  Board.prototype._place = function (el, sq) {
    var cr = this._colRow(sq);
    el.style.transform = 'translate(' + (cr.col * 100) + '%,' + (cr.row * 100) + '%)';
  };

  // ---- position
  // pieces: array [{square, type, color}] or map {sq: 'wK'}
  Board.prototype.setPosition = function (pieces, opts) {
    opts = opts || {};
    var next = {};
    if (Array.isArray(pieces)) pieces.forEach(function (p) { next[p.square] = p.color + p.type.toUpperCase(); });
    else next = Object.assign({}, pieces);
    var animate = opts.animate !== false && this.opts.animation > 0;
    var dur = this.opts.animation;
    var self = this;
    var vanished = [], appeared = [], sq;
    for (sq in this.pieces) if (this.pieces[sq] !== next[sq]) vanished.push({ sq: sq, code: this.pieces[sq], el: this.els[sq] });
    for (sq in next) if (this.pieces[sq] !== next[sq]) appeared.push({ sq: sq, code: next[sq] });
    var newEls = {};
    for (sq in this.els) if (this.pieces[sq] === next[sq]) newEls[sq] = this.els[sq];
    appeared.forEach(function (a) {
      var best = -1, bestD = 99;
      vanished.forEach(function (v, i) {
        if (v.used || v.code !== a.code) return;
        var d = dist(v.sq, a.sq);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best >= 0) {
        var v = vanished[best];
        v.used = true;
        var el = v.el;
        if (animate) {
          el.style.transition = 'transform ' + dur + 'ms ease';
          el.classList.add('moving');
          setTimeout(function () { el.classList.remove('moving'); el.style.transition = ''; }, dur + 30);
        }
        self._place(el, a.sq);
        el.dataset.sq = a.sq;
        newEls[a.sq] = el;
      } else {
        var ne = div('pc ' + a.code);
        ne.dataset.sq = a.sq;
        self._place(ne, a.sq);
        if (animate) { ne.style.opacity = '0'; setTimeout(function () { ne.style.transition = 'opacity ' + dur + 'ms'; ne.style.opacity = '1'; }, 10); setTimeout(function () { ne.style.transition = ''; }, dur + 40); }
        self.pcLayer.appendChild(ne);
        newEls[a.sq] = ne;
      }
    });
    vanished.forEach(function (v) {
      if (v.used || !v.el) return;
      var el = v.el;
      if (animate) {
        el.style.transition = 'opacity ' + dur + 'ms';
        el.style.opacity = '0';
        el.style.zIndex = '1';
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, dur);
      } else if (el.parentNode) el.parentNode.removeChild(el);
    });
    this.pieces = next;
    this._confirmed = Object.assign({}, next);
    this.els = newEls;
    if (opts.lastMove !== undefined) this.lastMove = opts.lastMove;
    if (opts.check !== undefined) this.checkSq = opts.check;
    if (opts.keepSelection !== true) this.selected = null;
    this._refreshSquares();
  };

  function dist(a, b) {
    var dx = FILES.indexOf(a.charAt(0)) - FILES.indexOf(b.charAt(0));
    var dy = (+a.charAt(1)) - (+b.charAt(1));
    return Math.sqrt(dx * dx + dy * dy);
  }

  Board.prototype.setOrientation = function (o) {
    if (o === this.opts.orientation) return;
    this.opts.orientation = o;
    this._layoutSquares();
    for (var sq in this.els) this._place(this.els[sq], sq);
    this._refreshSquares();
    this._drawArrows();
    this._drawBadges();
  };
  Board.prototype.flip = function () { this.setOrientation(this.opts.orientation === 'w' ? 'b' : 'w'); };
  Board.prototype.orientation = function () { return this.opts.orientation; };

  Board.prototype.setMovable = function (color, dests) {
    this.opts.movableColor = color;
    this.opts.dests = dests || {};
    if (this.selected && !(this.opts.dests[this.selected])) this.selected = null;
    this._refreshSquares();
  };

  Board.prototype.setOptions = function (o) {
    var redraw = o.coordinates !== undefined && o.coordinates !== this.opts.coordinates;
    Object.assign(this.opts, o);
    if (redraw) this._layoutSquares();
    this._refreshSquares();
  };

  Board.prototype.setLastMove = function (from, to) { this.lastMove = from ? [from, to] : null; this._refreshSquares(); };
  Board.prototype.setCheck = function (sq) { this.checkSq = sq || null; this._refreshSquares(); };
  Board.prototype.setHint = function (sq) { this.hintSq = sq || null; this._refreshSquares(); };
  Board.prototype.setTints = function (map) { this.tints = map || {}; this._refreshSquares(); };

  Board.prototype._refreshSquares = function () {
    var dests = (this.selected && this.opts.dests[this.selected]) || [];
    for (var sq in this.sqEls) {
      var s = this.sqEls[sq];
      var cls = 'sq ' + ((FILES.indexOf(sq.charAt(0)) + (+sq.charAt(1) - 1)) % 2 ? 'l' : 'd');
      if (this.tints[sq]) { cls += ' tinted'; s.style.setProperty('--tint', this.tints[sq]); }
      else if (this.opts.highlightLast && this.lastMove && (this.lastMove[0] === sq || this.lastMove[1] === sq)) cls += ' last';
      if (this.selected === sq) cls += ' sel';
      if (this.checkSq === sq) cls += ' check';
      if (this.hintSq === sq) cls += ' hint';
      if (this.userMarks[sq]) cls += ' mark';
      if (this.opts.showDests && dests.indexOf(sq) >= 0) cls += this.pieces[sq] ? ' cap' : ' dest';
      if (this.hoverSq === sq) cls += ' hover';
      s.className = cls;
    }
  };

  // ---- interaction
  Board.prototype._movable = function (sq) {
    var code = this.pieces[sq];
    if (!code) return false;
    var mc = this.opts.movableColor;
    return mc === 'both' || (mc && code.charAt(0) === mc);
  };

  Board.prototype._onDown = function (e) {
    if (this.promoLayer.classList.contains('open')) return;
    var sq = this._sqFromEvent(e);
    if (!sq) return;
    if (e.button === 2) {
      if (!this.opts.allowDrawing) return;
      this.rightStart = sq;
      e.preventDefault();
      return;
    }
    if (e.button !== 0) return;
    if (this.userArrows.length || Object.keys(this.userMarks).length) {
      this.userArrows = []; this.userMarks = {};
      this._drawArrows();
    }
    if (this.selected && this.selected !== sq && (this.opts.dests[this.selected] || []).indexOf(sq) >= 0) {
      this._tryMove(this.selected, sq, false);
      return;
    }
    if (this._movable(sq)) {
      var wasSelected = this.selected === sq;
      this.selected = sq;
      this._refreshSquares();
      if (this.opts.onSelect) this.opts.onSelect(sq);
      var el = this.els[sq];
      if (el) {
        this.drag = { sq: sq, el: el, x: e.clientX, y: e.clientY, started: false, wasSelected: wasSelected };
        e.preventDefault();
      }
    } else {
      if (this.selected) { this.selected = null; this._refreshSquares(); }
    }
  };

  Board.prototype._onMove = function (e) {
    var d = this.drag;
    if (!d) return;
    if (!d.started) {
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 4) return;
      d.started = true;
      d.el.classList.add('dragging');
      this.el.classList.add('is-dragging');
    }
    var rect = this.el.getBoundingClientRect();
    var size = rect.width / 8;
    var x = e.clientX - rect.left - size / 2, y = e.clientY - rect.top - size / 2;
    d.el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    var over = this._sqFromEvent(e);
    if (over !== this.hoverSq) { this.hoverSq = over; this._refreshSquares(); }
  };

  Board.prototype._onUp = function (e) {
    if (this.rightStart !== undefined && this.rightStart !== null && e.button === 2) {
      var end = this._sqFromEvent(e);
      var start = this.rightStart;
      this.rightStart = null;
      if (!end) return;
      if (end === start) {
        if (this.userMarks[start]) delete this.userMarks[start]; else this.userMarks[start] = 1;
        this._refreshSquares();
      } else {
        var idx = -1;
        this.userArrows.forEach(function (a, i) { if (a.from === start && a.to === end) idx = i; });
        if (idx >= 0) this.userArrows.splice(idx, 1);
        else this.userArrows.push({ from: start, to: end, color: 'user' });
        this._drawArrows();
      }
      return;
    }
    var d = this.drag;
    if (!d) return;
    this.drag = null;
    this.el.classList.remove('is-dragging');
    d.el.classList.remove('dragging');
    var hover = this.hoverSq;
    this.hoverSq = null;
    if (!d.started) {
      // a plain click: second click on the selected piece deselects it
      if (d.wasSelected) { this.selected = null; }
      this._refreshSquares();
      return;
    }
    var target = this._sqFromEvent(e);
    if (target && target !== d.sq && (this.opts.dests[d.sq] || []).indexOf(target) >= 0) {
      this._tryMove(d.sq, target, true);
    } else {
      this._place(d.el, d.sq);
      this._refreshSquares();
    }
    void hover;
  };

  Board.prototype._tryMove = function (from, to, dragged) {
    var self = this;
    var code = this.pieces[from];
    var isPromo = code && code.charAt(1) === 'P' && (to.charAt(1) === '8' || to.charAt(1) === '1');
    var finish = function (promo) {
      if (promo === null) { // cancelled
        if (self.els[from]) self._place(self.els[from], from);
        self.selected = null;
        self._refreshSquares();
        return;
      }
      if (dragged) {
        // put the dragged piece on the target immediately (no slide animation)
        var el = self.els[from];
        if (self.els[to] && self.els[to] !== el && self.els[to].parentNode) self.els[to].parentNode.removeChild(self.els[to]);
        delete self.els[from];
        self.els[to] = el;
        self.pieces = Object.assign({}, self.pieces);
        delete self.pieces[from];
        self.pieces[to] = code;
        if (el) { el.dataset.sq = to; self._place(el, to); }
      }
      self.selected = null;
      self._refreshSquares();
      var ok = self.opts.onMove ? self.opts.onMove(from, to, promo) : true;
      if (ok === false) self.cancelMove();
    };
    if (isPromo) {
      if (this.opts.autoQueen) finish('q');
      else this.choosePromotion(to, code.charAt(0)).then(finish);
    } else finish(undefined);
  };

  // Restore the last confirmed position (used when the page rejects a move).
  Board.prototype.cancelMove = function () {
    var snapshot = this._confirmed;
    if (snapshot) this.setPosition(snapshot, { animate: true, lastMove: this.lastMove });
  };

  Board.prototype.choosePromotion = function (sq, color) {
    var self = this;
    return new Promise(function (resolve) {
      var layer = self.promoLayer;
      layer.innerHTML = '';
      layer.classList.add('open');
      var cr = self._colRow(sq);
      var down = cr.row === 0;
      var box = div('promo-box');
      box.style.left = (cr.col * 12.5) + '%';
      box.style.top = down ? '0' : 'auto';
      box.style.bottom = down ? 'auto' : '0';
      ['Q', 'N', 'R', 'B'].forEach(function (t) {
        var b = div('promo-pc');
        var p = div('pcimg ' + color + t);
        b.appendChild(p);
        b.addEventListener('pointerdown', function (ev) {
          ev.stopPropagation();
          close(); resolve(t.toLowerCase());
        });
        box.appendChild(b);
      });
      var x = div('promo-x');
      x.textContent = '✕';
      x.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); close(); resolve(null); });
      if (down) box.appendChild(x); else box.insertBefore(x, box.firstChild);
      layer.appendChild(box);
      var bg = function (ev) { if (!box.contains(ev.target)) { ev.stopPropagation(); close(); resolve(null); } };
      layer.addEventListener('pointerdown', bg);
      function close() { layer.classList.remove('open'); layer.innerHTML = ''; layer.removeEventListener('pointerdown', bg); }
    });
  };

  // ---- arrows and badges
  Board.prototype.setArrows = function (arrows) { this.autoArrows = arrows || []; this._drawArrows(); };
  Board.prototype.clearUserDrawings = function () { this.userArrows = []; this.userMarks = {}; this._drawArrows(); this._refreshSquares(); };

  var ARROW_COLORS = {
    user: 'rgba(255,170,0,0.82)', best: 'rgba(105,178,63,0.85)', hint: 'rgba(56,140,230,0.85)',
    threat: 'rgba(220,60,50,0.8)', alt: 'rgba(120,160,220,0.75)', played: 'rgba(240,190,60,0.85)'
  };

  Board.prototype._center = function (sq) { var cr = this._colRow(sq); return { x: cr.col + 0.5, y: cr.row + 0.5 }; };

  Board.prototype._drawArrows = function () {
    var svg = this.svg, self = this;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var all = this.autoArrows.concat(this.userArrows);
    all.forEach(function (a) {
      var color = ARROW_COLORS[a.color] || a.color || ARROW_COLORS.user;
      var p1 = self._center(a.from), p2 = self._center(a.to);
      var dx = p2.x - p1.x, dy = p2.y - p1.y;
      var pts;
      var isKnight = (Math.abs(dx) === 1 && Math.abs(dy) === 2) || (Math.abs(dx) === 2 && Math.abs(dy) === 1);
      if (isKnight) {
        var mid = Math.abs(dx) > Math.abs(dy) ? { x: p2.x, y: p1.y } : { x: p1.x, y: p2.y };
        pts = [p1, mid, p2];
      } else pts = [p1, p2];
      var path = arrowPolygon(pts, a.width || 0.17);
      var poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      poly.setAttribute('points', path);
      poly.setAttribute('fill', color);
      poly.setAttribute('opacity', a.opacity || 1);
      svg.appendChild(poly);
    });
    // marks (right-click circles)
  };

  // Build an arrow polygon along points (in square units).
  function arrowPolygon(pts, w) {
    var headLen = 0.42, headW = w * 2.6;
    var last = pts[pts.length - 1], prev = pts[pts.length - 2];
    var ddx = last.x - prev.x, ddy = last.y - prev.y, L = Math.sqrt(ddx * ddx + ddy * ddy);
    var ux = ddx / L, uy = ddy / L;
    var tip = { x: last.x - ux * 0.08, y: last.y - uy * 0.08 };
    var base = { x: tip.x - ux * headLen, y: tip.y - uy * headLen };
    // start a little away from the origin center
    var first = pts[0], second = pts[1];
    var sdx = second.x - first.x, sdy = second.y - first.y, SL = Math.sqrt(sdx * sdx + sdy * sdy);
    var start = { x: first.x + sdx / SL * 0.18, y: first.y + sdy / SL * 0.18 };
    var line = [start].concat(pts.slice(1, -1)).concat([base]);
    var left = [], right = [];
    for (var i = 0; i < line.length; i++) {
      var a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      var nx, ny;
      if (i > 0 && i < line.length - 1) {
        // corner: offset along both segment normals (miter)
        var a1 = line[i - 1], c = line[i], b1 = line[i + 1];
        var n1 = norm(c.x - a1.x, c.y - a1.y), n2 = norm(b1.x - c.x, b1.y - c.y);
        nx = (n1.x + n2.x); ny = (n1.y + n2.y);
        var nl = Math.sqrt(nx * nx + ny * ny); nx /= nl; ny /= nl;
        var cos = nx * n1.x + ny * n1.y;
        nx /= cos; ny /= cos;
      } else {
        var n = norm(b.x - a.x, b.y - a.y); nx = n.x; ny = n.y;
      }
      left.push({ x: line[i].x + nx * w / 2, y: line[i].y + ny * w / 2 });
      right.push({ x: line[i].x - nx * w / 2, y: line[i].y - ny * w / 2 });
    }
    var hn = { x: -uy, y: ux };
    var poly = left.concat([
      { x: base.x + hn.x * headW / 2, y: base.y + hn.y * headW / 2 },
      tip,
      { x: base.x - hn.x * headW / 2, y: base.y - hn.y * headW / 2 }
    ]).concat(right.reverse());
    return poly.map(function (p) { return p.x.toFixed(3) + ',' + p.y.toFixed(3); }).join(' ');
  }
  function norm(dx, dy) { var l = Math.sqrt(dx * dx + dy * dy) || 1; return { x: -dy / l, y: dx / l }; }

  // badges: [{square, html}] small icons at the top-right corner of a square
  Board.prototype.setBadges = function (badges) { this.badges = badges || []; this._drawBadges(); };
  Board.prototype._drawBadges = function () {
    var layer = this.badgeLayer, self = this;
    layer.innerHTML = '';
    this.badges.forEach(function (b) {
      var cr = self._colRow(b.square);
      var d = div('cb-badge');
      d.innerHTML = b.html;
      d.style.left = ((cr.col + 1) * 12.5) + '%';
      d.style.top = (cr.row * 12.5) + '%';
      if (cr.col === 7) d.classList.add('edge-r');
      if (cr.row === 0) d.classList.add('edge-t');
      layer.appendChild(d);
    });
  };

  // A small transient icon (e.g. puzzle right/wrong) on a square.
  Board.prototype.flashBadge = function (square, html, ms) {
    var self = this;
    this.setBadges([{ square: square, html: html }]);
    if (ms) setTimeout(function () { self.setBadges([]); }, ms);
  };

  Board.prototype.squareEl = function (sq) { return this.sqEls[sq]; };

  // Floating feedback tag above a square (e.g. "Exactly! +1").
  Board.prototype.tag = function (square, html, cls, ms) {
    this.clearTags();
    var cr = this._colRow(square);
    var d = div('cb-tag' + (cls ? ' ' + cls : ''));
    d.innerHTML = html;
    d.style.left = ((cr.col + 0.5) * 12.5) + '%';
    d.style.top = (cr.row * 12.5 + 2) + '%';
    this.el.appendChild(d);
    if (ms) setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, ms);
    return d;
  };
  Board.prototype.clearTags = function () {
    var tags = this.el.querySelectorAll('.cb-tag');
    for (var i = 0; i < tags.length; i++) tags[i].parentNode.removeChild(tags[i]);
  };

  return { Board: Board };
})();
