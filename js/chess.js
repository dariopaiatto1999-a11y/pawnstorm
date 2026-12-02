/*
 * Pawnstorm chess core: board representation, legal move generation,
 * SAN / UCI / FEN / PGN, game-end rules and static exchange evaluation.
 * Plain script with no dependencies: defines the global PSChess.
 * It runs in the browser and in the JavaScriptCore shell (tests, puzzle tools).
 */
var PSChess = (function () {
  'use strict';

  var PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  var WHITE = 0, BLACK = 8;

  var F_CAPTURE = 1, F_EP = 2, F_KCASTLE = 4, F_QCASTLE = 8, F_DOUBLE = 16, F_PROMO = 32;
  var CASTLE_WK = 1, CASTLE_WQ = 2, CASTLE_BK = 4, CASTLE_BQ = 8;

  var TYPE_CHARS = ' pnbrqk';          // index = piece type
  var SAN_CHARS = ' PNBRQK';
  var FILES = 'abcdefgh';
  var KNIGHT_OFFSETS = [33, 31, 18, 14, -33, -31, -18, -14];
  var KING_OFFSETS = [1, -1, 16, -16, 17, 15, -17, -15];
  var BISHOP_DIRS = [17, 15, -17, -15];
  var ROOK_DIRS = [16, -16, 1, -1];
  var QUEEN_DIRS = [17, 15, -17, -15, 16, -16, 1, -1];
  var START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  // Castling rights that survive a move touching each square.
  var CASTLE_MASK = [];
  (function () {
    for (var i = 0; i < 128; i++) CASTLE_MASK[i] = 15;
    CASTLE_MASK[0] = 15 & ~CASTLE_WQ;
    CASTLE_MASK[7] = 15 & ~CASTLE_WK;
    CASTLE_MASK[4] = 15 & ~(CASTLE_WK | CASTLE_WQ);
    CASTLE_MASK[112] = 15 & ~CASTLE_BQ;
    CASTLE_MASK[119] = 15 & ~CASTLE_BK;
    CASTLE_MASK[116] = 15 & ~(CASTLE_BK | CASTLE_BQ);
  })();

  // Values used for material counts and static exchange evaluation (centipawns).
  var VALUE = [0, 100, 320, 330, 500, 900, 20000];
  var MATERIAL_POINTS = [0, 1, 3, 3, 5, 9, 0];

  function sqName(sq) { return FILES.charAt(sq & 7) + ((sq >> 4) + 1); }
  function sqIndex(name) {
    if (typeof name !== 'string' || name.length !== 2) return -1;
    var f = name.charCodeAt(0) - 97, r = name.charCodeAt(1) - 49;
    if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
    return r * 16 + f;
  }
  function isLightSquare(sq) { return ((sq >> 4) + (sq & 7)) % 2 === 1; }

  function Move(from, to, piece, captured, promotion, flags) {
    this.from = from; this.to = to; this.piece = piece;
    this.captured = captured; this.promotion = promotion; this.flags = flags;
  }
  Move.prototype.uci = function () {
    return sqName(this.from) + sqName(this.to) + (this.promotion ? TYPE_CHARS.charAt(this.promotion) : '');
  };

  // ------------------------------------------------------------------ Position
  function Position(fen) {
    this.board = new Array(128);
    this.stack = [];
    this.load(fen || START_FEN);
  }

  Position.prototype.load = function (fen) {
    var parts = String(fen).trim().split(/\s+/);
    if (parts.length < 2) throw new Error('Invalid FEN');
    var b = this.board, i;
    for (i = 0; i < 128; i++) b[i] = 0;
    var rows = parts[0].split('/');
    if (rows.length !== 8) throw new Error('Invalid FEN: needs 8 ranks');
    this.kings = [-1, -1];
    var kingCount = [0, 0];
    for (var r = 0; r < 8; r++) {
      var rank = 7 - r, file = 0, row = rows[r];
      for (var j = 0; j < row.length; j++) {
        var c = row.charAt(j);
        if (c >= '1' && c <= '8') { file += +c; continue; }
        var lower = c.toLowerCase(), t = TYPE_CHARS.indexOf(lower);
        if (t <= 0 || file > 7) throw new Error('Invalid FEN: bad piece "' + c + '"');
        var color = c === lower ? BLACK : WHITE, sq = rank * 16 + file;
        if (t === PAWN && (rank === 0 || rank === 7)) throw new Error('Invalid FEN: pawn on the back rank');
        b[sq] = color | t;
        if (t === KING) { this.kings[color ? 1 : 0] = sq; kingCount[color ? 1 : 0]++; }
        file++;
      }
      if (file !== 8) throw new Error('Invalid FEN: rank ' + (8 - r) + ' is not 8 squares');
    }
    if (kingCount[0] !== 1 || kingCount[1] !== 1) throw new Error('Invalid FEN: each side needs exactly one king');
    this.turn = parts[1] === 'b' ? BLACK : WHITE;
    var cs = parts[2] || '-';
    this.castling = 0;
    if (cs.indexOf('K') >= 0 && b[4] === (WHITE | KING) && b[7] === (WHITE | ROOK)) this.castling |= CASTLE_WK;
    if (cs.indexOf('Q') >= 0 && b[4] === (WHITE | KING) && b[0] === (WHITE | ROOK)) this.castling |= CASTLE_WQ;
    if (cs.indexOf('k') >= 0 && b[116] === (BLACK | KING) && b[119] === (BLACK | ROOK)) this.castling |= CASTLE_BK;
    if (cs.indexOf('q') >= 0 && b[116] === (BLACK | KING) && b[112] === (BLACK | ROOK)) this.castling |= CASTLE_BQ;
    var ep = parts[3] && parts[3] !== '-' ? sqIndex(parts[3]) : -1;
    // Keep the en-passant square only if it is consistent with a pawn that just double-pushed.
    if (ep >= 0) {
      var pawnSq = this.turn === WHITE ? ep - 16 : ep + 16;
      var expectRank = this.turn === WHITE ? 5 : 2;
      if ((ep >> 4) !== expectRank || b[pawnSq] !== ((this.turn ^ 8) | PAWN)) ep = -1;
    }
    this.ep = ep;
    this.halfmove = parts.length > 4 ? (parseInt(parts[4], 10) || 0) : 0;
    this.fullmove = parts.length > 5 ? Math.max(1, parseInt(parts[5], 10) || 1) : 1;
    this.stack = [];
    // The side not to move must not be in check.
    if (this.attacked(this.kings[this.turn === WHITE ? 1 : 0], this.turn)) throw new Error('Invalid FEN: side not to move is in check');
  };

  Position.prototype.clone = function () {
    var p = Object.create(Position.prototype);
    p.board = this.board.slice();
    p.kings = this.kings.slice();
    p.turn = this.turn; p.castling = this.castling; p.ep = this.ep;
    p.halfmove = this.halfmove; p.fullmove = this.fullmove;
    p.stack = [];
    return p;
  };

  Position.prototype.fen = function () {
    var b = this.board, out = '';
    for (var rank = 7; rank >= 0; rank--) {
      var empty = 0;
      for (var file = 0; file < 8; file++) {
        var p = b[rank * 16 + file];
        if (!p) { empty++; continue; }
        if (empty) { out += empty; empty = 0; }
        var ch = TYPE_CHARS.charAt(p & 7);
        out += (p & 8) ? ch : ch.toUpperCase();
      }
      if (empty) out += empty;
      if (rank) out += '/';
    }
    var cs = '';
    if (this.castling & CASTLE_WK) cs += 'K';
    if (this.castling & CASTLE_WQ) cs += 'Q';
    if (this.castling & CASTLE_BK) cs += 'k';
    if (this.castling & CASTLE_BQ) cs += 'q';
    return out + ' ' + (this.turn === WHITE ? 'w' : 'b') + ' ' + (cs || '-') + ' ' +
      (this.ep >= 0 ? sqName(this.ep) : '-') + ' ' + this.halfmove + ' ' + this.fullmove;
  };

  // Key for repetition detection: placement, side, castling, and en passant only when a capture is possible.
  Position.prototype.key = function () {
    var f = this.fen().split(' ');
    var ep = '-';
    if (this.ep >= 0) {
      var us = this.turn, pawn = us | PAWN, b = this.board;
      var a1 = us === WHITE ? this.ep - 17 : this.ep + 15, a2 = us === WHITE ? this.ep - 15 : this.ep + 17;
      if ((!(a1 & 0x88) && b[a1] === pawn) || (!(a2 & 0x88) && b[a2] === pawn)) {
        // Only count it if an en-passant capture is actually legal.
        var legal = this.legalMoves();
        for (var i = 0; i < legal.length; i++) if (legal[i].flags & F_EP) { ep = f[3]; break; }
      }
    }
    return f[0] + ' ' + f[1] + ' ' + f[2] + ' ' + ep;
  };

  Position.prototype.attacked = function (sq, by) {
    var b = this.board, s, i, p;
    if (by === WHITE) {
      s = sq - 15; if (!(s & 0x88) && b[s] === (WHITE | PAWN)) return true;
      s = sq - 17; if (!(s & 0x88) && b[s] === (WHITE | PAWN)) return true;
    } else {
      s = sq + 15; if (!(s & 0x88) && b[s] === (BLACK | PAWN)) return true;
      s = sq + 17; if (!(s & 0x88) && b[s] === (BLACK | PAWN)) return true;
    }
    for (i = 0; i < 8; i++) {
      s = sq + KNIGHT_OFFSETS[i];
      if (!(s & 0x88) && b[s] === (by | KNIGHT)) return true;
      s = sq + KING_OFFSETS[i];
      if (!(s & 0x88) && b[s] === (by | KING)) return true;
    }
    for (i = 0; i < 4; i++) {
      var d = BISHOP_DIRS[i];
      s = sq + d;
      while (!(s & 0x88)) {
        p = b[s];
        if (p) { if (p === (by | BISHOP) || p === (by | QUEEN)) return true; break; }
        s += d;
      }
      d = ROOK_DIRS[i];
      s = sq + d;
      while (!(s & 0x88)) {
        p = b[s];
        if (p) { if (p === (by | ROOK) || p === (by | QUEEN)) return true; break; }
        s += d;
      }
    }
    return false;
  };

  // List of squares holding pieces of colour `by` that attack `sq`.
  Position.prototype.attackers = function (sq, by) {
    var b = this.board, out = [], s, i, p;
    var pawnFrom = by === WHITE ? [sq - 15, sq - 17] : [sq + 15, sq + 17];
    for (i = 0; i < 2; i++) { s = pawnFrom[i]; if (!(s & 0x88) && b[s] === (by | PAWN)) out.push(s); }
    for (i = 0; i < 8; i++) {
      s = sq + KNIGHT_OFFSETS[i]; if (!(s & 0x88) && b[s] === (by | KNIGHT)) out.push(s);
      s = sq + KING_OFFSETS[i]; if (!(s & 0x88) && b[s] === (by | KING)) out.push(s);
    }
    for (i = 0; i < 8; i++) {
      var d = QUEEN_DIRS[i], diag = i < 4;
      s = sq + d;
      while (!(s & 0x88)) {
        p = b[s];
        if (p) {
          if ((p & 8) === by) {
            var t = p & 7;
            if (t === QUEEN || (diag && t === BISHOP) || (!diag && t === ROOK)) out.push(s);
          }
          break;
        }
        s += d;
      }
    }
    return out;
  };

  Position.prototype.inCheck = function () {
    return this.attacked(this.kings[this.turn === WHITE ? 0 : 1], this.turn ^ 8);
  };

  Position.prototype.pseudoMoves = function (onlyCaptures) {
    var b = this.board, us = this.turn, them = us ^ 8, moves = [];
    var to, cp, i, d;
    for (var sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq];
      if (!p || (p & 8) !== us) continue;
      var t = p & 7;
      if (t === PAWN) {
        var dir = us === WHITE ? 16 : -16;
        var r = sq >> 4;
        var startRank = us === WHITE ? 1 : 6, preRank = us === WHITE ? 6 : 1;
        to = sq + dir;
        if (!b[to]) {
          if (r === preRank) {
            moves.push(new Move(sq, to, p, 0, QUEEN, F_PROMO), new Move(sq, to, p, 0, ROOK, F_PROMO),
              new Move(sq, to, p, 0, BISHOP, F_PROMO), new Move(sq, to, p, 0, KNIGHT, F_PROMO));
          } else if (!onlyCaptures) {
            moves.push(new Move(sq, to, p, 0, 0, 0));
            if (r === startRank && !b[to + dir]) moves.push(new Move(sq, to + dir, p, 0, 0, F_DOUBLE));
          }
        }
        for (i = -1; i <= 1; i += 2) {
          var c = to + i;
          if (c & 0x88) continue;
          cp = b[c];
          if (cp && (cp & 8) === them) {
            if (r === preRank) {
              moves.push(new Move(sq, c, p, cp, QUEEN, F_PROMO | F_CAPTURE), new Move(sq, c, p, cp, ROOK, F_PROMO | F_CAPTURE),
                new Move(sq, c, p, cp, BISHOP, F_PROMO | F_CAPTURE), new Move(sq, c, p, cp, KNIGHT, F_PROMO | F_CAPTURE));
            } else moves.push(new Move(sq, c, p, cp, 0, F_CAPTURE));
          } else if (c === this.ep) {
            moves.push(new Move(sq, c, p, them | PAWN, 0, F_EP | F_CAPTURE));
          }
        }
      } else if (t === KNIGHT || t === KING) {
        var offs = t === KNIGHT ? KNIGHT_OFFSETS : KING_OFFSETS;
        for (i = 0; i < 8; i++) {
          to = sq + offs[i];
          if (to & 0x88) continue;
          cp = b[to];
          if (!cp) { if (!onlyCaptures) moves.push(new Move(sq, to, p, 0, 0, 0)); }
          else if ((cp & 8) === them) moves.push(new Move(sq, to, p, cp, 0, F_CAPTURE));
        }
      } else {
        var dirs = t === BISHOP ? BISHOP_DIRS : t === ROOK ? ROOK_DIRS : QUEEN_DIRS;
        for (i = 0; i < dirs.length; i++) {
          d = dirs[i];
          to = sq + d;
          while (!(to & 0x88)) {
            cp = b[to];
            if (!cp) { if (!onlyCaptures) moves.push(new Move(sq, to, p, 0, 0, 0)); }
            else { if ((cp & 8) === them) moves.push(new Move(sq, to, p, cp, 0, F_CAPTURE)); break; }
            to += d;
          }
        }
      }
    }
    if (!onlyCaptures && this.castling) {
      if (us === WHITE && this.kings[0] === 4) {
        if ((this.castling & CASTLE_WK) && !b[5] && !b[6] && b[7] === (WHITE | ROOK) &&
          !this.attacked(4, them) && !this.attacked(5, them) && !this.attacked(6, them))
          moves.push(new Move(4, 6, WHITE | KING, 0, 0, F_KCASTLE));
        if ((this.castling & CASTLE_WQ) && !b[3] && !b[2] && !b[1] && b[0] === (WHITE | ROOK) &&
          !this.attacked(4, them) && !this.attacked(3, them) && !this.attacked(2, them))
          moves.push(new Move(4, 2, WHITE | KING, 0, 0, F_QCASTLE));
      } else if (us === BLACK && this.kings[1] === 116) {
        if ((this.castling & CASTLE_BK) && !b[117] && !b[118] && b[119] === (BLACK | ROOK) &&
          !this.attacked(116, them) && !this.attacked(117, them) && !this.attacked(118, them))
          moves.push(new Move(116, 118, BLACK | KING, 0, 0, F_KCASTLE));
        if ((this.castling & CASTLE_BQ) && !b[115] && !b[114] && !b[113] && b[112] === (BLACK | ROOK) &&
          !this.attacked(116, them) && !this.attacked(115, them) && !this.attacked(114, them))
          moves.push(new Move(116, 114, BLACK | KING, 0, 0, F_QCASTLE));
      }
    }
    return moves;
  };

  Position.prototype.makeMove = function (m) {
    var b = this.board, us = this.turn;
    this.stack.push([m, this.castling, this.ep, this.halfmove, this.fullmove]);
    var piece = b[m.from];
    b[m.to] = m.promotion ? (us | m.promotion) : piece;
    b[m.from] = 0;
    if (m.flags & F_EP) b[m.to + (us === WHITE ? -16 : 16)] = 0;
    else if (m.flags & F_KCASTLE) { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = 0; }
    else if (m.flags & F_QCASTLE) { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = 0; }
    if ((piece & 7) === KING) this.kings[us ? 1 : 0] = m.to;
    this.castling &= CASTLE_MASK[m.from] & CASTLE_MASK[m.to];
    this.ep = (m.flags & F_DOUBLE) ? (m.from + m.to) >> 1 : -1;
    if ((piece & 7) === PAWN || (m.flags & F_CAPTURE)) this.halfmove = 0; else this.halfmove++;
    if (us === BLACK) this.fullmove++;
    this.turn = us ^ 8;
  };

  Position.prototype.undoMove = function () {
    var st = this.stack.pop();
    if (!st) return null;
    var m = st[0], b = this.board;
    var us = this.turn ^ 8;
    this.turn = us;
    var piece = m.promotion ? (us | PAWN) : b[m.to];
    b[m.from] = piece;
    if (m.flags & F_EP) { b[m.to] = 0; b[m.to + (us === WHITE ? -16 : 16)] = m.captured; }
    else b[m.to] = m.captured;
    if (m.flags & F_KCASTLE) { b[m.to + 1] = b[m.to - 1]; b[m.to - 1] = 0; }
    else if (m.flags & F_QCASTLE) { b[m.to - 2] = b[m.to + 1]; b[m.to + 1] = 0; }
    if ((piece & 7) === KING) this.kings[us ? 1 : 0] = m.from;
    this.castling = st[1]; this.ep = st[2]; this.halfmove = st[3]; this.fullmove = st[4];
    return m;
  };

  Position.prototype.legalMoves = function (onlyCaptures) {
    var pseudo = this.pseudoMoves(onlyCaptures), legal = [], us = this.turn, ki = us ? 1 : 0;
    for (var i = 0; i < pseudo.length; i++) {
      var m = pseudo[i];
      this.makeMove(m);
      if (!this.attacked(this.kings[ki], us ^ 8)) legal.push(m);
      this.undoMove();
    }
    return legal;
  };

  Position.prototype.perft = function (depth) {
    if (depth === 0) return 1;
    var moves = this.legalMoves(), n = 0;
    if (depth === 1) return moves.length;
    for (var i = 0; i < moves.length; i++) {
      this.makeMove(moves[i]);
      n += this.perft(depth - 1);
      this.undoMove();
    }
    return n;
  };

  Position.prototype.givesCheck = function (m) {
    this.makeMove(m);
    var c = this.inCheck();
    this.undoMove();
    return c;
  };

  Position.prototype.san = function (m, legal) {
    var s;
    if (m.flags & F_KCASTLE) s = 'O-O';
    else if (m.flags & F_QCASTLE) s = 'O-O-O';
    else {
      var t = m.piece & 7;
      if (t === PAWN) {
        s = (m.flags & F_CAPTURE) ? FILES.charAt(m.from & 7) + 'x' : '';
        s += sqName(m.to);
        if (m.promotion) s += '=' + SAN_CHARS.charAt(m.promotion);
      } else {
        s = SAN_CHARS.charAt(t);
        legal = legal || this.legalMoves();
        var ambiguous = false, sameFile = false, sameRank = false;
        for (var i = 0; i < legal.length; i++) {
          var o = legal[i];
          if (o.from !== m.from && o.to === m.to && o.piece === m.piece) {
            ambiguous = true;
            if ((o.from & 7) === (m.from & 7)) sameFile = true;
            if ((o.from >> 4) === (m.from >> 4)) sameRank = true;
          }
        }
        if (ambiguous) {
          if (!sameFile) s += FILES.charAt(m.from & 7);
          else if (!sameRank) s += ((m.from >> 4) + 1);
          else s += sqName(m.from);
        }
        if (m.flags & F_CAPTURE) s += 'x';
        s += sqName(m.to);
      }
    }
    this.makeMove(m);
    if (this.inCheck()) s += this.legalMoves().length ? '+' : '#';
    this.undoMove();
    return s;
  };

  // Find a legal move from UCI ("e2e4", "e7e8q") or SAN ("Nf3", "exd5", "O-O", "e8=Q+").
  Position.prototype.parseMove = function (str, legal) {
    if (str && typeof str === 'object') {
      return this.findMove(sqIndex(str.from), sqIndex(str.to), str.promotion, legal);
    }
    str = String(str || '').trim();
    if (!str) return null;
    legal = legal || this.legalMoves();
    var i;
    var uci = /^([a-h][1-8])([a-h][1-8])([qrbnQRBN])?$/.exec(str);
    if (uci) {
      var m = this.findMove(sqIndex(uci[1]), sqIndex(uci[2]), uci[3], legal);
      if (m) return m;
    }
    var clean = str.replace(/[+#!?]+$/g, '').replace(/^0-0-0$/, 'O-O-O').replace(/^0-0$/, 'O-O');
    if (clean === 'o-o') clean = 'O-O';
    if (clean === 'o-o-o') clean = 'O-O-O';
    for (i = 0; i < legal.length; i++) {
      if (this.san(legal[i], legal).replace(/[+#]$/, '') === clean) return legal[i];
    }
    // Sloppy SAN: promotion without "=", missing or extra disambiguation, "Pe4".
    var mm = /^([NBRQKP])?([a-h])?([1-8])?x?-?([a-h][1-8])=?([NBRQnbrq])?$/.exec(clean);
    if (mm) {
      var pt = mm[1] ? SAN_CHARS.indexOf(mm[1]) : PAWN;
      var to = sqIndex(mm[4]);
      var promo = mm[5] ? TYPE_CHARS.indexOf(mm[5].toLowerCase()) : 0;
      var found = [];
      for (i = 0; i < legal.length; i++) {
        var o = legal[i];
        if ((o.piece & 7) !== pt || o.to !== to) continue;
        if (mm[2] && FILES.charAt(o.from & 7) !== mm[2]) continue;
        if (mm[3] && String((o.from >> 4) + 1) !== mm[3]) continue;
        if ((o.promotion || 0) !== (promo || (o.promotion ? QUEEN : 0))) continue;
        found.push(o);
      }
      if (found.length === 1) return found[0];
    }
    return null;
  };

  Position.prototype.findMove = function (from, to, promotion, legal) {
    legal = legal || this.legalMoves();
    var promo = 0;
    if (promotion) promo = typeof promotion === 'number' ? promotion : TYPE_CHARS.indexOf(String(promotion).toLowerCase());
    for (var i = 0; i < legal.length; i++) {
      var m = legal[i];
      if (m.from === from && m.to === to) {
        if (!m.promotion) return m;
        if (m.promotion === (promo || QUEEN)) return m;
      }
    }
    return null;
  };

  Position.prototype.insufficientMaterial = function () {
    var b = this.board, minors = [], bishopsColors = [], others = 0;
    for (var sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq];
      if (!p) continue;
      var t = p & 7;
      if (t === KING) continue;
      if (t === KNIGHT || t === BISHOP) { minors.push(t); if (t === BISHOP) bishopsColors.push(isLightSquare(sq)); }
      else others++;
    }
    if (others) return false;
    if (minors.length <= 1) return true;
    // Only bishops, all on the same square colour: no mate is possible.
    if (minors.indexOf(KNIGHT) < 0) {
      for (var i = 1; i < bishopsColors.length; i++) if (bishopsColors[i] !== bishopsColors[0]) return false;
      return true;
    }
    return false;
  };

  Position.prototype.material = function () {
    var b = this.board, w = 0, bl = 0;
    for (var sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq];
      if (!p) continue;
      if (p & 8) bl += MATERIAL_POINTS[p & 7]; else w += MATERIAL_POINTS[p & 7];
    }
    return { w: w, b: bl };
  };

  // Least valuable attacker of `sq` for colour `side` on board array `b` (x-rays appear as pieces are removed).
  function leastValuableAttacker(b, sq, side) {
    var best = -1, bestVal = 1e9, s, i, p, t;
    var pawnFrom = side === WHITE ? [sq - 15, sq - 17] : [sq + 15, sq + 17];
    for (i = 0; i < 2; i++) { s = pawnFrom[i]; if (!(s & 0x88) && b[s] === (side | PAWN)) return s; }
    for (i = 0; i < 8; i++) { s = sq + KNIGHT_OFFSETS[i]; if (!(s & 0x88) && b[s] === (side | KNIGHT)) return s; }
    for (i = 0; i < 8; i++) {
      var d = QUEEN_DIRS[i], diag = i < 4;
      s = sq + d;
      while (!(s & 0x88)) {
        p = b[s];
        if (p) {
          if ((p & 8) === side) {
            t = p & 7;
            if ((t === QUEEN || (diag && t === BISHOP) || (!diag && t === ROOK)) && VALUE[t] < bestVal) { best = s; bestVal = VALUE[t]; }
          }
          break;
        }
        s += d;
      }
    }
    if (best >= 0) return best;
    for (i = 0; i < 8; i++) { s = sq + KING_OFFSETS[i]; if (!(s & 0x88) && b[s] === (side | KING)) return s; }
    return -1;
  }

  // Static exchange evaluation of move m for the side to move, in centipawns.
  Position.prototype.see = function (m) {
    var b = this.board.slice(), us = this.turn, to = m.to;
    var gain = [], d = 0;
    var capturedType = (m.flags & F_EP) ? PAWN : (m.captured & 7);
    gain[0] = VALUE[capturedType] + (m.promotion ? VALUE[m.promotion] - VALUE[PAWN] : 0);
    var onSquare = m.promotion ? VALUE[m.promotion] : VALUE[m.piece & 7];
    b[to] = m.promotion ? (us | m.promotion) : b[m.from];
    b[m.from] = 0;
    if (m.flags & F_EP) b[to + (us === WHITE ? -16 : 16)] = 0;
    var side = us ^ 8;
    while (true) {
      var att = leastValuableAttacker(b, to, side);
      if (att < 0) break;
      if ((b[att] & 7) === KING) {
        var saved = b[att], savedTo = b[to];
        b[to] = saved; b[att] = 0;
        var defended = leastValuableAttacker(b, to, side ^ 8) >= 0;
        b[att] = saved; b[to] = savedTo;
        if (defended) break;
      }
      d++;
      gain[d] = onSquare - gain[d - 1];
      onSquare = VALUE[b[att] & 7];
      b[to] = b[att]; b[att] = 0;
      side ^= 8;
    }
    while (d > 0) { gain[d - 1] = -Math.max(-gain[d - 1], gain[d]); d--; }
    return gain[0];
  };

  // Pieces of colour `color` that the opponent can win by a capture with positive exchange value.
  Position.prototype.hangingPieces = function (color) {
    var out = [];
    var saveTurn = this.turn;
    var oppToMove = this.turn !== color;
    if (!oppToMove) return out; // only meaningful when the opponent is to move
    var caps = this.legalMoves(true);
    var bestBySquare = {};
    for (var i = 0; i < caps.length; i++) {
      var m = caps[i];
      if (!(m.flags & F_CAPTURE) || m.flags & F_EP) continue;
      var v = this.see(m);
      if (v > 0 && (!bestBySquare[m.to] || v > bestBySquare[m.to].gain)) bestBySquare[m.to] = { square: m.to, piece: this.board[m.to], gain: v, by: m };
    }
    for (var k in bestBySquare) out.push(bestBySquare[k]);
    out.sort(function (a, b) { return b.gain - a.gain; });
    this.turn = saveTurn;
    return out;
  };

  // ------------------------------------------------------------------ Game
  function Game(fen) { this.reset(fen); }

  Game.prototype.reset = function (fen) {
    this.startFen = fen || START_FEN;
    this.pos = new Position(this.startFen);
    this.startFen = this.pos.fen();
    this.history = [];
    this.keys = [this.pos.key()];
    this.headers = {};
    this.resultOverride = null;
    return this;
  };

  Game.prototype.fen = function () { return this.pos.fen(); };
  Game.prototype.turn = function () { return this.pos.turn === WHITE ? 'w' : 'b'; };
  Game.prototype.inCheck = function () { return this.pos.inCheck(); };
  Game.prototype.ply = function () { return this.history.length; };

  Game.prototype.verbose = function (m, legal) {
    var pos = this.pos;
    return {
      from: sqName(m.from), to: sqName(m.to),
      piece: TYPE_CHARS.charAt(m.piece & 7), color: (m.piece & 8) ? 'b' : 'w',
      captured: m.captured ? TYPE_CHARS.charAt(m.captured & 7) : null,
      promotion: m.promotion ? TYPE_CHARS.charAt(m.promotion) : null,
      flags: m.flags,
      castle: (m.flags & F_KCASTLE) ? 'k' : (m.flags & F_QCASTLE) ? 'q' : null,
      enPassant: !!(m.flags & F_EP),
      san: pos.san(m, legal), uci: m.uci(), raw: m
    };
  };

  Game.prototype.moves = function (opts) {
    opts = opts || {};
    var legal = this.pos.legalMoves(), out = [];
    var from = opts.square ? sqIndex(opts.square) : -1;
    for (var i = 0; i < legal.length; i++) {
      if (from >= 0 && legal[i].from !== from) continue;
      out.push(opts.verbose === false ? legal[i].uci() : this.verbose(legal[i], legal));
    }
    return out;
  };

  Game.prototype.legalDests = function () {
    var legal = this.pos.legalMoves(), map = {};
    for (var i = 0; i < legal.length; i++) {
      var f = sqName(legal[i].from);
      (map[f] = map[f] || []).push(sqName(legal[i].to));
    }
    return map;
  };

  Game.prototype.move = function (mv) {
    if (this.isGameOver()) return null;
    var legal = this.pos.legalMoves();
    var m = this.pos.parseMove(mv, legal);
    if (!m) return null;
    var fenBefore = this.pos.fen();
    var v = this.verbose(m, legal);
    v.fenBefore = fenBefore;
    v.ply = this.history.length;
    this.pos.makeMove(m);
    v.fenAfter = this.pos.fen();
    v.check = this.pos.inCheck();
    this.history.push(v);
    this.keys.push(this.pos.key());
    return v;
  };

  Game.prototype.undo = function () {
    if (!this.history.length) return null;
    this.pos.undoMove();
    this.keys.pop();
    this.resultOverride = null;
    return this.history.pop();
  };

  Game.prototype.isCheckmate = function () { return this.pos.inCheck() && this.pos.legalMoves().length === 0; };
  Game.prototype.isStalemate = function () { return !this.pos.inCheck() && this.pos.legalMoves().length === 0; };
  Game.prototype.isInsufficientMaterial = function () { return this.pos.insufficientMaterial(); };
  Game.prototype.isFiftyMoves = function () { return this.pos.halfmove >= 100; };
  Game.prototype.repetitionCount = function () {
    var k = this.keys[this.keys.length - 1], n = 0;
    for (var i = 0; i < this.keys.length; i++) if (this.keys[i] === k) n++;
    return n;
  };
  Game.prototype.isThreefold = function () { return this.repetitionCount() >= 3; };

  // Outcome of the game, or null if it is still going.
  Game.prototype.outcome = function () {
    if (this.resultOverride) return this.resultOverride;
    var legal = this.pos.legalMoves();
    if (!legal.length) {
      if (this.pos.inCheck()) {
        var winner = this.pos.turn === WHITE ? 'b' : 'w';
        return { result: winner === 'w' ? '1-0' : '0-1', winner: winner, reason: 'checkmate' };
      }
      return { result: '1/2-1/2', winner: null, reason: 'stalemate' };
    }
    if (this.pos.insufficientMaterial()) return { result: '1/2-1/2', winner: null, reason: 'insufficient material' };
    if (this.isThreefold()) return { result: '1/2-1/2', winner: null, reason: 'repetition' };
    if (this.isFiftyMoves()) return { result: '1/2-1/2', winner: null, reason: '50-move rule' };
    return null;
  };
  Game.prototype.isGameOver = function () { return !!this.outcome(); };
  Game.prototype.setResult = function (result, winner, reason) {
    this.resultOverride = { result: result, winner: winner, reason: reason };
  };

  // Board for rendering: array of {square, type, color}.
  Game.prototype.pieces = function () {
    var out = [], b = this.pos.board;
    for (var sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq];
      if (p) out.push({ square: sqName(sq), type: TYPE_CHARS.charAt(p & 7), color: (p & 8) ? 'b' : 'w' });
    }
    return out;
  };

  Game.prototype.get = function (square) {
    var p = this.pos.board[sqIndex(square)];
    return p ? { type: TYPE_CHARS.charAt(p & 7), color: (p & 8) ? 'b' : 'w' } : null;
  };

  Game.prototype.kingSquare = function (color) { return sqName(this.pos.kings[color === 'b' ? 1 : 0]); };

  Game.prototype.uciMoves = function () { return this.history.map(function (h) { return h.uci; }); };
  Game.prototype.sanMoves = function () { return this.history.map(function (h) { return h.san; }); };

  Game.prototype.pgn = function (opts) {
    opts = opts || {};
    var h = {}, k;
    for (k in this.headers) h[k] = this.headers[k];
    var oc = this.outcome();
    var result = oc ? oc.result : (h.Result || '*');
    h.Result = result;
    if (this.startFen !== START_FEN) { h.SetUp = '1'; h.FEN = this.startFen; }
    var order = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result'];
    var lines = [];
    order.forEach(function (key) { if (h[key] !== undefined) lines.push('[' + key + ' "' + String(h[key]).replace(/"/g, "'") + '"]'); });
    for (k in h) if (order.indexOf(k) < 0) lines.push('[' + k + ' "' + String(h[k]).replace(/"/g, "'") + '"]');
    var fenParts = this.startFen.split(' ');
    var moveNo = parseInt(fenParts[5], 10) || 1;
    var blackFirst = fenParts[1] === 'b';
    var tokens = [];
    for (var i = 0; i < this.history.length; i++) {
      var white = blackFirst ? i % 2 === 1 : i % 2 === 0;
      if (white) tokens.push(moveNo + '.');
      else if (i === 0) tokens.push(moveNo + '...');
      tokens.push(this.history[i].san);
      if (!white) moveNo++;
    }
    tokens.push(result);
    var text = '', line = '';
    tokens.forEach(function (t) {
      if ((line + ' ' + t).length > 80) { text += line + '\n'; line = t; }
      else line = line ? line + ' ' + t : t;
    });
    text += line;
    return (lines.length ? lines.join('\n') + '\n\n' : '') + text + '\n';
  };

  // Parse a single-game PGN. Returns a Game, or throws with a message.
  function parsePgn(text) {
    text = String(text || '').replace(/\r/g, '');
    var headers = {}, re = /^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\s*\]\s*$/gm, mh;
    while ((mh = re.exec(text))) headers[mh[1]] = mh[2];
    var body = text.replace(/^\s*\[[^\]]*\]\s*$/gm, ' ');
    body = body.replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ');
    // strip variations (nested parentheses)
    var out = '', depth = 0;
    for (var i = 0; i < body.length; i++) {
      var c = body.charAt(i);
      if (c === '(') depth++;
      else if (c === ')') depth = Math.max(0, depth - 1);
      else if (!depth) out += c;
    }
    body = out.replace(/\$\d+/g, ' ');
    var game = new Game(headers.FEN || undefined);
    game.headers = headers;
    var tokens = body.split(/\s+/).filter(Boolean);
    for (var t = 0; t < tokens.length; t++) {
      var tok = tokens[t].replace(/^\d+\.+/, '');
      if (!tok || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok)) continue;
      if (/^\d+\.*$/.test(tok)) continue;
      tok = tok.replace(/[!?]+$/, '');
      if (!game.move(tok)) throw new Error('Illegal or unreadable move "' + tokens[t] + '" (move ' + (Math.floor(game.ply() / 2) + 1) + ')');
    }
    if (headers.Result && !game.outcome() && headers.Result !== '*') {
      var r = headers.Result;
      game.setResult(r, r === '1-0' ? 'w' : r === '0-1' ? 'b' : null, headers.Termination || 'resignation');
    }
    return game;
  }

  function validateFen(fen) {
    try { new Position(fen); return null; } catch (e) { return e.message; }
  }

  return {
    PAWN: PAWN, KNIGHT: KNIGHT, BISHOP: BISHOP, ROOK: ROOK, QUEEN: QUEEN, KING: KING,
    WHITE: WHITE, BLACK: BLACK,
    F_CAPTURE: F_CAPTURE, F_EP: F_EP, F_KCASTLE: F_KCASTLE, F_QCASTLE: F_QCASTLE, F_DOUBLE: F_DOUBLE, F_PROMO: F_PROMO,
    START_FEN: START_FEN, VALUE: VALUE, MATERIAL_POINTS: MATERIAL_POINTS,
    TYPE_CHARS: TYPE_CHARS,
    Position: Position, Game: Game, Move: Move,
    sqName: sqName, sqIndex: sqIndex, isLightSquare: isLightSquare,
    parsePgn: parsePgn, validateFen: validateFen
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PSChess;
