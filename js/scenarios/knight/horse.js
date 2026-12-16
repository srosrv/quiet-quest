// The knight's horse: sculpted like everyone else, with a feathery mane and tail that swing, and
// a walk, trot and gallop whose hooves stay put on the ground while they're down.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;
  var LEGS = [['FL', -1, true], ['FR', 1, true], ['BL', -1, false], ['BR', 1, false]];

  function V(x, y, z) { return new THREE.Vector3(x || 0, y || 0, z || 0); }
  function both(f) { f(-1, 'L'); f(1, 'R'); }

  function trunk(fat, c) {
    var L = [{ limb: [0, 1.52, -0.5], to: [0, 1.51, 0.45], r: [0.42 + fat, 0.4 + fat], c: c, b: 'spine' }, { ball: [0, 1.6, -0.66], r: [0.41 + fat, 0.42 + fat, 0.42 + fat], c: c, b: 'hips', k: 0.14 },
      { ball: [0, 1.56, 0.6], r: [0.37 + fat, 0.42 + fat, 0.36 + fat], c: c, b: 'chest', k: 0.14 }, { ball: [0, 1.83, 0.42], r: [0.17 + fat, 0.17 + fat, 0.3 + fat], c: c, b: 'chest', k: 0.14 }];
    both(function (sx) { L.push({ ball: [0.22 * sx, 1.42, -0.68], r: [0.25 + fat, 0.36 + fat, 0.34 + fat], c: c, b: 'hips', k: 0.14 }, { ball: [0.22 * sx, 1.42, 0.58], r: [0.2 + fat, 0.32 + fat, 0.25 + fat], c: c, b: 'chest', k: 0.14 }); });
    return L;
  }

  K.horseDesign = K.design(function () {
    var d = { id: 'horse', layers: [], bits: [], springs: [], limbs: {}, bones: [['root', null, [0, 0, 0]], ['hips', 'root', [0, 1.55, -0.5]], ['spine', 'hips', [0, 1.6, -0.2]], ['chest', 'spine', [0, 1.6, 0.35]],
      ['neck', 'chest', [0, 1.78, 0.7]], ['neck2', 'neck', [0, 2.12, 0.96]], ['head', 'neck2', [0, 2.42, 1.12]]] };
    var body = trunk(0, 'coat'), head = [];
    body.push({ limb: [0, 1.7, 0.66], to: [0, 2.08, 0.92], r: [0.35, 0.25], c: 'coat', b: 'neck', k: 0.14 }, { limb: [0, 2.08, 0.92], to: [0, 2.4, 1.1], r: [0.25, 0.2], c: 'coat', b: 'neck2', k: 0.1 });
    head.push({ ball: [0, 2.46, 1.16], r: [0.21, 0.23, 0.24], c: 'coat', b: 'head' }, { limb: [0, 2.44, 1.2], to: [0, 2.2, 1.56], r: [0.2, 0.145], c: 'coat', b: 'head', k: 0.08 }, { ball: [0, 2.33, 1.2], r: [0.17, 0.2, 0.18], c: 'coat', b: 'head', k: 0.08 },
      { ball: [0, 2.155, 1.62], r: [0.16, 0.135, 0.155], c: 'muzzle', b: 'head', k: 0.07 }, { ball: [0, 2.06, 1.6], r: [0.11, 0.07, 0.11], c: 'muzzle', b: 'head', k: 0.05 },
      { ball: [0, 2.13, 1.68], r: 0.24, c: 'muzzle', paint: true, edge: 0.05 }, { limb: [0, 2.64, 1.28], to: [0, 2.33, 1.62], r: [0.045, 0.07], c: 'blaze', paint: true, edge: 0.015 });
    both(function (sx, t) {
      d.bones.push(['ear' + t, 'head', [0.11 * sx, 2.63, 1.08]]);
      head.push({ limb: [0.11 * sx, 2.62, 1.08], to: [0.16 * sx, 2.88, 1.06], r: [0.075, 0.022], c: 'coat', b: 'ear' + t, k: 0.04 }, { limb: [0.125 * sx, 2.68, 1.15], to: [0.155 * sx, 2.82, 1.11], r: [0.035, 0.014], c: 'inner', paint: true, edge: 0.014 },
        { ball: [0.075 * sx, 2.19, 1.76], r: [0.028, 0.034, 0.05], c: 'nostril', paint: true, edge: 0.01 }, { limb: [0.1 * sx, 2.085, 1.72], to: [0.165 * sx, 2.13, 1.56], r: 0.012, c: 'nostril', paint: true, edge: 0.008 });
      d.springs.push({ b: 'ear' + t, tip: [0.16 * sx, 2.88, 1.06], stiff: 340, damp: 12, sag: 0 });
    });
    // Legs: hip or shoulder, knee or hock, then a feathery fetlock and a hoof.
    LEGS.forEach(function (l) {
      var x = 0.24 * l[1], t = l[0], F = l[2], A = [x * 0.92, 1.4, F ? 0.6 : -0.66], B = [x, F ? 0.76 : 0.75, F ? 0.62 : -0.86], C = [x, 0.17, F ? 0.6 : -0.74], z = C[2];
      d.bones.push(['leg' + t, F ? 'chest' : 'hips', A], ['shin' + t, 'leg' + t, B], ['hoof' + t, 'shin' + t, C]);
      d.limbs['leg' + t] = { a: 'leg' + t, b: 'shin' + t, c: 'hoof' + t, pole: [0, 0, F ? 1 : -1], dir: [0, 0, 1], up: [0, 1, 0] };
      body.push({ limb: A, to: B, r: [F ? 0.17 : 0.2, F ? 0.1 : 0.105], c: 'coat', b: 'leg' + t, k: 0.1 }, { ball: B, r: F ? 0.108 : 0.112, c: 'coat', b: 'shin' + t, k: 0.05 }, { limb: B, to: C, r: [0.092, 0.075], c: 'coat', b: 'shin' + t, k: 0.04 },
        { limb: [x, 0.3, z], to: [x, 0.2, z - 0.01], r: [0.085, 0.125], c: 'sock', b: 'hoof' + t, k: 0.05 }, { limb: [x, 0.5, z], to: [x, 0.1, z], r: [0.09, 0.2], c: 'sock', paint: true, edge: 0.03 });
      for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2 + 0.5; body.push({ limb: [x + Math.sin(a) * 0.08, 0.23, z + Math.cos(a) * 0.08], to: [x + Math.sin(a) * 0.13, 0.13, z + Math.cos(a) * 0.13], r: [0.055, 0.03], c: 'sock', b: 'hoof' + t, k: 0.03 }); }
      d.bits.push(K.bit({ g: new THREE.CylinderGeometry(0.095, 0.125, 0.13, 22), c: 'hoof', p: [x, 0.065, z + 0.02] }, 'hoof' + t, { rough: 0.35 }));
    });
    // Mane: locks down the right of the neck, each swinging on its own; and a forelock.
    var mane = [], crest = [[2.69, 1.06, 'neck2'], [2.55, 0.92, 'neck2'], [2.38, 0.8, 'neck2'], [2.2, 0.68, 'neck'], [2.02, 0.56, 'neck']];
    crest.forEach(function (c, i) {
      var y = c[0] - 0.05, z = c[1], b = 'mane' + i;
      d.bones.push([b, c[2], [0, y, z]]);
      mane.push({ ball: [0, y, z], r: [0.07, 0.11, 0.12], c: 'mane', b: c[2], k: 0.04 }, { limb: [0.03, y + 0.02, z], to: [0.23, y - 0.16, z + 0.03], r: [0.085, 0.085], c: 'mane', b: b, k: 0.035 },
        { limb: [0.23, y - 0.16, z + 0.03], to: [0.33 + (i % 2) * 0.03, y - 0.42, z + 0.07 + (i % 2) * 0.03], r: [0.08, 0.022], c: i % 2 ? 'mane' : 'mane2', b: b, k: 0.03 });
      d.springs.push({ b: b, tip: [0.34, y - 0.4, z + 0.07], stiff: 70, damp: 5, sag: 2 });
    });
    d.bones.push(['fore', 'head', [0, 2.68, 1.14]]);
    mane.push({ limb: [0, 2.7, 1.12], to: [0.03, 2.63, 1.31], r: [0.075, 0.06], c: 'mane', b: 'fore', k: 0.03 }, { limb: [0.03, 2.63, 1.31], to: [0.05, 2.47, 1.42], r: [0.06, 0.018], c: 'mane2', b: 'fore', k: 0.03 }, { limb: [-0.02, 2.69, 1.14], to: [-0.07, 2.58, 1.34], r: [0.05, 0.016], c: 'mane', b: 'fore', k: 0.03 });
    d.springs.push({ b: 'fore', tip: [0.04, 2.5, 1.4], stiff: 130, damp: 7, sag: 1 });
    // Tail.
    var tail = [[0, 1.84, -1.0], [0, 1.76, -1.2], [0, 1.45, -1.36], [0, 1.1, -1.42], [0, 0.72, -1.44]], tr = [0.07, 0.11, 0.15, 0.13, 0.03];
    for (var i = 1; i < 5; i++) {
      d.bones.push(['tail' + i, i === 1 ? 'hips' : 'tail' + (i - 1), tail[i - 1]]);
      [0, -0.06, 0.06].forEach(function (x, n) {
        var w = n ? (i - 1) / 4 : 1, w2 = n ? i / 4 : 1;
        if (i < 2 && n) return;
        mane.push({ limb: [x * w * 1.4, tail[i - 1][1], tail[i - 1][2]], to: [x * w2 * 1.4, tail[i][1] + (i === 4 ? Math.abs(x) * 1.6 : 0), tail[i][2]], r: [tr[i - 1] * (n ? 0.65 : 0.9), tr[i] * (n ? 0.65 : 0.9)], c: n === 1 ? 'mane2' : 'mane', b: 'tail' + i, k: 0.025 });
      });
      d.springs.push({ b: 'tail' + i, tip: tail[i], stiff: 90 - i * 14, damp: 4.5, sag: 1 });
    }
    // Blanket over its back, with a gold hem; saddle on top.
    var cloth = trunk(0.03, 'cloth');
    cloth.push({ slab: [0, 1.5, 1.0], s: [3, 3, 1.16], r: 0.01, cut: true, k: 0.015 }, { slab: [0, 1.5, -1.06], s: [3, 3, 1.16], r: 0.01, cut: true, k: 0.015 }, { slab: [0, 0.8, 0], s: [3, 0.9, 3], r: 0.01, cut: true, k: 0.015 },
      { slab: [0, 1.5, 0.42], s: [3, 3, 0.1], r: 0.004, c: 'gold', paint: true, edge: 0.006 }, { slab: [0, 1.5, -0.48], s: [3, 3, 0.1], r: 0.004, c: 'gold', paint: true, edge: 0.006 }, { slab: [0, 1.25, 0], s: [3, 0.09, 3], r: 0.004, c: 'gold', paint: true, edge: 0.006 });
    var saddle = [{ ball: [0, 1.945, -0.02], r: [0.27, 0.07, 0.33], c: 'leather', b: 'spine' }, { limb: [-0.15, 2.0, -0.31], to: [0.15, 2.0, -0.31], r: 0.07, c: 'leather', b: 'spine', k: 0.06 }, { limb: [0, 1.95, 0.27], to: [0, 2.09, 0.31], r: [0.08, 0.05], c: 'leather', b: 'spine', k: 0.05 }, { ball: [0, 2.11, 0.315], r: 0.055, c: 'leather', b: 'spine', k: 0.02 }];
    both(function (sx) { saddle.push({ ball: [0.4 * sx, 1.72, 0.06], r: [0.045, 0.25, 0.2], turn: [0, 0, 0.24 * sx], c: 'leather', b: 'spine', k: 0.05 }); });
    d.layers.push({ h: 0.042, k: 0.1, rough: 0.6, fuzz: 0.35, lumps: body }, { h: 0.032, k: 0.06, rough: 0.6, fuzz: 0.3, lumps: head }, { h: 0.034, k: 0.03, rough: 0.7, fuzz: 0.8, lumps: mane }, { h: 0.029, k: 0.14, rough: 0.9, fuzz: 0.4, lumps: cloth }, { h: 0.03, rough: 0.45, lumps: saddle });
    // Bridle: noseband, cheek straps, brow band, gold rings at the bit.
    function band(y, z, w, h, tilt, r) { return K.bit({ g: new THREE.TorusGeometry(0.5, r / Math.max(w, h), 8, 34), c: 'strap', p: [0, y, z], s: [w, h, Math.max(w, h)], r: [tilt, 0, 0] }, 'head', { rough: 0.5 }); }
    d.bits.push(band(2.245, 1.5, 0.335, 0.36, 0.95, 0.016), band(2.49, 1.17, 0.455, 0.53, -0.05, 0.016));
    both(function (sx) {
      d.bits.push(K.bit(kit.seg('strap', [0.215 * sx, 2.4, 1.18], [0.162 * sx, 2.2, 1.5], 0.016), 'head', { rough: 0.5 }), K.bit({ g: new THREE.TorusGeometry(0.036, 0.011, 8, 18), c: 'gold', p: [0.168 * sx, 2.13, 1.56], r: [0, Math.PI / 2, 0] }, 'head', { rough: 0.25, metal: 0.8 }),
        K.bit({ g: 'smooth', c: 'gold', p: [0.222 * sx, 2.5, 1.17], s: [0.03, 0.06, 0.06] }, 'head', { rough: 0.25, metal: 0.8 }), K.bit({ g: new THREE.TorusGeometry(0.06, 0.014, 8, 20), c: 'gold', p: [0.47 * sx, 1.5, -0.03], r: [0, Math.PI / 2, 0] }, 'spine', { rough: 0.25, metal: 0.8 }));
    });
    K.addEyes(d, { at: [0.145, 2.485, 1.275], r: 0.084, turn: 0.82, shape: [1, 1.12, 1], lid: 'coat', iris: 0.95, pupil: 0.62, lash: 0.09, wide: -0.75 });
    d.mouth = { at: [0, 2.075], w: 0.085, h: 0.06, line: 0.013, curve: 0.45, over: head };
    d.palette = { coat: '#b56f3a', muzzle: '#f0d2ae', blaze: '#fff6e6', inner: '#f0b8a0', nostril: '#5a3626', sock: '#fff3e0', hoof: '#3a2c26', mane: '#4a2a18', mane2: '#6e4020', cloth: '#2f5fd0', gold: '#f2c94c', leather: '#7a4626', strap: '#4a2915', iris: '#5a341c', irisEdge: '#2c170c', lip: '#5a3626' };
    return d;
  });

  // Faces +z. seat: something to sit a rider on. update(dt, t, { speed (metres a second), rear, spook })
  K.buildHorse = function () {
    var g = K.puppet(K.horseDesign()), b = g.bone, seat = g.hold('spine', new THREE.Group(), [0, 1.99, -0.02]);
    var bits = [g.hold('head', new THREE.Object3D(), [0.175, 2.1, 1.55]), g.hold('head', new THREE.Object3D(), [-0.175, 2.1, 1.55])];
    var ph = 0, vel = 0, flick = 2, ear = 0, to = V(), pole = V(), aim = { dir: V(), up: V() };
    function update(dt, t, s) {
      vel = dt > 0 ? K.damp(vel, s.speed, 7, dt) : s.speed;                  // changes gait smoothly
      var gait = K.gaitAt(vel), rear = s.rear || 0, spook = s.spook || 0, go = gait.amp, gal = gait.gallop * go;
      ph = (ph + dt * gait.turns * (vel < 0 ? -1 : 1)) % 1;
      var w = ph * Math.PI * 2, bounce = Math.sin(w * 2 + 0.6), roll = Math.sin(w - 0.5);
      g.begin();
      b.root.position.y = -0.05 - 0.05 * gal + (1 - gal) * (bounce * (0.012 + 0.035 * gait.trot) * go) + gal * (0.06 * Math.sin(w - 1.1) + 0.02);
      b.root.rotation.x = gal * roll * 0.07;
      b.hips.rotation.x = gal * Math.sin(w + 0.4) * 0.07; b.hips.rotation.z = (1 - gait.trot) * Math.sin(w) * 0.03 * go;
      b.spine.rotation.x = -gal * Math.sin(w + 0.4) * 0.09; b.chest.rotation.x = gal * Math.sin(w - 0.6) * 0.05;
      b.spine.scale.setScalar(1 + Math.sin(t * 1.7) * 0.006);
      // The head nods against the body, looks about when it's standing, and goes up in a fright.
      var still = 1 - go, look = still * Math.sin(t * 0.43) * Math.sin(t * 0.19);
      b.neck.rotation.set(0.1 * go + 0.22 * gal - gal * Math.sin(w - 0.9) * 0.14 + Math.sin(w * 2) * 0.035 * go * (1 - gal) - spook * 0.22 - rear * 0.25 + still * Math.sin(t * 0.7) * 0.04, look * 0.35, 0);
      b.neck2.rotation.set(-gal * Math.sin(w - 1.3) * 0.08 - spook * 0.1, look * 0.3, 0);
      b.head.rotation.set(-0.06 * go - 0.22 * gal + gal * Math.sin(w - 0.6) * 0.12 + spook * 0.15 + rear * 0.2, look * 0.25 + Math.sin(t * 23) * 0.03 * spook, Math.sin(t * 0.9) * 0.04 * still);
      if ((flick -= dt) < 0) { flick = 1.2 + Math.random() * 3; ear = 1; }
      ear = Math.max(0, ear - dt * 4);
      var back = -gal * 0.35 - spook * 0.8;
      b.earL.rotation.set(back, 0, Math.sin(ear * 9) * ear * 0.4); b.earR.rotation.set(back, 0, 0);
      // Tail and mane stream out when it runs.
      b.tail1.rotation.set(0.3 * go + gal * 0.75 + rear * 0.3, 0, 0); b.tail2.rotation.set(gal * 0.3, Math.sin(t * 1.9) * 0.25, 0); b.tail3.rotation.set(Math.sin(t * 1.9 - 0.9) * 0.1, Math.sin(t * 1.9 - 0.9) * 0.3, 0);
      for (var i = 0; i < 5; i++) b['mane' + i].rotation.set(gal * (0.5 + 0.15 * Math.sin(w - i * 0.7)), 0, gal * (0.35 + 0.2 * Math.sin(w - i * 0.7)) + go * 0.06 * bounce);

      LEGS.forEach(function (l, i) {
        var at = K.hoofAt(ph - gait.starts[i], gait.duty), r = g.rest['hoof' + l[0]].at, toe = at[2] * (0.35 + 0.75 * gal + 0.3 * gait.trot) * go;
        to.set(r[0] * (1 - 0.18 * gal), r[1] + at[1] * gait.lift * (l[2] ? 1 : 0.8) + toe * 0.02, r[2] + at[0] * gait.stride);
        if (!l[2]) toe *= 1.15;
        if (l[2] && rear > 0) {                       // up on its hind legs: front hooves tucked and paddling
          var paw = Math.sin(t * 11 + (l[1] > 0 ? Math.PI : 0));
          to.lerp(aim.up.set(r[0], 0.95 + paw * 0.13, r[2] + 0.42 + paw * 0.1), Math.min(1, rear * 2.6)); toe = kit.lerp(toe, 1.1, Math.min(1, rear * 2.6));
        }
        aim.dir.set(0, -Math.sin(toe), Math.cos(toe)); aim.up.set(0, Math.cos(toe), Math.sin(toe));
        g.reach('leg' + l[0], to, pole.set(0, l[2] ? 0 : 0.1, l[2] ? 1 : -1), aim);
      });
      g.face(dt, { open: 0.92 + spook * 0.2, low: 0.25 * (1 - spook), tilt: 0, lookX: 0, lookY: 0, mouth: spook * 0.5, smile: 0.8 - spook * 1.3, wide: 1 });
      g.swing(dt);
      return { phase: w, gallop: gal, go: go };
    }
    update(0, 0, { speed: 0 });
    return { group: g.group, seat: seat, spread: 0.47, pommel: V(0, 2.12, 0.3), bit: function (i, out) { return bits[i].getWorldPosition(out); }, update: update, dispose: g.dispose };
  };
})(globalThis.QQ = globalThis.QQ || {});
