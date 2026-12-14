// Progress along the route. Progress is a fraction (0..1) of the current leg,
// so changing the leg length never jumps the ship around.
(function (QQ) {
  var MAX_DT = 0.25;

  function newVoyage(number, seed) {
    return { number: number, seed: seed, leg: 0, progress: 0, arrived: false, complete: false };
  }

  // floor (optional): drifting back never takes progress below it (e.g. the knight facing an enemy).
  function step(v, status, dt, legSeconds, floor) {
    if (v.arrived || v.complete) return { arrivedAt: null };
    var d = Math.min(Math.max(dt, 0), MAX_DT) / legSeconds;
    if (status === 'quiet') v.progress = Math.min(1, v.progress + d);
    else if (status === 'drifting') v.progress = Math.max(Math.min(floor || 0, v.progress), v.progress - d);
    if (v.progress >= 1) {
      v.arrived = true;
      return { arrivedAt: v.leg };
    }
    return { arrivedAt: null };
  }

  function continueVoyage(v, stopCount) {
    if (v.leg >= stopCount - 1) { v.complete = true; return; }
    v.leg += 1;
    v.progress = 0;
    v.arrived = false;
  }

  QQ.voyage = { MAX_DT: MAX_DT, newVoyage: newVoyage, step: step, continueVoyage: continueVoyage };
})(globalThis.QQ = globalThis.QQ || {});
