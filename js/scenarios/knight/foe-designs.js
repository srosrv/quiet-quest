// How each naughty enemy is sculpted (see sculpt.js for the clay, puppet.js for the joints and
// faces). What they get up to is in foes3d.js. Everyone stands at rest facing +z.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var D = K.foeDesigns = {};

  function both(f) { [-1, 1].forEach(function (sx) { f(sx, sx < 0 ? 'L' : 'R'); }); }
  // Arm and leg lumps along a biped's bones. r: thickness at shoulder, elbow, wrist / hip, knee, ankle.
  function armLumps(d, sx, t, o, r, c) {
    return [{ limb: [o.shoulder[0] * sx, o.shoulder[1], o.shoulder[2]], to: [o.elbow[0] * sx, o.elbow[1], o.elbow[2]], r: [r[0], r[1]], c: c, b: 'arm' + t },
      { limb: [o.elbow[0] * sx, o.elbow[1], o.elbow[2]], to: [o.wrist[0] * sx, o.wrist[1], o.wrist[2]], r: [r[1], r[2]], c: c, b: 'fore' + t }];
  }
  function legLumps(sx, t, o, r, c) {
    return [{ limb: [o.hipX * sx, o.hip, 0], to: [o.knee[0] * sx, o.knee[1], o.knee[2]], r: [r[0], r[1]], c: c, b: 'leg' + t },
      { limb: [o.knee[0] * sx, o.knee[1], o.knee[2]], to: [o.ankle[0] * sx, o.ankle[1], o.ankle[2]], r: [r[1], r[2]], c: c, b: 'shin' + t }];
  }

  // ---------- goblin: painting spots on a sheep ----------
  D.goblin = K.design(function () {
    var d = K.biped({ hip: 0.5, waist: 0.66, chest: 0.86, neck: 1.1, head: 1.18, headZ: 0.02, hipX: 0.15,
      shoulder: [0.23, 1.0, 0], elbow: [0.44, 0.82, -0.02], wrist: [0.62, 0.64, 0.02], knee: [0.17, 0.3, 0.05], ankle: [0.18, 0.11, 0], handS: 0.21 });
    d.id = 'goblin';
    var head = [
      { ball: [0, 1.44, 0.02], r: [0.4, 0.34, 0.36], c: 'skin', b: 'head' },
      { ball: [0, 1.28, 0.12], r: [0.33, 0.19, 0.26], c: 'skin', b: 'head', k: 0.14 },                    // a wide jaw
      { ball: [0.24, 1.32, 0.2], r: 0.12, c: 'skin', b: 'head', k: 0.1 }, { ball: [-0.24, 1.32, 0.2], r: 0.12, c: 'skin', b: 'head', k: 0.1 },
      { limb: [0, 1.42, 0.34], to: [0, 1.33, 0.56], r: [0.06, 0.1], c: 'nose', b: 'head', k: 0.06 },
      { limb: [0, 1.06, 0], to: [0, 1.2, 0.02], r: 0.12, c: 'skin', b: 'neck' },
      { ball: [0.26, 1.31, 0.32], r: 0.07, c: 'blush', paint: true, edge: 0.05 }, { ball: [-0.26, 1.31, 0.32], r: 0.07, c: 'blush', paint: true, edge: 0.05 }];
    [-1, 1].forEach(function (sx) {
      var t = sx < 0 ? 'L' : 'R';
      d.bones.push(['ear' + t, 'head', [0.34 * sx, 1.46, -0.02]], ['tip' + t, 'ear' + t, [0.62 * sx, 1.56, -0.06]]);
      head.push({ ball: [0.5 * sx, 1.5, -0.03], r: [0.23, 0.12, 0.05], turn: [0, 0, 0.3 * sx], c: 'skin', b: 'ear' + t, k: 0.07 },
        { limb: [0.6 * sx, 1.55, -0.05], to: [0.88 * sx, 1.66, -0.12], r: [0.075, 0.018], c: 'skin', b: 'tip' + t, k: 0.07 },
        { ball: [0.53 * sx, 1.5, 0.03], r: [0.17, 0.065, 0.045], turn: [0, 0, 0.3 * sx], c: 'inner', paint: true, edge: 0.025 });
      d.springs.push({ b: 'ear' + t, tip: [0.62 * sx, 1.56, -0.06], stiff: 220, damp: 11, sag: 2 }, { b: 'tip' + t, tip: [0.9 * sx, 1.66, -0.12], stiff: 130, damp: 8, sag: 3 });
    });
    var limbs = [], smock = [
      { ball: [0, 0.78, 0.02], r: [0.3, 0.26, 0.26], c: 'smock', b: 'spine' }, { ball: [0, 0.98, 0], r: [0.23, 0.17, 0.17], c: 'smock', b: 'chest' },
      { ball: [0, 0.56, 0.01], r: [0.36, 0.2, 0.31], c: 'smock', b: 'hips', k: 0.14 },
      { slab: [0, 0.33, 0], s: [1.2, 0.2, 1.2], r: 0.02, cut: true, k: 0.02 },
      { ball: [0.12, 0.86, 0.24], r: 0.055, c: 'pink', paint: true, edge: 0.01 }, { ball: [-0.16, 0.72, 0.25], r: 0.07, c: 'blue', paint: true, edge: 0.01 },
      { ball: [0.06, 0.6, 0.3], r: 0.06, c: 'yellow', paint: true, edge: 0.01 }, { ball: [-0.05, 0.93, 0.2], r: 0.035, c: 'yellow', paint: true, edge: 0.01 }, { ball: [0.24, 0.62, 0.2], r: 0.045, c: 'blue', paint: true, edge: 0.01 }];
    [-1, 1].forEach(function (sx) {
      var t = sx < 0 ? 'L' : 'R';
      limbs.push({ limb: [0.2 * sx, 1.0, 0], to: [0.44 * sx, 0.82, -0.02], r: [0.085, 0.07], c: 'skin', b: 'arm' + t },
        { limb: [0.44 * sx, 0.82, -0.02], to: [0.62 * sx, 0.64, 0.02], r: [0.07, 0.055], c: 'skin', b: 'fore' + t });
      limbs = limbs.concat(d.hands[t].lumps);
      limbs.push({ limb: [0.15 * sx, 0.5, 0], to: [0.17 * sx, 0.3, 0.05], r: [0.1, 0.075], c: 'skin', b: 'leg' + t }, { limb: [0.17 * sx, 0.3, 0.05], to: [0.18 * sx, 0.11, 0], r: [0.075, 0.06], c: 'skin', b: 'shin' + t },
        { limb: [0.18 * sx, 0.075, -0.03], to: [0.2 * sx, 0.07, 0.15], r: [0.075, 0.085], c: 'skin', b: 'foot' + t, k: 0.05 });
      [-0.07, 0, 0.07].forEach(function (x) { limbs.push({ ball: [0.2 * sx + x, 0.06, 0.235], r: 0.05, c: 'skin', b: 'foot' + t, k: 0.03 }); });
      smock.push({ limb: [0.19 * sx, 1.02, 0], to: [0.36 * sx, 0.89, -0.01], r: [0.11, 0.12], c: 'smock', b: 'arm' + t, k: 0.06 });
    });
    // A floppy beret.
    d.bones.push(['beret', 'head', [0, 1.68, -0.02]]);
    d.layers.push({ h: 0.036, rough: 0.55, fuzz: 0.1, lumps: head }, { h: 0.026, k: 0.05, rough: 0.55, fuzz: 0.1, lumps: limbs }, { h: 0.032, k: 0.09, rough: 0.9, fuzz: 0.35, lumps: smock },
      { h: 0.036, k: 0.06, rough: 0.95, fuzz: 0.6, lumps: [
        { ball: [0.07, 1.78, -0.04], r: [0.33, 0.09, 0.3], turn: [0, 0, -0.16], c: 'beret', b: 'beret' },
        { ball: [0, 1.71, -0.02], r: [0.24, 0.05, 0.22], c: 'beret', b: 'head' }, { limb: [0.06, 1.85, -0.04], to: [0.08, 1.92, -0.05], r: 0.032, c: 'beret', b: 'beret', k: 0.02 }] });
    K.addEyes(d, { at: [0.155, 1.5, 0.28], r: 0.115, turn: 0.16, shape: [1, 1.1, 0.9] });
    K.addBrows(d, { at: [0.16, 1.66], len: 0.2, r: 0.026, over: head });
    d.mouth = { at: [0, 1.225], w: 0.17, h: 0.17, line: 0.02, teeth: 0.045, curve: 0.42, over: head };
    // Snaggle tooth, the brush, and the paint pot on its own swinging bone.
    var R = d.hands.R.palm;
    d.bones.push(['pot', 'root', [0, 0, 0]]);
    function brush(p) { return K.bit(p, 'handR', { rough: p.rough || 0.6 }); }
    d.bits.push(
      brush({ g: 'cyl6', c: 'wood', p: [R[0], R[1], R[2] + 0.06], s: [0.035, 0.46, 0.035], r: [Math.PI / 2, 0, 0] }),
      brush({ g: 'cyl6', c: 'tin', p: [R[0], R[1], R[2] + 0.31], s: [0.055, 0.08, 0.055], r: [Math.PI / 2, 0, 0] }),
      brush({ g: 'smooth', c: 'pink', p: [R[0], R[1], R[2] + 0.4], s: [0.085, 0.085, 0.19] }),
      K.bit({ g: new THREE.CylinderGeometry(0.15, 0.12, 0.24, 24, 1, true), c: 'tin', p: [0, -0.3, 0] }, 'pot', { rough: 0.35, metal: 0.5 }),
      K.bit({ g: new THREE.CylinderGeometry(0.12, 0.12, 0.01, 24), c: 'tin', p: [0, -0.41, 0] }, 'pot', { rough: 0.35, metal: 0.5 }),
      K.bit({ g: 'torus', c: 'tin', p: [0, -0.18, 0], s: [0.3, 0.3, 0.12], r: [Math.PI / 2, 0, 0] }, 'pot', { rough: 0.35, metal: 0.5 }),
      K.bit({ g: new THREE.CylinderGeometry(0.142, 0.142, 0.01, 24), c: 'pink', p: [0, -0.215, 0] }, 'pot', { rough: 0.15 }),
      K.bit({ g: 'smooth', c: 'pink', p: [0.13, -0.25, 0.06], s: [0.06, 0.14, 0.05] }, 'pot', { rough: 0.15 }),
      K.bit({ g: new THREE.TorusGeometry(0.15, 0.008, 6, 20, Math.PI), c: 'tin', p: [0, -0.18, 0] , s: [1, 1.2, 1] }, 'pot', { rough: 0.35, metal: 0.6 }));
    d.palette = { skin: '#86cf58', nose: '#72b848', inner: '#c98f8a', blush: '#b9c25a', smock: '#e9dcc0', pink: '#ff5f9e', blue: '#4aa8f0', yellow: '#ffcf3d', beret: '#8a3f5e', brow: '#3c5a26',
      wood: '#a8743c', tin: '#c3cbd2', iris: '#c98a1e', irisEdge: '#7a4e10', lip: '#3f5a2a' };
    return d;
  });

  // ---------- troll: hoisting the bridge planks ----------
  D.troll = K.design(function () {
    var o = { hip: 0.68, waist: 0.95, chest: 1.4, neck: 1.78, neckZ: 0.24, head: 1.9, headZ: 0.34, hipX: 0.33,
      shoulder: [0.6, 1.72, 0.04], elbow: [1.0, 1.26, -0.03], wrist: [1.2, 0.74, 0.1], knee: [0.38, 0.4, 0.08], ankle: [0.4, 0.15, 0], handS: 0.42 };
    var d = K.biped(o);
    d.id = 'troll';
    var head = [
      { ball: [0, 2.08, 0.4], r: [0.38, 0.32, 0.34], c: 'skin', b: 'head' }, { ball: [0, 1.9, 0.5], r: [0.35, 0.19, 0.27], c: 'skin', b: 'head', k: 0.14 },
      { limb: [-0.17, 2.22, 0.66], to: [0.17, 2.22, 0.66], r: 0.075, c: 'skin', b: 'head', k: 0.08 },                        // heavy brow
      { limb: [0, 2.1, 0.72], to: [0, 1.98, 0.88], r: [0.09, 0.15], c: 'nose', b: 'head', k: 0.08 },
      { ball: [0.2, 1.97, 0.62], r: 0.11, c: 'skin', b: 'head', k: 0.08 }, { ball: [-0.2, 1.97, 0.62], r: 0.11, c: 'skin', b: 'head', k: 0.08 },
      { limb: [0, 1.75, 0.2], to: [0, 1.95, 0.36], r: 0.28, c: 'skin', b: 'neck' }];
    both(function (sx, t) {
      d.bones.push(['ear' + t, 'head', [0.36 * sx, 2.1, 0.34]]);
      head.push({ limb: [0.36 * sx, 2.1, 0.34], to: [0.5 * sx, 2.16, 0.28], r: [0.07, 0.09], c: 'skin', b: 'ear' + t, k: 0.06 }, { ball: [0.5 * sx, 2.15, 0.35], r: 0.055, c: 'inner', paint: true, edge: 0.03 });
      d.springs.push({ b: 'ear' + t, tip: [0.56 * sx, 2.18, 0.27], stiff: 260, damp: 12, sag: 1 });
    });
    var body = [
      { ball: [0, 1.24, 0.02], r: [0.68, 0.6, 0.54], c: 'skin', b: 'spine' }, { ball: [0, 1.62, -0.06], r: [0.62, 0.42, 0.46], c: 'skin', b: 'chest', k: 0.2 },
      { ball: [0, 0.82, 0], r: [0.56, 0.34, 0.46], c: 'skin', b: 'hips', k: 0.2 }, { ball: [0, 1.16, 0.46], r: [0.42, 0.42, 0.24], c: 'belly', paint: true, edge: 0.07 },
      { ball: [0, 1.02, 0.57], r: 0.028, c: 'nose', paint: true, edge: 0.015 }];
    both(function (sx, t) {
      body = body.concat(armLumps(d, sx, t, o, [0.22, 0.17, 0.15], 'skin'), legLumps(sx, t, o, [0.27, 0.22, 0.2], 'skin'));
      body.push({ limb: [0.4 * sx, 0.12, -0.04], to: [0.44 * sx, 0.12, 0.22], r: [0.15, 0.16], c: 'skin', b: 'foot' + t, k: 0.1 });
      [-0.13, 0, 0.13].forEach(function (x) {
        body.push({ ball: [0.44 * sx + x, 0.09, 0.38], r: 0.085, c: 'skin', b: 'foot' + t, k: 0.04 });
        body.push({ ball: [0.44 * sx + x, 0.12, 0.46], r: [0.045, 0.04, 0.05], c: 'nail', paint: true, edge: 0.012 });
      });
    });
    var hands = d.hands.L.lumps.concat(d.hands.R.lumps);
    // Patched shorts held up with rope.
    var shorts = [{ ball: [0, 0.8, 0.0], r: [0.62, 0.38, 0.52], c: 'shorts', b: 'hips' }, { slab: [0, 1.3, 0], s: [2, 0.6, 2], r: 0.02, cut: true, k: 0.02 }];
    both(function (sx, t) { shorts.push({ limb: [0.33 * sx, 0.62, 0.01], to: [0.39 * sx, 0.42, 0.06], r: [0.3, 0.28], c: 'shorts', b: 'leg' + t, k: 0.1, bend: 0.09 }); });
    shorts.push({ slab: [0, 0.18, 0], s: [2, 0.3, 2], r: 0.02, cut: true, k: 0.02 }, { slab: [0.3, 0.72, 0.5], s: [0.2, 0.2, 0.3], r: 0.02, turn: [0, 0, 0.2], c: 'patch', paint: true, edge: 0.012 });
    // Moss has grown on the top of him.
    var moss = [];
    [[0, 2.36, 0.3, 0.17, 'head'], [0.15, 2.31, 0.24, 0.14, 'head'], [-0.16, 2.31, 0.28, 0.14, 'head'], [0.02, 2.3, 0.12, 0.16, 'head'], [-0.06, 2.44, 0.26, 0.1, 'head'],
      [0.36, 1.95, -0.14, 0.19, 'chest'], [0.52, 1.86, -0.04, 0.15, 'chest'], [0.16, 2.0, -0.24, 0.18, 'chest'], [-0.1, 1.98, -0.28, 0.2, 'chest'], [-0.4, 1.92, -0.12, 0.18, 'chest'], [-0.28, 1.78, -0.36, 0.18, 'chest'],
      [0.28, 1.72, -0.38, 0.18, 'chest'], [0.0, 1.72, -0.46, 0.17, 'chest']].forEach(function (m, i) {
      moss.push({ ball: [m[0], m[1], m[2]], r: [m[3], m[3] * 0.72, m[3]], c: i % 3 ? 'moss' : 'mossLight', b: m[4], k: 0.035 });
    });
    [[0, 0, 0, 2.5, 0.02], [0.06, 0.1, 0.03, 2.36, -0.025], [-0.07, 0.2, -0.02, 2.44, 0.035]].forEach(function (p, i) {
      d.bits.push(K.bit({ g: K.board(p[3], 0.085, 0.36, 0.014), c: ['plankA', 'plankB', 'plankC'][i], p: [p[0], p[1], p[2]], r: [0, p[4], 0] }, 'planks', { rough: 0.85 }));
    });
    d.bones.push(['planks', 'root', [0, 0, 0]]);
    d.layers.push({ h: 0.048, rough: 0.8, lumps: head }, { h: 0.06, k: 0.12, rough: 0.82, lumps: body }, { h: 0.042, k: 0.05, rough: 0.8, lumps: hands },
      { h: 0.06, k: 0.06, rough: 0.95, fuzz: 0.3, lumps: shorts }, { h: 0.055, rough: 1, fuzz: 1, lumps: moss });
    d.bits.push(K.bit({ g: 'torus', c: 'rope', p: [0, 0.98, 0.01], s: [1.2, 1.04, 0.34], r: [Math.PI / 2, 0, 0] }, 'hips', { rough: 0.95 }));
    [-0.85, 0.85].forEach(function (x) {
      d.bits.push(K.bit({ g: new THREE.TorusGeometry(0.2, 0.025, 8, 20), c: 'rope', p: [x, 0.1, 0], s: [1, 0.95, 1], r: [0, Math.PI / 2, 0] }, 'planks', { rough: 0.95 }));
      [-0.1, 0.1].forEach(function (z) { d.bits.push(K.bit({ g: 'cyl6', c: 'nail2', p: [x * 1.25, 0.245, z], s: [0.04, 0.02, 0.04] }, 'planks', { rough: 0.5, metal: 0.6 })); });
    });
    // Two blunt tusks, and a flower that doesn't know where it is.
    both(function (sx) { d.bits.push(K.bit({ g: 'cone', c: 'teeth', p: [0.15 * sx, 1.915, 0.765], s: [0.075, 0.13, 0.065], r: [0.15, 0, -0.12 * sx] }, 'head', { rough: 0.35 })); });
    d.bits.push(K.bit({ g: 'cyl6', c: 'moss', p: [0.13, 2.5, 0.28], s: [0.02, 0.2, 0.02], r: [0, 0, -0.2] }, 'head'), K.bit({ g: 'round', c: 'middle', p: [0.15, 2.6, 0.3], s: [0.075, 0.06, 0.075] }, 'head'));
    for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; d.bits.push(K.bit({ g: 'round', c: 'petal', p: [0.15 + Math.sin(a) * 0.065, 2.6, 0.3 + Math.cos(a) * 0.065], s: [0.07, 0.025, 0.07] }, 'head')); }
    K.addEyes(d, { at: [0.15, 2.13, 0.66], r: 0.082, turn: 0.12 });
    K.addBrows(d, { at: [0.15, 2.265], len: 0.2, r: 0.032, over: head, c: 'mossLight' });
    d.mouth = { at: [0, 1.845], w: 0.21, h: 0.17, line: 0.022, curve: 0.3, over: head };
    d.palette = { skin: '#8ea9c4', belly: '#b9cbdc', nose: '#7892ae', inner: '#c79aa6', nail: '#e8e2cf', shorts: '#8a6238', patch: '#b5533c', moss: '#5f9a48', mossLight: '#86bd5a', rope: '#d9bd86',
      plankA: '#b98b55', plankB: '#a5763f', plankC: '#c79a63', nail2: '#8a8f96', petal: '#fff4fb', middle: '#ffc93d', iris: '#5a7a3a', irisEdge: '#33481f', lip: '#3d4c5e' };
    return d;
  });

  // ---------- baby dragon: hiccupping bubbles ----------
  // One leathery wing: membrane stretched between the fingers, as corners that follow two bones.
  function wingBits(sx, t) {
    var S = [0.18, 1.1, -0.22], W = [0.62, 1.46, -0.34], tips = [[1.2, 1.3, -0.42], [1.04, 0.9, -0.4], [0.66, 0.74, -0.34], [0.24, 0.84, -0.26]];
    var P = [], I = [], N = [], bones = [], rows = 7, cols = 10;
    function corner(p) { P.push(p[0] * sx, p[1], p[2]); }
    function patch(A, B, pull) {
      for (var side = 0; side < 2; side++) {
        var base = P.length / 3;
        for (var r = 0; r <= rows; r++) for (var c = 0; c <= cols; c++) {
          var k = c / cols, q = r / rows, dip = Math.sin(k * Math.PI), e = [0, 1, 2].map(function (a) { return A[a] + (B[a] - A[a]) * k; });
          var out = q * (1 - pull * dip * q);                       // scalloped along the edge
          corner([W[0] + (e[0] - W[0]) * out, W[1] + (e[1] - W[1]) * out, W[2] + (e[2] - W[2]) * out + dip * q * 0.05 + (side ? -0.006 : 0.006)]);
        }
        for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
          var i = base + r * (cols + 1) + c, j = i + cols + 1;
          if ((side === 0) === (sx > 0)) I.push(i, i + 1, j, i + 1, j + 1, j); else I.push(i, j, i + 1, i + 1, j, j + 1);
        }
      }
    }
    patch(tips[0], tips[1], 0.26); patch(tips[1], tips[2], 0.26); patch(tips[2], tips[3], 0.2); patch(tips[3], S, 0);
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I); g.computeVertexNormals();
    N = Array.from(g.attributes.normal.array);
    for (var v = 0; v < P.length; v += 3) bones.push(Math.min(1, Math.max(0, (Math.abs(P[v]) - 0.5) / 0.35)));
    return { position: P, normal: N, index: I, c: 'web', b: 'wing' + t, b2: 'flap' + t, pull2: bones, rough: 0.6, fuzz: 0.3 };
  }
  D.dragon = K.design(function () {
    var o = { hip: 0.36, waist: 0.58, chest: 0.92, neck: 1.16, neckZ: 0.02, head: 1.3, headZ: 0.06, shoulder: [0.24, 1.0, 0.14], elbow: [0.4, 0.82, 0.22], wrist: [0.46, 0.68, 0.4], handS: 0.18 };
    var d = K.biped(o);
    d.id = 'dragon';
    var head = [
      { ball: [0, 1.62, 0.06], r: [0.42, 0.38, 0.39], c: 'skin', b: 'head' }, { ball: [0, 1.44, 0.4], r: [0.25, 0.16, 0.23], c: 'skin', b: 'head', k: 0.14 },
      { ball: [0.11, 1.53, 0.56], r: 0.06, c: 'skin', b: 'head', k: 0.05 }, { ball: [-0.11, 1.53, 0.56], r: 0.06, c: 'skin', b: 'head', k: 0.05 },
      { ball: [0.12, 1.545, 0.62], r: 0.024, c: 'dark', paint: true, edge: 0.012 }, { ball: [-0.12, 1.545, 0.62], r: 0.024, c: 'dark', paint: true, edge: 0.012 },
      { limb: [0, 1.1, 0], to: [0, 1.36, 0.04], r: [0.24, 0.22], c: 'skin', b: 'neck' },
    ], fine = [
      { limb: [0, 1.96, 0.06], to: [0, 2.12, -0.02], r: [0.08, 0.02], c: 'web', b: 'head', k: 0 }, { limb: [0, 1.9, -0.16], to: [0, 2.06, -0.27], r: [0.085, 0.02], c: 'web', b: 'head', k: 0 },
      { limb: [0, 1.72, -0.3], to: [0, 1.85, -0.45], r: [0.08, 0.02], c: 'web', b: 'head', k: 0 }];
    both(function (sx, t) {
      d.bones.push(['cheek' + t, 'head', [0.27 * sx, 1.46, 0.26]], ['ear' + t, 'head', [0.38 * sx, 1.68, -0.04]]);
      head.push({ ball: [0.27 * sx, 1.46, 0.26], r: 0.13, c: 'skin', b: 'cheek' + t, k: 0.08 }, { ball: [0.33 * sx, 1.45, 0.36], r: 0.07, c: 'blush', paint: true, edge: 0.05 },
        { ball: [0.52 * sx, 1.72, -0.08], r: [0.2, 0.09, 0.05], turn: [0, 0.3 * sx, 0.35 * sx], c: 'skin', b: 'ear' + t, k: 0.06 },
        { ball: [0.54 * sx, 1.72, -0.04], r: [0.13, 0.045, 0.035], turn: [0, 0.3 * sx, 0.35 * sx], c: 'web', paint: true, edge: 0.02 });
      fine.push({ limb: [0.19 * sx, 1.9, -0.05], to: [0.245 * sx, 2.06, -0.1], r: [0.078, 0.055], c: 'horn', b: 'head', k: 0.02 }, { limb: [0.245 * sx, 2.06, -0.1], to: [0.265 * sx, 2.2, -0.2], r: [0.055, 0.02], c: 'horn', b: 'head', k: 0.02 });
      d.springs.push({ b: 'ear' + t, tip: [0.7 * sx, 1.8, -0.12], stiff: 170, damp: 9, sag: 2 });
    });
    var tail = [[0, 0.42, -0.3], [0.2, 0.22, -0.66], [0.6, 0.15, -0.76], [0.95, 0.2, -0.5], [1.08, 0.36, -0.24]], tr = [0.22, 0.15, 0.105, 0.065, 0.03];
    var body = [
      { ball: [0, 0.6, 0.02], r: [0.4, 0.42, 0.36], c: 'skin', b: 'spine' }, { ball: [0, 0.98, 0], r: [0.28, 0.26, 0.25], c: 'skin', b: 'chest', k: 0.16 }, { ball: [0, 0.36, -0.04], r: [0.36, 0.28, 0.32], c: 'skin', b: 'hips', k: 0.14 },
      { ball: [0, 0.66, 0.36], r: [0.28, 0.46, 0.22], c: 'belly', paint: true, edge: 0.05 }];
    [0.42, 0.56, 0.7, 0.84, 0.98].forEach(function (y) { body.push({ slab: [0, y, 0.4], s: [0.46, 0.014, 0.4], r: 0.005, c: 'crease', paint: true, edge: 0.016 }); });
    tail.forEach(function (p, i) {
      if (!i) return;
      d.bones.push(['tail' + i, i === 1 ? 'hips' : 'tail' + (i - 1), tail[i - 1]]);
      body.push({ limb: tail[i - 1], to: p, r: [tr[i - 1], tr[i]], c: 'skin', b: 'tail' + i, k: 0.08 });
      d.springs.push({ b: 'tail' + i, tip: p, stiff: 200 - i * 30, damp: 10, sag: 0 });
    });
    fine.push({ limb: [1.06, 0.36, -0.26], to: [1.15, 0.56, -0.13], r: [0.1, 0.02], c: 'web', b: 'tail4', k: 0 });
    [[1.32, -0.2, 'chest'], [1.1, -0.28, 'chest'], [0.86, -0.36, 'spine'], [0.62, -0.38, 'spine']].forEach(function (p) { fine.push({ limb: [0, p[0], p[1]], to: [0, p[0] + 0.1, p[1] - 0.13], r: [0.08, 0.02], c: 'web', b: p[2], k: 0 }); });
    both(function (sx, t) {
      body = body.concat(armLumps(d, sx, t, o, [0.085, 0.07, 0.055], 'skin'), d.hands[t].lumps);
      d.bones.push(['haunch' + t, 'hips', [0.3 * sx, 0.36, 0]]);
      body.push({ ball: [0.33 * sx, 0.34, 0.08], r: [0.17, 0.25, 0.27], c: 'skin', b: 'haunch' + t, k: 0.07 }, { limb: [0.37 * sx, 0.11, 0.12], to: [0.4 * sx, 0.1, 0.38], r: [0.1, 0.11], c: 'skin', b: 'haunch' + t, k: 0.05 });
      [-0.08, 0, 0.08].forEach(function (x) { body.push({ ball: [0.4 * sx + x, 0.08, 0.48], r: 0.055, c: 'skin', b: 'haunch' + t, k: 0.025 }, { ball: [0.4 * sx + x, 0.08, 0.54], r: 0.03, c: 'horn', paint: true, edge: 0.01 }); });
      d.bones.push(['wing' + t, 'chest', [0.18 * sx, 1.1, -0.22]], ['flap' + t, 'wing' + t, [0.62 * sx, 1.46, -0.34]]);
      body.push({ limb: [0.16 * sx, 1.08, -0.2], to: [0.62 * sx, 1.46, -0.34], r: [0.06, 0.042], c: 'skin', b: 'wing' + t, k: 0.05 });
      [[[1.2, 1.3, -0.42], 'flap'], [[1.04, 0.9, -0.4], 'flap'], [[0.66, 0.74, -0.34], 'wing']].forEach(function (f) {
        d.bits.push(K.bit(K.kit.seg('skin', [0.62 * sx, 1.46, -0.34], [f[0][0] * sx, f[0][1], f[0][2]], 0.03), f[1] + t, { rough: 0.55 }));
      });
      d.bits.push(wingBits(sx, t));
    });
    d.layers.push({ h: 0.04, rough: 0.55, fuzz: 0.15, lumps: head }, { h: 0.036, k: 0.1, rough: 0.55, fuzz: 0.15, lumps: body }, { h: 0.022, rough: 0.45, lumps: fine });
    K.addEyes(d, { at: [0.185, 1.69, 0.335], r: 0.135, turn: 0.14, shape: [1, 1.12, 0.9], pupil: 0.46, iris: 0.82 });
    K.addBrows(d, { at: [0.19, 1.89], len: 0.16, r: 0.022, over: head, c: 'dark' });
    d.mouth = { at: [0, 1.39], w: 0.14, h: 0.15, line: 0.016, curve: 0.45, over: head };
    d.palette = { skin: '#9a7be6', belly: '#ffe3b0', crease: '#eec288', web: '#e58ad8', horn: '#fff0c8', dark: '#4b3579', blush: '#f29ac4', iris: '#2fa58c', irisEdge: '#175a50', lip: '#4b3579' };
    return d;
  });

  // ---------- ghost: hiding everyone's socks ----------
  // A striped sock hanging from `at`, following bone b.
  function sock(at, b, c1, c2, side) {
    var x = at[0], y = at[1], z = at[2], L = [{ limb: [x, y, z], to: [x, y - 0.3, z], r: [0.085, 0.08], c: c1, b: b }, { limb: [x, y - 0.31, z], to: [x + 0.17 * side, y - 0.36, z + 0.03], r: [0.085, 0.078], c: c1, b: b, k: 0.04 }];
    [-0.02, -0.13, -0.24].forEach(function (dy) { L.push({ slab: [x, y + dy, z], s: [0.3, 0.055, 0.3], r: 0.005, c: c2, paint: true, edge: 0.008 }); });
    L.push({ ball: [x + 0.22 * side, y - 0.37, z + 0.04], r: 0.09, c: c2, paint: true, edge: 0.008 });
    return L;
  }
  D.ghost = K.design(function () {
    var d = { id: 'ghost', bones: [['root', null, [0, 0, 0]], ['body', 'root', [0, 0.9, 0]], ['head', 'body', [0, 1.4, 0]]], layers: [], bits: [], springs: [], limbs: {} };
    var cloth = [{ ball: [0, 1.62, 0], r: [0.54, 0.56, 0.52], c: 'sheet', b: 'head' }, { limb: [0, 1.5, 0], to: [0, 0.72, 0], r: [0.5, 0.58], c: 'sheet', b: 'body', k: 0.16 }], HEM = 8;
    for (var i = 0; i < HEM; i++) {
      var a = (i + 0.5) / HEM * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      d.bones.push(['hem' + i, 'body', [s * 0.46, 0.72, c * 0.46]]);
      cloth.push({ limb: [s * 0.44, 0.75, c * 0.44], to: [s * 0.56, 0.24, c * 0.56], r: [0.23, 0.2], c: 'sheet', b: 'hem' + i, k: 0.2 });
      d.springs.push({ b: 'hem' + i, tip: [s * 0.58, 0.2, c * 0.58], stiff: 50, damp: 5, sag: 0 });
    }
    cloth.push({ limb: [0, 0.1, 0], to: [0, 0.66, 0], r: [0.5, 0.38], cut: true, k: 0.05 });
    for (i = 0; i < HEM; i++) { a = i / HEM * Math.PI * 2; cloth.push({ ball: [Math.sin(a) * 0.66, 0.02, Math.cos(a) * 0.66], r: [0.17, 0.19, 0.17], cut: true, k: 0.1 }); }       // a wavy edge
    both(function (sx, t) {
      d.bones.push(['arm' + t, 'body', [0.42 * sx, 1.24, 0.08]], ['sock' + t + 'h', 'arm' + t, [0.82 * sx, 1.08, 0.28]]);
      cloth.push({ limb: [0.4 * sx, 1.24, 0.06], to: [0.8 * sx, 1.12, 0.26], r: [0.19, 0.12], c: 'sheet', b: 'arm' + t, k: 0.12 }, { ball: [0.36 * sx, 1.5, 0.42], r: 0.09, c: 'blush', paint: true, edge: 0.07 });
      d.springs.push({ b: 'sock' + t + 'h', tip: [0.82 * sx, 0.7, 0.28], stiff: 60, damp: 4, sag: 14 });
    });
    cloth.push({ limb: [0.02, 2.12, -0.02], to: [0.16, 2.3, -0.08], r: [0.13, 0.04], c: 'sheet', b: 'head', k: 0.14 });             // a little curl on top
    var socks = sock([0.82, 1.02, 0.28], 'sockRh', 'red', 'cream', 1).concat(sock([-0.82, 1.02, 0.28], 'sockLh', 'blue', 'sun', -1));
    d.layers.push({ h: 0.05, k: 0.12, rough: 0.75, fuzz: 1, shade: 0.8, lumps: cloth }, { h: 0.03, k: 0.02, rough: 0.95, fuzz: 0.7, blur: 0.006, lumps: socks });
    K.addEyes(d, { at: [0.18, 1.72, 0.45], r: 0.115, turn: 0.2, shape: [0.95, 1.3, 0.95], lids: false, pupil: 1.35, iris: 1.5 });
    K.addBrows(d, { at: [0.19, 1.96], len: 0.13, r: 0.02, over: cloth, k: 0.12, c: 'brow' });
    d.mouth = { at: [0, 1.5], w: 0.13, h: 0.2, line: 0.02, curve: 0.45, over: cloth, k: 0.12 };
    d.palette = { sheet: '#f4f4ff', blush: '#ffb9d6', red: '#e8455a', cream: '#fff6e6', blue: '#3d8be0', sun: '#ffd23f', brow: '#7d7ba6', pupil: '#231d33', irisEdge: '#231d33', iris: '#231d33', lip: '#3a3150', mouth: '#3a2440' };
    return d;
  });
  // The rest of the haul, in a heap on the ground.
  D.sockPile = K.design(function () {
    var L = [], at = [[0, 0.1, 0, 0.4], [0.28, 0.1, 0.12, 2.1], [-0.26, 0.1, 0.08, 4], [0.05, 0.1, 0.3, 5.2], [-0.05, 0.22, 0.06, 1.1], [0.16, 0.2, -0.04, 3.1]], cols = ['green', 'red', 'sun', 'blue', 'cream', 'plum'];
    at.forEach(function (p, i) {
      var dx = Math.cos(p[3]), dz = Math.sin(p[3]), c = cols[i], e = [p[0] + dx * 0.26, p[1] - 0.02, p[2] + dz * 0.26], f = [e[0] - dz * 0.14, e[1], e[2] + dx * 0.14];
      L.push({ limb: [p[0], p[1], p[2]], to: e, r: [0.075, 0.07], c: c, b: 'root', k: 0.012 }, { limb: e, to: f, r: [0.072, 0.066], c: c, b: 'root', k: 0.02 });
    });
    return { id: 'socks', bones: [['root', null, [0, 0, 0]]], layers: [{ h: 0.03, k: 0.01, rough: 0.95, fuzz: 0.7, blur: 0.005, lumps: L }], bits: [], springs: [], limbs: {},
      palette: { green: '#5fb04c', red: '#e8455a', sun: '#ffd23f', blue: '#3d8be0', cream: '#fff6e6', plum: '#9a5bd6' } };
  });

  // ---------- raincloud: raining on the knight ----------
  D.cloud = K.design(function () {
    var d = { id: 'cloud', bones: [['root', null, [0, 0, 0]], ['head', 'root', [0, 0, 0]]], layers: [], bits: [], springs: [], limbs: {} };
    var P = [[0, 0.02, 0.02, 0.66], [0.62, -0.06, 0, 0.5], [-0.62, -0.06, 0, 0.5], [1.05, -0.2, -0.02, 0.34], [-1.06, -0.2, 0, 0.35], [0.34, 0.42, -0.1, 0.46], [-0.3, 0.46, -0.06, 0.5], [0.04, 0.62, -0.16, 0.42], [-0.78, 0.26, -0.12, 0.36], [0.8, 0.26, -0.14, 0.36], [0.3, -0.02, -0.42, 0.5], [-0.35, 0, -0.42, 0.5]];
    var puffs = P.map(function (p, i) {
      var b = 'head';
      if (i) { b = 'puff' + i; d.bones.push([b, 'head', [p[0] * 0.5, p[1] * 0.5, p[2] * 0.5]]); }
      return { ball: [p[0], p[1], p[2]], r: p[3], c: p[1] > 0.2 ? 'top' : 'cloud', b: b, k: 0.07, bend: 0.12 };
    });
    puffs.push({ slab: [0, -0.86, 0], s: [4, 0.9, 3], r: 0.1, cut: true, k: 0.12 });
    both(function (sx, t) {
      puffs.push({ ball: [0.46 * sx, -0.1, 0.56], r: 0.1, c: 'blush', paint: true, edge: 0.07 });
      d.bones.push(['nub' + t, 'head', [0.95 * sx, -0.24, 0.2]]);
      puffs.push({ limb: [0.95 * sx, -0.22, 0.2], to: [1.1 * sx, -0.34, 0.46], r: [0.15, 0.13], c: 'cloud', b: 'nub' + t, k: 0.07 });
    });
    d.layers.push({ h: 0.065, rough: 0.95, fuzz: 1, blur: 0.12, lumps: puffs });
    K.addEyes(d, { at: [0.25, 0.14, 0.6], r: 0.135, turn: 0.2, shape: [1, 1.12, 0.8], lid: 'cloud', iris: 0.78 });
    K.addBrows(d, { at: [0.26, 0.38], len: 0.26, r: 0.036, over: puffs, k: 0.07, c: 'brow' });
    d.mouth = { at: [0, -0.14], w: 0.19, h: 0.22, line: 0.026, curve: 0.4, over: puffs, k: 0.07 };
    d.palette = { cloud: '#8b97ae', top: '#a9b4c8', blush: '#b48ba6', brow: '#4e5872', iris: '#3f7fc4', irisEdge: '#234a7a', lip: '#3a3f58' };
    return d;
  });


  // ---------- imp: juggling stolen apples ----------
  function apple(b) {
    var prof = [[0.001, -0.1], [0.05, -0.122], [0.1, -0.095], [0.135, -0.03], [0.138, 0.03], [0.115, 0.08], [0.07, 0.105], [0.03, 0.092], [0.001, 0.07]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    return [K.bit({ g: new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(18), 20), c: 'apple' }, b, { rough: 0.25 }),
      K.bit({ g: 'cyl6', c: 'stalk', p: [0.008, 0.12, 0], s: [0.016, 0.1, 0.016], r: [0, 0, -0.15] }, b, { rough: 0.9 }),
      K.bit({ g: 'ball0', c: 'leaf', p: [0.06, 0.14, 0], s: [0.11, 0.015, 0.055], r: [0, 0, 0.35] }, b, { rough: 0.6 })];
  }
  D.imp = K.design(function () {
    var o = { hip: 0.46, waist: 0.56, chest: 0.74, neck: 0.96, head: 1.04, headZ: 0.02, hipX: 0.11, shoulder: [0.17, 0.88, 0], elbow: [0.34, 0.72, -0.02], wrist: [0.48, 0.57, 0.05], knee: [0.13, 0.27, 0.05], ankle: [0.14, 0.1, 0], handS: 0.18 };
    var d = K.biped(o);
    d.id = 'imp';
    var head = [
      { ball: [0, 1.3, 0.01], r: [0.35, 0.3, 0.32], c: 'skin', b: 'head' }, { ball: [0, 1.15, 0.1], r: [0.25, 0.16, 0.22], c: 'skin', b: 'head', k: 0.12 }, { ball: [0, 1.05, 0.18], r: 0.08, c: 'skin', b: 'head', k: 0.09 },
      { ball: [0, 1.22, 0.34], r: [0.05, 0.042, 0.05], c: 'nose', b: 'head', k: 0.04 }, { limb: [0, 0.9, 0], to: [0, 1.1, 0.02], r: 0.085, c: 'skin', b: 'neck' },
      { ball: [0.22, 1.16, 0.28], r: 0.06, c: 'blush', paint: true, edge: 0.05 }, { ball: [-0.22, 1.16, 0.28], r: 0.06, c: 'blush', paint: true, edge: 0.05 }];
    var body = [{ ball: [0, 0.6, 0.02], r: [0.2, 0.18, 0.18], c: 'skin', b: 'spine' }, { ball: [0, 0.82, 0], r: [0.16, 0.14, 0.13], c: 'skin', b: 'chest', k: 0.1 }, { ball: [0, 0.5, 0], r: [0.18, 0.12, 0.16], c: 'skin', b: 'hips' },
      { ball: [0, 0.7, 0.18], r: [0.13, 0.2, 0.1], c: 'belly', paint: true, edge: 0.03 }];
    var shorts = [{ ball: [0, 0.5, 0], r: [0.215, 0.13, 0.19], c: 'shorts', b: 'hips' }, { slab: [0, 0.69, 0], s: [1, 0.2, 1], r: 0.01, cut: true, k: 0.01 }], fine = [];
    both(function (sx, t) {
      d.bones.push(['ear' + t, 'head', [0.3 * sx, 1.34, -0.02]]);
      head.push({ limb: [0.3 * sx, 1.34, -0.02], to: [0.56 * sx, 1.54, -0.08], r: [0.1, 0.03], c: 'skin', b: 'ear' + t, k: 0.06 }, { ball: [0.4 * sx, 1.41, 0.06], r: [0.12, 0.05, 0.05], turn: [0, 0, 0.65 * sx], c: 'inner', paint: true, edge: 0.025 });
      d.springs.push({ b: 'ear' + t, tip: [0.58 * sx, 1.55, -0.08], stiff: 190, damp: 9, sag: 2 });
      fine.push({ limb: [0.15 * sx, 1.54, 0.04], to: [0.19 * sx, 1.66, 0.03], r: [0.055, 0.038], c: 'horn', b: 'head', k: 0.015 }, { limb: [0.19 * sx, 1.66, 0.03], to: [0.16 * sx, 1.76, 0.05], r: [0.038, 0.014], c: 'horn', b: 'head', k: 0.015 });
      body = body.concat(armLumps(d, sx, t, o, [0.062, 0.052, 0.045], 'skin'), d.hands[t].lumps, legLumps(sx, t, o, [0.085, 0.062, 0.052], 'skin'));
      body.push({ limb: [0.14 * sx, 0.06, -0.03], to: [0.16 * sx, 0.055, 0.13], r: [0.06, 0.068], c: 'skin', b: 'foot' + t, k: 0.04 });
      [-0.045, 0.045].forEach(function (x) { body.push({ ball: [0.16 * sx + x, 0.05, 0.19], r: 0.048, c: 'skin', b: 'foot' + t, k: 0.02 }); });
      shorts.push({ limb: [0.11 * sx, 0.46, 0], to: [0.125 * sx, 0.34, 0.03], r: [0.12, 0.115], c: 'shorts', b: 'leg' + t, k: 0.05 });
    });
    shorts.push({ slab: [0, 0.22, 0], s: [1, 0.2, 1], r: 0.01, cut: true, k: 0.01 });
    // A springy tail with a heart-shaped end.
    var tail = [[0, 0.5, -0.15], [0.02, 0.36, -0.36], [0.08, 0.46, -0.58], [0.12, 0.72, -0.64]];
    for (var i = 1; i < 4; i++) {
      d.bones.push(['tail' + i, i === 1 ? 'hips' : 'tail' + (i - 1), tail[i - 1]]);
      body.push({ limb: tail[i - 1], to: tail[i], r: [0.05 - i * 0.006, 0.044 - i * 0.006], c: 'skin', b: 'tail' + i, k: 0.03 });
      d.springs.push({ b: 'tail' + i, tip: tail[i], stiff: 150 - i * 25, damp: 7, sag: 0 });
    }
    both(function (sx) { fine.push({ limb: [0.12 + 0.045 * sx, 0.8, -0.65], to: [0.12, 0.92, -0.67], r: [0.06, 0.018], c: 'nose', b: 'tail3', k: 0.02 }); });
    [['apple0'], ['apple1'], ['apple2']].forEach(function (a) { d.bones.push([a[0], 'root', [0, 0, 0]]); apple(a[0]).forEach(function (b) { d.bits.push(b); }); });
    // A tuft of hair.
    [[-0.05, -0.35], [0, 0], [0.05, 0.35]].forEach(function (h) { fine.push({ limb: [h[0], 1.58, 0.02], to: [h[0] * 2.4, 1.74, -0.02 + h[1] * 0.1], r: [0.045, 0.016], c: 'shorts', b: 'head', k: 0.03 }); });
    d.layers.push({ h: 0.032, rough: 0.5, fuzz: 0.15, lumps: head }, { h: 0.024, k: 0.06, rough: 0.5, fuzz: 0.15, lumps: body }, { h: 0.028, k: 0.05, rough: 0.9, fuzz: 0.3, lumps: shorts }, { h: 0.02, rough: 0.5, lumps: fine });
    K.addEyes(d, { at: [0.135, 1.32, 0.245], r: 0.105, turn: 0.16, shape: [1, 1.15, 0.9] });
    K.addBrows(d, { at: [0.14, 1.475], len: 0.17, r: 0.02, over: head, c: 'shorts' });
    d.mouth = { at: [0, 1.115], w: 0.14, h: 0.14, line: 0.016, teeth: 0.035, curve: 0.5, over: head };
    d.palette = { skin: '#ea5b4c', belly: '#ffb695', nose: '#c93f3a', inner: '#ffab9a', blush: '#ff8f7a', shorts: '#4a3560', horn: '#fff0c8', apple: '#e0262f', stalk: '#5a3a22', leaf: '#5fb04c', iris: '#4fae4a', irisEdge: '#24632a', lip: '#6d1f24' };
    return d;
  });

  // ---------- ogre: sitting on a pile of pies ----------
  D.ogre = K.design(function () {
    var o = { hip: 1.5, waist: 1.75, chest: 2.2, neck: 2.62, neckZ: 0.06, head: 2.76, headZ: 0.12, shoulder: [0.58, 2.42, 0.02], elbow: [1.0, 2.06, 0], wrist: [1.2, 1.66, 0.16], handS: 0.4 };
    var d = K.biped(o);
    d.id = 'ogre';
    var head = [
      { ball: [0, 3.02, 0.12], r: [0.37, 0.34, 0.34], c: 'skin', b: 'head' }, { ball: [0, 2.82, 0.2], r: [0.42, 0.22, 0.31], c: 'skin', b: 'head', k: 0.14 },
      { ball: [0, 2.98, 0.5], r: [0.12, 0.1, 0.1], c: 'nose', b: 'head', k: 0.06 }, { limb: [-0.15, 3.16, 0.38], to: [0.15, 3.16, 0.38], r: 0.07, c: 'skin', b: 'head', k: 0.08 },
      { limb: [0, 2.5, 0.02], to: [0, 2.76, 0.12], r: 0.3, c: 'skin', b: 'neck' }];
    both(function (sx, t) {
      d.bones.push(['ear' + t, 'head', [0.35 * sx, 3.0, 0.08]], ['cheek' + t, 'head', [0.28 * sx, 2.84, 0.32]]);
      head.push({ ball: [0.28 * sx, 2.84, 0.32], r: 0.15, c: 'skin', b: 'cheek' + t, k: 0.1 }, { ball: [0.36 * sx, 2.86, 0.4], r: 0.08, c: 'blush', paint: true, edge: 0.06 },
        { limb: [0.34 * sx, 3.0, 0.08], to: [0.5 * sx, 3.08, 0.02], r: [0.07, 0.055], c: 'skin', b: 'ear' + t, k: 0.05 });
      d.springs.push({ b: 'ear' + t, tip: [0.56 * sx, 3.1, 0], stiff: 280, damp: 11, sag: 1 });
    });
    var body = [{ ball: [0, 1.82, 0.1], r: [0.74, 0.62, 0.64], c: 'skin', b: 'spine' }, { ball: [0, 2.34, 0], r: [0.56, 0.36, 0.42], c: 'skin', b: 'chest', k: 0.22 }, { ball: [0, 1.5, 0.02], r: [0.62, 0.32, 0.54], c: 'skin', b: 'hips', k: 0.2 },
      { ball: [0, 1.74, 0.76], r: 0.04, c: 'nose', paint: true, edge: 0.02 }];
    // A waistcoat that no longer meets in the middle, and blue shorts.
    var vest = [{ ball: [0, 1.86, 0.06], r: [0.79, 0.64, 0.66], c: 'vest', b: 'spine' }, { ball: [0, 2.34, -0.01], r: [0.61, 0.4, 0.47], c: 'vest', b: 'chest', k: 0.2 },
      { limb: [0, 1.1, 0.75], to: [0, 2.9, 0.62], r: [0.5, 0.2], cut: true, k: 0.03 }, { slab: [0, 1.2, 0], s: [3, 0.72, 3], r: 0.02, cut: true, k: 0.03 }];
    var shorts = [{ ball: [0, 1.48, 0.04], r: [0.68, 0.36, 0.6], c: 'shorts', b: 'hips' }, { slab: [0, 1.98, 0], s: [3, 0.6, 3], r: 0.02, cut: true, k: 0.03 }];
    both(function (sx, t) {
      body = body.concat(armLumps(d, sx, t, o, [0.21, 0.17, 0.14], 'skin'));
      vest.push({ ball: [0.64 * sx, 2.42, 0.0], r: [0.2, 0.2, 0.22], cut: true, k: 0.03 });
      // Legs dangle over the edge of the pies, swinging from the knee.
      d.bones.push(['leg' + t, 'hips', [0.36 * sx, 1.46, 0.1]], ['shin' + t, 'leg' + t, [0.46 * sx, 1.42, 0.74]]);
      body.push({ limb: [0.34 * sx, 1.46, 0.1], to: [0.46 * sx, 1.42, 0.72], r: [0.27, 0.23], c: 'skin', b: 'leg' + t }, { limb: [0.46 * sx, 1.42, 0.74], to: [0.48 * sx, 0.96, 0.8], r: [0.22, 0.17], c: 'skin', b: 'shin' + t },
        { limb: [0.48 * sx, 0.84, 0.76], to: [0.5 * sx, 0.8, 1.06], r: [0.15, 0.17], c: 'skin', b: 'shin' + t, k: 0.1 });
      [-0.12, 0, 0.12].forEach(function (x) { body.push({ ball: [0.5 * sx + x, 0.78, 1.21], r: 0.085, c: 'skin', b: 'shin' + t, k: 0.04 }, { ball: [0.5 * sx + x, 0.8, 1.3], r: [0.045, 0.04, 0.04], c: 'nail', paint: true, edge: 0.012 }); });
      shorts.push({ limb: [0.34 * sx, 1.46, 0.1], to: [0.44 * sx, 1.42, 0.56], r: [0.33, 0.295], c: 'shorts', b: 'leg' + t, k: 0.1 });
    });
    shorts.push({ slab: [0, 1.5, 1.02], s: [3, 1, 0.8], r: 0.02, cut: true, k: 0.02 });
    var hair = [{ limb: [0, 3.34, 0.06], to: [0, 3.46, 0.02], r: [0.07, 0.05], c: 'hair', b: 'head', k: 0.02 }, { ball: [0, 3.55, 0.0], r: [0.13, 0.11, 0.13], c: 'hair', b: 'head', k: 0.02 }];
    d.layers.push({ h: 0.046, rough: 0.7, lumps: head }, { h: 0.06, k: 0.1, rough: 0.72, lumps: body }, { h: 0.04, k: 0.05, rough: 0.7, lumps: d.hands.L.lumps.concat(d.hands.R.lumps) },
      { h: 0.055, rough: 0.95, fuzz: 0.35, lumps: vest }, { h: 0.05, rough: 0.95, fuzz: 0.3, lumps: shorts }, { h: 0.034, rough: 0.9, fuzz: 0.6, lumps: hair });
    d.bits.push(K.bit({ g: 'torus', c: 'ribbon', p: [0, 3.43, 0.03], s: [0.15, 0.15, 0.3], r: [Math.PI / 2, 0, 0] }, 'head'));
    both(function (sx) {
      d.bits.push(K.bit({ g: 'cone', c: 'teeth', p: [0.17 * sx, 2.86, 0.505], s: [0.08, 0.15, 0.07], r: [0.1, 0, -0.1 * sx] }, 'head', { rough: 0.35 }));
      [2.3, 2.02, 1.74].forEach(function (y, i) { d.bits.push(K.bit({ g: 'smooth', c: 'gold', p: [(0.36 + i * 0.07) * sx, y, 0.45 + i * 0.1 - (i === 2 ? 0.02 : 0)], s: [0.075, 0.075, 0.05], r: [0, 0.6 * sx, 0] }, i ? 'spine' : 'chest', { rough: 0.3, metal: 0.8 })); });
    });
    // The pie he's eating.
    d.bones.push(['pie', 'root', [0, 0, 0]]);
    K.pieBits(0.26, 0.13, 'pie', 'berry').forEach(function (b) { d.bits.push(b); });
    K.addEyes(d, { at: [0.155, 3.07, 0.375], r: 0.085, turn: 0.12 });
    K.addBrows(d, { at: [0.15, 3.215], len: 0.24, r: 0.036, over: head, c: 'hair' });
    d.mouth = { at: [0, 2.78], w: 0.23, h: 0.24, line: 0.026, curve: 0.3, over: head };
    d.palette = { skin: '#dda07a', nose: '#c9805c', blush: '#ec8a72', nail: '#f0ead2', vest: '#7d5aa6', shorts: '#3f7fa8', hair: '#5a4030', ribbon: '#e8455a', gold: '#e8c050', crust: '#dfa154', crustLight: '#f0be74', berry: '#8e2f6b', cherry: '#c42b3c', lip: '#6a3a2c', iris: '#7a4a2a' };
    return d;
  });
  // A pie: fluted crust, filling, and a lattice on top, as bits on bone b, sitting on its middle.
  K.pieBits = function (r, h, b, fill) {
    var V2 = THREE.Vector2, dish = new THREE.LatheGeometry([new V2(0.001, -h / 2), new V2(r * 0.8, -h / 2), new V2(r * 0.97, h * 0.3), new V2(r * 0.9, h * 0.36), new V2(0.001, h * 0.36)], 30), out = [];
    out.push(K.bit({ g: dish, c: 'crust' }, b, { rough: 0.85 }));
    out.push(K.bit({ g: new THREE.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), c: fill, p: [0, h * 0.32, 0], s: [r * 0.88, h * 0.22, r * 0.88] }, b, { rough: 0.25 }));
    var rim = new THREE.TorusGeometry(r * 0.96, r * 0.085, 8, 56), P = rim.attributes.position, v = new THREE.Vector3();
    for (var i = 0; i < P.count; i++) {                       // pinched all the way round
      v.fromBufferAttribute(P, i);
      var a = Math.atan2(v.y, v.x), k = 1 + Math.sin(a * 14) * 0.035;
      P.setXYZ(i, v.x * k, v.y * k, v.z * (1.15 + Math.sin(a * 14) * 0.4));
    }
    rim.computeVertexNormals();
    out.push(K.bit({ g: rim, c: 'crustLight', p: [0, h * 0.38, 0], r: [Math.PI / 2, 0, 0] }, b, { rough: 0.85 }));
    [-0.5, 0, 0.5].forEach(function (q) {
      var l = Math.sqrt(1 - q * q) * r * 1.8, bar = new THREE.CapsuleGeometry(0.5, 1, 3, 8);
      out.push(K.bit({ g: bar, c: 'crustLight', p: [q * r, h * (0.56 - Math.abs(q) * 0.12), 0], s: [r * 0.15, l / 2, h * 0.16], r: [Math.PI / 2, 0, 0] }, b, { rough: 0.85 }),
        K.bit({ g: bar, c: 'crustLight', p: [0, h * (0.6 - Math.abs(q) * 0.12), q * r], s: [r * 0.15, l / 2, h * 0.16], r: [Math.PI / 2, 0, Math.PI / 2] }, b, { rough: 0.85 }));
    });
    return out;
  };
  // The pile under him.
  D.pies = K.design(function () {
    var d = { id: 'pies', bones: [['root', null, [0, 0, 0]]], layers: [], bits: [], springs: [], limbs: {} };
    [[0.02, 0.16, -0.02, 0.86, 0.32, 'cherry', 0.1], [-0.05, 0.46, 0.02, 0.8, 0.3, 'berry', -0.06], [0.04, 0.75, 0.0, 0.76, 0.29, 'apricot', 0.04], [0, 1.03, 0.02, 0.72, 0.28, 'cherry', 0],
      [1.12, 0.14, 0.5, 0.42, 0.27, 'apricot', 0], [-1.08, 0.13, 0.35, 0.4, 0.25, 'berry', 0], [1.06, 0.38, 0.46, 0.36, 0.22, 'cherry', 0.12]].forEach(function (p) {
      var made = K.pieBits(p[3], p[4], 'root', p[5]), c = Math.cos(p[6]), s = Math.sin(p[6]);
      made.forEach(function (b) {
        for (var i = 0; i < b.position.length; i += 3) {
          var x = b.position[i], y = b.position[i + 1];
          b.position[i] = x * c - y * s * 0.4 + p[0]; b.position[i + 1] = y + x * s * 0.4 + p[1]; b.position[i + 2] += p[2];
        }
        d.bits.push(b);
      });
    });
    d.palette = { crust: '#d8984c', crustLight: '#efbd72', cherry: '#c42b3c', berry: '#7a3a8a', apricot: '#f29a3a' };
    return d;
  });

  // ---------- fox: spinning the signposts ----------
  D.fox = K.design(function () {
    var o = { hip: 0.6, waist: 0.76, chest: 1.0, neck: 1.24, neckZ: 0.02, head: 1.34, headZ: 0.04, hipX: 0.12, shoulder: [0.18, 1.14, 0.01], elbow: [0.36, 0.94, -0.02], wrist: [0.5, 0.76, 0.04], knee: [0.14, 0.34, 0.07], ankle: [0.15, 0.1, -0.01], handS: 0.18 };
    var d = K.biped(o);
    d.id = 'fox';
    var head = [
      { ball: [0, 1.58, 0.0], r: [0.29, 0.25, 0.26], c: 'fur', b: 'head' }, { limb: [0, 1.5, 0.16], to: [0, 1.45, 0.44], r: [0.16, 0.062], c: 'fur', b: 'head', k: 0.1 },
      { limb: [0, 1.22, 0], to: [0, 1.4, 0.02], r: 0.12, c: 'fur', b: 'neck' }, { limb: [0, 1.38, 0.12], to: [0, 1.4, 0.5], r: [0.17, 0.07], c: 'cream', paint: true, edge: 0.02 },
      { limb: [0, 1.8, -0.04], to: [0.05, 1.9, -0.02], r: [0.06, 0.03], c: 'fur', b: 'head', k: 0.05 }];
    var body = [
      { ball: [0, 0.78, 0.0], r: [0.2, 0.23, 0.17], c: 'fur', b: 'spine' }, { ball: [0, 1.05, 0], r: [0.18, 0.17, 0.15], c: 'fur', b: 'chest', k: 0.12 }, { ball: [0, 0.62, -0.01], r: [0.2, 0.16, 0.18], c: 'fur', b: 'hips', k: 0.1 },
      { ball: [0, 0.9, 0.2], r: [0.13, 0.34, 0.12], c: 'cream', paint: true, edge: 0.03 }];
    both(function (sx, t) {
      d.bones.push(['ear' + t, 'head', [0.16 * sx, 1.74, -0.02]]);
      head.push({ limb: [0.16 * sx, 1.72, -0.02], to: [0.25 * sx, 2.03, -0.05], r: [0.115, 0.03], c: 'fur', b: 'ear' + t, k: 0.06 },
        { limb: [0.175 * sx, 1.76, 0.08], to: [0.24 * sx, 1.95, 0.02], r: [0.055, 0.02], c: 'cream', paint: true, edge: 0.02 }, { ball: [0.255 * sx, 2.05, -0.05], r: 0.11, c: 'dark', paint: true, edge: 0.03 },
        { limb: [0.17 * sx, 1.48, 0.06], to: [0.38 * sx, 1.4, -0.02], r: [0.12, 0.035], c: 'cream', b: 'head', k: 0.07 }, { limb: [0.16 * sx, 1.42, 0.02], to: [0.3 * sx, 1.28, -0.02], r: [0.1, 0.032], c: 'cream', b: 'head', k: 0.06 });
      d.springs.push({ b: 'ear' + t, tip: [0.26 * sx, 2.06, -0.05], stiff: 260, damp: 11, sag: 2 });
      body = body.concat(armLumps(d, sx, t, o, [0.072, 0.06, 0.052], 'fur'), legLumps(sx, t, o, [0.12, 0.078, 0.056], 'fur'));
      d.hands[t].lumps.forEach(function (l) { l.c = 'dark'; body.push(l); });
      body.push({ limb: [0.42 * sx, 0.86, 0], to: [0.56 * sx, 0.68, 0.06], r: 0.1, c: 'dark', paint: true, edge: 0.03 }, { limb: [0.15 * sx, 0.24, 0.05], to: [0.15 * sx, 0.0, 0.1], r: [0.1, 0.22], c: 'dark', paint: true, edge: 0.03 },
        { limb: [0.15 * sx, 0.06, -0.02], to: [0.165 * sx, 0.055, 0.16], r: [0.058, 0.07], c: 'dark', b: 'foot' + t, k: 0.04 });
    });
    // A great big brush of a tail.
    var tail = [[0, 0.6, -0.14], [0.05, 0.52, -0.46], [0.12, 0.72, -0.78], [0.14, 1.08, -0.92], [0.08, 1.36, -0.86]], tr = [0.07, 0.17, 0.21, 0.17, 0.035];
    for (var i = 1; i < 5; i++) {
      d.bones.push(['tail' + i, i === 1 ? 'hips' : 'tail' + (i - 1), tail[i - 1]]);
      body.push({ limb: tail[i - 1], to: tail[i], r: [tr[i - 1], tr[i]], c: 'fur', b: 'tail' + i, k: 0.08 });
      d.springs.push({ b: 'tail' + i, tip: tail[i], stiff: 110 - i * 15, damp: 7, sag: 0 });
    }
    body.push({ ball: [0.1, 1.34, -0.88], r: 0.27, c: 'cream', paint: true, edge: 0.04 });
    var scarf = [{ ball: [0, 1.27, 0.02], r: [0.19, 0.06, 0.18], c: 'scarf', b: 'neck' }, { ball: [0.02, 1.26, 0.17], r: [0.06, 0.05, 0.05], c: 'scarf', b: 'neck', k: 0.02 },
      { limb: [0.03, 1.24, 0.18], to: [0.08, 1.08, 0.2], r: [0.035, 0.055], c: 'scarf', b: 'chest', k: 0.02 }, { limb: [0.0, 1.24, 0.18], to: [-0.06, 1.1, 0.2], r: [0.035, 0.05], c: 'scarf', b: 'chest', k: 0.02 }];
    d.layers.push({ h: 0.032, rough: 0.85, fuzz: 0.9, lumps: head }, { h: 0.032, k: 0.06, rough: 0.85, fuzz: 0.9, lumps: body }, { h: 0.024, k: 0.04, rough: 0.95, fuzz: 0.4, lumps: scarf });
    d.bits.push(K.bit({ g: 'smooth', c: 'nose', p: [0, 1.475, 0.49], s: [0.085, 0.065, 0.07] }, 'head', { rough: 0.2 }));
    K.addEyes(d, { at: [0.115, 1.6, 0.2], r: 0.085, turn: 0.2, shape: [1, 1.12, 0.9], lid: 'fur' });
    K.addBrows(d, { at: [0.12, 1.725], len: 0.14, r: 0.018, over: head, c: 'dark' });
    d.mouth = { at: [0, 1.395], w: 0.1, h: 0.1, line: 0.014, curve: 0.55, over: head };
    d.palette = { fur: '#ef8230', cream: '#fff3e2', dark: '#3a2722', nose: '#241a1c', scarf: '#2f9a7a', iris: '#4f9a4a', irisEdge: '#24562a', lip: '#3a2722' };
    return d;
  });
})(globalThis.QQ = globalThis.QQ || {});
