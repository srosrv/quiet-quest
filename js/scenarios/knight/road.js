// The Knight's Quest, pure rules: where the knight is on the road, the naughty enemies who
// block it, winning them over, the Princess's clues, and the timing of castle arrivals.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};

  // ---------- the road ----------
  // Two stretches of each leg where an enemy blocks the road. While progress is inside one,
  // the knight stands still and the enemy's mischief meter drains instead.
  K.ZONES = [{ start: 0.30, end: 0.38 }, { start: 0.62, end: 0.70 }];
  var HELD = K.ZONES.reduce(function (n, z) { return n + z.end - z.start; }, 0);

  function clamp01(x) { return Math.max(0, Math.min(1, x)); }

  // How far along the road the knight is (0..1) for a leg's progress p: rises with p, but
  // holds still inside a zone.
  K.roadPosition = function (p) {
    p = clamp01(p);
    var held = 0;
    K.ZONES.forEach(function (z) { held += Math.max(0, Math.min(p, z.end) - z.start); });
    return (p - held) / (1 - HELD);
  };

  // ---------- the ride ----------
  // The road in metres. The knight gallops at GALLOP, so a leg's quiet time gives its length, and
  // the castle stands still on its ground: it comes closer exactly as fast as the road goes by.
  // Only far away (more than NEAR_ROAD metres to go, out where nothing shows the difference) is the
  // distance squeezed, so even the castle at the end of a half-hour ride is in sight from the start.
  K.GALLOP = 9;                      // metres a second
  K.BACK = 2.4;                      // backing away, spooked
  K.NEAR_ROAD = 220;
  K.APPROACH = 24;                   // the last stretch, ridden once the leg is done: from here the bridge comes down
  var GATE_AT = 13.2;                // where the knight reaches the gate, from the castle's middle
  var SQUEEZE = 160;

  // Metres of road left at progress p of a leg that takes legSeconds of quiet.
  K.roadLeft = function (p, legSeconds) { return (1 - K.roadPosition(p)) * (1 - HELD) * legSeconds * K.GALLOP; };
  // How far away the castle's middle is with that much road left.
  K.castleAhead = function (left) {
    var far = Math.max(0, left - K.NEAR_ROAD);
    return GATE_AT + K.APPROACH + Math.min(left, K.NEAR_ROAD) + SQUEEZE * Math.log(1 + far / SQUEEZE);
  };
  // Metres left of the last stretch at a (0..1) of the ride up to the gate: slowing smoothly to a stop.
  K.approachLeft = function (a) { a = clamp01(a); return K.APPROACH * (1 - a) * (1 - a); };

  // Where the knight is on the road, as drawn. It follows the true progress but moves like a
  // horse does: speeding up and slowing down, and only backing away at a walk.
  K.newRoad = function (left) { return { left: left, speed: 0 }; };
  // want: 'ride' | 'hold' | 'back'. Returns the metres moved (the ground moves by the same).
  // jump: go straight to the true place (the leg's length was changed).
  K.stepRoad = function (road, trueLeft, want, dt, jump) {
    if (jump) { road.left = trueLeft; }
    var v = 0;
    if (want === 'ride') {
      // Aim to run out of road just as the leg ends: a little faster when behind, slower when ahead.
      v = K.GALLOP * (trueLeft < 1 ? 1 : Math.max(0.3, Math.min(1.35, road.left / trueLeft)));
    } else if (want === 'back') v = -K.BACK;
    road.speed += (v - road.speed) * Math.min(1, dt * 2.5);
    if (want !== 'back' && road.speed < 0 && v === 0 && road.speed > -0.02) road.speed = 0;
    var was = road.left;
    road.left = Math.max(0, was - road.speed * dt);
    return was - road.left;
  };

  // ---------- out of the castle ----------
  // In by the front gate, out by the back one, on toward the next castle. A path through the
  // courtyard from where the knight parks, round the fountain and past the keep.
  K.BACK_GATE_X = -12.8;
  var EXIT_CURVE = [[0, 9.5], [-1.5, 3.5], [K.BACK_GATE_X, 0], [K.BACK_GATE_X, -16]], EXIT_END = -27;
  var exit = null;
  // → function (k 0..1 of the way) → { x, z, heading (radians; 0 faces the back wall), length }
  K.exitPath = function () {
    if (exit) return exit;
    var pts = [], total = 0, c = EXIT_CURVE;
    function add(x, z) {
      var last = pts[pts.length - 1];
      if (last) total += Math.hypot(x - last.x, z - last.z);
      pts.push({ x: x, z: z, at: total });
    }
    for (var i = 0; i <= 160; i++) {
      var t = i / 160, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
      add(a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0], a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]);
    }
    for (var z = EXIT_CURVE[3][1] - 0.5; z >= EXIT_END; z -= 0.5) add(K.BACK_GATE_X, z);
    exit = function (k) {
      var at = clamp01(k) * total, j = 1;
      while (j < pts.length - 1 && pts[j].at < at) j++;
      var p = pts[j - 1], q = pts[j], f = (at - p.at) / Math.max(1e-6, q.at - p.at);
      var n0 = pts[Math.max(0, j - 4)], n1 = pts[Math.min(pts.length - 1, j + 4)];
      return { x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, heading: Math.atan2(n0.x - n1.x, n0.z - n1.z) };
    };
    exit.metres = total;
    return exit;
  };
  // How far along it (0..1) the knight is at second t: a moment to gather speed, then a canter.
  K.exitAt = function (t, total) {
    var from = 0.35, gather = 1.5, v = 1 / (total - from - gather / 2);
    t -= from;
    if (t <= 0) return 0;
    return Math.min(1, t < gather ? v * t * t / (2 * gather) : v * (t - gather / 2));
  };

  // Drifting back never goes below this: the start of the enemy the knight is facing, or the
  // end of the last enemy already won over.
  K.floorFor = function (p) {
    var f = 0;
    K.ZONES.forEach(function (z) {
      if (p >= z.end) f = Math.max(f, z.end);
      else if (p >= z.start) f = Math.max(f, z.start);
    });
    return f;
  };

  // The enemy the knight is facing at progress p: { slot, meter } (meter 1 = full of
  // mischief, 0 = won over), or null.
  K.encounterAt = function (p) {
    for (var i = 0; i < K.ZONES.length; i++) {
      var z = K.ZONES[i];
      if (p >= z.start && p < z.end) return { slot: i, meter: 1 - (p - z.start) / (z.end - z.start) };
    }
    return null;
  };

  // ---------- naughty enemies ----------
  // now/then: what they're up to, as it's happening and afterwards. reaction: how they're won over.
  K.FOE_KINDS = [
    { id: 'goblin', noun: 'goblin', icon: '🎨', now: 'is painting spots on the sheep', then: 'was painting spots on the sheep',
      reaction: 'giggle', win: ' got the giggles and ran home!',
      names: [['Nib', 'Snig', 'Pob', 'Wig', 'Fliz', 'Grub', 'Tik', 'Mog'], ['wick', 'gle', 'ble', 'kin', 'sy', 'nock', 'bit']] },
    { id: 'troll', noun: 'troll', icon: '🪵', now: 'has pinched the bridge planks', then: 'had pinched the bridge planks',
      reaction: 'sleep', win: ' nodded off, snoring like a tuba!',
      names: [['Grumble', 'Lumber', 'Bog', 'Moss', 'Rumble', 'Stump', 'Pebble'], ['knees', 'toes', 'bottom', 'boots', 'belly', 'nose']] },
    { id: 'dragon', noun: 'baby dragon', icon: '🫧', now: 'is hiccupping bubbles all over the road', then: 'was hiccupping bubbles all over the road',
      reaction: 'sleep', win: ' curled up for a cosy nap!',
      names: [['Puff', 'Smudge', 'Ember', 'Pip', 'Sizzle', 'Toast', 'Cinder'], ['les', 'kin', 'sy', 'bert', 'ling', 'o']] },
    { id: 'ghost', noun: 'ghost', icon: '🧦', now: 'is hiding everyone’s socks', then: 'was hiding everyone’s socks',
      reaction: 'cheer', win: ' cheered up and waved goodbye!',
      names: [['Boo', 'Wisp', 'Moany', 'Shiver', 'Hush', 'Drifty', 'Peekaboo'], ['', 'bert', 'kins', 'belle', 'ford']] },
    { id: 'cloud', noun: 'raincloud', icon: '🌧️', now: 'is raining only on the knight', then: 'was raining only on the knight',
      reaction: 'cheer', win: ' turned into a rainbow!',
      names: [['Drizzle', 'Puddle', 'Splish', 'Misty', 'Plop', 'Soggy', 'Dribble'], ['', 'kins', 'bottom', 'boots', 'pants']] },
    { id: 'imp', noun: 'imp', icon: '🍎', now: 'is juggling stolen apples', then: 'was juggling stolen apples',
      reaction: 'giggle', win: ' got the giggles and skipped away!',
      names: [['Zip', 'Fidget', 'Scamp', 'Jinx', 'Pip', 'Twig', 'Nim'], ['let', 'kin', 'sy', 'po', 'ster', 'pop']] },
    { id: 'ogre', noun: 'ogre', icon: '🥧', now: 'is sitting on a pile of pies', then: 'was sitting on a pile of pies',
      reaction: 'sleep', win: ' fell fast asleep on the pies!',
      names: [['Big ', 'Old ', 'Lumpy ', 'Chunky ', 'Mighty ', 'Sleepy '], ['Bert', 'Gordo', 'Mabel', 'Hortense', 'Ned', 'Dumpling']] },
    { id: 'fox', noun: 'fox', icon: '🦊', now: 'is spinning the signposts the wrong way', then: 'was spinning the signposts the wrong way',
      reaction: 'giggle', win: ' giggled and dashed off into the woods!',
      names: [['Sly', 'Rusty', 'Flick', 'Tango', 'Saffron', 'Whisk'], ['', 'tail', ' Brush', 'paws', 'whiskers']] }
  ];
  K.FOE_KINDS.forEach(function (k, i) {
    k.index = i;
    k.winText = function (name) { return name + k.win; };
  });

  // Which kind of enemy blocks each slot of a quest (leg × 2 + slot): every kind exactly twice,
  // never the same kind twice in a row.
  var lineups = {};
  K.lineup = function (seed) {
    if (lineups[seed]) return lineups[seed];
    var r = QQ.rng.create(QQ.rng.hash('lineup:' + seed)), list;
    function adjacent(l) { for (var i = 1; i < l.length; i++) if (l[i] === l[i - 1]) return true; return false; }
    for (var tries = 0; tries < 500; tries++) {
      list = [];
      K.FOE_KINDS.forEach(function (k) { list.push(k.id, k.id); });
      for (var i = list.length - 1; i > 0; i--) { var j = r.int(0, i), t = list[i]; list[i] = list[j]; list[j] = t; }
      if (!adjacent(list)) break;
    }
    if (adjacent(list)) {             // practically never: a fixed safe order
      list = [];
      K.FOE_KINDS.forEach(function (k) { list.push(k.id); });
      list = list.concat(list.slice(1), list.slice(0, 1));
    }
    return (lineups[seed] = list);
  };

  // An enemy's kind is kept in the low 3 bits of its seed and its colour variant in the next 3,
  // so a saved record (which keeps only id, quest, castle, seed and name) still knows both.
  K.foeKind = function (f) { return K.FOE_KINDS[(f.seed >>> 0) & 7]; };
  // Colour variants: a hue turn and a lightness change for the colourful parts (pastel tints
  // white-bodied enemies). Variants 4 apart differ the most: the two of a kind in a quest use them.
  K.FOE_TINTS = [
    { hue: 0, light: 0 }, { hue: 0.05, light: 0.05 }, { hue: -0.06, light: 0.02 }, { hue: 0.1, light: -0.03 },
    { hue: -0.1, light: 0.03 }, { hue: -0.04, light: -0.06 }, { hue: 0.07, light: -0.05 }, { hue: 0, light: 0.09 }
  ];
  K.foeTint = function (f) { var v = (f.seed >>> 3) & 7; return { variant: v, hue: K.FOE_TINTS[v].hue, light: K.FOE_TINTS[v].light }; };
  K.foeName = function (f) {
    if (f.name) return f.name;
    var k = K.foeKind(f), r = QQ.rng.create(QQ.rng.hash('name:' + (f.seed >>> 3)));
    return r.pick(k.names[0]) + r.pick(k.names[1]);
  };
  // The enemy in a slot of a leg: { kind, seed, name } (not yet won).
  K.foe = function (questSeed, leg, slot) {
    var kindId = K.lineup(questSeed)[leg * 2 + slot];
    var kind = K.FOE_KINDS.filter(function (k) { return k.id === kindId; })[0];
    var lineup = K.lineup(questSeed), at = leg * 2 + slot, again = lineup.slice(0, at).indexOf(kindId) >= 0 ? 1 : 0;
    var variant = (QQ.rng.hash(questSeed + ':tint:' + kindId) + again * 4) & 7;
    var seed = ((QQ.rng.hash(questSeed + ':foe:' + leg + ':' + slot) & ~63) | (variant << 3) | kind.index) >>> 0;
    var f = { seed: seed, name: null };
    return { kind: kind.id, seed: seed, name: K.foeName(f) };
  };

  function slotOf(f) { var m = /-(\d+)$/.exec(f.id); return m ? +m[1] : 0; }
  // Won-over enemies for one castle of one quest, in road order.
  K.foesFor = function (data, questNumber, leg) {
    return data.foes.filter(function (f) { return f.voyage === questNumber && f.stop === leg; })
      .sort(function (a, b) { return slotOf(a) - slotOf(b); });
  };
  // Records every enemy this leg's progress has got past. Safe to call every frame.
  K.recordWins = function (data, quest, leg) {
    var added = [];
    K.ZONES.forEach(function (z, slot) {
      if (!(quest.arrived || quest.complete || quest.progress >= z.end)) return;
      var id = 'q' + quest.number + '-c' + leg + '-' + slot;
      if (data.foes.some(function (f) { return f.id === id; })) return;
      var foe = K.foe(quest.seed, leg, slot);
      var rec = { id: id, voyage: quest.number, stop: leg, seed: foe.seed, name: null, namedBy: null };
      data.foes.push(rec);
      added.push(rec);
    });
    return added;
  };

  // A student names an enemy in the Rogues' Gallery (credited like naming a creature).
  K.renameFoe = function (data, foeId, name, studentId) {
    var n = QQ.crew.cleanName(name);
    var f = data.foes.filter(function (x) { return x.id === foeId; })[0];
    if (!f || !n) return false;
    f.name = n;
    f.namedBy = studentId || null;
    return true;
  };

  // ---------- the Princess's clues ----------
  K.CLUES = {
    jelly: { text: 'She filled the fountain with wobbly green jelly.' },
    cows: { text: 'She taught the cows to dance. They still haven’t stopped.' },
    socks: { text: 'She hung a sock on every flagpole.' },
    cake: { text: 'She baked a cake taller than the gate.' },
    bubbles: { text: 'She filled the courtyard with bubbles.' },
    smiley: { text: 'She painted a giant smiley face on the keep.' },
    kite: { text: 'She flew a kite so high it got stuck on a tower.' },
    ducks: { text: 'She filled the well with rubber ducks.' },
    hats: { text: 'She gave every guard a very tall, very silly hat.' },
    rabbit: { text: 'She trimmed the hedge into a giant rabbit.' }
  };
  // The clue left at each of the first seven castles of a quest (all different).
  K.clues = function (seed) {
    var ids = Object.keys(K.CLUES), r = QQ.rng.create(QQ.rng.hash('clues:' + seed));
    for (var i = ids.length - 1; i > 0; i--) { var j = r.int(0, i), t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
    return ids.slice(0, K.STOPS.length - 1);
  };

  // ---------- castle arrivals ----------
  K.TIMELINES = {
    entry: [['approach', 4.8], ['gate', 1.0]],                        // road: ride up, into the dark gateway
    intro: [['clearing', 1.2], ['ridein', 3.0], ['hello', 2.0]],      // courtyard: out of the gateway, then the card
    takeoff: [['rideout', 4.9], ['gate', 0.9]],                        // courtyard: past the keep and out by the back gate
    departure: [['clearing', 1.2], ['away', 4.2]]                     // road: out of the back gate, castle behind
  };
  K.timeline = function (name, reduced) { return QQ.timeline.build(K.TIMELINES, name, reduced); };
  K.phaseAt = function (tl, t) { return QQ.timeline.phaseAt(tl, t); };

  // ---------- how the horse covers the ground ----------
  function ease(k) { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }
  // Where a hoof is at time p (0..1) of its stride: [along, up, toe-down]. `duty` is how much of
  // the stride it's on the ground, where it moves straight back at an even pace.
  K.hoofAt = function (p, duty) {
    p = ((p % 1) + 1) % 1;
    if (p < duty) return [0.5 - p / duty, 0, 0];
    var q = (p - duty) / (1 - duty), e = q * q * (3 - 2 * q);
    // It leaves the ground still moving back, and comes down already moving back with it.
    var slope = (1 - duty) / duty, h1 = q * (1 - q) * (1 - q), h2 = -q * q * (1 - q);
    return [-0.5 + e - slope * h1 - slope * h2, Math.pow(Math.sin(Math.PI * q), 1.2), Math.sin(Math.PI * Math.min(1, q * 1.35)) * (1 - q * 0.5)];
  };
  // How it moves at `speed` metres a second: when each leg starts its stride, how long the stride
  // is, and how many strides a second that takes.
  K.gaitAt = function (speed) {
    var a = Math.abs(speed), trot = ease((a - 1.8) / 1.4), gallop = ease((a - 4.6) / 1.8), mix = function (w, t, g) { var x = w + (t - w) * trot; return x + (g - x) * gallop; };
    var amp = Math.min(1, a / 0.8), stride = mix(0.8, 0.95, 1.15) * amp, duty = mix(0.62, 0.45, 0.32);
    return { trot: trot, gallop: gallop, amp: amp, stride: stride, duty: duty, lift: mix(0.16, 0.26, 0.4) * amp,
      starts: [mix(0.25, 0.5, 0.5), mix(0.75, 1, 0.62), 0, mix(0.5, 0.5, 0.12)], turns: a < 0.02 ? 0 : a * duty / Math.max(stride, 0.25) };
  };
})(globalThis.QQ = globalThis.QQ || {});
