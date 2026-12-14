// Graphics safety net: watches how fast frames are drawn and steps detail down when a computer
// can't keep up (high → standard → low). It never steps back up by itself, so the picture doesn't
// flip-flop; the teacher can choose a level instead (then nothing changes automatically).
(function (QQ) {
  var LEVELS = ['high', 'standard', 'low'];
  // MIN_FPS sits just under 30: screens and power savers that draw 30 times a second are common
  // in classrooms, and lowering the detail wouldn't make them any smoother.
  var WARMUP = 3, WINDOW = 4, MIN_FPS = 27, LONG_FRAME = 0.25;

  function create(opts) {
    var forced = opts && opts.forced && LEVELS.indexOf(opts.forced) >= 0 ? opts.forced : null;
    var q = { level: forced || 'high' };
    var warm = 0, winT = 0, winFrames = 0, longRun = 0;

    function reset() { warm = 0; winT = 0; winFrames = 0; longRun = 0; }

    // dt: seconds since the last frame. Returns the new level when it changes, otherwise null.
    q.sample = function (dt) {
      if (forced || !(dt > 0)) return null;
      // One long frame on its own is a pause or a hidden tab coming back; long frame after long
      // frame is a computer that can't keep up.
      if (dt > LONG_FRAME) { if (++longRun === 1) return null; dt = Math.min(dt, 1); } else longRun = 0;
      if (warm < WARMUP) { warm += dt; return null; }            // shaders compiling, models arriving
      winT += dt; winFrames++;
      if (winT < WINDOW) return null;
      var fps = winFrames / winT;
      winT = 0; winFrames = 0;
      var i = LEVELS.indexOf(q.level);
      if (fps < MIN_FPS && i < LEVELS.length - 1) {
        q.level = LEVELS[i + 1];
        warm = WARMUP - 1;            // a second to settle at the new level before judging again
        return q.level;
      }
      return null;
    };

    // 'high' | 'standard' | 'low' | 'auto'
    q.force = function (choice) {
      forced = LEVELS.indexOf(choice) >= 0 ? choice : null;
      q.level = forced || 'high';
      reset();
    };
    return q;
  }

  QQ.quality = { LEVELS: LEVELS, CHOICES: ['auto', 'high', 'standard'], create: create };
})(globalThis.QQ = globalThis.QQ || {});
