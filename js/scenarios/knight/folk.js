// Castle folk for the courtyard (waving, juggling, dancing, sweeping, guards with banners)
// and the Crazy Princess herself. Everyone faces +z; the courtyard turns them.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;

  var SKIN = ['#f6d3b3', '#e8b48f', '#c98d63', '#a26a45', '#7a4a2e', '#f2c6a0'];
  var CLOTH = ['#d8485a', '#3d78cf', '#e2a53a', '#5b9e4c', '#8f5bc4', '#2f9f94', '#e07a3d', '#c44f90'];
  var HAIR = ['#3a2a1e', '#6a4022', '#c98a3a', '#e8d27a', '#1e1a1a', '#a8452a', '#9a9a9a'];
  var IRIS = [['#5b3a22', '#2e1c10'], ['#4a7a3a', '#24421c'], ['#3f74a8', '#1f3c5a'], ['#7a5a2a', '#453015']];

  function V(x, y, z) { return new THREE.Vector3(x || 0, y || 0, z || 0); }
  function shade(hex, k) { return '#' + new THREE.Color(hex).multiplyScalar(k).getHexString(); }
  function both(f) { [-1, 1].forEach(function (sx) { f(sx, sx < 0 ? 'L' : 'R'); }); }
  function at(sx, p) { return [p[0] * sx, p[1], p[2]]; }

  // ---------- sculpting people ----------
  var BODY = { hip: 0.9, waist: 1.06, chest: 1.32, neck: 1.57, head: 1.67, headZ: 0.01, hipX: 0.1, shoulder: [0.2, 1.47, 0], elbow: [0.36, 1.22, -0.02], wrist: [0.47, 0.98, 0.05], knee: [0.115, 0.5, 0.03], ankle: [0.12, 0.11, -0.01], handS: 0.165 };

  // Head and face. The hair goes on afterwards.
  function faceLumps() {
    var L = [
      { ball: [0, 1.9, 0.0], r: [0.225, 0.245, 0.23], c: 'skin', b: 'head' }, { ball: [0, 1.79, 0.045], r: [0.175, 0.14, 0.165], c: 'skin', b: 'head', k: 0.08 },
      { ball: [0, 1.845, 0.235], r: [0.034, 0.036, 0.042], c: 'nose', b: 'head', k: 0.03 }, { limb: [0, 1.5, -0.01], to: [0, 1.72, 0.0], r: 0.075, c: 'skin', b: 'neck', k: 0.05 }];
    both(function (sx) {
      L.push({ ball: [0.222 * sx, 1.87, -0.005], r: [0.03, 0.055, 0.045], c: 'skin', b: 'head', k: 0.02 }, { ball: [0.13 * sx, 1.81, 0.2], r: 0.045, c: 'blush', paint: true, edge: 0.04 });
    });
    return L;
  }
  function addFace(d, face, o) {
    o = o || {};
    K.addEyes(d, { at: [0.087, 1.9, 0.172], r: o.eye || 0.056, turn: 0.14, shape: [1, 1.15, 0.9], iris: 0.82, pupil: 0.46, lash: o.lash || 0.07 });
    K.addBrows(d, { at: [0.09, 1.99], len: 0.1, r: 0.013, over: face, c: 'hair' });
    d.mouth = { at: [0, 1.765], w: 0.085, h: 0.09, line: 0.011, teeth: 0.022, curve: 0.45, over: face };
  }
  function handsOf(d) { return d.hands.L.lumps.concat(d.hands.R.lumps); }
  function sleeves(d, o, r, c, cuff) {
    var L = [];
    both(function (sx, t) {
      L.push({ limb: at(sx, [0.17, 1.46, 0]), to: at(sx, o.elbow), r: [r[0], r[1]], c: c, b: 'arm' + t, k: 0.06 }, { limb: at(sx, o.elbow), to: at(sx, [0.455, 1.01, 0.045]), r: [r[1], r[2]], c: c, b: 'fore' + t, k: 0.05 },
        { limb: at(sx, [0.445, 1.035, 0.043]), to: at(sx, [0.465, 0.99, 0.048]), r: r[2] + 0.012, c: cuff, b: 'fore' + t, k: 0.005 });
    });
    return L;
  }
  function legLumps(o, r, c) {
    var L = [];
    both(function (sx, t) { L.push({ limb: [o.hipX * sx, o.hip, 0], to: at(sx, o.knee), r: [r[0], r[1]], c: c, b: 'leg' + t }, { limb: at(sx, o.knee), to: at(sx, o.ankle), r: [r[1], r[2]], c: c, b: 'shin' + t }); });
    return L;
  }
  function shoes(o, high) {
    var L = [];
    both(function (sx, t) {
      var a = at(sx, o.ankle), c = t === 'L' ? 'shoeL' : 'shoeR';
      L.push({ limb: [a[0], 0.07, -0.045], to: [a[0] + 0.015 * sx, 0.062, 0.13], r: [0.066, 0.064], c: c, b: 'foot' + t, k: 0.04 });
      if (high) L.push({ limb: [a[0], a[1], a[2]], to: at(sx, [0.118, high, 0.02]), r: [0.074, 0.088], c: c, b: 'shin' + t, k: 0.04 }, { limb: at(sx, [0.118, high - 0.015, 0.02]), to: at(sx, [0.118, high + 0.02, 0.02]), r: 0.098, c: c + '2', b: 'shin' + t, k: 0.01 });
    });
    return L;
  }
  // A skirt that swings: six bones round the hem.
  function skirt(d, top, hem, r0, r1, c) {
    var L = [{ limb: [0, top, 0], to: [0, (top + hem) / 2, 0], r: [r0, (r0 + r1) / 2], c: c, b: 'hips', k: 0.08 }], N = 6;
    d.skirt = { top: top, hem: hem, r0: r0, r1: r1 };
    for (var i = 0; i < N; i++) {
      var a = (i + 0.5) / N * Math.PI * 2, s = Math.sin(a), q = Math.cos(a), y = (top + hem) / 2;
      d.bones.push(['sk' + i, 'hips', [s * r0 * 0.5, top, q * r0 * 0.5]]);
      L.push({ limb: [s * r0 * 0.45, y + 0.08, q * r0 * 0.45], to: [s * r1 * 0.62, hem, q * r1 * 0.62], r: [(r0 + r1) * 0.28, r1 * 0.42], c: c, b: 'sk' + i, k: 0.14 });
      d.springs.push({ b: 'sk' + i, tip: [s * r1 * 0.7, hem, q * r1 * 0.7], stiff: 130, damp: 7, sag: 1 });
    }
    L.push({ slab: [0, hem - 0.15, 0], s: [3, 0.3, 3], r: 0.01, cut: true, k: 0.02 }, { limb: [0, hem - 0.1, 0], to: [0, (top + hem) / 2, 0], r: [r1 * 0.86, r0 * 0.5], cut: true, k: 0.01 });
    L.push({ slab: [0, hem + 0.02, 0], s: [3, 0.07, 3], r: 0.005, c: 'trim', paint: true, edge: 0.012 });
    return L;
  }
  function belt(y, w, dep, b, buckle) {
    return [K.bit({ g: new THREE.TorusGeometry(0.5, 0.055, 8, 30), c: 'leather', p: [0, y, 0], s: [w, dep, 0.55], r: [Math.PI / 2, 0, 0] }, b, { rough: 0.6 })]
      .concat(buckle ? [K.bit({ g: new THREE.TorusGeometry(0.032, 0.009, 6, 4), c: 'gold', p: [0, y, dep / 2 + 0.028], r: [0, 0, Math.PI / 4] }, b, { rough: 0.3, metal: 0.8 })] : []);
  }

  // Hair and hats. Each returns lumps for a fine layer; some add swinging bones.
  var TOP = {
    short: function () {
      return [{ ball: [0, 1.95, -0.035], r: [0.247, 0.225, 0.24], c: 'hair', b: 'head' }, { limb: [-0.13, 2.07, 0.13], to: [0.02, 2.09, 0.17], r: [0.06, 0.065], c: 'hair', b: 'head' }, { limb: [0.02, 2.09, 0.17], to: [0.16, 2.02, 0.12], r: [0.065, 0.045], c: 'hair', b: 'head' },
        { limb: [0.04, 2.13, 0.02], to: [0.1, 2.2, -0.06], r: [0.07, 0.03], c: 'hair', b: 'head' }];
    },
    bun: function (d) {
      var L = [{ ball: [0, 1.96, -0.035], r: [0.245, 0.215, 0.235], c: 'hair', b: 'head' }, { ball: [0, 2.2, -0.09], r: [0.105, 0.09, 0.105], c: 'hair', b: 'head', k: 0.02 }];
      both(function (sx) { L.push({ limb: [0.02 * sx, 2.1, 0.15], to: [0.2 * sx, 1.98, 0.08], r: [0.055, 0.05], c: 'hair', b: 'head' }, { limb: [0.215 * sx, 1.95, 0.05], to: [0.215 * sx, 1.82, 0.06], r: [0.03, 0.016], c: 'hair', b: 'head' }); });
      d.bits.push(K.bit({ g: 'torus', c: 'cloth2', p: [0, 2.135, -0.08], s: [0.15, 0.15, 0.25], r: [Math.PI / 2 - 0.2, 0, 0] }, 'head'));
      return L;
    },
    braids: function (d) {
      var L = [{ ball: [0, 1.95, -0.035], r: [0.25, 0.22, 0.24], c: 'hair', b: 'head' }];
      both(function (sx, t) {
        L.push({ limb: [0.02 * sx, 2.1, 0.15], to: [0.21 * sx, 1.94, 0.08], r: [0.06, 0.05], c: 'hair', b: 'head' });
        d.bones.push(['braid' + t, 'head', [0.23 * sx, 1.84, 0.0]]);
        for (var i = 0; i < 4; i++) L.push({ ball: [(0.25 + i * 0.008) * sx, 1.8 - i * 0.088, 0.02 + i * 0.016], r: [0.056 - i * 0.004, 0.055, 0.052 - i * 0.004], c: 'hair', b: 'braid' + t, k: 0.012 });
        L.push({ limb: [0.28 * sx, 1.47, 0.08], to: [0.285 * sx, 1.41, 0.085], r: [0.03, 0.034], c: 'hair', b: 'braid' + t, k: 0.01 });
        d.bits.push(K.bit({ g: 'round', c: 'cloth2', p: [0.278 * sx, 1.49, 0.078], s: [0.075, 0.045, 0.075] }, 'braid' + t));
        d.springs.push({ b: 'braid' + t, tip: [0.285 * sx, 1.42, 0.08], stiff: 70, damp: 5, sag: 3 });
      });
      return L;
    },
    scarf: function () {
      var L = [{ ball: [0, 1.95, -0.03], r: [0.256, 0.225, 0.25], c: 'cloth2', b: 'head' }, { limb: [0, 1.86, -0.22], to: [0.02, 1.72, -0.28], r: [0.05, 0.065], c: 'cloth2', b: 'head' }];
      both(function (sx) { L.push({ limb: [0.03 * sx, 2.06, 0.165], to: [0.17 * sx, 2.0, 0.12], r: [0.04, 0.035], c: 'hair', b: 'head', k: 0.01 }); });
      return L;
    },
    cap: function (d) {
      d.bits.push(K.bit({ g: 'smooth', c: 'feather', p: [0.19, 2.2, -0.04], s: [0.035, 0.28, 0.09], r: [-0.5, 0, -0.45] }, 'head', { rough: 0.8 }));
      return TOP.short().slice(0, 1).concat([{ ball: [0, 2.07, -0.01], r: [0.262, 0.07, 0.27], turn: [0.12, 0, 0.05], c: 'cloth2', b: 'head', k: 0.02 }, { ball: [0.02, 2.14, -0.05], r: [0.2, 0.1, 0.2], c: 'cloth2', b: 'head', k: 0.04 },
        { limb: [-0.1, 1.71, 0.16], to: [0, 1.66, 0.185], r: [0.04, 0.05], c: 'hair', b: 'head', k: 0.04 }, { limb: [0, 1.66, 0.185], to: [0.1, 1.71, 0.16], r: [0.05, 0.04], c: 'hair', b: 'head', k: 0.04 },
        { limb: [-0.19, 1.8, 0.05], to: [-0.1, 1.7, 0.15], r: [0.035, 0.042], c: 'hair', b: 'head', k: 0.04 }, { limb: [0.19, 1.8, 0.05], to: [0.1, 1.7, 0.15], r: [0.035, 0.042], c: 'hair', b: 'head', k: 0.04 }]);
    },
    helmet: function (d) {
      d.bits.push(K.bit({ g: new THREE.LatheGeometry([[0.001, 0.2], [0.07, 0.185], [0.16, 0.12], [0.225, 0.02], [0.245, -0.03], [0.36, -0.085], [0.365, -0.095], [0.245, -0.05], [0.23, -0.05]].reverse().map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 28), c: 'steel', p: [0, 2.1, -0.02], r: [-0.1, 0, 0] }, 'head', { rough: 0.3, metal: 0.75 }));
      return [{ ball: [0, 1.94, -0.04], r: [0.24, 0.2, 0.225], c: 'hair', b: 'head' }];
    },
    tall: function (d) {
      // A very tall, very silly, wobbly hat.
      var rows = 36, cols = 22, H = 1.9, y0 = 2.05, P = [], I = [], C = [], share = [], N;
      d.bones.push(['hat1', 'head', [0, y0, 0]], ['hat2', 'hat1', [0, y0 + H * 0.42, 0]]);
      for (var r = 0; r <= rows; r++) for (var rep = 0; rep < 2; rep++) for (var c = 0; c <= cols; c++) {
        var k = r / rows, a = c / cols * Math.PI * 2, rad = 0.225 + 0.05 * Math.pow(k, 2) + 0.012 * Math.sin(k * 40);
        P.push(Math.cos(a) * rad, y0 + k * H, Math.sin(a) * rad);
        C.push(Math.floor((r - (rep ? 0 : 1) + 0.01) / 6) % 2 ? 'hatA' : 'hatB'); share.push(Math.min(1, Math.max(0, (k - 0.25) / 0.4)));
      }
      var w = cols + 1;
      for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) { var i = (r * 2 + 1) * w + c, j = (r * 2 + 2) * w + c; I.push(i, j, i + 1, i + 1, j, j + 1); }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
      N = Array.from(g.attributes.normal.array);
      d.bits.push({ position: P, normal: N, index: I, c: C, b: 'hat1', b2: 'hat2', pull2: share, rough: 0.9, fuzz: 0.4 },
        K.bit({ g: new THREE.TorusGeometry(0.3, 0.045, 10, 32), c: 'hatA', p: [0, y0 + 0.02, 0], r: [Math.PI / 2, 0, 0] }, 'head', { rough: 0.9, fuzz: 0.4 }),
        K.bit({ g: 'cyl', c: 'hatB', p: [0, y0 + H, 0], s: [0.54, 0.03, 0.54] }, 'hat2', { rough: 0.9 }), K.bit({ g: 'smooth', c: 'hatA', p: [0, y0 + H + 0.13, 0], s: 0.3 }, 'hat2', { rough: 0.95, fuzz: 1 }));
      d.springs.push({ b: 'hat1', tip: [0, y0 + H * 0.42, 0], stiff: 150, damp: 5, sag: 0 }, { b: 'hat2', tip: [0, y0 + H, 0], stiff: 80, damp: 3.4, sag: 0 });
      return [{ ball: [0, 1.94, -0.04], r: [0.24, 0.2, 0.225], c: 'hair', b: 'head' }];
    }
  };

  // A banner on a pole, its cloth bending between two bones.
  function banner(d) {
    d.bones.push(['pole', 'root', [0, 0, 0]], ['cloth1', 'pole', [0.03, 2.66, 0]], ['cloth2', 'cloth1', [0.42, 2.66, 0]]);
    d.bits.push(K.bit({ g: 'cyl6', c: 'wood', p: [0, 1.55, 0], s: [0.05, 3.1, 0.05] }, 'pole', { rough: 0.8 }), K.bit({ g: 'cone6', c: 'gold', p: [0, 3.2, 0], s: [0.11, 0.2, 0.11] }, 'pole', { rough: 0.3, metal: 0.8 }), K.bit({ g: 'round', c: 'gold', p: [0, 3.09, 0], s: 0.1 }, 'pole', { rough: 0.3, metal: 0.8 }));
    var P = [], I = [], N = [], S = [], C = [];
    [1, -1].forEach(function (f) {
      var base = P.length / 3, X = 10, Y = 4;
      for (var j = 0; j <= Y; j++) for (var i = 0; i <= X; i++) {
        var u = i / X, v = j / Y, notch = Math.abs(v - 0.5) * 2;                 // a swallow tail
        P.push(0.02 + u * (0.62 + 0.24 * notch), 2.95 - v * 0.62, f * 0.004); N.push(0, 0, f); S.push(Math.min(1, Math.max(0, (u - 0.3) / 0.4))); C.push(Math.abs(v - 0.5) < 0.2 ? 'cloth2' : 'cloth');
      }
      for (j = 0; j < Y; j++) for (i = 0; i < X; i++) { var a = base + j * (X + 1) + i, b = a + X + 1; if (f > 0) I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b); }
    });
    d.bits.push({ position: P, normal: N, index: I, c: C, b: 'cloth1', b2: 'cloth2', pull2: S, rough: 0.9, fuzz: 0.4 });
  }
  function broom(d) {
    d.bones.push(['broom', 'root', [0, 0, 0]]);                                     // hangs down from the top of its handle
    d.bits.push(K.bit({ g: 'cyl6', c: 'wood', p: [0, -0.62, 0], s: [0.042, 1.3, 0.042] }, 'broom', { rough: 0.8 }), K.bit({ g: 'cyl6', c: 'cloth2', p: [0, -1.24, 0], s: [0.1, 0.06, 0.1] }, 'broom'));
    for (var i = 0; i < 14; i++) { var a = i * 2.4, r = 0.02 + (i % 5) * 0.011; d.bits.push(K.bit(kit.seg('straw', [Math.cos(a) * r, -1.22, Math.sin(a) * r], [Math.cos(a) * r * 3.4, -1.56, Math.sin(a) * r * 2.2], 0.02), 'broom', { rough: 0.95 })); }
  }
  function juggleBalls(d) {
    ['hatA', 'hatB', 'cloth2'].forEach(function (c, i) { d.bones.push(['ball' + i, 'root', [0, 0, 0]]); d.bits.push(K.bit({ g: 'smooth', c: c, p: [0, 0, 0], s: 0.17 }, 'ball' + i, { rough: 0.4 })); });
  }

  // Each combination is sculpted once; colours differ from person to person.
  var designs = {};
  function personDesign(dress, top, prop) {
    var id = 'folk-' + (dress ? 'dress-' : 'tunic-') + top + (prop ? '-' + prop : '');
    if (designs[id]) return designs[id];
    var d = K.biped(BODY), o = BODY, face = faceLumps(), body;
    d.id = id;
    if (dress) {
      body = [{ ball: [0, 1.36, 0.0], r: [0.19, 0.17, 0.145], c: 'cloth', b: 'chest' }, { ball: [0, 1.12, 0.0], r: [0.155, 0.16, 0.13], c: 'cloth', b: 'spine', k: 0.08 }, { ball: [0, 1.5, 0.0], r: [0.16, 0.07, 0.11], c: 'cream', b: 'chest', k: 0.02 }]
        .concat(sleeves(d, o, [0.1, 0.075, 0.062], 'cloth', 'cream'));
      var sk = skirt(d, 0.98, 0.2, 0.17, 0.42, 'cloth');
      sk.push({ slab: [0, 0.66, 0.35], s: [0.36, 0.72, 0.6], r: 0.06, c: 'cream', paint: true, edge: 0.012 });
      d.layers.push({ h: 0.042, k: 0.08, rough: 0.92, fuzz: 0.35, lumps: sk });
      d.bits.push(belt(1.02, 0.36, 0.31, 'hips')[0]);
      d.bits[d.bits.length - 1].c = 'cloth2';
    } else {
      body = [{ ball: [0, 1.36, 0.0], r: [0.205, 0.18, 0.15], c: 'cloth', b: 'chest' }, { ball: [0, 1.1, 0.01], r: [0.185, 0.19, 0.155], c: 'cloth', b: 'spine', k: 0.09 }, { limb: [0, 1.0, 0], to: [0, 0.74, 0], r: [0.19, 0.245], c: 'cloth', b: 'hips', k: 0.08 },
        { slab: [0, 0.6, 0], s: [2, 0.28, 2], r: 0.01, cut: true, k: 0.02 }, { slab: [0, 0.76, 0], s: [2, 0.05, 2], r: 0.005, c: 'trim', paint: true, edge: 0.012 },
        { limb: [0, 1.52, 0.1], to: [0, 1.36, 0.17], r: [0.06, 0.025], c: 'cream', paint: true, edge: 0.01 }, { ball: [0, 1.53, 0], r: [0.115, 0.04, 0.1], c: 'trim', b: 'chest', k: 0.015 }]
        .concat(sleeves(d, o, [0.095, 0.075, 0.06], 'cloth', 'trim'));
      belt(1.0, 0.43, 0.37, 'hips', true).forEach(function (b) { d.bits.push(b); });
      d.layers.push({ h: 0.032, k: 0.05, rough: 0.9, fuzz: 0.2, lumps: legLumps(o, [0.1, 0.075, 0.062], 'hose') });
    }
    d.layers.push({ h: 0.028, rough: 0.6, fuzz: 0.15, lumps: face }, { h: 0.02, k: 0.04, rough: 0.6, fuzz: 0.15, lumps: handsOf(d) }, { h: 0.034, k: 0.06, rough: 0.92, fuzz: 0.35, lumps: body },
      { h: 0.026, k: 0.05, rough: 0.9, fuzz: 0.5, lumps: TOP[top](d) }, { h: 0.03, k: 0.04, rough: 0.6, lumps: shoes(o, dress ? 0 : 0.4) });
    addFace(d, face, { lash: dress ? 0.1 : 0.06 });
    if (prop === 'guard') banner(d); else if (prop === 'sweep') broom(d); else if (prop === 'juggle') juggleBalls(d);
    d.palette = { nose: '#e0a080', blush: '#f0988a', cream: '#fbf2e0', gold: '#e8c050', leather: '#6a4426', wood: '#8f6840', straw: '#dcb85c', steel: '#b9c2cc', feather: '#f4f1e6', lip: '#8a4038', hatA: '#ff5d8f', hatB: '#fff3e0' };
    return (designs[id] = d);
  }

  // ---------- moving people ----------
  // Three balls in the air. step(dt, seconds per throw, height) then read balls[i] and hand(side).
  K.juggler = function (o) {
    var HOLD = 0.84, EMPTY = 2 - HOLD, FLY = 3 - HOLD, p0 = V(), p1 = V(), j = { beat: 0, balls: [V(), V(), V()], top: 0 };
    // s beats after a hand last threw: empty across the top from inside to outside, then scooping
    // the next ball round underneath, outside to inside.
    function handAt(sx, s, out) {
      var k = s < EMPTY ? s / EMPTY : (s - EMPTY) / HOLD, e = kit.ease(k);
      return s < EMPTY ? out.set(sx * kit.lerp(o.inner, o.outer, e), o.y + Math.sin(k * Math.PI) * 0.02, o.z) : out.set(sx * kit.lerp(o.outer, o.inner, e), o.y - Math.sin(k * Math.PI) * 0.11, o.z);
    }
    j.hand = function (sx, out) { return handAt(sx, ((j.beat - (sx > 0 ? 1 : 0)) % 2 + 2) % 2, out); };
    j.step = function (dt, beat, high) {
      j.beat += dt / beat;
      for (var i = 0; i < 3; i++) {
        var u = (j.beat - i) / 3, n = Math.floor(u), f = (u - n) * 3, from = (((n * 3 + i) % 2) + 2) % 2 ? 1 : -1, b = j.balls[i];
        if (f < FLY) {                                              // in the air: up and over to the other hand
          var k = f / FLY;
          b.lerpVectors(handAt(from, 0, p0), handAt(-from, EMPTY, p1), k);
          b.y += 4 * k * (1 - k) * high + o.lift;
        } else { handAt(-from, f - FLY + EMPTY, b); b.y += o.lift; }
      }
      j.top = j.balls[0].y > j.balls[1].y ? (j.balls[0].y > j.balls[2].y ? 0 : 2) : j.balls[1].y > j.balls[2].y ? 1 : 2;
    };
    return j;
  };

  var to = V(), pole = V(), aim = { dir: V(), up: V() }, p = V(), dn = V(0, -1, 0), q = null;
  function reach(g, side, x, y, z, px, py, pz, d, u) {
    to.set(x, y, z); pole.set(px, py, pz);
    if (d) { aim.dir.set(d[0], d[1], d[2]); aim.up.set(u[0], u[1], u[2]); }
    g.reach('arm' + side, to, pole, d ? aim : null);
  }
  function plant(g, side, x, y, z, tip) {
    var sx = side === 'L' ? -1 : 1;
    to.set(x, 0.11 + y, z); pole.set(sx * 0.25, 0, 1); aim.dir.set(sx * 0.2, -(tip || 0), 1); aim.up.set(0, 1, tip || 0);
    g.reach('leg' + side, to, pole, aim);
  }
  // Knees lift the skirt instead of coming through it.
  function billow(g, d) {
    var k = d.skirt;
    if (!k) return;
    var hips = g.rest.hips.at, pts = [];
    q = q || new THREE.Quaternion();
    both(function (sx, t) {
      [['shin', BODY.knee, 0.11], ['foot', BODY.ankle, 0.12]].forEach(function (j) {
        var v = g.pointOn(j[0] + t, at(sx, j[1]), V());
        v.applyMatrix4(g.matrixOf(g.bone.hips, MI).invert());
        pts.push([v.x, v.y + hips[1], v.z, j[2]]);
      });
    });
    for (var i = 0; i < 6; i++) {
      var a = (i + 0.5) / 6 * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a), push = 0;
      pts.forEach(function (o) {
        var depth = Math.max(0.12, k.top - o[1]), out = o[0] * ux + o[2] * uz + o[3], side = Math.abs(o[0] * uz - o[2] * ux), room = kit.lerp(k.r0, k.r1, Math.min(1, depth / (k.top - k.hem)));
        if (out > 0) push = Math.max(push, (Math.atan2(out, depth) - Math.atan2(room, depth)) * (1 - kit.ease((side - 0.16) / 0.4)));
      });
      if (push > 0) g.bone['sk' + i].quaternion.setFromAxisAngle(to.set(-uz, 0, ux), Math.min(1.1, push));
    }
  }
  var MI = new THREE.Matrix4();
  function smile(g, dt, more) {
    g.face(dt, Object.assign({ open: 0.95, low: 0.35, tilt: -0.05, brow: 0.35, browTilt: -0.15, mouth: 0.25, smile: 0.95, wide: 1, lookX: 0, lookY: 0.05 }, more));
  }

  // Every sort of villager there is, for sculpting ahead of time.
  K.folkDesigns = function () {
    var all = [];
    ['', 'sweep', 'juggle'].forEach(function (prop) {
      [['bun', 1], ['short', 0], ['cap', 0], ['braids', 1], ['scarf', 1]].forEach(function (h) { all.push(function () { return personDesign(!!h[1], h[0], prop); }); });
    });
    return [function () { return personDesign(false, 'helmet', 'guard'); }].concat(all);
  };

  // A villager. opts: { job: 'wave'|'juggle'|'dance'|'sweep'|'guard'|'clap', hat: 'tall'|'hood'|'cap'|undefined, dress: bool }
  K.buildFolk = function (r, opts) {
    opts = opts || {};
    var skin = r.pick(SKIN), cloth = r.pick(CLOTH), cloth2 = r.pick(CLOTH), hair = r.pick(HAIR), iris = r.pick(IRIS), job = opts.job || 'wave';
    if (cloth2 === cloth) cloth2 = CLOTH[(CLOTH.indexOf(cloth) + 3) % CLOTH.length];
    var dress = opts.dress === undefined ? (job === 'guard' ? false : r.chance(0.5)) : opts.dress;
    var top = opts.hat === 'tall' ? 'tall' : opts.hat === 'cap' ? 'cap' : job === 'guard' ? 'helmet' : dress ? r.pick(['bun', 'braids', 'scarf']) : r.pick(['short', 'cap']);
    var hats = r.pick([['#ff5d8f', '#fff3e0'], ['#48b8e8', '#ffd23f'], ['#9b7fff', '#b8f0a0']]);
    var prop = job === 'guard' || job === 'sweep' || job === 'juggle' ? job : '', design = personDesign(dress, top, prop);
    var g = K.puppet(design, { skin: skin, nose: shade(skin, 0.93), blush: '#' + new THREE.Color(skin).lerp(new THREE.Color('#ff5a5a'), 0.35).getHexString(), lip: '#' + new THREE.Color(skin).lerp(new THREE.Color('#7a1f2a'), 0.65).getHexString(),
      cloth: cloth, cloth2: cloth2, trim: shade(cloth, 0.62), hose: shade(cloth2, 0.5), hair: hair, iris: iris[0], irisEdge: iris[1], shoeL: '#5a3a24', shoeR: '#5a3a24', shoeL2: '#7a5232', shoeR2: '#7a5232', hatA: hats[0], hatB: hats[1] });
    var root = new THREE.Group(), tall = r.range(0.98, 1.14);
    root.add(g.group);
    g.group.scale.set(tall * r.range(0.97, 1.08), tall, tall * r.range(0.97, 1.08));
    var phase = r.range(0, 6), pace = r.range(0.85, 1.15), b = g.bone, jug = job === 'juggle' ? K.juggler({ inner: 0.12, outer: 0.34, y: 1.12, z: 0.4, lift: 0.1 }) : null;
    if (!q) q = new THREE.Quaternion();
    var party = 0;

    function update(dt, t, mood) {
      var tt = t * pace + phase, want = mood === 'party' && job !== 'guard' ? 1 : 0;
      party = dt > 0 ? K.damp(party, want, 4, dt) : want;
      var j = party > 0.5 ? 'dance' : job, breathe = Math.sin(tt * 1.9);
      g.begin();
      b.chest.scale.setScalar(1 + breathe * 0.01);
      b.hips.position.y -= 0.02;
      if (j === 'dance') {
        // Step, hop, step, hop, arms in the air.
        var bt = tt * 4.2, s = Math.sin(bt), hop = Math.abs(Math.cos(bt));
        b.root.rotation.y = Math.sin(tt * 1.05) * 0.8;
        b.root.position.y = hop * 0.09;
        b.hips.position.x += s * 0.07; b.hips.position.y -= (1 - hop) * 0.07;
        b.hips.rotation.z = -s * 0.09; b.spine.rotation.z = s * 0.14; b.chest.rotation.y = s * 0.22;
        b.head.rotation.set(-0.08, -s * 0.15, -s * 0.12);
        plant(g, 'L', -0.15, Math.max(0, s) * 0.22, Math.max(0, s) * 0.14, Math.max(0, s) * 0.5); plant(g, 'R', 0.15, Math.max(0, -s) * 0.22, Math.max(0, -s) * 0.14, Math.max(0, -s) * 0.5);
        both(function (sx, tg) {
          var w = Math.sin(bt * 0.5 + (sx > 0 ? 0 : 2.2));
          reach(g, tg, sx * (0.42 + w * 0.06), 1.86 + w * 0.2, 0.16, sx, -0.6, -0.5, [sx * 0.2, 1, 0.1], [-sx * 0.3, 0, 1]);
          g.grip(tg, 0.1);
        });
        smile(g, dt, { mouth: 0.6, low: 0.7, brow: 0.8 });
      } else if (j === 'juggle') {
        jug.step(dt, 0.34, 0.85);
        b.head.rotation.x = -0.22; b.hips.rotation.z = Math.sin(jug.beat * Math.PI) * 0.03; b.hips.position.y -= 0.03 + Math.abs(Math.sin(jug.beat * Math.PI / 2)) * 0.02;
        plant(g, 'L', -0.15, 0, 0); plant(g, 'R', 0.15, 0, 0.04);
        both(function (sx, tg) { jug.hand(sx, p); reach(g, tg, p.x, p.y, p.z, sx * 0.6, -1, -0.4, [-sx * 0.2, 0.2, 1], [sx, 0.2, 0]); g.grip(tg, 0.15); });
        smile(g, dt, { lookX: jug.balls[jug.top].x * 2, lookY: 0.8, mouth: 0.12 });
      } else if (j === 'sweep') {
        // The broom swishes; both hands follow its handle, and the body follows the hands.
        var sw = Math.sin(tt * 2.5), lift = Math.max(0, Math.cos(tt * 2.5)) * 0.06;
        b.spine.rotation.set(0.2, sw * -0.16, 0); b.chest.rotation.set(0.08, sw * -0.2, 0); b.head.rotation.set(0.12, sw * 0.1 + Math.sin(tt * 0.5) * 0.15, 0);
        b.hips.position.x += sw * -0.04;
        plant(g, 'L', -0.17, 0, 0.1); plant(g, 'R', 0.16, 0, -0.08);
        b.broom.position.set(0.06 - sw * 0.1, 1.52, 0.26);
        to.set(0.1 + sw * 0.42, 0.06 + lift, 0.86).sub(b.broom.position).normalize();
        b.broom.quaternion.setFromUnitVectors(dn, to);
        var hd = to.clone();
        var hx = b.broom.position;
        reach(g, 'L', hx.x + hd.x * 0.16, hx.y + hd.y * 0.16 - 0.02, hx.z + hd.z * 0.16 - 0.05, -0.8, -0.4, -0.4, [0.8, 0.1, 0.5], [-hd.x, -hd.y, -hd.z]);
        reach(g, 'R', hx.x + hd.x * 0.6 + 0.03, hx.y + hd.y * 0.6, hx.z + hd.z * 0.6 - 0.08, 0.8, -0.5, -0.4, [-0.5, -0.1, 0.8], [-hd.x, -hd.y, -hd.z]);
        g.grip('L', 0.8); g.grip('R', 0.8);
        smile(g, dt, { mouth: 0.08, lookY: -0.4, open: 0.8 });
      } else if (j === 'guard') {
        b.hips.position.x += Math.sin(tt * 0.5) * 0.02;
        b.head.rotation.y = Math.sin(tt * 0.4) * 0.4;
        plant(g, 'L', -0.16, 0, 0); plant(g, 'R', 0.16, 0, 0.02);
        b.cloth1.rotation.y = -0.5 + Math.sin(tt * 2.1) * 0.22; b.cloth2.rotation.y = Math.sin(tt * 2.1 - 1.1) * 0.5;
        reach(g, 'R', 0.4, 1.28, 0.2, 0.8, -0.8, -0.2, [0.1, 0.1, 1], [0, 1, 0]); g.grip('R', 0.85);
        g.pointOn('handR', design.hands.R.palm, p);
        b.pole.position.set(p.x + 0.055, 0, p.z);
        reach(g, 'L', -0.3, 1.02, 0.1, -0.9, 0, -0.6, [0.6, -0.5, 0.1], [0, 0.4, 1]); g.grip('L', 0.4);
        smile(g, dt, { mouth: 0, smile: 0.5, open: 0.85, brow: 0.1 });
      } else if (j === 'clap') {
        var c = Math.abs(Math.sin(tt * 7)), h = Math.abs(Math.sin(tt * 3.5));
        b.hips.position.y -= h * 0.04; b.head.rotation.z = Math.sin(tt * 3.5) * 0.07;
        plant(g, 'L', -0.14, 0, 0); plant(g, 'R', 0.14, 0, 0);
        both(function (sx, tg) { reach(g, tg, sx * (0.045 + c * 0.16), 1.36, 0.36, sx, -0.8, -0.2, [-sx * 0.2, 0.7, 0.6], [-sx * 0.1, 0.6, -0.8]); g.grip(tg, 0.05); });
        smile(g, dt, { mouth: 0.5, low: 0.6 });
      } else {                                       // hello!
        var w = Math.sin(tt * 6.5);
        b.hips.position.x -= 0.03; b.spine.rotation.z = 0.05; b.chest.rotation.z = -0.03 + w * 0.012;
        b.head.rotation.set(-0.06, Math.sin(tt * 0.6) * 0.1, Math.sin(tt * 1.5) * 0.07 - 0.04);
        plant(g, 'L', -0.13, 0, 0); plant(g, 'R', 0.16, 0, 0.05);
        reach(g, 'R', 0.42 + w * 0.07, 1.83, 0.16, 0.9, -0.8, -0.2, [0.1 + w * 0.5, 1, 0.1], [-0.5, 0, 1]); g.grip('R', 0.02);
        reach(g, 'L', -0.27, 1.06, 0.12, -1, 0.1, -0.5, [0.6, -0.5, 0.1], [0, 0.4, 1]); g.grip('L', 0.4);
        smile(g, dt, { mouth: 0.35 + 0.2 * Math.sin(tt * 2.1) });
      }
      if (jug) for (var i = 0; i < 3; i++) {
        var ball = b['ball' + i];
        if (j === 'juggle') ball.position.copy(jug.balls[i]); else ball.scale.setScalar(0.001);
      }
      if (j !== 'sweep' && b.broom) b.broom.scale.setScalar(0.001);
      billow(g, design);
      g.swing(dt);
    }
    update(0, 0);
    return { group: root, height: top === 'tall' ? 4.6 : 2.5, update: update, dispose: function () { g.dispose(); kit.dispose(root); } };
  };
  K.folkDesign = personDesign;
  // Shared with the knight.
  K.people = { BODY: BODY, both: both, at: at, faceLumps: faceLumps, addFace: addFace, handsOf: handsOf, belt: belt };

  // ---------- the Crazy Princess ----------
  // Wild hair, a crown on sideways, odd boots, and a lot of dancing.
  K.princessDesign = K.design(function () {
    var o = BODY, d = K.biped(o), r = QQ.rng.create(QQ.rng.hash('princess')), face = faceLumps();
    d.id = 'princess';
    [[-0.05, 1.86], [0.05, 1.865], [-0.085, 1.84], [0.09, 1.842], [0.0, 1.885]].forEach(function (f) { face.push({ ball: [f[0], f[1], 0.23], r: 0.011, c: 'freckle', paint: true, edge: 0.01 }); });
    var bodice = [{ ball: [0, 1.36, 0.0], r: [0.19, 0.17, 0.145], c: 'bodice', b: 'chest' }, { ball: [0, 1.12, 0.0], r: [0.15, 0.16, 0.128], c: 'bodice', b: 'spine', k: 0.08 }, { ball: [0, 1.51, 0.0], r: [0.17, 0.055, 0.12], c: 'cream', b: 'chest', k: 0.02 }];
    var arms = [];
    both(function (sx, t) {
      arms.push({ limb: at(sx, o.shoulder), to: at(sx, o.elbow), r: [0.06, 0.052], c: 'skin', b: 'arm' + t }, { limb: at(sx, o.elbow), to: at(sx, o.wrist), r: [0.052, 0.042], c: 'skin', b: 'fore' + t });
      for (var i = 0; i < 5; i++) { var a = i / 5 * Math.PI * 2; bodice.push({ ball: [0.235 * sx + Math.cos(a) * 0.05, 1.42 + Math.sin(a) * 0.05, Math.sin(a + 1) * 0.06], r: 0.085, c: 'sleeve', b: 'arm' + t, k: 0.025 }); }        // puffy sleeves
    });
    var sk = skirt(d, 1.0, 0.24, 0.2, 0.62, 'dress');
    [['#7affd4', -0.3, 0.8, 0.36, 0.07], ['trim', 0.2, 0.62, 0.5, 0.08], ['#48dbfb', 0.02, 0.86, 0.36, 0.055], ['#ffe066', -0.12, 0.5, 0.56, 0.08], ['#7affd4', 0.42, 0.5, 0.36, 0.075], ['trim', -0.5, 0.48, 0.22, 0.08], ['#48dbfb', 0.5, 0.7, -0.1, 0.07], ['trim', 0.1, 0.6, -0.52, 0.09], ['#7affd4', -0.36, 0.66, -0.3, 0.08]]
      .forEach(function (s) { sk.push({ ball: [s[1], s[2], s[3]], r: s[4], c: s[0], paint: true, edge: 0.012 }); });
    var under = skirt({ bones: [], springs: [] }, 0.8, 0.17, 0.2, 0.56, 'cream').filter(function (l) { return !l.paint; });       // a frill peeping out
    under.push({ slab: [0, 0.8, 0], s: [3, 0.86, 3], r: 0.01, cut: true, k: 0.02 });
    // Wild, wild hair, in swinging clumps.
    var hair = [{ ball: [0, 1.96, -0.05], r: [0.255, 0.225, 0.245], c: 'hairA', b: 'head' }], cols = ['hairA', 'hairB', 'hairC'];
    for (var c = 0; c < 9; c++) {
      var a = -2.6 + c * 0.65, up = 0.5 + 0.5 * Math.sin(c * 2.4), sx = Math.sin(a), cz = -Math.cos(a), from = [sx * 0.19, 1.98 + up * 0.1, cz * -0.02 - 0.06 - Math.abs(Math.cos(a)) * 0.1];
      if (Math.abs(a) < 0.9) from = [sx * 0.15, 2.12, -0.04];
      var name = 'curl' + c, dir = [sx * 0.9, Math.abs(a) < 1.4 ? 0.75 : 0.1 - up * 0.3, Math.abs(a) < 1.4 ? -0.1 : -0.45], tip = from.slice();
      d.bones.push([name, 'head', from]);
      for (var n = 0; n < 4; n++) {
        tip = [from[0] + dir[0] * (n + 1) * 0.075 + Math.sin(n * 2 + c) * 0.035, from[1] + dir[1] * (n + 1) * 0.075 + Math.cos(n * 2.4 + c) * 0.03, from[2] + dir[2] * (n + 1) * 0.075];
        hair.push({ ball: tip, r: 0.105 - n * 0.015 + r.range(0, 0.02), c: cols[(c + (n > 1 ? 1 : 0)) % 3], b: name, k: 0.035 });
      }
      d.springs.push({ b: name, tip: tip, stiff: 90, damp: 4.5, sag: 1 });
    }
    both(function (s) { hair.push({ limb: [0.03 * s, 2.1, 0.15], to: [0.2 * s, 2.0, 0.1], r: [0.06, 0.05], c: 'hairB', b: 'head', k: 0.04 }, { limb: [0.22 * s, 1.97, 0.06], to: [0.25 * s, 1.78, 0.04], r: [0.05, 0.025], c: 'hairC', b: 'head', k: 0.04 }); });
    d.layers.push({ h: 0.026, rough: 0.6, fuzz: 0.15, lumps: face }, { h: 0.022, k: 0.04, rough: 0.6, fuzz: 0.15, lumps: arms.concat(handsOf(d)) }, { h: 0.03, k: 0.06, rough: 0.85, fuzz: 0.4, lumps: bodice },
      { h: 0.042, k: 0.08, rough: 0.85, fuzz: 0.5, lumps: sk }, { h: 0.046, k: 0.08, rough: 0.9, fuzz: 0.5, lumps: under }, { h: 0.03, k: 0.04, rough: 0.85, fuzz: 0.7, lumps: hair },
      { h: 0.03, k: 0.04, rough: 0.8, lumps: legLumps(o, [0.08, 0.06, 0.05], 'tights') }, { h: 0.028, k: 0.04, rough: 0.35, lumps: shoes(o, 0.42) });
    // Under-frill shares the skirt's bones.
    d.bits.push(K.bit({ g: new THREE.TorusGeometry(0.5, 0.055, 8, 30), c: 'trim', p: [0, 1.04, 0], s: [0.36, 0.31, 0.6], r: [Math.PI / 2, 0, 0] }, 'hips', { rough: 0.5 }));
    // The crown, on sideways.
    d.bones.push(['crown', 'head', [0.15, 2.14, 0.02]]);
    var rim = [[0.135, -0.04], [0.15, -0.045], [0.155, 0.03], [0.14, 0.03], [0.135, -0.04]].map(function (v) { return new THREE.Vector2(v[0], v[1]); }), C0 = [0.17, 2.25, 0.02], tilt = [0.1, 0, -0.55];
    var place = new THREE.Matrix4().compose(V(C0[0], C0[1], C0[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt[0], tilt[1], tilt[2])), V(1, 1, 1));
    function onCrown(part, opts) {
      var bit = K.bit(part, 'crown', opts), v = V(), nm = new THREE.Matrix3().getNormalMatrix(place);
      for (var i = 0; i < bit.position.length; i += 3) {
        v.fromArray(bit.position, i).applyMatrix4(place).toArray(bit.position, i);
        v.fromArray(bit.normal, i).applyMatrix3(nm).normalize().toArray(bit.normal, i);
      }
      d.bits.push(bit);
    }
    onCrown({ g: new THREE.LatheGeometry(rim, 30), c: 'gold' }, { rough: 0.22, metal: 0.85 });
    for (var k = 0; k < 6; k++) {
      var ca = k / 6 * Math.PI * 2;
      onCrown({ g: 'cone', c: 'gold', p: [Math.sin(ca) * 0.146, 0.085, Math.cos(ca) * 0.146], s: [0.075, 0.13, 0.03], r: [0, ca, 0] }, { rough: 0.22, metal: 0.85 });
      onCrown({ g: 'round', c: 'gold', p: [Math.sin(ca) * 0.146, 0.155, Math.cos(ca) * 0.146], s: 0.034 }, { rough: 0.22, metal: 0.85 });
      onCrown({ g: 'round', c: k % 2 ? '#e8303a' : '#3fb4e8', p: [Math.sin(ca + 0.52) * 0.154, -0.005, Math.cos(ca + 0.52) * 0.154], s: 0.036 }, { rough: 0.1 });
    }
    d.springs.push({ b: 'crown', tip: [0.22, 2.38, 0.02], stiff: 140, damp: 5, sag: 0 });
    addFace(d, face, { eye: 0.066, lash: 0.11 });
    d.mouth.w = 0.1; d.mouth.h = 0.11;
    d.palette = { skin: '#f2c6a0', nose: '#eab48c', blush: '#ff9a90', freckle: '#d99a70', dress: '#ff7ac8', bodice: '#b45ad0', sleeve: '#ff9fd8', cream: '#fff4fb', trim: '#ffd23f', gold: '#ffcf45', hairA: '#ff7f3d', hairB: '#ff5d7a', hairC: '#ffa83d', hair: '#d8582a',
      tights: '#8ad0ff', shoeL: '#3fbf5a', shoeL2: '#b8f0a0', shoeR: '#e8303a', shoeR2: '#ffffff', iris: '#2fa05a', irisEdge: '#155a2c', lip: '#b02a4a' };
    return d;
  });
  K.buildPrincess = function () {
    var g = K.puppet(K.princessDesign()), b = g.bone, root = new THREE.Group();
    root.add(g.group);
    g.group.scale.setScalar(1.18);
    function update(dt, t) {
      // Round and round and hop and wave: she's having the best day.
      var bar = (t * 0.22) % 1, spinT = Math.min(1, Math.max(0, (bar - 0.72) / 0.22)), spin = kit.ease(spinT) * Math.PI * 2, bt = t * 4.6, s = Math.sin(bt), hop = Math.abs(Math.cos(bt)), air = Math.sin(spinT * Math.PI);
      g.begin();
      b.root.rotation.y = spin + Math.sin(t * 0.9) * 0.3 * (1 - air);
      b.root.position.y = hop * 0.12 * (1 - air) + air * 0.3;
      b.hips.position.x += s * 0.07 * (1 - air); b.hips.position.y -= 0.03 + (1 - hop) * 0.07 * (1 - air);
      b.hips.rotation.z = -s * 0.1; b.spine.rotation.z = s * 0.16; b.chest.rotation.set(-0.05, s * 0.2, 0);
      b.head.rotation.set(-0.06, -s * 0.12, -s * 0.16);
      plant(g, 'L', -0.15, Math.max(0, s) * 0.22, Math.max(0, s) * 0.16, Math.max(0, s) * 0.6); plant(g, 'R', 0.15, Math.max(0, -s) * 0.22, Math.max(0, -s) * 0.16, Math.max(0, -s) * 0.6);
      var w = Math.sin(t * 8);
      reach(g, 'R', 0.44 + w * 0.08 * (1 - air), 1.9, 0.12, 1, -0.6, -0.3, [0.1 + w * 0.5, 1, 0.1], [-0.5, 0, 1]); g.grip('R', 0.02);
      reach(g, 'L', -0.5 + air * 0.1, 1.18 + air * 0.7 + s * 0.08, 0.2, -1, -0.5, -0.4, [-0.7, 0.2 + air, 0.3], [0, 0.6, 0.8]); g.grip('L', 0.15);
      g.face(dt, { open: 1.05, low: 0.45, tilt: -0.15, brow: 0.9, browTilt: -0.2, mouth: 0.7 + 0.2 * Math.sin(t * 3), smile: 1, wide: 1.1, lookX: 0, lookY: 0.1 });
      billow(g, K.princessDesign());
      g.swing(dt);
    }
    update(0, 0);
    return { group: root, height: 3.2, update: update, dispose: function () { g.dispose(); kit.dispose(root); } };
  };
})(globalThis.QQ = globalThis.QQ || {});
