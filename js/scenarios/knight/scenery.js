// Things that stand beside the road: haystacks, ponds with ducks on, snowmen, pumpkins,
// toadstools, lampposts, lollipops, balloons and windmills. (Trees, bushes and rocks are premade,
// see country.js; sheep and cows are in animals.js.)
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit, B = K.build;
  var S = K.scenery = {};
  function dice(s) { return QQ.rng.create(QQ.rng.hash('scenery:' + s)); }
  function both(f) { f(-1); f(1); }
  // A run of short rods through the points.
  function tube(c, pts, r, g) { var out = []; for (var i = 1; i < pts.length; i++) out.push(kit.seg(c, pts[i - 1], pts[i], typeof r === 'number' ? r : kit.lerp(r[0], r[1], i / pts.length), g || 'cyl6')); return out; }

  // A smooth rod through the points, lighter than a run of short ones.
  function cord(c, pts, r, n) { return { g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })), n || 14, r, 5), c: c }; }

  // ---------- plain shapes: each returns kit parts for an instanced mesh ----------
  var PARTS = {
    hay: function () {                                   // a round bale, rolled up, with loose straws
      var r = dice('hay'), out = [{ g: B.lathe([[0, -0.8], [0.66, -0.8], [0.76, -0.74], [0.79, -0.4], [0.775, 0], [0.79, 0.4], [0.76, 0.74], [0.66, 0.8], [0, 0.8]], 30), c: '#dcb550', p: [0, 0.77, 0], r: [0, 0, Math.PI / 2] }];
      both(function (s) { for (var i = 0; i < 4; i++) out.push({ g: new THREE.TorusGeometry(0.14 + i * 0.16, 0.035, 5, 26), c: i % 2 ? '#f0d27c' : '#c79a38', p: [s * 0.8, 0.77, 0], r: [0, Math.PI / 2, 0], s: [1, 1, 0.8] }); });
      [-0.42, 0.42].forEach(function (x) { out.push({ g: new THREE.TorusGeometry(0.79, 0.014, 5, 34), c: '#9a6a34', p: [x, 0.77, 0], r: [0, Math.PI / 2, 0] }); });
      for (var i = 0; i < 46; i++) { var a = r.range(0, 6.28), x = r.range(-0.78, 0.78), l = r.range(0.1, 0.24), q = 0.78; out.push(kit.seg(r.pick(['#f2d888', '#e6c35a', '#c79a38']), [x, 0.77 + Math.cos(a) * q, Math.sin(a) * q], [x + r.range(-0.12, 0.12), 0.77 + Math.cos(a + 0.12) * (q + l * 0.5), Math.sin(a + 0.12) * (q + l * 0.5)], 0.009, 'cone4')); }
      for (i = 0; i < 16; i++) { a = r.range(0, 6.28); q = r.range(0.7, 1.15); out.push(kit.seg('#d9b552', [Math.sin(a) * q, 0.21, Math.cos(a) * q], [Math.sin(a + 0.4) * (q + 0.2), 0.215, Math.cos(a + 0.4) * (q + 0.2)], 0.012, 'cone4')); }
      return out;
    },
    reeds: function () {                                 // bulrushes
      var r = dice('reeds'), out = [];
      for (var i = 0; i < 15; i++) { var a = r.range(0, 6.28), q = r.range(0, 0.42), h = r.range(0.7, 1.35), x = Math.sin(a) * q, z = Math.cos(a) * q, b = r.range(0.08, 0.34); var gc = r.pick(['#6a9a4a', '#7aaa52', '#5c8c42']), mid = [x + Math.sin(a) * b * 0.3, h * 0.6, z + Math.cos(a) * b * 0.3]; out.push(kit.seg(gc, [x, 0, z], mid, 0.017, 'cyl6'), kit.seg(gc, mid, [x + Math.sin(a) * b, h, z + Math.cos(a) * b], 0.017, 'cone4')); }
      for (i = 0; i < 4; i++) { a = i * 1.7; x = Math.sin(a) * 0.2; z = Math.cos(a) * 0.2; h = 1.25 + (i % 3) * 0.16; out.push(kit.seg('#6f9a4a', [x, 0, z], [x * 1.4, h, z * 1.4], 0.014, 'cyl6'), { g: B.lathe([[0, -0.17], [0.045, -0.15], [0.055, 0], [0.045, 0.15], [0, 0.17]], 10), c: '#7a4a24', p: [x * 1.4, h + 0.12, z * 1.4] }, kit.seg('#c9a86a', [x * 1.4, h + 0.28, z * 1.4], [x * 1.4, h + 0.42, z * 1.4], 0.008, 'cyl6')); }
      return out;
    },
    pumpkins: function () {
      var out = [];
      function pumpkin(x, z, s, c, turn) {
        var g = B.lathe([[0.02, 0.6], [0.14, 0.68], [0.3, 0.66], [0.45, 0.52], [0.51, 0.34], [0.45, 0.14], [0.3, 0.02], [0.02, 0.04]].reverse(), 40, 12), P = g.attributes.position;
        for (var i = 0; i < P.count; i++) { var a = Math.atan2(P.getX(i), P.getZ(i)), k = 1 - 0.13 * Math.pow(1 - Math.abs(Math.sin(a * 5)), 2.2); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
        g.computeVertexNormals();
        out = out.concat(B.put([{ g: g, c: c }].concat(tube('#5d7f32', [[0, 0.58, 0], [0.02, 0.74, 0.02], [0.1, 0.84, 0.05]], [0.06, 0.04], 'cyl6')), [x, 0.12, z], [0.06, turn, 0.04], s));
      }
      pumpkin(0, 0, 1.15, '#f0852a', 0.2); pumpkin(0.92, 0.45, 0.78, '#e4701c', 1.9); pumpkin(-0.7, 0.62, 0.56, '#f6a23c', 4);
      out = out.concat(tube('#5d7f32', [[0.1, 0.22, 0.6], [0.45, 0.24, 0.95], [0.2, 0.23, 1.2], [-0.25, 0.23, 1.15]], 0.025));
      [[0.5, 0.98, 0.3], [-0.2, 1.18, 2], [-1.05, 0.2, 4]].forEach(function (l) { out.push({ g: 'round', c: '#5f9a40', p: [l[0], 0.32, l[1]], s: [0.46, 0.06, 0.4], r: [0.2, l[2], 0.15] }, kit.seg('#5d7f32', [l[0], 0.2, l[1]], [l[0], 0.31, l[1]], 0.018, 'cyl6')); });
      return out;
    },
    mushrooms: function (night) {                        // spotted toadstools
      var out = [], r = dice('toadstools');
      function shroom(x, z, s, cap, lean) {
        var p = [{ g: B.lathe([[0.2, 0], [0.16, 0.12], [0.105, 0.35], [0.1, 0.6], [0.12, 0.7], [0, 0.7]], 14, 7), c: '#f6eeda' }, { g: B.lathe([[0.105, 0.5], [0.2, 0.47], [0.21, 0.45], [0.1, 0.54]], 20), c: '#e6dabf' },
          { g: B.lathe([[0.02, 0.66], [0.36, 0.64], [0.44, 0.65], [0.45, 0.7], [0.4, 0.84], [0.26, 0.98], [0.1, 1.04], [0, 1.05]], 24, 11), c: cap }, { g: B.lathe([[0, 0.655], [0.4, 0.638], [0.41, 0.648]], 28), c: '#f3e3c0' }];
        for (var i = 0; i < 9; i++) { var a = i * 2.4, v = 0.15 + 0.8 * (i / 9), q = 0.43 * Math.sin(v * 1.35), y = 0.68 + 0.36 * Math.cos(v * 1.4); p.push({ g: 'ball0', c: night ? '#eafff6' : '#fffaf0', p: [Math.sin(a) * q, y, Math.cos(a) * q], s: [0.1 - v * 0.03, 0.035, 0.1 - v * 0.03], r: [Math.cos(a) * v, 0, -Math.sin(a) * v] }); }
        out = out.concat(B.put(p, [x, 0.17, z], [lean, r.range(0, 6), lean * 0.6], s));
      }
      shroom(0, 0, 1.05, night ? '#b9a6ff' : '#e23a48', 0.05); shroom(0.62, 0.3, 0.68, night ? '#8af2d4' : '#f08a3c', -0.14); shroom(-0.45, 0.45, 0.46, night ? '#ff9ad5' : '#e23a48', 0.16);
      return out;
    },
    lamppost: function () {                              // the arm reaches toward +x
      var iron = '#3c3640', out = [{ g: B.lathe([[0.17, 0], [0.17, 0.08], [0.11, 0.14], [0.1, 0.3], [0.062, 0.42], [0.05, 2.2], [0.075, 2.24], [0.075, 2.3], [0.04, 2.34], [0.035, 2.72], [0.06, 2.76], [0, 2.86]], 16), c: iron }];
      out = out.concat(tube(iron, [[0, 2.55, 0], [0.16, 2.68, 0], [0.34, 2.7, 0], [0.5, 2.62, 0], [0.55, 2.5, 0]], 0.022), tube(iron, [[0.03, 2.2, 0], [0.2, 2.34, 0], [0.26, 2.5, 0], [0.2, 2.62, 0]], 0.014));
      out.push({ g: 'cone6', c: iron, p: [0.55, 2.43, 0], s: [0.42, 0.15, 0.42] }, { g: 'cyl6', c: iron, p: [0.55, 2.02, 0], s: [0.3, 0.05, 0.3] });
      for (var i = 0; i < 6; i++) { var a = i * 1.0472; out.push(kit.seg(iron, [0.55 + Math.sin(a) * 0.135, 2.03, Math.cos(a) * 0.135], [0.55 + Math.sin(a) * 0.175, 2.37, Math.cos(a) * 0.175], 0.012, 'cyl6')); }
      return out;
    },
    lamp: function () { return [{ g: B.lathe([[0, 2.05], [0.115, 2.05], [0.15, 2.36], [0, 2.36]], 12), c: '#ffcf6a' }, { g: 'round', c: '#fff2c0', p: [0.55, 2.2, 0], s: [0.1, 0.2, 0.1] }].map(function (p, i) { if (!i) p.p = [0.55, 0, 0]; return p; }); },
    balloon: function () {
      var out = [{ g: B.lathe([[0.03, -0.72], [0.13, -0.62], [0.36, -0.36], [0.52, 0.02], [0.53, 0.28], [0.42, 0.54], [0.22, 0.68], [0, 0.72]], 30, 18), c: '#ffffff' }, { g: 'cone6', c: '#e4e4e4', p: [0, -0.77, 0], s: [0.15, 0.12, 0.15] }], pts = [];
      for (var i = 0; i <= 9; i++) pts.push([Math.sin(i * 0.9) * 0.07, -0.8 - i * 0.22, Math.cos(i * 0.7) * 0.05]);
      return out.concat(tube('#f2ece0', pts, 0.011));
    },
    // Lollipops and candy canes. v: which.
    candy: function (night, v) {
      var out = [], i, a, pair = [['#ff7ab8', '#fff4fa'], ['#62c8f2', '#f4fcff'], ['#ffc93a', '#fffbe8'], ['#e8364a', '#ffffff'], ['#9b7fff', '#fbf6ff']][v];
      if (v < 3) {
        for (i = 0; i < 12; i++) out.push({ g: 'cyl6', c: i % 2 ? pair[1] : pair[0], p: [0, 0.12 + i * 0.22, 0], s: [0.17, 0.222, 0.17] });
        out.push({ g: B.lathe([[0, -0.2], [0.8, -0.2], [1.03, -0.14], [1.12, 0], [1.03, 0.14], [0.8, 0.2], [0, 0.2]], 40, 10), c: pair[0], p: [0, 3.6, 0], r: [Math.PI / 2, 0, 0] });
        both(function (s) { for (var arm = 0; arm < 3; arm++) { var pts = []; for (i = 0; i <= 16; i++) { a = arm * 2.0944 + i * 0.26 * s; var q = 0.06 + i * 0.061; pts.push([Math.cos(a) * q, 3.6 + Math.sin(a) * q, s * (0.185 - Math.max(0, q - 0.75) * 0.2)]); } out.push(cord(pair[1], pts, 0.075, 20), { g: 'ball0', c: pair[1], p: pts[16], s: 0.15 }); } });
      } else {
        var line = [];
        for (i = 0; i <= 14; i++) line.push([0, i * 0.2, 0]);
        for (i = 1; i <= 14; i++) { a = i / 14 * Math.PI * 1.08; line.push([0.62 - Math.cos(a) * 0.62, 2.8 + Math.sin(a) * 0.62, 0]); }
        for (i = 1; i < line.length; i++) out.push(kit.seg(i % 4 < 2 ? pair[0] : pair[1], line[i - 1], line[i], 0.17, 'cyl6'), { g: 'ball0', c: i % 4 < 2 ? pair[0] : pair[1], p: line[i], s: 0.345 });
        out.push({ g: 'round', c: '#5ed68a', p: [0.12, 1.5, 0.2], s: [0.5, 0.26, 0.16], r: [0, 0, 0.5] }, { g: 'round', c: '#5ed68a', p: [-0.16, 1.5, 0.2], s: [0.5, 0.26, 0.16], r: [0, 0, -0.5] }, { g: 'round', c: '#4cc47a', p: [0, 1.5, 0.24], s: 0.2 });
      }
      return out;
    }
  };
  S.variants = { candy: 5 };
  S.parts = function (name, night, v) { return PARTS[name] ? PARTS[name](night, v || 0) : null; };

  // ---------- sculpted ones: { geometry } to draw with K.clay() ----------
  var DESIGNS = {
    snowman: K.design(function () {
      var d = { id: 'snowman', bones: [['root', null, [0, 0, 0]]], layers: [], bits: [], springs: [], limbs: {} };
      d.layers.push({ h: 0.08, k: 0.05, rough: 0.9, fuzz: 0.6, lumps: [{ ball: [0, 0.6, 0], r: [0.74, 0.66, 0.72], c: 'snow', b: 'root' }, { ball: [0, 1.42, 0.02], r: [0.52, 0.48, 0.5], c: 'snow', b: 'root', k: 0.07 }, { ball: [0, 2.05, 0.03], r: [0.37, 0.35, 0.36], c: 'snow', b: 'root', k: 0.05 }, { ball: [0, 0.08, 0], r: [0.98, 0.14, 0.95], c: 'snow', b: 'root', k: 0.16 }, { slab: [0, -0.15, 0], s: [3, 0.3, 3], r: 0.01, cut: true, k: 0.02 }] });
      // A woolly scarf with its end hanging down.
      d.layers.push({ h: 0.045, k: 0.03, rough: 0.95, fuzz: 1, lumps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { var a = i * 0.628, b = a + 0.628; return { limb: [Math.sin(a) * 0.36, 1.78 + Math.sin(a * 2) * 0.015, 0.03 + Math.cos(a) * 0.36], to: [Math.sin(b) * 0.36, 1.78 + Math.sin(b * 2) * 0.015, 0.03 + Math.cos(b) * 0.36], r: 0.1, c: i % 2 ? 'red' : 'cream', b: 'root' }; })
        .concat([{ limb: [0.2, 1.74, 0.4], to: [0.28, 1.42, 0.53], r: [0.1, 0.1], c: 'red', b: 'root' }, { limb: [0.28, 1.42, 0.53], to: [0.31, 1.26, 0.53], r: [0.1, 0.11], c: 'cream', b: 'root' }]) });
      function bit(g, c, p, s, r, o) { d.bits.push(K.bit({ g: g, c: c, p: p, s: s, r: r }, 'root', o)); }
      both(function (s) {
        bit('round', 'coal', [0.13 * s, 2.14, 0.355], [0.085, 0.1, 0.06], null, { rough: 0.35 });
        var A = [0.48 * s, 1.5, 0.05], E = [0.98 * s, 1.86, 0.16];
        d.bits.push(K.bit(kit.seg('twig', A, E, 0.032, 'taper'), 'root', { rough: 0.9 }), K.bit(kit.seg('twig', E, [1.16 * s, 2.06, 0.14], 0.018, 'taper'), 'root'), K.bit(kit.seg('twig', E, [1.2 * s, 1.88, 0.24], 0.018, 'taper'), 'root'), K.bit(kit.seg('twig', [0.8 * s, 1.73, 0.12], [0.86 * s, 1.98, 0.08], 0.016, 'taper'), 'root'));
      });
      for (var i = 0; i < 6; i++) { var a = (i - 2.5) * 0.28; bit('ball0', 'coal', [Math.sin(a) * 0.32, 1.955 - Math.cos(a) * 0.055 + 0.03, 0.03 + Math.cos(a) * 0.345], 0.045, null, { rough: 0.35 }); }
      [1.64, 1.42, 1.2].forEach(function (y, i) { bit('round', 'coal', [0, y, [0.5, 0.53, 0.5][i]], 0.09, null, { rough: 0.35 }); });
      bit(B.lathe([[0.065, 0], [0.06, 0.06], [0.064, 0.09], [0.05, 0.16], [0.053, 0.19], [0.035, 0.28], [0, 0.42]], 12), 'carrot', [0, 2.06, 0.34], 1, [Math.PI / 2, 0, 0], { rough: 0.7 });
      bit(B.lathe([[0, 0], [0.5, 0], [0.52, 0.03], [0.5, 0.06], [0.31, 0.07], [0.29, 0.1], [0.28, 0.42], [0.3, 0.47], [0.28, 0.5], [0, 0.5]], 28), 'hat', [0.03, 2.3, 0], 1, [-0.06, 0, -0.13], { rough: 0.6 });
      bit(new THREE.CylinderGeometry(0.295, 0.31, 0.09, 24), 'red', [0.045, 2.42, 0.0], 1, [-0.06, 0, -0.13], { rough: 0.8 });
      d.palette = { snow: '#fbfdff', red: '#d8344c', cream: '#fff3e0', coal: '#26222c', twig: '#6e4a2c', carrot: '#f5862a', hat: '#2f2a3c' };
      return d;
    })
  };
  var frozen = {};
  S.sculpted = function (name) {
    if (!DESIGNS[name]) return null;
    if (!frozen[name]) {
      var p = K.puppet(DESIGNS[name]());
      p.begin();
      frozen[name] = K.freeze(p);
      frozen[name].userData.shared = true;
      p.dispose();
    }
    return frozen[name];
  };

  // ---------- ones that move: { group, update(dt, t), dispose() } ----------
  // A pond with lilies, bulrushes, and ducks paddling about on it.
  S.pond = function (r, night) {
    var g = new THREE.Group(), parts = [], i, a, W = 3.5, D = 2.35, ducks = [];
    var shape = []; for (i = 0; i < 40; i++) { a = i / 40 * Math.PI * 2; shape.push(1 + 0.07 * Math.sin(a * 2 + 1) + 0.06 * Math.sin(a * 3) + 0.03 * Math.sin(a * 5 + 2)); }
    function edge(a) { var f = ((a / (Math.PI * 2)) % 1 + 1) % 1 * 40, i0 = Math.floor(f) % 40; return kit.lerp(shape[i0], shape[(i0 + 1) % 40], f - Math.floor(f)); }
    var P = [0, 0, 0], I = [];
    for (i = 0; i < 40; i++) { a = i / 40 * Math.PI * 2; P.push(Math.sin(a) * W * shape[i], 0, Math.cos(a) * D * shape[i]); I.push(0, i + 1, (i + 1) % 40 + 1); }
    var water = new THREE.BufferGeometry();
    water.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); water.setIndex(I); water.computeVertexNormals();
    var m = new THREE.Mesh(water, B.waterMat(night ? '#3a4f96' : '#3f9ad0', { height: 0.3, scale: 1.1 }));
    m.position.y = 0.07; m.receiveShadow = true;
    g.add(m);
    for (i = 0; i < 30; i++) {                           // a bank of pebbles and mud
      a = i / 30 * Math.PI * 2 + r.range(-0.05, 0.05); var k = edge(a) * r.range(0.99, 1.06), s = r.range(0.28, 0.62);
      parts.push({ g: 'ball0', c: B.shade(night ? '#6a6a86' : '#a59c88', r.range(0.75, 1.15)), p: [Math.sin(a) * W * k, 0.04, Math.cos(a) * D * k], s: [s * 1.2, s * 0.62, s], r: [0, r.range(0, 3), r.range(-0.2, 0.2)] });
    }
    [[-1.4, 0.9, 0.9], [-0.7, 1.25, 0.6], [1.7, -0.9, 0.8], [2.1, -0.35, 0.55]].forEach(function (l, i) {
      var pad = new THREE.CircleGeometry(0.5, 22, 0.25, 5.8).rotateX(-Math.PI / 2);
      parts.push({ g: pad, c: i % 2 ? '#4f9a3f' : '#5fae4a', p: [l[0], 0.095, l[1]], s: l[2], r: [0, i * 1.9, 0] });
      if (i % 2 === 0) for (var q = 0; q < 12; q++) { var b = q * 0.5236 + (q > 5 ? 0.26 : 0), up = q > 5 ? 0.9 : 0.45; parts.push({ g: 'round', c: q > 5 ? '#ffd0e4' : '#ff9cc4', p: [l[0] + Math.sin(b) * 0.1, 0.16 + up * 0.06, l[1] + Math.cos(b) * 0.1], s: [0.08, 0.04, 0.22], r: [-up, b, 0] }); }
    });
    [[-2.9, -1.3], [3.0, 1.0]].forEach(function (p) { parts = parts.concat(B.put(PARTS.reeds(), [p[0], 0, p[1]], r.range(0, 6), 1.15)); });
    g.add(kit.mesh(parts));
    for (i = 0; i < 3; i++) { var d = K.puppet(K.duckDesign(), i ? { duck: '#f2c94c', bill: '#e8873a' } : { duck: '#fbf8f0', bill: '#f2913a' }); d.group.scale.setScalar(i ? 0.62 : 1.15); d.lag = i * 0.42; g.add(d.group); ducks.push(d); }
    var ph = r.range(0, 9), dir = r.chance(0.5) ? 1 : -1;
    return {
      group: g,
      update: function (dt, t) {
        ducks.forEach(function (d, i) {                   // mother in front, ducklings behind
          var a = dir * (t * 0.22 + ph - d.lag), x = Math.sin(a) * W * 0.6, z = Math.cos(a) * D * 0.55, hx = Math.cos(a) * W * 0.6 * dir, hz = -Math.sin(a) * D * 0.55 * dir;
          d.group.position.set(x, 0.05 + Math.sin(t * 2.4 + i) * 0.014, z);
          d.group.rotation.y = Math.atan2(hx, hz);
          d.begin();
          d.bone.root.rotation.z = Math.sin(t * 5 + i) * 0.05;
          d.bone.head.rotation.y = Math.sin(t * 0.9 + i * 2) * 0.5;
          d.bone.head.rotation.x = Math.sin(t * 5 + i) * 0.06;
          d.swing(dt);
        });
      },
      dispose: function () { ducks.forEach(function (d) { d.dispose(); }); }
    };
  };

  // A windmill: stone foot, whitewashed tower, shingled cap, a gallery, and lattice sails with cloth on.
  // Its sails face +z.
  S.windmill = function (r) {
    var g = new THREE.Group(), p = [], i, a, wood = '#7a5232', top = 7.4;
    p = p.concat(B.ring({ r0: 1.2, r1: 2.14, y: -0.5, h: 0.6, n: 17, c: '#a49a88', r: r }), B.ring({ r0: 1.2, r1: 2.07, y: 0.1, h: 0.45, n: 17, c: '#a49a88', r: r, turn: 0.5 }), B.ring({ r0: 1.2, r1: 2.0, y: 0.55, h: 0.45, n: 16, c: '#b0a692', r: r, turn: 0.2 }));
    p.push({ g: B.lathe([[1.9, 0.98], [1.72, 2.6], [1.5, 4.8], [1.34, top], [0, top]], 36, 14), c: '#f4ead6' }, { g: new THREE.TorusGeometry(1.4, 0.09, 8, 36), c: wood, p: [0, top - 0.02, 0], r: [Math.PI / 2, 0, 0] });
    for (var row = 0; row < 7; row++) {                  // the cap's shingles
      var y0 = top + row * 0.3, q = 1.62 * Math.cos(row / 7 * 1.45), n = Math.max(6, Math.round(q * 13));
      for (i = 0; i < n; i++) { a = (i + (row % 2) * 0.5) / n * Math.PI * 2; p.push({ g: K.board(2 * Math.PI * q / n * 0.96, 0.44, 0.05, 0.01), c: B.shade('#a8432f', r.range(0.8, 1.15)), p: [Math.sin(a) * q, y0 + 0.14, Math.cos(a) * q], r: [-0.35 - row * 0.11, a, 0], s: 1 }); }
    }
    p.push({ g: B.lathe([[1.5, top + 0.05], [1.2, top + 1], [0.5, top + 1.9], [0, top + 2.1]], 24, 10), c: '#8a3526' }, { g: 'round', c: '#f2c94c', p: [0, top + 2.28, 0], s: 0.28 }, kit.seg(wood, [0, top + 2, 0], [0, top + 2.3, 0], 0.05, 'cyl6'));
    for (i = 0; i < 18; i++) { a = i / 18 * Math.PI * 2; p.push(kit.seg(wood, [Math.sin(a) * 2.3, 3.0, Math.cos(a) * 2.3], [Math.sin(a) * 2.3, 3.62, Math.cos(a) * 2.3], 0.035, 'cyl6'), kit.seg(B.shade(wood, 0.85), [Math.sin(a) * 1.7, 2.3, Math.cos(a) * 1.7], [Math.sin(a) * 2.2, 2.95, Math.cos(a) * 2.2], 0.04, 'cyl6')); }
    p = p.concat(B.ring({ r0: 1.6, r1: 2.4, y: 2.94, h: 0.09, n: 30, c: '#a07850', r: r, rough: 0 }));
    p.push({ g: new THREE.TorusGeometry(2.3, 0.04, 6, 40), c: wood, p: [0, 3.62, 0], r: [Math.PI / 2, 0, 0] });
    p = p.concat(B.put(B.doorway(1.0, 1.9, { stone: '#b0a692', r: r, thick: 0.2, wood: '#4f7fb0' }), [0, 0, 1.86], 0));
    [[0.9, 4.2], [-1.1, 4.9], [2.6, 5.4], [0, 5.5]].forEach(function (w) { var R = 1.93 - w[1] * 0.082; p = p.concat(B.put([{ g: K.board(0.5, 0.72, 0.1, 0.02), c: wood }, { g: K.board(0.36, 0.58, 0.06, 0.01), c: '#4a5a72', p: [0, 0, 0.04] }, { g: K.board(0.05, 0.58, 0.05, 0.008), c: wood, p: [0, 0, 0.07] }, { g: K.board(0.36, 0.05, 0.05, 0.008), c: wood, p: [0, 0, 0.07] }], [Math.sin(w[0]) * R, w[1], Math.cos(w[0]) * R], [-0.08, w[0], 0])); });
    g.add(kit.mesh(p));
    var sails = new THREE.Group(), L = 4.3, f = [];
    sails.position.set(0, top + 0.35, 2.0);
    f.push({ g: 'cyl', c: '#5a3e26', p: [0, 0, -0.5], s: [0.3, 1.4, 0.3], r: [Math.PI / 2, 0, 0] }, { g: 'round', c: '#5a3e26', p: [0, 0, 0.2], s: 0.46 });
    for (i = 0; i < 4; i++) {
      var arm = [kit.seg('#6e4a2c', [0, 0, 0.06], [0, L, 0.06], 0.08, 'taper')];
      [0.28, 0.62, 0.95].forEach(function (x) { arm.push(kit.seg('#8a6038', [x, 1.0, 0.02], [x, L - 0.1, 0.02], 0.02, 'cyl6')); });
      for (var b = 0; b <= 8; b++) arm.push(kit.seg('#8a6038', [-0.06, 1.0 + b * 0.4, 0.02], [0.98, 1.0 + b * 0.4, 0.02], 0.02, 'cyl6'));
      var cloth = new THREE.PlaneGeometry(0.92, L - 1.2, 4, 10), C = cloth.attributes.position;
      for (var v = 0; v < C.count; v++) C.setZ(v, Math.sin((C.getX(v) / 0.92 + 0.5) * Math.PI) * 0.1);
      cloth.computeVertexNormals();
      var back = cloth.clone(); back.index.array.reverse(); back.attributes.normal.array.forEach(function (x, k, arr) { arr[k] = -x; });
      arm.push({ g: cloth, c: '#fbf4e2', p: [0.5, 1.0 + (L - 1.2) / 2, 0.06] }, { g: back, c: '#efe4cc', p: [0.5, 1.0 + (L - 1.2) / 2, 0.05] });
      B.put(arm, [0, 0, 0], [0, 0, i * Math.PI / 2]).forEach(function (pt) { f.push(pt); });
    }
    sails.add(kit.mesh(f));
    g.add(sails);
    var speed = r.range(0.4, 0.7);
    return { group: g, update: function (dt) { sails.rotation.z -= dt * speed; }, dispose: function () {} };
  };
})(globalThis.QQ = globalThis.QQ || {});
