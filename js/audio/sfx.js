// Little synthesized sounds (no audio files). Only ever played while
// listening is paused, so the app never hears itself.
(function (QQ) {
  var ctx = null, master = null, muted = false;

  function ensure() {
    if (!ctx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ctx = new Ctx();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle';
    o.frequency.value = freq;
    var t0 = ctx.currentTime + start;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.6, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function note(n) { return 440 * Math.pow(2, (n - 69) / 12); } // MIDI note → Hz

  var SOUNDS = {
    click: function () { tone(note(84), 0, 0.08, 'sine', 0.3); },
    star: function () {
      [72, 76, 79, 84, 88].forEach(function (n, i) { tone(note(n), i * 0.07, 0.5, 'triangle', 0.5); });
      tone(note(96), 0.4, 0.8, 'sine', 0.25);
    },
    rankup: function () {
      [60, 64, 67].forEach(function (n, i) { tone(note(n), i * 0.12, 0.3, 'square', 0.18); });
      [72, 76, 79].forEach(function (n) { tone(note(n), 0.4, 1.2, 'triangle', 0.35); });
      [84, 88, 91, 96].forEach(function (n, i) { tone(note(n), 0.5 + i * 0.08, 0.6, 'sine', 0.3); });
    },
    arrive: function () {
      [48, 55, 60, 64, 67].forEach(function (n) { tone(note(n), 0, 2.4, 'sine', 0.25); });
      [79, 84, 88].forEach(function (n, i) { tone(note(n), 0.6 + i * 0.25, 1.2, 'triangle', 0.3); });
    },
    finale: function () {
      var seq = [60, 64, 67, 72, 67, 72, 76, 79, 84];
      seq.forEach(function (n, i) { tone(note(n), i * 0.13, 0.4, 'square', 0.15); });
      [60, 64, 67, 72, 76].forEach(function (n) { tone(note(n), 1.25, 2.5, 'triangle', 0.3); });
      [96, 100, 103].forEach(function (n, i) { tone(note(n), 1.4 + i * 0.15, 1.0, 'sine', 0.2); });
    }
  };

  function play(name) {
    if (muted || !SOUNDS[name] || !ensure()) return;
    SOUNDS[name]();
  }

  QQ.sfx = { play: play, setMuted: function (m) { muted = !!m; }, unlock: ensure };
})(globalThis.QQ = globalThis.QQ || {});
