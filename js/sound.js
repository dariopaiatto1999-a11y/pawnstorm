/* Synthesized sound effects (Web Audio, no sample files). */
var PSSound = (function () {
  'use strict';
  var ctx = null, master = null, enabled = true, volume = 0.7, noiseBuf = null;

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // A wooden "tock": filtered noise burst + short low sine thump.
  function knock(t, opts) {
    opts = opts || {};
    var freq = opts.freq || 1700, q = opts.q || 1.4, len = opts.len || 0.07, gain = opts.gain || 0.9;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t); src.stop(t + len + 0.02);
    var o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(opts.thump || 190, t);
    o.frequency.exponentialRampToValueAtTime((opts.thump || 190) * 0.6, t + 0.08);
    var og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(gain * 0.55, t + 0.004);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(og); og.connect(master);
    o.start(t); o.stop(t + 0.12);
  }

  function tone(t, f, len, type, gain, slideTo) {
    var o = ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.3, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + len + 0.02);
  }

  var SOUNDS = {
    move: function (t) { knock(t, { freq: 1500, thump: 170, len: 0.06 }); },
    capture: function (t) {
      knock(t, { freq: 2600, q: 0.9, thump: 230, len: 0.05, gain: 1 });
      knock(t + 0.035, { freq: 1400, thump: 150, len: 0.07, gain: 0.7 });
    },
    castle: function (t) { knock(t, { freq: 1500, thump: 170 }); knock(t + 0.11, { freq: 1350, thump: 160 }); },
    check: function (t) { knock(t, { freq: 1700, thump: 180 }); tone(t + 0.02, 990, 0.18, 'triangle', 0.18, 780); },
    promote: function (t) { knock(t, { freq: 1600 }); tone(t + 0.03, 660, 0.12, 'triangle', 0.16); tone(t + 0.12, 990, 0.2, 'triangle', 0.16); },
    start: function (t) { tone(t, 523, 0.25, 'triangle', 0.2); tone(t + 0.12, 784, 0.35, 'triangle', 0.2); },
    end: function (t) { tone(t, 784, 0.25, 'triangle', 0.2); tone(t + 0.14, 659, 0.25, 'triangle', 0.2); tone(t + 0.28, 523, 0.45, 'triangle', 0.22); },
    win: function (t) { tone(t, 523, 0.2, 'triangle', 0.2); tone(t + 0.12, 659, 0.2, 'triangle', 0.2); tone(t + 0.24, 784, 0.45, 'triangle', 0.24); },
    correct: function (t) { tone(t, 1046, 0.25, 'sine', 0.22); tone(t + 0.08, 1568, 0.35, 'sine', 0.16); },
    solved: function (t) { tone(t, 784, 0.18, 'sine', 0.2); tone(t + 0.1, 1046, 0.18, 'sine', 0.2); tone(t + 0.2, 1568, 0.5, 'sine', 0.2); },
    wrong: function (t) { tone(t, 220, 0.22, 'square', 0.07, 160); tone(t, 110, 0.22, 'sine', 0.2, 90); },
    illegal: function (t) { knock(t, { freq: 400, thump: 90, len: 0.05, gain: 0.5 }); },
    notify: function (t) { tone(t, 880, 0.12, 'sine', 0.14); }
  };

  function play(name) {
    if (!enabled) return;
    if (!ensure() || !SOUNDS[name]) return;
    try { SOUNDS[name](ctx.currentTime + 0.005); } catch (e) { /* ignore audio errors */ }
  }

  // Pick the right sound for a verbose move.
  function forMove(m) {
    if (!m) return;
    if (m.san && m.san.indexOf('#') >= 0) return play('check');
    if (m.check || (m.san && m.san.indexOf('+') >= 0)) return play('check');
    if (m.promotion) return play('promote');
    if (m.castle) return play('castle');
    if (m.captured) return play('capture');
    play('move');
  }

  return {
    play: play, forMove: forMove,
    setEnabled: function (v) { enabled = !!v; },
    setVolume: function (v) { volume = v; if (master) master.gain.value = v; },
    unlock: function () { ensure(); }
  };
})();
