// Turns microphone readings into "quiet / turbulence / drifting / orbit".
(function (QQ) {
  // How far above the room's silent baseline each quiet level allows (dB).
  var LEVELS = { silent: 6, whisper: 12, quiet: 18 };
  var LEVEL_NAMES = { silent: 'Silent', whisper: 'Whisper', quiet: 'Quiet work' };

  function rmsToDb(rms) {
    if (!(rms > 1e-5)) return -100;
    return Math.max(-100, 20 * Math.log10(rms));
  }

  function median(nums) {
    if (!nums.length) return null;
    var s = nums.slice().sort(function (a, b) { return a - b; });
    var mid = s.length >> 1;
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }

  // Rolling median over the last few seconds: one bang or cough doesn't count.
  function createMeter(windowSeconds) {
    var win = windowSeconds || 2;
    var samples = [];
    return {
      push: function (db, t) {
        samples.push({ db: db, t: t });
        while (samples.length && samples[0].t < t - win) samples.shift();
      },
      level: function () { return median(samples.map(function (s) { return s.db; })); },
      reset: function () { samples = []; }
    };
  }

  function thresholdDb(settings) {
    if (typeof settings.baselineDb !== 'number') return null;
    return settings.baselineDb + LEVELS[settings.level] + (settings.fineTune || 0);
  }

  // Too loud starts a grace period ("turbulence") before the ship drifts back.
  function createJudge(graceSeconds) {
    var grace = graceSeconds === undefined ? 4 : graceSeconds;
    var noisy = 0;
    return {
      update: function (dt, isLoud, paused) {
        if (paused) { noisy = 0; return 'orbit'; }
        if (!isLoud) { noisy = 0; return 'quiet'; }
        noisy += dt;
        return noisy > grace ? 'drifting' : 'turbulence';
      },
      reset: function () { noisy = 0; }
    };
  }

  // A muted or stalled microphone gives pure silence (the -100 floor) or the
  // same reading again and again. A real room never does, so after `seconds`
  // of that we call the mic dead instead of rewarding (or punishing) the class.
  function createDeadDetector(seconds) {
    var last = null, since = null;
    return {
      push: function (db, t) {
        if (db <= -99.5 || db === last) { if (since === null) since = t; }
        else since = null;
        last = db;
        return since !== null && t - since >= seconds;
      },
      reset: function () { last = null; since = null; }
    };
  }

  QQ.noise = { LEVELS: LEVELS, LEVEL_NAMES: LEVEL_NAMES, rmsToDb: rmsToDb, median: median,
    createMeter: createMeter, thresholdDb: thresholdDb, createJudge: createJudge, createDeadDetector: createDeadDetector };
})(globalThis.QQ = globalThis.QQ || {});
