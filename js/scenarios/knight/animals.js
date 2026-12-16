// Farm animals for the Knight's Quest, sculpted like the characters: sheep, cows and (rubber) ducks.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};

  // Runs a design function once and keeps what it made.
  K.design = function (make) { var d = null; return function () { return d || (d = make()); }; };

  // Points spread evenly over a ball (for wool).
  function spread(n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.399963;
      out.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    return out;
  }

  // The skeleton of a four-legged animal. legs: [x, z front, z back, hip height, knee height]
  function quad(o) {
    var bones = [['root', null, [0, 0, 0]], ['body', 'root', o.body], ['neck', 'body', o.neck], ['head', 'neck', o.head], ['tail', 'body', o.tail]];
    [['FL', -1, 1], ['FR', 1, 1], ['BL', -1, 0], ['BR', 1, 0]].forEach(function (l) {
      var x = o.leg[0] * l[1], z = l[2] ? o.leg[1] : o.leg[2];
      bones.push(['leg' + l[0], 'body', [x, o.leg[3], z]], ['shin' + l[0], 'leg' + l[0], [x, o.leg[4], z + (l[2] ? 0.01 : -0.03)]]);
    });
    [-1, 1].forEach(function (sx) { bones.push(['ear' + (sx < 0 ? 'L' : 'R'), 'head', [o.ear[0] * sx, o.ear[1], o.ear[2]]]); });
    return { bones: bones, layers: [], bits: [], springs: [], limbs: {} };
  }
  function legs(o, top, shin, hoof, r, hoofR) {
    var out = [];
    [['FL', -1, 1], ['FR', 1, 1], ['BL', -1, 0], ['BR', 1, 0]].forEach(function (l) {
      var x = o.leg[0] * l[1], z = l[2] ? o.leg[1] : o.leg[2], kz = z + (l[2] ? 0.01 : -0.03);
      out.push({ limb: [x, o.leg[3], z], to: [x, o.leg[4], kz], r: [r * 1.25, r], c: top, b: 'leg' + l[0] },
        { limb: [x, o.leg[4], kz], to: [x, hoofR * 1.4, z], r: [r, r * 0.85], c: shin, b: 'shin' + l[0] },
        { limb: [x, hoofR * 1.25, z], to: [x, hoofR * 0.8, z + 0.02], r: [hoofR * 0.9, hoofR], c: hoof, b: 'shin' + l[0], k: 0.015 });
    });
    return out;
  }

  // A round woolly sheep, 0.95 m at the shoulder, facing +z. spots: painted ones, if any.
  // coarse: how much simpler to make it (1 = as fine as it goes), for ones out in the fields.
  function sheepDesign(id, spots, coarse) {
    coarse = coarse || 1;
    var o = { body: [0, 0.62, 0], neck: [0, 0.78, 0.36], head: [0, 0.88, 0.5], tail: [0, 0.72, -0.5], leg: [0.17, 0.26, -0.26, 0.45, 0.25], ear: [0.15, 0.97, 0.5] };
    var d = quad(o);
    d.id = id;
    var wool = [{ ball: [0, 0.64, -0.02], r: [0.33, 0.29, 0.43], c: 'wool', b: 'body' }];
    spread(coarse > 1.5 ? 26 : 46).forEach(function (p) {
      wool.push({ ball: [p[0] * 0.33, 0.64 + p[1] * 0.28, -0.02 + p[2] * 0.44], r: coarse > 1.5 ? 0.15 : 0.125, c: 'wool', b: 'body', k: 0.035 });
    });
    wool.push({ ball: [0, 0.74, -0.5], r: 0.085, c: 'wool', b: 'tail', k: 0.03 });
    spread(12).forEach(function (p) { if (p[1] > -0.5) wool.push({ ball: [p[0] * 0.1, 1.06 + p[1] * 0.05, 0.5 + p[2] * 0.09], r: 0.07, c: 'wool', b: 'head', k: 0.025 }); });
    (spots || []).forEach(function (s) { wool.push({ ball: s.at, r: s.r, c: s.c, paint: true, edge: 0.012 }); });
    var face = [
      { ball: [0, 0.94, 0.56], r: [0.135, 0.15, 0.15], c: 'face', b: 'head' },
      { limb: [0, 0.92, 0.6], to: [0, 0.82, 0.74], r: [0.12, 0.085], c: 'face', b: 'head', k: 0.06 },
      { limb: [0, 0.86, 0.36], to: [0, 0.94, 0.52], r: [0.16, 0.12], c: 'face', b: 'neck' },
      { ball: [0.045, 0.835, 0.815], r: 0.012, c: 'nose', paint: true, edge: 0.008 }, { ball: [-0.045, 0.835, 0.815], r: 0.012, c: 'nose', paint: true, edge: 0.008 }];
    [-1, 1].forEach(function (sx) {
      var b = sx < 0 ? 'earL' : 'earR';
      face.push({ limb: [0.12 * sx, 0.98, 0.5], to: [0.27 * sx, 0.93, 0.5], r: [0.045, 0.05], c: 'face', b: b, k: 0.03 },
        { ball: [0.24 * sx, 0.94, 0.55], r: [0.05, 0.025, 0.03], c: 'inner', paint: true });
      d.springs.push({ b: b, tip: [0.3 * sx, 0.9, 0.5], stiff: 160, damp: 9, sag: 1 });
    });
    d.layers.push({ h: 0.038 * coarse, k: 0.04, rough: 0.95, fuzz: 1, shade: 1.1, lumps: wool },
      { h: 0.022 * Math.min(coarse, 1.6), k: 0.05, rough: 0.8, fuzz: 0.2, lumps: face },
      { h: 0.026 * Math.min(coarse, 1.4), k: 0.03, rough: 0.85, lumps: legs(o, 'face', 'face', 'hoof', 0.05, 0.055) });
    K.addEyes(d, { at: [0.075, 0.965, 0.66], r: 0.05, turn: 0.35, pupil: 0.62, iris: 0.8, lid: 'face', wide: -0.7 });
    d.mouth = { at: [0, 0.795], w: 0.06, h: 0.07, line: 0.012, curve: 0.5, over: face };
    d.palette = { wool: '#fbf4e6', face: '#5b4a48', hoof: '#2c2426', inner: '#c99a94', nose: '#2c2426', lip: '#2c2022', iris: '#3a2a20' };
    return d;
  }
  K.spottySheepDesign = K.design(function () {
    return sheepDesign('sheep-spots', [
      { at: [-0.36, 0.78, 0.12], r: 0.1, c: 'pink' }, { at: [-0.42, 0.56, -0.12], r: 0.11, c: 'pink' }, { at: [-0.3, 0.86, -0.22], r: 0.09, c: 'blue' },
      { at: [-0.38, 0.52, 0.2], r: 0.08, c: 'yellow' }, { at: [0.0, 0.98, 0.05], r: 0.1, c: 'pink' }, { at: [0.22, 0.88, -0.2], r: 0.1, c: 'yellow' },
      { at: [0.4, 0.66, 0.1], r: 0.11, c: 'blue' }, { at: [0.3, 0.84, 0.18], r: 0.08, c: 'pink' }, { at: [-0.1, 0.9, -0.38], r: 0.09, c: 'yellow' }]);
  });

  // ---------- a friendly cow, 1.4 m at the shoulder ----------
  function cowDesign(id, coarse, hat) {
    var o = { body: [0, 1.05, 0], neck: [0, 1.24, 0.6], head: [0, 1.42, 0.92], tail: [0, 1.32, -0.86], leg: [0.25, 0.5, -0.52, 0.78, 0.42], ear: [0.19, 1.56, 0.92] };
    var d = quad(o), P = 'patch';
    d.id = id;
    d.bones.push(['tail2', 'tail', [0, 0.98, -0.98]]);
    var body = [{ limb: [0, 1.08, -0.45], to: [0, 1.06, 0.4], r: [0.4, 0.37], c: 'coat', b: 'body' }, { ball: [0, 1.14, -0.58], r: [0.34, 0.33, 0.3], c: 'coat', b: 'body', k: 0.1 }, { ball: [0, 1.12, 0.46], r: [0.31, 0.37, 0.28], c: 'coat', b: 'body', k: 0.1 },
      { limb: [0, 1.2, 0.56], to: [0, 1.38, 0.88], r: [0.26, 0.19], c: 'coat', b: 'neck', k: 0.12 }, 
      { limb: [0, 1.32, -0.84], to: [0, 1.0, -0.98], r: [0.045, 0.034], c: 'coat', b: 'tail', k: 0.04 }, { limb: [0, 1.0, -0.98], to: [0, 0.74, -0.98], r: [0.034, 0.03], c: 'coat', b: 'tail2', k: 0.02 }, { ball: [0, 0.66, -0.98], r: [0.07, 0.13, 0.07], c: P, b: 'tail2', k: 0.03 }];
    if (!hat) body.push({ ball: [0, 0.7, -0.38], r: [0.17, 0.13, 0.17], c: 'pink', b: 'body', k: 0.06 });      // (the dancers stand up, so they go without)
    if (!hat) [[-0.08, -0.06], [0.08, -0.06], [-0.07, 0.06], [0.07, 0.06]].forEach(function (u) { body.push({ limb: [u[0], 0.62, -0.38 + u[1]], to: [u[0], 0.55, -0.38 + u[1]], r: 0.026, c: 'pink', b: 'body', k: 0.02 }); });
    // Every cow's patches: overlapping blots.
    [[0.4, 1.24, 0.12, 0.24], [0.42, 1.08, 0.28, 0.17], [0.2, 1.46, -0.02, 0.2], [-0.4, 1.12, -0.34, 0.25], [-0.36, 1.32, -0.2, 0.18], [0.08, 1.44, -0.66, 0.24], [0.36, 0.98, -0.62, 0.17], [-0.32, 1.3, 0.5, 0.2], [-0.3, 1.05, 0.62, 0.15], [0.12, 1.42, 0.72, 0.14], [0.14, 0.72, 0.2, 0.16], [-0.2, 0.72, -0.36, 0.17]].forEach(function (b) {
      body.push({ ball: [b[0], b[1], b[2]], r: b[3], c: P, paint: true, edge: 0.012 });
    });
    var head = [{ ball: [0, 1.47, 0.98], r: [0.2, 0.2, 0.2], c: 'coat', b: 'head' }, { limb: [0, 1.44, 1.04], to: [0, 1.34, 1.26], r: [0.17, 0.15], c: 'coat', b: 'head', k: 0.06 }, { ball: [0, 1.31, 1.3], r: [0.19, 0.14, 0.13], c: 'pink', b: 'head', k: 0.05 },
      { ball: [0.15, 1.56, 1.1], r: 0.13, c: P, paint: true, edge: 0.015 }, { ball: [0.07, 1.345, 1.42], r: [0.03, 0.022, 0.04], c: 'nostril', paint: true, edge: 0.01 }, { ball: [-0.07, 1.345, 1.42], r: [0.03, 0.022, 0.04], c: 'nostril', paint: true, edge: 0.01 },
      { ball: [0, 1.68, 1.0], r: [0.1, 0.07, 0.09], c: 'coat', b: 'head', k: 0.05 }];
    [-1, 1].forEach(function (sx) {
      var t = sx < 0 ? 'L' : 'R';
      head.push({ limb: [0.16 * sx, 1.57, 0.92], to: [0.38 * sx, 1.55, 0.88], r: [0.05, 0.062], c: sx > 0 ? P : 'coat', b: 'ear' + t, k: 0.04 }, { ball: [0.33 * sx, 1.54, 0.95], r: [0.09, 0.03, 0.03], c: 'pink', paint: true, edge: 0.015 },
        { limb: [0.11 * sx, 1.65, 0.93], to: [0.18 * sx, 1.73, 0.93], r: [0.042, 0.032], c: 'horn', b: 'head', k: 0.015 }, { limb: [0.18 * sx, 1.73, 0.93], to: [0.17 * sx, 1.81, 0.95], r: [0.032, 0.014], c: 'horn', b: 'head', k: 0.015 });
      d.springs.push({ b: 'ear' + t, tip: [0.42 * sx, 1.54, 0.88], stiff: 220, damp: 10, sag: 2 });
    });
    d.springs.push({ b: 'tail', tip: [0, 0.98, -0.98], stiff: 60, damp: 5, sag: 1 }, { b: 'tail2', tip: [0, 0.6, -0.98], stiff: 40, damp: 4, sag: 1 });
    d.layers.push({ h: 0.042 * coarse, k: 0.08, rough: 0.8, fuzz: 0.4, lumps: body }, { h: 0.03 * Math.min(coarse, 1.6), rough: 0.75, fuzz: 0.3, lumps: head }, { h: 0.034 * Math.min(coarse, 1.4), k: 0.03, rough: 0.8, fuzz: 0.2, lumps: legs(o, 'coat', 'coat', 'hoof', 0.085, 0.092) });
    // A brass bell on a red collar.
    d.bits.push(K.bit({ g: new THREE.TorusGeometry(0.5, 0.06, 8, 26), c: 'collar', p: [0, 1.27, 0.71], s: [0.5, 0.56, 0.4], r: [-1.05, 0, 0] }, 'neck', { rough: 0.6 }),
      K.bit({ g: new THREE.LatheGeometry([[0.001, 0], [0.05, 0], [0.062, 0.02], [0.05, 0.07], [0.038, 0.11], [0.001, 0.13]].map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 16), c: 'brass', p: [0, 0.85, 0.82] }, 'neck', { rough: 0.25, metal: 0.8 }));
    if (hat) {
      d.bits.push(K.bit({ g: 'cone', c: 'hat', p: [0, 1.9, 0.98], s: [0.24, 0.36, 0.24], r: [0.08, 0, 0.12] }, 'head', { rough: 0.7 }), K.bit({ g: 'round', c: 'pom', p: [-0.022, 2.08, 0.995], s: 0.1 }, 'head', { rough: 0.9, fuzz: 1 }));
      for (var i = 0; i < 7; i++) d.bits.push(K.bit({ g: 'ball0', c: 'pom', p: [Math.sin(i * 2.4) * (0.1 - i * 0.01), 1.77 + i * 0.036, 0.985 + Math.cos(i * 2.4) * (0.1 - i * 0.01)], s: 0.035 }, 'head'));
    }
    K.addEyes(d, { at: [0.125, 1.54, 1.115], r: 0.068, turn: 0.42, pupil: 0.62, iris: 0.86, lid: 'coat', lash: 0.12, wide: -0.75 });
    d.mouth = { at: [0, 1.255], w: 0.12, h: 0.1, line: 0.014, curve: 0.4, over: head };
    d.palette = { coat: '#fbf7f0', patch: '#33292b', pink: '#f4b0ae', nostril: '#a8605e', hoof: '#4a3c38', horn: '#efe0bc', collar: '#d8344c', brass: '#f0c24a', hat: '#ff5d8f', pom: '#fff6e0', lip: '#9a4f50', iris: '#4a2e1c', irisEdge: '#24140c' };
    return d;
  }
  K.partyCowDesign = K.design(function () { return cowDesign('cow-party', 1, true); });

  // ---------- a rubber duck ----------
  K.duckDesign = K.design(function () {
    var d = { id: 'duck', bones: [['root', null, [0, 0, 0]], ['head', 'root', [0, 0.36, 0.1]]], layers: [], bits: [], springs: [{ b: 'head', tip: [0, 0.62, 0.12], stiff: 260, damp: 7, sag: 0 }], limbs: {} };
    var L = [{ ball: [0, 0.2, -0.02], r: [0.25, 0.19, 0.31], c: 'duck', b: 'root' }, { limb: [0, 0.27, -0.24], to: [0, 0.4, -0.38], r: [0.1, 0.03], c: 'duck', b: 'root', k: 0.08 }, { ball: [0, 0.5, 0.12], r: [0.165, 0.16, 0.16], c: 'duck', b: 'head', k: 0.05 },
      { slab: [0, -0.02, 0], s: [2, 0.08, 2], r: 0.01, cut: true, k: 0.03 }, { ball: [0, 0.455, 0.295], r: [0.085, 0.026, 0.075], c: 'bill', b: 'head', k: 0.012 }, { ball: [0, 0.49, 0.28], r: [0.08, 0.03, 0.085], turn: [0.2, 0, 0], c: 'bill', b: 'head', k: 0.012 }];
    [-1, 1].forEach(function (sx) { L.push({ ball: [0.235 * sx, 0.24, -0.06], r: [0.045, 0.1, 0.17], turn: [-0.25, 0.2 * sx, 0], c: 'duck', b: 'root', k: 0.025 }, { limb: [0.23 * sx, 0.27, -0.2], to: [0.24 * sx, 0.34, -0.28], r: [0.04, 0.018], c: 'duck', b: 'root', k: 0.02 }); });
    d.layers.push({ h: 0.026, rough: 0.18, lumps: L });
    K.addEyes(d, { at: [0.075, 0.545, 0.235], r: 0.034, turn: 0.35, pupil: 0.95, iris: 1.05, lids: false });
    d.palette = { duck: '#ffd02e', bill: '#ff7a2a', iris: '#17131c', irisEdge: '#17131c' };
    return d;
  });

  // ---------- out in the fields ----------
  var FIELD = { sheep: K.design(function () { return sheepDesign('sheep-field', null, 1.75); }), cows: K.design(function () { return cowDesign('cow-field', 1.45); }) };
  var FAR = { sheep: K.design(function () { return sheepDesign('sheep-far', null, 2.6); }), cows: K.design(function () { return cowDesign('cow-far', 2.1); }) };
  var HEIGHT = { sheep: 1.2, cows: 1 }, DOWN = { sheep: 0.95, cows: 0.8 };
  // Head down to the grass (g: 0 up .. 1 down), turned by `turn`.
  function graze(rig, kind, g, turn, munch) {
    rig.bone.neck.rotation.set(DOWN[kind] * 1.15 * g, turn * 0.5, 0);
    rig.bone.head.rotation.set(DOWN[kind] * 0.25 * g + munch * 0.03, turn * 0.5 + munch * 0.03, 0);
  }
  // A living one. update(dt, t, dx, dz): where the knight is, seen from the animal's middle.
  K.buildGrazer = function (kind, r) {
    var pal = kind === 'cows' && r.chance(0.35) ? { patch: '#9a5a34' } : null;
    var g = K.puppet(FIELD[kind](), pal), root = new THREE.Group(), b = g.bone, look = 0, turn = 0, next = r.range(2, 7), up = 0, hop = 0, hopped = false, jumpy = kind === 'sheep' && r.chance(0.5), ph = r.range(0, 9);
    root.add(g.group);
    g.group.scale.setScalar(HEIGHT[kind]);
    return {
      group: root,
      update: function (dt, t, dx, dz) {
        var near = Math.hypot(dx, dz) < 17, to = 0;
        if (near) { to = Math.atan2(dx, dz) - root.rotation.y; to = Math.atan2(Math.sin(to), Math.cos(to)); to = Math.max(-1.15, Math.min(1.15, to)); }
        next -= dt;
        if (next < 0) { up = up ? 0 : 1; next = up ? r.range(1.5, 3.5) : r.range(4, 10); }
        look = K.damp(look, near || up ? 1 : 0, 3, dt); turn = K.damp(turn, near ? to : up ? Math.sin(t * 0.8 + ph) * 0.5 : 0, 3, dt);
        // A surprised sheep hops straight up, twice, as the knight gallops by.
        if (jumpy && near && Math.abs(dz) < 7 && !hopped) { hopped = true; hop = 0.9; } else if (!near) hopped = false;
        hop = Math.max(0, hop - dt);
        var air = hop > 0 ? Math.abs(Math.sin(hop / 0.45 * Math.PI)) : 0, munch = Math.sin(t * 8 + ph) * (hop > 0 ? 0 : 1);
        g.begin();
        b.root.position.y = air * 0.4;
        graze(g, kind, 1 - look, turn, munch);
        b.body.scale.setScalar(1 + Math.sin(t * 1.8 + ph) * 0.008);
        b.tail.rotation.set(0, 0, Math.sin(t * 2.2 + ph) * (kind === 'cows' ? 0.35 : 0.15));
        ['FL', 'FR', 'BL', 'BR'].forEach(function (l, i) { b['leg' + l].rotation.x = (i < 2 ? -1 : 1) * air * 0.6; });
        g.face(dt, { open: air > 0 ? 1.1 : 0.85, low: 0.3, lookX: 0, lookY: 0, mouth: air > 0 ? 0.7 : 0.08 + 0.1 * Math.max(0, munch), smile: 0.8, wide: 1 });
        g.swing(dt);
      },
      dispose: g.dispose
    };
  };
  // For the distance: its shape, head down or up, frozen into plain geometry to make many copies of.
  var frozen = {};
  K.frozenGrazer = function (kind, down) {
    var key = kind + down;
    if (frozen[key]) return frozen[key];
    var g = K.puppet(FAR[kind]());
    g.begin(); graze(g, kind, down ? 1 : 0, 0, 0); g.face(0, { open: 0.9, mouth: 0, smile: 0.6 });
    var geo = K.freeze(g, HEIGHT[kind]);
    g.dispose();
    geo.userData.shared = true;
    return (frozen[key] = geo);
  };

  // Moves an animal's legs: phase in turns, stride in metres (0 = standing still).
  K.trot = function (rig, phase, swing) {
    [['FL', 0], ['BR', 0.05], ['FR', 0.5], ['BL', 0.55]].forEach(function (l) {
      var a = (phase + l[1]) * Math.PI * 2, s = Math.sin(a);
      rig.bone['leg' + l[0]].rotation.x = -s * swing;
      rig.bone['shin' + l[0]].rotation.x = Math.max(0, Math.cos(a)) * swing * 1.5;
    });
  };
})(globalThis.QQ = globalThis.QQ || {});
