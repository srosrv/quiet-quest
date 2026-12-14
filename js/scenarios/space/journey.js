// The trip between planets, as plain logic (no 3D here, so it can be tested):
// how big the planet looks, which sights appear along a leg, and the timing of
// landing and take-off.
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  var FAR = 900, NEAR = 140;
  // Distance to the next planet at leg progress f. On-screen size is 1/distance,
  // so making 1/distance rise linearly makes the planet grow evenly all the way.
  S.planetDistance = function (f) {
    f = Math.max(0, Math.min(1, f));
    return 1 / (1 / FAR + (1 / NEAR - 1 / FAR) * f);
  };

  // Calm, silent things to see on the way. The line invites whispering, not shouting.
  S.SIGHTS = {
    comet: { icon: '☄️', text: 'A comet is passing: whisper if you spot its tail!' },
    whales: { icon: '🐋', text: 'Space whales ahead: whisper if you spot them!' },
    jellies: { icon: '💫', text: 'Glowing space jellyfish drifting by…' },
    meteors: { icon: '🌠', text: 'A meteor shower! Make a silent wish…' },
    giant: { icon: '🪐', text: 'A giant ringed planet, right beside us!' },
    rainbow: { icon: '🌈', text: 'Flying through a rainbow cloud…' },
    robot: { icon: '🛰️', text: 'A friendly robot satellite is waving at us!' },
    twinsuns: { icon: '🌅', text: 'Twin suns are rising…' },
    aurora: { icon: '✨', text: 'A space aurora is shimmering ahead…' },
    crystals: { icon: '💎', text: 'Sparkling crystal rocks all around!' }
  };
  var SIGHT_IDS = Object.keys(S.SIGHTS);
  var MARKS = [0.25, 0.5, 0.75];

  // Three different sights per leg, never one from the leg before.
  S.sightsForLeg = function (voyageSeed, leg) {
    var r = QQ.rng.create(QQ.rng.hash(voyageSeed + ':sights'));
    var prev = [], cur = [];
    for (var l = 0; l <= leg; l++) {
      var pool = SIGHT_IDS.filter(function (id) { return prev.indexOf(id) < 0; });
      cur = [];
      for (var k = 0; k < 3; k++) cur.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
      var marks = MARKS.map(function (m) { return m + r.range(-0.03, 0.03); });
      prev = cur;
    }
    return cur.map(function (id, i) { return { id: id, at: marks[i] }; });
  };

  // Says when the ship has just flown past a sight's mark, once per leg. Ignores
  // the first reading (page load), drifting back, and big jumps.
  S.createSightTracker = function () {
    var sights = [], played = {}, last = null;
    return {
      setLeg: function (list) { sights = list || []; played = {}; last = null; },
      update: function (f) {
        var prevF = last;
        last = f;
        if (prevF === null || f <= prevF || f - prevF > 0.1) return null;
        for (var i = 0; i < sights.length; i++) {
          var s = sights[i];
          if (!played[s.id] && prevF < s.at && f >= s.at) { played[s.id] = true; return s.id; }
        }
        return null;
      }
    };
  };

  // Landing and take-off, phase by phase (seconds). Reduced motion halves it.
  var TIMELINES = {
    entry: [['dive', 2.4], ['atmosphere', 1.0], ['clouds', 0.7]],               // space: ends fully in cloud
    landing: [['clearing', 1.2], ['descent', 3.8], ['touchdown', 1.4], ['hello', 2.0]], // surface: then the card
    takeoff: [['liftoff', 2.4], ['climb', 1.4]],                                 // surface: ends fully in cloud
    departure: [['clearing', 1.2], ['away', 3.6]]                                // space: the planet sinks away
  };
  S.timeline = function (name, reduced) {
    var k = reduced ? 0.5 : 1, at = 0;
    var phases = TIMELINES[name].map(function (p) {
      var ph = { name: p[0], start: at, end: at + p[1] * k };
      at = ph.end;
      return ph;
    });
    return { name: name, phases: phases, total: at };
  };
  S.phaseAt = function (tl, t) {
    var ps = tl.phases;
    if (t >= tl.total) return { name: ps[ps.length - 1].name, p: 1, t: tl.total, done: true };
    t = Math.max(0, t);
    for (var i = 0; i < ps.length; i++) {
      if (t < ps[i].end) return { name: ps[i].name, p: (t - ps[i].start) / (ps[i].end - ps[i].start), t: t, done: false };
    }
    return { name: ps[ps.length - 1].name, p: 1, t: t, done: true };
  };

  // ---------- keeping things out of the way ----------
  S.PAD = 13;   // the ship parks this far from the middle of a planet's meadow

  // How far from the middle the circling camera is: it steps in toward the middle as it
  // passes the parked ship (d = its angle from the ship), so it never flies through it.
  S.orbitRadius = function (d) {
    d = Math.atan2(Math.sin(d), Math.cos(d));
    return 15 - 7 * Math.exp(-(d / 0.4) * (d / 0.4));
  };

  // The take-off camera's swing from where it was ({ang, r}) to beside the pad (target angle),
  // for k from 0 to 1. It dips in past the ship the same way the circling camera does.
  S.takeoffCam = function (from, target, k, shipAngle) {
    var d = Math.atan2(Math.sin(target - from.ang), Math.cos(target - from.ang));
    var ang = from.ang + d * k;
    var r = (from.r + (15 - from.r) * k) * S.orbitRadius(ang - shipAngle) / 15;
    return { ang: ang, r: r };
  };

  // Where the crystal rocks sight puts its rocks across the view ({x, y, s} each; they then
  // stream past along z). Rocks keep `clear` units (plus their own size) away from every
  // point in `avoid`: the camera and the ship.
  S.crystalLayout = function (r, n, avoid) {
    function fits(k) {
      return avoid.every(function (a) { return Math.hypot(k.x - a.x, k.y - a.y) >= k.s * 2.6 + a.clear; });
    }
    var out = [];
    for (var i = 0; i < n; i++) {
      var k = { s: r.range(1, 3.2) };
      for (var tries = 0; tries < 40; tries++) {
        var ang = r.range(0, Math.PI * 2), rad = r.range(10, 36);
        k.x = Math.cos(ang) * rad - 6; k.y = Math.sin(ang) * rad * 0.6 + 1;
        if (fits(k)) break;
      }
      for (var push = 0; push < 6 && !fits(k); push++) {     // rare: nudge it outward until clear
        avoid.forEach(function (a) {
          var dx = k.x - a.x, dy = k.y - a.y, d = Math.hypot(dx, dy) || 1, need = k.s * 2.6 + a.clear;
          if (d < need) { k.x = a.x + (d > 1e-6 ? dx / d : -1) * need * 1.01; k.y = a.y + (d > 1e-6 ? dy / d : 0) * need * 1.01; }
        });
      }
      out.push(k);
    }
    return out;
  };

  // Reduced motion: in space the dive and the climb away cover only this share of the
  // distance, so even on the halved timelines they move more slowly than usual.
  S.spaceReach = function (reduced) { return reduced ? 0.35 : 1; };
})(globalThis.QQ = globalThis.QQ || {});
