// The knight on the horse. No weapons: a shield, a plume, and a lute for winning over
// naughty enemies with (silent) music.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;

  var COL = { leatherDark: '#4a2915', trim: '#f2c94c', armourDark: '#9aa5b5', tabard: '#2f5fd0', rein: '#5a3018' };
  var seg = function () { return kit.seg.apply(null, arguments); };

  // ---------- the knight ----------
  function V(x, y, z) { return new THREE.Vector3(x || 0, y || 0, z || 0); }
  function star(points, r0, r1, depth) {
    var sh = new THREE.Shape();
    for (var i = 0; i < points * 2; i++) { var a = i / (points * 2) * Math.PI * 2, r = i % 2 ? r1 : r0; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    return new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: true, bevelThickness: depth * 0.5, bevelSize: r0 * 0.08, bevelSegments: 2, curveSegments: 1 });
  }
  // A cape in three lengths, each sharing its edge with the next, so it bends like cloth.
  function cape(d) {
    var rows = [[1.5, -0.14, 0.2], [1.24, -0.24, 0.27], [0.98, -0.33, 0.33], [0.7, -0.42, 0.37]], X = 14, Y = 5;
    for (var i = 0; i < 3; i++) d.bones.push(['cape' + (i + 1), i ? 'cape' + i : 'chest', [0, rows[i][0], rows[i][1]]]);
    for (i = 0; i < 3; i++) d.springs.push({ b: 'cape' + (i + 1), tip: [0, rows[i + 1][0], rows[i + 1][1]], stiff: 60 - i * 12, damp: 4.5, sag: 2 });
    for (var s = 0; s < 3; s++) {
      var P = [], I = [], C = [], S = [];
      [0, 1].forEach(function (f) {
        var base = P.length / 3;
        for (var j = 0; j <= Y; j++) for (var i = 0; i <= X; i++) {
          var k = j / Y, u = i / X * 2 - 1, y = kit.lerp(rows[s][0], rows[s + 1][0], k), z = kit.lerp(rows[s][1], rows[s + 1][1], k), w = kit.lerp(rows[s][2], rows[s + 1][2], k), deep = (s + k) / 3;
          P.push(u * w, y - (1 - u * u) * 0.02, z + u * u * (0.1 - deep * 0.02) + Math.cos(u * 11) * 0.022 * (0.2 + deep) + (f ? 0.008 : 0));
          C.push(f ? 'lining' : s === 2 && j >= Y - 1 ? 'gold' : 'cape'); S.push(s < 2 ? k : 0);
        }
        for (j = 0; j < Y; j++) for (i = 0; i < X; i++) { var a = base + j * (X + 1) + i, b = a + X + 1; if (f) I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b); }
      });
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
      d.bits.push({ position: P, normal: Array.from(g.attributes.normal.array), index: I, c: C, b: 'cape' + (s + 1), b2: s < 2 ? 'cape' + (s + 2) : undefined, pull2: s < 2 ? S : undefined, rough: 0.85, fuzz: 0.5 });
    }
  }
  K.knightDesign = K.design(function () {
    var p = K.people, o = p.BODY, at = p.at, d = K.biped(o), face = p.faceLumps();
    d.id = 'knight';
    var tabard = [{ ball: [0, 1.36, 0], r: [0.215, 0.185, 0.165], c: 'tabard', b: 'chest' }, { ball: [0, 1.1, 0.01], r: [0.188, 0.2, 0.162], c: 'tabard', b: 'spine', k: 0.09 }, { ball: [0, 0.92, 0], r: [0.205, 0.13, 0.185], c: 'tabard', b: 'hips', k: 0.09 },
      { slab: [0.5, 1.2, 0], s: [1, 2, 2], r: 0.004, c: 'tabard2', paint: true, edge: 0.006 }];
    var mail = [{ limb: [0, 1.46, 0], to: [0, 1.66, 0], r: 0.1, c: 'mail', b: 'neck' }], plate = [{ ball: [0, 1.55, 0], r: [0.15, 0.05, 0.135], c: 'steel', b: 'chest' }], soft = [];
    p.both(function (sx, t) {
      tabard.push({ limb: [0.1 * sx, 0.9, 0], to: at(sx, [0.112, 0.64, 0.02]), r: [0.135, 0.14], c: 'tabard', b: 'leg' + t, k: 0.06 });
      mail.push({ limb: at(sx, [0.17, 1.46, 0]), to: at(sx, o.elbow), r: [0.085, 0.066], c: 'mail', b: 'arm' + t }, { limb: at(sx, o.elbow), to: at(sx, o.wrist), r: [0.066, 0.05], c: 'mail', b: 'fore' + t },
        { limb: at(sx, [0.11, 0.66, 0.02]), to: at(sx, o.knee), r: [0.1, 0.08], c: 'mail', b: 'leg' + t });
      // Shoulder, elbow, forearm, knee and shin plates.
      plate.push({ ball: [0.228 * sx, 1.475, 0], r: [0.125, 0.1, 0.13], c: 'steel', b: 'arm' + t }, { ball: [0.268 * sx, 1.4, -0.005], r: [0.105, 0.075, 0.112], c: 'steel', b: 'arm' + t, k: 0.004 },
        { ball: at(sx, o.elbow), r: 0.082, c: 'steel', b: 'arm' + t, k: 0.01 }, { limb: at(sx, [0.385, 1.16, -0.005]), to: at(sx, [0.44, 1.04, 0.035]), r: [0.075, 0.062], c: 'steel', b: 'fore' + t, k: 0.01 }, { limb: at(sx, [0.437, 1.05, 0.032]), to: at(sx, [0.455, 1.01, 0.045]), r: [0.06, 0.08], c: 'gold', b: 'fore' + t, k: 0.005 },
        { ball: at(sx, [0.115, 0.5, 0.05]), r: [0.098, 0.1, 0.09], c: 'steel', b: 'shin' + t }, { limb: at(sx, [0.117, 0.42, 0.025]), to: at(sx, [0.12, 0.15, 0.0]), r: [0.09, 0.072], c: 'steel', b: 'shin' + t, k: 0.008 },
        { limb: [0.12 * sx, 0.075, -0.045], to: [0.135 * sx, 0.062, 0.14], r: [0.073, 0.066], c: 'steel', b: 'foot' + t, k: 0.01 });
      d.hands[t].lumps.forEach(function (l) { l.c = 'glove'; soft.push(l); });
    });
    // An open helmet with its visor pushed up, and a big plume that streams behind.
    var helm = [{ ball: [0, 1.93, -0.02], r: [0.28, 0.29, 0.285], c: 'steel', b: 'head' }, { limb: [0, 1.67, -0.02], to: [0, 1.75, -0.02], r: [0.175, 0.2], c: 'steel', b: 'head', k: 0.08 }, { ball: [0, 1.86, 0.3], r: [0.195, 0.205, 0.3], cut: true, k: 0.055 },
      { limb: [0, 2.2, 0.1], to: [0, 2.16, -0.2], r: [0.04, 0.04], c: 'gold', b: 'head', k: 0.02 }, { ball: [0, 2.105, 0.16], r: [0.235, 0.05, 0.19], turn: [-0.5, 0, 0], c: 'steel', b: 'head', k: 0.008 }];
    p.both(function (sx) { helm.push({ ball: [0.283 * sx, 1.97, 0.02], r: [0.03, 0.05, 0.05], c: 'gold', b: 'head', k: 0.006 }); });
    var plume = [], path = [[0, 2.22, -0.04], [0, 2.44, -0.1], [0, 2.46, -0.32], [0, 2.28, -0.5], [0, 2.06, -0.56]];
    for (var i = 1; i < 5; i++) {
      d.bones.push(['plume' + i, i === 1 ? 'head' : 'plume' + (i - 1), path[i - 1]]);
      for (var n = 0; n < 4; n++) {
        var k = n / 4, q = (i - 1 + k) / 4, fat = 0.06 + 0.075 * Math.sin(Math.min(1, q * 1.15) * Math.PI);
        plume.push({ ball: [Math.sin(n * 2.6 + i) * 0.03, kit.lerp(path[i - 1][1], path[i][1], k), kit.lerp(path[i - 1][2], path[i][2], k)], r: fat, c: (n + i) % 3 ? 'plume' : 'plume2', b: 'plume' + i, k: 0.02 });
      }
      d.springs.push({ b: 'plume' + i, tip: path[i], stiff: 120 - i * 15, damp: 6, sag: 1 });
    }
    cape(d);
    d.layers.push({ h: 0.026, rough: 0.6, fuzz: 0.15, lumps: face }, { h: 0.03, k: 0.04, rough: 0.9, fuzz: 0.35, lumps: tabard }, { h: 0.032, k: 0.04, rough: 0.5, metal: 0.65, lumps: mail },
      { h: 0.028, k: 0.02, rough: 0.28, metal: 0.8, lumps: plate }, { h: 0.023, rough: 0.25, metal: 0.82, lumps: helm }, { h: 0.02, k: 0.04, rough: 0.65, lumps: soft }, { h: 0.034, rough: 0.9, fuzz: 1, lumps: plume },
      { h: 0.026, k: 0.04, rough: 0.9, fuzz: 0.5, lumps: [{ limb: [-0.13, 2.02, 0.14], to: [0.03, 2.045, 0.19], r: [0.04, 0.045], c: 'hair', b: 'head' }, { limb: [0.03, 2.045, 0.19], to: [0.14, 2.0, 0.14], r: [0.045, 0.03], c: 'hair', b: 'head' }] });
    d.bits.push(K.bit({ g: star(5, 0.085, 0.038, 0.012), c: 'gold', p: [0, 1.36, 0.163], r: [-0.06, 0, 0] }, 'chest', { rough: 0.25, metal: 0.8 }));
    p.belt(1.0, 0.44, 0.385, 'hips', true).forEach(function (b) { d.bits.push(b); });
    p.addFace(d, face, { lash: 0.06 });
    d.palette = { skin: '#f1c7a0', nose: '#e8b088', blush: '#f29a90', lip: '#8a4038', hair: '#7a4a26', iris: '#3f74a8', irisEdge: '#1f3c5a', steel: '#d7dde6', mail: '#8b96a6', gold: '#f2c94c', glove: '#6b3d22', leather: '#5a3420',
      tabard: '#2f5fd0', tabard2: '#f3efe4', cape: '#d8344c', lining: '#8e1f36', plume: '#e8455a', plume2: '#ff8a5c' };
    return d;
  });
  // The lute: a round-backed wooden body, rosette, fretted neck, bent-back pegs and strings. Its
  // front faces +z and its neck goes up +y.
  var luteDesign = K.design(function () {
    var d = { id: 'lute', bones: [['root', null, [0, 0, 0]]], layers: [], bits: [], springs: [], limbs: {} };
    d.layers.push({ h: 0.028, rough: 0.3, lumps: [{ ball: [0, -0.04, 0], r: [0.21, 0.22, 0.17], c: 'wood' }, { ball: [0, 0.15, 0], r: [0.12, 0.2, 0.1], c: 'wood', k: 0.12 }, { slab: [0, 0, 0.3], s: [2, 2, 0.6], r: 0.004, cut: true, k: 0.004 },
      { slab: [-0.05, 0, -0.2], s: [0.014, 2, 0.6], r: 0.002, c: 'dark', paint: true, edge: 0.008 }, { slab: [0.05, 0, -0.2], s: [0.014, 2, 0.6], r: 0.002, c: 'dark', paint: true, edge: 0.008 }] });
    var sh = new THREE.Shape();
    sh.moveTo(0.045, 0.34); sh.bezierCurveTo(0.09, 0.25, 0.212, 0.1, 0.212, -0.05); sh.bezierCurveTo(0.212, -0.18, 0.11, -0.262, 0, -0.262); sh.bezierCurveTo(-0.11, -0.262, -0.212, -0.18, -0.212, -0.05); sh.bezierCurveTo(-0.212, 0.1, -0.09, 0.25, -0.045, 0.34);
    d.bits.push(K.bit({ g: new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false, curveSegments: 14 }), c: 'top', p: [0, 0, 0] }, 'root', { rough: 0.35 }),
      K.bit({ g: new THREE.CircleGeometry(0.055, 24), c: 'dark', p: [0, 0.03, 0.0135] }, 'root'), K.bit({ g: new THREE.TorusGeometry(0.06, 0.008, 6, 28), c: 'gold', p: [0, 0.03, 0.014] }, 'root', { rough: 0.3, metal: 0.6 }),
      K.bit({ g: 'box', c: 'dark', p: [0, -0.15, 0.02], s: [0.14, 0.02, 0.02] }, 'root'), K.bit({ g: 'box', c: 'dark', p: [0, 0.5, 0.0], s: [0.062, 0.48, 0.035] }, 'root', { rough: 0.4 }), K.bit({ g: 'box', c: 'wood', p: [0, 0.79, -0.06], s: [0.07, 0.17, 0.035], r: [-0.75, 0, 0] }, 'root', { rough: 0.4 }));
    for (var i = 0; i < 5; i++) {
      d.bits.push(K.bit(kit.seg('string', [(i - 2) * 0.013, -0.15, 0.033], [(i - 2) * 0.01, 0.735, 0.026], 0.0022, 'cyl6'), 'root', { rough: 0.3 }), K.bit({ g: 'box', c: 'gold', p: [0, 0.36 + i * 0.07, 0.019], s: [0.062, 0.005, 0.006] }, 'root'));
      d.bits.push(K.bit({ g: 'ball0', c: 'top', p: [i % 2 ? 0.05 : -0.05, 0.75 + i * 0.022, -0.025 - i * 0.02], s: [0.04, 0.022, 0.022] }, 'root'));
    }
    d.palette = { wood: '#b8702f', top: '#e6b877', dark: '#5a3018', gold: '#f2c94c', string: '#fff8e8' };
    return d;
  });
  // A curved shield with a gold rim and a star, facing +z.
  function shieldMesh() {
    function outline(s) { var h = new THREE.Shape(); h.moveTo(0, 0.31 * s); h.lineTo(0.25 * s, 0.27 * s); h.bezierCurveTo(0.27 * s, 0, 0.18 * s, -0.22 * s, 0, -0.34 * s); h.bezierCurveTo(-0.18 * s, -0.22 * s, -0.27 * s, 0, -0.25 * s, 0.27 * s); h.lineTo(0, 0.31 * s); return h; }
    function curved(g) { var P = g.attributes.position; for (var i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) - P.getX(i) * P.getX(i) * 0.9); g.computeVertexNormals(); return g; }
    var b = { bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 2, curveSegments: 14 };
    return kit.mesh([{ g: curved(new THREE.ExtrudeGeometry(outline(1), Object.assign({ depth: 0.03 }, b))), c: COL.trim }, { g: curved(new THREE.ExtrudeGeometry(outline(0.88), Object.assign({ depth: 0.03 }, b))), c: COL.tabard, p: [0, 0, 0.014] },
      { g: star(5, 0.12, 0.054, 0.012), c: COL.trim, p: [0, 0.02, 0.052] }], 'smooth');
  }
  // A leather strap through a few points, redrawn as they move.
  function strap(radius, n) {
    var P = new Float32Array((n + 1) * 5 * 3), N = new Float32Array((n + 1) * 5 * 3), I = [], g = new THREE.BufferGeometry();
    for (var i = 0; i < n; i++) for (var s = 0; s < 4; s++) { var a = i * 5 + s; I.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
    var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: COL.rein, roughness: 0.6 })), at = V(), next = V(), dir = V(), u = V(), w = V(), up = V(0, 1, 0);
    m.frustumCulled = false; m.castShadow = true;
    function point(a, b, sag, k, out) { out.lerpVectors(a, b, k); out.y -= sag * 4 * k * (1 - k); return out; }
    m.set = function (a, b, sag) {
      for (var i = 0; i <= n; i++) {
        point(a, b, sag, i / n, at); point(a, b, sag, (i + 0.5) / n, next);
        dir.copy(next).sub(at).normalize(); u.crossVectors(dir, up).normalize(); w.crossVectors(u, dir);
        for (var s = 0; s <= 4; s++) {
          var c = Math.cos(s * Math.PI / 2), q = Math.sin(s * Math.PI / 2), v = (i * 5 + s) * 3;
          for (var x = 0; x < 3; x++) { var e = 'xyz'[x], nn = u[e] * c + w[e] * q; N[v + x] = nn; P[v + x] = at[e] + u[e] * c * radius * 0.6 + w[e] * q * radius; }
        }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    };
    return m;
  }

  // Faces -z. The group's origin is on the ground under the horse's middle.
  K.buildRider = function () {
    var root = new THREE.Group();
    // Rearing tips the horse up around its hind hooves.
    var rearPivot = new THREE.Group();
    rearPivot.position.set(0, 0, 0.66);
    root.add(rearPivot);
    var body = new THREE.Group();          // everything that bobs and rocks with the gait
    body.position.set(0, 0, -0.66);
    rearPivot.add(body);

    var horse = K.buildHorse();
    horse.group.rotation.y = Math.PI;       // puppets face +z; the knight rides toward -z
    body.add(horse.group);

    // ---------- knight ----------
    var knight = new THREE.Group(), SPREAD = horse.spread, BIG = 1.08, g = K.puppet(K.knightDesign()), b = g.bone, HIP = K.people.BODY.hip;
    horse.seat.add(knight);
    knight.add(g.group);
    g.group.scale.setScalar(BIG);
    g.group.position.y = -HIP * BIG + 0.13;
    // The lute and the shield hang either side of the saddle.
    var lute = K.puppet(luteDesign()).group, shield = shieldMesh();
    g.group.add(lute);
    shield.position.set(SPREAD + 0.14, -0.14, -0.56); shield.rotation.set(0, Math.PI / 2, 0.12, 'YXZ');
    knight.add(shield);
    knight.add(kit.mesh([1, -1].map(function (sx) { return { g: 'torus', c: COL.armourDark, p: [sx * (SPREAD + 0.07), -0.66, 0.12], s: [0.2, 0.2, 0.3], r: [0, Math.PI / 2, 0] }; }), 'metal'));
    knight.add(kit.mesh([1, -1].map(function (sx) { return seg(COL.leatherDark, [sx * (SPREAD - 0.06), -0.04, 0], [sx * (SPREAD + 0.07), -0.58, 0.12], 0.018, 'cyl'); }), 'smooth'));
    var stow = { p: V((SPREAD + 0.08) / -BIG, HIP - 0.18, -0.5), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, -Math.PI / 2, -0.5, 'YXZ')) };
    var play = { p: V(-0.07, 1.17, 0.3), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0.1, -1.1)) };

    // Reins from the bit to the knight's hands (or draped on the saddle while the lute plays).
    var reins = [strap(0.016, 12), strap(0.016, 12)], pommel = horse.pommel, va = V(), vb = V();
    reins.forEach(function (r) { body.add(r); });
    function updateReins() {
      root.updateMatrixWorld(true);
      reins.forEach(function (r, i) {
        var side = i ? 'L' : 'R';
        body.worldToLocal(horse.bit(i, va));
        body.worldToLocal(g.group.localToWorld(g.pointOn('hand' + side, K.knightDesign().hands[side].palm, vb)));
        vb.lerp(pommel, playing);
        r.set(va, vb, 0.09 + 0.05 * playing);
      });
    }

    var playing = 0, spook = 0, wasBack = false, rear = 0;
    var waving = 0, to = V(), pole = V(), aim = { dir: V(), up: V() }, hand = { L: null, R: null };

    // s: { speed (metres a second; negative = backing up), lute (playing), nervous (0..1), wave (goodbye!) }
    function update(dt, t, s) {
      var sp = s.speed || 0, a = Math.abs(sp), dir = sp < 0 ? -1 : 1;

      // A spooked horse rears up for a moment when it starts backing away.
      var backing = sp < -0.3;
      if (backing && !wasBack) rear = 1;
      wasBack = backing;
      rear = Math.max(0, rear - dt * 1.3);
      var rearUp = rear > 0 ? Math.sin((1 - rear) * Math.PI) * 0.42 : 0;
      rearPivot.rotation.x = rearUp;
      spook += ((s.nervous || 0) - spook) * Math.min(1, dt * 3);

      var ride = horse.update(dt, t, { speed: sp, rear: rearUp, spook: spook }), gal = ride.gallop, ph = ride.phase;
      knight.rotation.x = rearUp * 0.55;                 // sits up straight whatever the horse does

      playing += ((s.lute ? 1 : 0) - playing) * Math.min(1, dt * 4);
      waving += ((s.wave ? 1 : 0) - waving) * Math.min(1, dt * 5);
      var fast = Math.min(1, a / 9), beat = kit.lerp(Math.sin(ph * 2) * ride.go, Math.sin(ph), gal), strum = t * 8.5, sway = Math.sin(t * 2.1) * playing;

      g.begin();
      // Rising and falling with the horse, a little late.
      b.hips.position.y += 0.03 * ride.go + 0.03 * Math.sin(ph - 1.6) * gal + 0.02 * Math.sin(ph * 2 - 0.4) * ride.go * (1 - gal);
      b.spine.rotation.set(0.03 + fast * 0.16 + beat * 0.04 - spook * 0.08 + playing * 0.04, sway * 0.08, sway * 0.05);
      b.chest.rotation.set(beat * -0.02, waving * 0.2, 0);
      b.chest.scale.setScalar(1 + Math.sin(t * 2) * 0.01);
      b.head.rotation.set(-fast * 0.14 - beat * 0.03 + playing * 0.12, Math.sin(t * 0.5) * 0.18 * (1 - playing) * (1 - fast * 0.5) + waving * 0.3, sway * 0.14);
      // The cape and plume stream out behind.
      var wind = fast * (dir > 0 ? 1 : -0.1);
      b.cape1.rotation.x = wind * 0.55 + Math.sin(t * 5.2) * 0.05 * (0.3 + fast); b.cape2.rotation.x = wind * 0.35 + Math.sin(t * 5.2 - 1.2) * 0.13 * (0.25 + fast); b.cape3.rotation.x = wind * 0.1 + Math.sin(t * 5.2 - 2.4) * 0.22 * (0.2 + fast);
      b.cape2.rotation.y = Math.sin(t * 3.1) * 0.1 * (0.3 + fast);
      b.plume2.rotation.x = wind * -0.25 + Math.sin(t * 6) * 0.06 * fast;

      lute.position.lerpVectors(stow.p, play.p, playing);
      lute.position.z += Math.sin(playing * Math.PI) * 0.25; lute.position.y += Math.sin(playing * Math.PI) * 0.15 + sway * 0.01;
      lute.quaternion.slerpQuaternions(stow.q, play.q, kit.ease(playing));
      lute.updateMatrix();

      [-1, 1].forEach(function (sx) {
        var tg = sx < 0 ? 'L' : 'R';
        // Boots in the stirrups, heels down.
        to.set(sx * (SPREAD + 0.06) / BIG, HIP - 0.1 / BIG - 0.56, 0.1); pole.set(sx * 0.8, 0.35, 1); aim.dir.set(sx * 0.18, 0.1, 1); aim.up.set(0, 1, -0.1);
        g.reach('leg' + tg, to, pole, aim);
        // Hands on the reins…
        to.set(sx * 0.11, HIP + 0.27 + beat * 0.02, 0.4 + Math.cos(ph) * 0.05 * gal); aim.dir.set(-sx * 0.25, -0.1, 1); aim.up.set(-sx * 0.9, 0.5, 0);
        var curl = 0.85;
        if (playing > 0.01) {                            // …or on the lute: one strums, the other works its way along the neck
          if (sx < 0) vb.set(0.02 + Math.sin(strum) * 0.055, 0.03, 0.11); else vb.set(0.05, 0.47 + Math.round(Math.sin(t * 1.3) * 1.6) * 0.045, 0.0);
          vb.applyMatrix4(lute.matrix);
          if (sx < 0) vb.x -= 0.1; else vb.y -= 0.075;
          to.lerp(vb, playing);
          if (sx < 0) { aim.dir.lerp(va.set(1, 0.05, -0.25), playing); aim.up.lerp(va.set(0.2, 0.3, 1), playing); } else { aim.dir.lerp(va.set(0.1, 1, 0.25), playing); aim.up.lerp(va.set(0.5, 0, 1), playing); }
          curl = kit.lerp(curl, sx < 0 ? 0.35 + 0.15 * Math.sin(strum) : 0.65 + 0.2 * Math.sin(t * 5), playing);
        }
        if (waving > 0.01 && sx < 0) {
          to.lerp(vb.set(-0.42 + Math.sin(t * 7) * 0.07, 1.86, 0.14), waving); aim.dir.lerp(va.set(Math.sin(t * 7) * 0.45, 1, 0.1), waving); aim.up.lerp(va.set(0.5, 0, 1), waving);
          curl = kit.lerp(curl, 0.02, waving);
        }
        var h = hand[tg] || (hand[tg] = to.clone());
        if (dt > 0) h.lerp(to, 1 - Math.exp(-22 * dt)); else h.copy(to);
        g.reach('arm' + tg, h, pole.set(sx, -0.7, -0.5), aim);
        g.grip(tg, curl);
      });
      var scared = Math.max(spook, rear);
      g.face(dt, { open: playing > 0.5 ? 0.35 : 1 + scared * 0.12, low: playing > 0.5 ? 0.7 : 0.3 - scared * 0.3, tilt: -0.05 - scared * 0.45, brow: 0.3 + scared * 0.7, browTilt: -0.15 - scared * 0.7, mouth: waving > 0.5 ? 0.6 : scared * 0.4, smile: 0.9 - scared * 1.3, wide: 1 - scared * 0.3, lookX: 0, lookY: -playing * 0.3 });
      g.swing(dt);
      updateReins();
    }
    update(0, 0, { speed: 0 });

    return { group: root, update: update, height: 3.4, puppet: g };
  };
})(globalThis.QQ = globalThis.QQ || {});
