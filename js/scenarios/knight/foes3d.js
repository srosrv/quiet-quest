// The naughty enemies on the road. Each faces +z (toward the knight) and is animated in one
// of four moods: 'mischief' (up to no good), 'cheeky' (the class got loud: even naughtier),
// 'charmed' (listening to the knight's quiet music, relaxing as the meter drains), and
// 'react' (won over: giggles and runs home, nods off by the road, or cheers and waves goodbye).
// 'friendly' is how they hang around the courtyard afterwards; 'still' poses them for a portrait.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;
  var ease = function (x) { return kit.ease(x); };

  // Eyes: white with dark pupils (or plain dark ovals), in their own group so they can blink,
  // relax and close.
  function eyes(spread, size, plain) {
    var p = [];
    [-1, 1].forEach(function (sx) {
      if (plain) p.push({ g: 'smooth', c: '#1e1a26', p: [sx * spread, 0, 0], s: [size * 0.75, size * 1.1, size * 0.4] });
      else {
        p.push({ g: 'smooth', c: '#ffffff', p: [sx * spread, 0, 0], s: [size, size * 1.15, size * 0.6] });
        p.push({ g: 'smooth', c: '#1e1a26', p: [sx * spread, -size * 0.06, size * 0.26], s: [size * 0.55, size * 0.62, size * 0.25] });
        p.push({ g: 'ball0', c: '#ffffff', p: [sx * spread + size * 0.1, size * 0.12, size * 0.4], s: size * 0.16 });
      }
    });
    return p;
  }
  // A group at `at` holding the given parts (positions relative to the group).
  function piece(parent, parts, at, matKey) {
    var g = new THREE.Group();
    if (at) g.position.set(at[0], at[1], at[2]);
    if (parts && parts.length) g.add(kit.mesh(parts, matKey));
    parent.add(g);
    return g;
  }
  function eyeGroup(parent, at, spread, size, plain) {
    var g = piece(parent, eyes(spread, size, plain), at);
    g.userData.eyes = true;
    return g;
  }

  // ---------- the eight kinds ----------
  // Each returns { parts: named groups, anim(st) } where st carries the mood and timings.
  var BUILD = {};

  BUILD.goblin = function (body) {
    var skin = '#7ccf5a', dark = '#4f9a3f', tunic = '#a0703c';
    piece(body, [
      { g: 'ball', c: tunic, p: [0, 0.85, 0], s: [1.0, 1.05, 0.85] },
      { g: 'box', c: '#5a3a22', p: [0, 0.62, 0], s: [0.95, 0.12, 0.8] },
      { g: 'cyl6', c: skin, p: [-0.22, 0.25, 0], s: [0.22, 0.5, 0.22] }, { g: 'cyl6', c: skin, p: [0.22, 0.25, 0], s: [0.22, 0.5, 0.22] },
      { g: 'ball0', c: dark, p: [-0.22, 0.06, 0.1], s: [0.3, 0.16, 0.42] }, { g: 'ball0', c: dark, p: [0.22, 0.06, 0.1], s: [0.3, 0.16, 0.42] }]);
    var head = piece(body, [
      { g: 'ball', c: skin, p: [0, 0.35, 0], s: [0.95, 0.85, 0.85] },
      { g: 'cone', c: skin, p: [-0.62, 0.45, 0], s: [0.26, 0.75, 0.22], r: [0, 0, 1.25] },
      { g: 'cone', c: skin, p: [0.62, 0.45, 0], s: [0.26, 0.75, 0.22], r: [0, 0, -1.25] },
      { g: 'ball0', c: dark, p: [0, 0.3, 0.45], s: [0.22, 0.2, 0.22] },
      { g: 'box', c: '#3a2a2a', p: [0, 0.1, 0.39], s: [0.32, 0.06, 0.05] },
      { g: 'cone', c: '#c43a3a', p: [0, 0.88, -0.05], s: [0.55, 0.45, 0.55], r: [-0.2, 0, 0] }], [0, 1.4, 0]);
    var eyesG = eyeGroup(head, [0, 0.45, 0.36], 0.2, 0.22);
    var armR = piece(body, [
      { g: 'cyl6', c: skin, p: [0, -0.25, 0], s: [0.16, 0.5, 0.16] },
      { g: 'cyl6', c: '#8a5a32', p: [0, -0.5, 0.25], s: [0.06, 0.7, 0.06], r: [1.3, 0, 0] },
      { g: 'cone6', c: '#ff6fa8', p: [0, -0.56, 0.62], s: [0.14, 0.2, 0.14], r: [1.3, 0, 0] }], [0.52, 1.15, 0]);
    var armL = piece(body, [
      { g: 'cyl6', c: skin, p: [0, -0.25, 0], s: [0.16, 0.5, 0.16] },
      { g: 'cyl', c: '#d9534f', p: [0, -0.62, 0.08], s: [0.36, 0.36, 0.36] },
      { g: 'disc', c: '#ff6fa8', p: [0, -0.43, 0.08], s: [0.32, 1, 0.32] }], [-0.52, 1.15, 0]);
    return {
      eyes: eyesG, focus: [0, 1.9, 0.3],
      anim: function (st) {
        var t = st.t * st.pace;
        if (st.naughty) {
          armR.rotation.x = -0.5 + Math.sin(t * 7) * 0.55;     // dab, dab, dab
          armL.rotation.z = 0.25;
          head.rotation.y = Math.sin(t * 1.3) * 0.3;
          body.position.y = Math.abs(Math.sin(t * 3.5)) * 0.12 * st.hop;
        } else { armR.rotation.x *= 0.9; armL.rotation.z *= 0.9; head.rotation.y *= 0.9; }
        if (st.mode === 'react') { armR.rotation.z = -0.6; armL.rotation.z = 0.6; }
      }
    };
  };

  BUILD.troll = function (body) {
    var skin = '#8fa6bf', light = '#b6c8da', moss = '#5f9a4a';
    piece(body, [
      { g: 'ball', c: skin, p: [0, 1.25, 0], s: [1.7, 1.6, 1.3] },
      { g: 'ball', c: light, p: [0, 1.12, 0.35], s: [1.15, 1.1, 0.7] },
      { g: 'box', c: '#7a5a3a', p: [0, 0.62, 0], s: [1.45, 0.38, 1.15] },
      { g: 'cyl6', c: skin, p: [-0.45, 0.3, 0], s: [0.45, 0.6, 0.45] }, { g: 'cyl6', c: skin, p: [0.45, 0.3, 0], s: [0.45, 0.6, 0.45] },
      { g: 'ball0', c: '#6f86a0', p: [-0.45, 0.08, 0.15], s: [0.6, 0.22, 0.75] }, { g: 'ball0', c: '#6f86a0', p: [0.45, 0.08, 0.15], s: [0.6, 0.22, 0.75] }]);
    var head = piece(body, [
      { g: 'ball', c: skin, p: [0, 0.25, 0], s: [0.95, 0.82, 0.88] },
      { g: 'ball', c: '#7b93ad', p: [0, 0.18, 0.5], s: [0.48, 0.42, 0.42] },
      { g: 'ball', c: skin, p: [-0.5, 0.3, 0], s: [0.22, 0.32, 0.16] }, { g: 'ball', c: skin, p: [0.5, 0.3, 0], s: [0.22, 0.32, 0.16] },
      { g: 'ball0', c: moss, p: [0, 0.68, 0], s: [0.55, 0.3, 0.55] }, { g: 'ball0', c: '#78b85e', p: [0.25, 0.62, -0.1], s: 0.3 },
      { g: 'ball0', c: '#ffd34d', p: [-0.15, 0.82, 0.05], s: 0.12 },
      { g: 'box', c: '#3a3040', p: [0, -0.05, 0.4], s: [0.3, 0.06, 0.05] }], [0, 2.0, 0.1]);
    var eyesG = eyeGroup(head, [0, 0.42, 0.37], 0.2, 0.19);
    var arms = [-1, 1].map(function (sx) {
      return piece(body, [
        { g: 'cyl6', c: skin, p: [0, -0.4, 0.15], s: [0.32, 0.85, 0.32], r: [-0.45, 0, 0] },
        { g: 'ball0', c: skin, p: [0, -0.78, 0.38], s: 0.36 }], [sx * 0.92, 1.75, 0]);
    });
    var planks = piece(body, [
      { g: 'box', c: '#b08a5a', p: [0, 0, 0], s: [2.6, 0.12, 0.45] },
      { g: 'box', c: '#9a7448', p: [0, 0.14, 0.04], s: [2.4, 0.12, 0.42], r: [0, 0.08, 0] },
      { g: 'box', c: '#6e4a2a', p: [0.9, 0.08, 0], s: [0.06, 0.06, 0.5] }, { g: 'box', c: '#6e4a2a', p: [-0.9, 0.08, 0], s: [0.06, 0.06, 0.5] }],
      [0, 1.0, 0.85]);
    return {
      eyes: eyesG, focus: [0, 2.4, 0.4],
      anim: function (st) {
        var t = st.t * st.pace;
        if (st.naughty) {
          body.rotation.z = Math.sin(t * 2.2) * 0.1;
          planks.position.y = 1.0 + Math.abs(Math.sin(t * 2.2)) * 0.3 * st.hop;
          planks.rotation.z = Math.sin(t * 2.2) * 0.12;
        }
        arms.forEach(function (a) { a.rotation.x = (planks.position.y - 1.0) * -0.6; });
        if (st.mode === 'react' && st.sleep > 0) {     // the planks go down, the head nods
          planks.position.y = kit.lerp(planks.position.y, 0.1, st.sleep);
          planks.position.z = kit.lerp(0.85, 1.4, st.sleep);
          planks.rotation.z *= 1 - st.sleep;
          head.rotation.x = 0.35 * st.sleep + Math.sin(st.t * 1.4) * 0.04;
        }
      }
    };
  };

  BUILD.dragon = function (body, fx) {
    var purple = '#9a7ae0', belly = '#ffd9a0', wing = '#d68ae6', horn = '#fff2c9';
    piece(body, [
      { g: 'ball', c: purple, p: [0, 0.85, 0], s: [1.1, 1.1, 1.0] },
      { g: 'ball', c: belly, p: [0, 0.8, 0.3], s: [0.78, 0.85, 0.6] },
      { g: 'ball0', c: purple, p: [-0.35, 0.22, 0.12], s: [0.42, 0.42, 0.55] }, { g: 'ball0', c: purple, p: [0.35, 0.22, 0.12], s: [0.42, 0.42, 0.55] },
      { g: 'ball', c: purple, p: [0, 1.25, -0.25], s: [0.25, 0.2, 0.2] }]);
    var head = piece(body, [
      { g: 'ball', c: purple, p: [0, 0.3, 0.05], s: [0.9, 0.85, 0.85] },
      { g: 'ball', c: '#b39af0', p: [0, 0.18, 0.45], s: [0.62, 0.45, 0.48] },
      { g: 'ball0', c: '#4a3a6a', p: [-0.12, 0.28, 0.69], s: 0.08 }, { g: 'ball0', c: '#4a3a6a', p: [0.12, 0.28, 0.69], s: 0.08 },
      { g: 'cone', c: horn, p: [-0.25, 0.78, -0.05], s: [0.15, 0.35, 0.15], r: [-0.2, 0, 0.2] },
      { g: 'cone', c: horn, p: [0.25, 0.78, -0.05], s: [0.15, 0.35, 0.15], r: [-0.2, 0, -0.2] },
      { g: 'smooth', c: '#ff9ac8', p: [-0.34, 0.16, 0.32], s: [0.16, 0.1, 0.05] }, { g: 'smooth', c: '#ff9ac8', p: [0.34, 0.16, 0.32], s: [0.16, 0.1, 0.05] }],
      [0, 1.4, 0.1]);
    var eyesG = eyeGroup(head, [0, 0.45, 0.33], 0.22, 0.25);
    var wings = [-1, 1].map(function (sx) {
      return piece(body, [{ g: 'box', c: wing, p: [sx * 0.42, 0.18, 0], s: [0.85, 0.55, 0.06], r: [0, 0, sx * 0.45] },
        { g: 'cone4', c: wing, p: [sx * 0.8, 0.5, 0], s: [0.2, 0.3, 0.06], r: [0, 0, -sx * 0.5] }], [sx * 0.42, 1.15, -0.3]);
    });
    var tail = piece(body, [
      { g: 'cone', c: purple, p: [0, 0, -0.45], s: [0.38, 0.9, 0.38], r: [-1.35, 0, 0] },
      { g: 'cone4', c: wing, p: [0, 0.12, -0.95], s: [0.3, 0.3, 0.1], r: [-1.35, 0, 0] }], [0, 0.55, -0.4]);
    var nextHic = 1;
    return {
      eyes: eyesG, focus: [0, 1.9, 0.4],
      anim: function (st) {
        var t = st.t * st.pace;
        wings.forEach(function (w, i) { w.rotation.y = (i ? -1 : 1) * Math.sin(t * (st.mode === 'charmed' ? 2 : 6)) * 0.4; });
        tail.rotation.y = Math.sin(t * 2) * 0.35;
        if (st.naughty) {
          // Hiccups! A jolt and a stream of bubbles from the snout.
          var since = st.t - (nextHic - 1.3 / st.pace);
          var jolt = since > 0 && since < 0.25 ? Math.sin(since / 0.25 * Math.PI) : 0;
          body.position.y = jolt * 0.35;
          body.scale.y = 1 - jolt * 0.08;
          if (st.t >= nextHic) {
            nextHic = st.t + 1.3 / st.pace;
            for (var b = 0; b < 3; b++) fx.bubble(fx.at(head, [0, 0.25, 0.7]), b);
          }
        } else { body.scale.y = 1; body.position.y *= 0.8; nextHic = st.t + 0.6; }
        if (st.mode === 'react' && st.sleep > 0) {
          head.rotation.x = 0.45 * st.sleep;
          body.position.y = -0.15 * st.sleep;
          tail.rotation.y = 0.9 * st.sleep;
        }
      }
    };
  };

  BUILD.ghost = function (body) {
    var white = '#f6f6ff', hem = [];
    for (var i = 0; i < 7; i++) {
      var a = i / 7 * Math.PI * 2;
      hem.push({ g: 'ball', c: white, p: [Math.sin(a) * 0.52, 0.3, Math.cos(a) * 0.52], s: [0.36, 0.3, 0.36] });
    }
    piece(body, [
      { g: 'smooth', c: white, p: [0, 1.6, 0], s: [1.2, 1.2, 1.15] },
      { g: 'cone', c: white, p: [0, 0.95, 0], s: [1.25, 1.4, 1.2] },
      { g: 'torus', c: '#2a2236', p: [0, 1.36, 0.56], s: [0.16, 0.2, 0.3] },
      { g: 'smooth', c: '#ffb3d1', p: [-0.32, 1.48, 0.5], s: [0.16, 0.1, 0.05] }, { g: 'smooth', c: '#ffb3d1', p: [0.32, 1.48, 0.5], s: [0.16, 0.1, 0.05] }
    ].concat(hem), null, 'smooth');
    var eyesG = eyeGroup(body, [0, 1.74, 0.52], 0.2, 0.24, true);
    var armL = piece(body, [{ g: 'smooth', c: white, p: [-0.12, 0, 0], s: [0.38, 0.26, 0.28] }], [-0.6, 1.2, 0.1], 'smooth');
    var armR = piece(body, [
      { g: 'smooth', c: white, p: [0.12, 0, 0], s: [0.38, 0.26, 0.28] },
      { g: 'box', c: '#e8455a', p: [0.3, -0.25, 0.05], s: [0.2, 0.18, 0.14] }, { g: 'box', c: '#ffffff', p: [0.3, -0.42, 0.05], s: [0.2, 0.16, 0.14] },
      { g: 'box', c: '#e8455a', p: [0.3, -0.58, 0.05], s: [0.2, 0.16, 0.14] }, { g: 'box', c: '#ffffff', p: [0.38, -0.7, 0.05], s: [0.36, 0.14, 0.14] }],
      [0.6, 1.2, 0.1], 'smooth');
    return {
      eyes: eyesG, focus: [0, 1.9, 0.4], floats: true,
      anim: function (st) {
        var t = st.t * st.pace;
        body.position.y = 0.55 + Math.sin(st.t * 1.8) * 0.22;
        if (st.naughty) {
          armR.rotation.z = 1.6 + Math.sin(t * 5) * 0.5;      // waving a stolen sock about
          body.rotation.y = Math.sin(t * 1.1) * 0.35;
          body.rotation.z = Math.sin(t * 2.3) * 0.08;
        } else { armR.rotation.z *= 0.92; body.rotation.y *= 0.95; body.rotation.z = Math.sin(st.t * 1.6) * 0.06; }
        if (st.mode === 'react') {
          var w = Math.sin(st.t * 9) * 0.5;
          armR.rotation.z = 2.2 + w; armL.rotation.z = -2.2 - w;
          body.rotation.y = st.r * 5;
          if (st.r > 2) { body.position.y += (st.r - 2) * 2.4; body.scale.setScalar(Math.max(0.01, 1 - (st.r - 2) * 0.4)); }
        }
      }
    };
  };

  BUILD.cloud = function (body, fx) {
    function puff(c1, c2) {
      return [{ g: 'smooth', c: c1, p: [0, 0, 0], s: [1.6, 1.2, 1.2] }, { g: 'smooth', c: c2, p: [0.85, -0.12, 0], s: [1.2, 0.95, 1.0] },
        { g: 'smooth', c: c2, p: [-0.85, -0.12, 0], s: [1.15, 0.92, 1.0] }, { g: 'smooth', c: c1, p: [0.38, 0.48, -0.1], s: [1.1, 1.0, 1.0] },
        { g: 'smooth', c: c1, p: [-0.42, 0.38, 0.05], s: 1.0 }];
    }
    var grey = piece(body, puff('#8f99ad', '#a6b0c2'), null, 'smooth');
    var white = piece(body, puff('#ffffff', '#eef4ff'), null, 'smooth');
    white.visible = false;
    var eyesG = eyeGroup(body, [0, 0.08, 0.6], 0.3, 0.24);
    var mouth = piece(body, [{ g: 'torus', c: '#3a3046', p: [0, 0, 0], s: [0.22, 0.14, 0.3] }], [0, -0.22, 0.62]);
    // Rain: short streaks that fall from the cloud to the ground.
    var N = 48, pos = new Float32Array(N * 6), drops = [];
    for (var i = 0; i < N; i++) drops.push({ x: (Math.random() - 0.5) * 2.2, z: (Math.random() - 0.5) * 1.4, y: Math.random() * 5, v: 6 + Math.random() * 3 });
    var rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x8fc8ff, transparent: true, opacity: 0.8 }));
    rain.frustumCulled = false;
    body.add(rain);
    var bow = new THREE.Group();
    bow.add(kit.mesh(['#ff6b6b', '#ffa94d', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc'].map(function (col, i) {
      return { g: new THREE.TorusGeometry(2.2 - i * 0.16, 0.085, 6, 28, Math.PI), c: col, p: [0, 0, 0] };
    }), 'glow'));
    bow.position.set(0, -0.6, -0.4);
    bow.scale.setScalar(0.001);
    body.add(bow);
    var rainK = 1;
    return {
      eyes: eyesG, focus: [0, 0, 0.5], floats: true,
      anim: function (st, dt) {
        // Up to mischief: hovering right over the knight. Posing for a portrait: no offset.
        var calm = st.mode === 'still' || st.mode === 'friendly', over = calm ? 0 : 1;
        var bob = Math.sin(st.t * 1.5) * 0.15;
        var swell = st.mode === 'cheeky' ? 1 + Math.sin(st.t * 6) * 0.06 : 1;
        body.position.set(body.position.x, 1.4 + over * 3.4 + (st.mode === 'friendly' ? 1.6 : 0) + bob, over * 5.2);
        grey.scale.setScalar(swell);
        mouth.scale.y = st.naughty ? 0.6 : 1;
        var want = calm || st.mode === 'react' ? 0 : st.mode === 'charmed' ? 0.15 + 0.85 * st.meter : st.mode === 'cheeky' ? 1.6 : 1;
        rainK += (want - rainK) * Math.min(1, dt * 3);
        var active = Math.round(Math.min(1, rainK) * N), fast = Math.max(1, rainK);
        for (var i = 0; i < N; i++) {
          var d = drops[i];
          d.y -= d.v * fast * dt;
          if (d.y < 0) { d.y += 4.8; d.x = (Math.random() - 0.5) * 2.2; d.z = (Math.random() - 0.5) * 1.4; }
          var y = d.y - (1.4 + over * 3.4 + bob);         // from the ground up to the cloud
          var show = i < active && !calm;
          pos[i * 6] = d.x; pos[i * 6 + 1] = show ? y : 0; pos[i * 6 + 2] = d.z;
          pos[i * 6 + 3] = d.x; pos[i * 6 + 4] = show ? y + 0.35 : 0; pos[i * 6 + 5] = d.z;
        }
        rg.attributes.position.needsUpdate = true;
        if (st.mode === 'react') {
          grey.visible = false; white.visible = true;
          bow.scale.setScalar(Math.max(0.001, ease(st.r / 1.4)));
          body.position.y += Math.min(1.2, st.r * 0.6);
        } else if (st.mode === 'friendly') {      // a happy little cloud with its own rainbow
          grey.visible = false; white.visible = true;
          bow.scale.setScalar(0.6);
        }
      }
    };
  };

  BUILD.imp = function (body) {
    var red = '#e8584a', belly = '#ffb08a', horn = '#fff2c9';
    piece(body, [
      { g: 'ball', c: red, p: [0, 0.72, 0], s: [0.8, 0.85, 0.7] },
      { g: 'ball', c: belly, p: [0, 0.68, 0.22], s: [0.55, 0.6, 0.4] },
      { g: 'cyl6', c: red, p: [-0.16, 0.2, 0], s: [0.14, 0.4, 0.14] }, { g: 'cyl6', c: red, p: [0.16, 0.2, 0], s: [0.14, 0.4, 0.14] },
      { g: 'ball0', c: '#8a2a2a', p: [-0.16, 0.04, 0.08], s: [0.2, 0.12, 0.3] }, { g: 'ball0', c: '#8a2a2a', p: [0.16, 0.04, 0.08], s: [0.2, 0.12, 0.3] },
      { g: 'cyl6', c: red, p: [0, 0.45, -0.55], s: [0.07, 0.6, 0.07], r: [-1.0, 0, 0] },
      { g: 'cone4', c: red, p: [0, 0.68, -0.82], s: [0.2, 0.22, 0.08], r: [-1.0, 0, 0] }]);
    var head = piece(body, [
      { g: 'ball', c: red, p: [0, 0.32, 0], s: [0.82, 0.75, 0.75] },
      { g: 'cone', c: red, p: [-0.5, 0.42, 0], s: [0.2, 0.5, 0.16], r: [0, 0, 1.3] }, { g: 'cone', c: red, p: [0.5, 0.42, 0], s: [0.2, 0.5, 0.16], r: [0, 0, -1.3] },
      { g: 'cone', c: horn, p: [-0.18, 0.72, 0], s: [0.12, 0.22, 0.12] }, { g: 'cone', c: horn, p: [0.18, 0.72, 0], s: [0.12, 0.22, 0.12] },
      { g: 'torus', c: '#5a1a1a', p: [0, 0.14, 0.33], s: [0.2, 0.1, 0.2], r: [0, 0, Math.PI] }], [0, 1.1, 0]);
    var eyesG = eyeGroup(head, [0, 0.4, 0.3], 0.17, 0.2);
    var arms = [-1, 1].map(function (sx) {
      return piece(body, [{ g: 'cyl6', c: red, p: [0, 0.22, 0.05], s: [0.12, 0.45, 0.12], r: [0.5, 0, sx * -0.3] }], [sx * 0.4, 0.95, 0]);
    });
    var juggle = new THREE.Group();
    juggle.position.set(0, 2.0, 0.45);
    body.add(juggle);
    var apples = [0, 1, 2].map(function () {
      var a = piece(juggle, [{ g: 'ball', c: '#e8303a', p: [0, 0, 0], s: 0.26 }, { g: 'cyl6', c: '#5a3a22', p: [0, 0.16, 0], s: [0.03, 0.1, 0.03] },
        { g: 'box', c: '#5fb04c', p: [0.06, 0.18, 0], s: [0.1, 0.03, 0.06] }]);
      return a;
    });
    var spin = 0;
    return {
      eyes: eyesG, focus: [0, 1.6, 0.3],
      anim: function (st, dt) {
        if (st.naughty || st.mode === 'charmed' || st.mode === 'still' || st.mode === 'friendly') {
          spin += dt * (st.naughty ? 4.5 * st.pace : 1.2);
          apples.forEach(function (a, i) {
            var ang = spin + i * Math.PI * 2 / 3;
            a.position.set(Math.cos(ang) * 0.45, Math.sin(ang) * 0.45, 0);
            a.visible = true;
          });
          arms.forEach(function (a, i) { a.rotation.x = -0.4 + Math.sin(spin * 2 + i * Math.PI) * 0.3; });
          body.position.y = st.naughty ? Math.abs(Math.sin(st.t * 4 * st.pace)) * 0.1 * st.hop : 0;
        }
        if (st.mode === 'react') {     // the apples tumble down
          apples.forEach(function (a, i) {
            a.position.y = Math.max(-1.85, a.position.y - dt * (3 + i));
            a.position.x += (i - 1) * dt * 0.6;
          });
        }
      }
    };
  };

  BUILD.ogre = function (body) {
    var skin = '#b8c870', vest = '#8a6a9a', crust = '#e0a85a', fill = ['#c43a5a', '#7a4ad6', '#f2a23a', '#5fb04c'];
    var pies = [];
    for (var i = 0; i < 4; i++) {
      var y = 0.16 + i * 0.3, ox = (i % 2 ? 0.08 : -0.06);
      pies.push({ g: 'cyl', c: crust, p: [ox, y, 0], s: [1.45 - i * 0.08, 0.28, 1.45 - i * 0.08] },
        { g: 'disc', c: fill[i], p: [ox, y + 0.15, 0], s: [1.2 - i * 0.08, 1, 1.2 - i * 0.08] });
    }
    pies.push({ g: 'cyl', c: crust, p: [1.1, 0.12, 0.6], s: [0.8, 0.22, 0.8] }, { g: 'disc', c: fill[0], p: [1.1, 0.24, 0.6], s: [0.65, 1, 0.65] });
    piece(body, pies);
    var sit = piece(body, [
      { g: 'ball', c: skin, p: [0, 0.75, 0], s: [1.5, 1.5, 1.3] },
      { g: 'ball', c: vest, p: [0, 0.62, 0.02], s: [1.56, 1.0, 1.33] },
      { g: 'cyl6', c: skin, p: [-0.42, 0.18, 0.55], s: [0.46, 0.9, 0.46], r: [Math.PI / 2, 0, 0] },
      { g: 'cyl6', c: skin, p: [0.42, 0.18, 0.55], s: [0.46, 0.9, 0.46], r: [Math.PI / 2, 0, 0] },
      { g: 'ball0', c: '#6a5a3a', p: [-0.42, 0.2, 1.05], s: [0.5, 0.55, 0.35] }, { g: 'ball0', c: '#6a5a3a', p: [0.42, 0.2, 1.05], s: [0.5, 0.55, 0.35] }],
      [0, 1.22, 0]);
    var head = piece(sit, [
      { g: 'ball', c: skin, p: [0, 0.3, 0], s: [1.0, 0.9, 0.9] },
      { g: 'ball', c: skin, p: [-0.54, 0.32, 0], s: [0.2, 0.3, 0.14] }, { g: 'ball', c: skin, p: [0.54, 0.32, 0], s: [0.2, 0.3, 0.14] },
      { g: 'ball', c: '#9aab55', p: [0, 0.26, 0.45], s: [0.3, 0.26, 0.24] },
      { g: 'box', c: '#ffffff', p: [-0.13, 0.04, 0.4], s: [0.1, 0.12, 0.05] }, { g: 'box', c: '#ffffff', p: [0.13, 0.04, 0.4], s: [0.1, 0.12, 0.05] },
      { g: 'ball0', c: '#5a4632', p: [0, 0.78, -0.05], s: [0.3, 0.2, 0.3] },
      { g: 'smooth', c: '#f2c2c2', p: [0, 0.0, 0.35], s: [0.15, 0.05, 0.05] }], [0, 1.5, 0.05]);
    var eyesG = eyeGroup(head, [0, 0.44, 0.38], 0.22, 0.19);
    var armR = piece(sit, [
      { g: 'cyl6', c: skin, p: [0, -0.35, 0.1], s: [0.34, 0.75, 0.34] },
      { g: 'cyl', c: crust, p: [0, -0.78, 0.25], s: [0.55, 0.16, 0.55], r: [0.6, 0, 0] },
      { g: 'disc', c: fill[1], p: [0, -0.72, 0.3], s: [0.45, 1, 0.45], r: [0.6, 0, 0] }], [0.82, 1.15, 0.05]);
    var armL = piece(sit, [{ g: 'cyl6', c: skin, p: [0, -0.35, 0.1], s: [0.34, 0.75, 0.34] }], [-0.82, 1.15, 0.05]);
    armL.rotation.z = -0.3;
    return {
      eyes: eyesG, focus: [0, 3.0, 0.4],
      anim: function (st) {
        var t = st.t * st.pace;
        if (st.naughty) {
          armR.rotation.x = -1.6 - Math.sin(t * 3) * 0.35;     // munch, munch
          head.rotation.x = Math.max(0, Math.sin(t * 3)) * 0.12;
          sit.rotation.z = Math.sin(t * 1.5) * 0.05 * st.hop;
        } else { armR.rotation.x *= 0.92; head.rotation.x *= 0.9; sit.rotation.z *= 0.9; }
        if (st.mode === 'react' && st.sleep > 0) {
          armR.rotation.x = -0.2 * st.sleep; armR.rotation.z = 0.3 * st.sleep;
          head.rotation.z = 0.35 * st.sleep; head.rotation.x = 0.25 * st.sleep + Math.sin(st.t * 1.3) * 0.03;
          sit.rotation.x = -0.15 * st.sleep;
        }
      }
    };
  };

  BUILD.fox = function (body) {
    var orange = '#f0862f', white = '#fff6ea', black = '#2a2226';
    var legParts = [];
    [[-0.22, 0.35], [0.22, 0.35], [-0.22, -0.35], [0.22, -0.35]].forEach(function (p) {
      legParts.push({ g: 'cyl6', c: orange, p: [p[0], 0.38, p[1]], s: [0.15, 0.45, 0.15] }, { g: 'cyl6', c: black, p: [p[0], 0.1, p[1]], s: [0.16, 0.22, 0.16] });
    });
    piece(body, legParts.concat([
      { g: 'ball', c: orange, p: [0, 0.75, 0], s: [0.8, 0.72, 1.2] },
      { g: 'ball', c: white, p: [0, 0.75, 0.42], s: [0.55, 0.55, 0.4] }]));
    var head = piece(body, [
      { g: 'ball', c: orange, p: [0, 0.1, 0.05], s: [0.72, 0.62, 0.65] },
      { g: 'ball', c: white, p: [-0.2, -0.02, 0.22], s: [0.32, 0.28, 0.3] }, { g: 'ball', c: white, p: [0.2, -0.02, 0.22], s: [0.32, 0.28, 0.3] },
      { g: 'cone', c: orange, p: [0, -0.02, 0.48], s: [0.32, 0.42, 0.3], r: [Math.PI / 2, 0, 0] },
      { g: 'ball0', c: black, p: [0, -0.02, 0.72], s: 0.11 },
      { g: 'cone4', c: orange, p: [-0.22, 0.48, -0.02], s: [0.24, 0.42, 0.14] }, { g: 'cone4', c: orange, p: [0.22, 0.48, -0.02], s: [0.24, 0.42, 0.14] },
      { g: 'cone4', c: black, p: [-0.22, 0.64, -0.02], s: [0.12, 0.14, 0.1] }, { g: 'cone4', c: black, p: [0.22, 0.64, -0.02], s: [0.12, 0.14, 0.1] }],
      [0, 1.18, 0.55]);
    var eyesG = eyeGroup(head, [0, 0.2, 0.3], 0.15, 0.17);
    var tail = piece(body, [
      { g: 'ball', c: orange, p: [0, 0.25, -0.42], s: [0.45, 0.48, 1.1], r: [-0.7, 0, 0] },
      { g: 'ball', c: white, p: [0, 0.62, -0.84], s: [0.32, 0.34, 0.38], r: [-0.7, 0, 0] }], [0, 0.85, -0.5]);
    // The signpost it keeps spinning the wrong way.
    var post = piece(body.parent, [{ g: 'cyl6', c: '#7a5232', p: [0, 1.1, 0], s: [0.14, 2.2, 0.14] }, { g: 'cone6', c: '#7a5232', p: [0, 2.28, 0], s: [0.2, 0.18, 0.2] }], [1.35, 0, 0.1]);
    var arrows = piece(post, [
      { g: 'box', c: '#e2bf86', p: [0.42, 0.18, 0], s: [0.85, 0.24, 0.06] }, { g: 'cone4', c: '#e2bf86', p: [0.92, 0.18, 0], s: [0.3, 0.2, 0.06], r: [0, 0, -Math.PI / 2] },
      { g: 'box', c: '#d4a96a', p: [-0.38, -0.2, 0], s: [0.75, 0.24, 0.06] }, { g: 'cone4', c: '#d4a96a', p: [-0.83, -0.2, 0], s: [0.3, 0.2, 0.06], r: [0, 0, Math.PI / 2] }],
      [0, 1.75, 0]);
    return {
      eyes: eyesG, focus: [0, 1.4, 0.7],
      anim: function (st, dt) {
        var t = st.t * st.pace;
        tail.rotation.y = Math.sin(t * (st.naughty ? 7 : 2.5)) * 0.5;
        if (st.naughty) {
          arrows.rotation.y += dt * 5 * st.pace;
          head.rotation.z = Math.sin(t * 2) * 0.15;
          body.position.y = Math.abs(Math.sin(t * 4)) * 0.08 * st.hop;
        } else {
          arrows.rotation.y += dt * 0.6 * (st.mode === 'charmed' ? st.meter : 0);
          head.rotation.z *= 0.9;
        }
      }
    };
  };

  // ---------- little effects: bubbles, z's, giggles and sparkles ----------
  function effects(root) {
    var list = [];
    function spawn(tex, color, at, vel, life, size, grow) {
      var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: color, transparent: true, depthWrite: false }));
      spr.position.copy(at);
      spr.scale.setScalar(size);
      root.add(spr);
      list.push({ spr: spr, vel: vel, life: life, age: 0, size: size, grow: grow || 0 });
    }
    return {
      bubble: function (at, i) {
        spawn(kit.dot(), 0xcff4ff, at, new THREE.Vector3((i - 1) * 0.35 + (Math.random() - 0.5) * 0.2, 0.7 + Math.random() * 0.4, 0.6), 2.2, 0.35, 0.25);
      },
      glyph: function (ch, color, at, vel, life, size) { spawn(kit.glyph(ch, color), 0xffffff, at, vel, life, size || 0.6, 0.15); },
      update: function (dt) {
        for (var i = list.length - 1; i >= 0; i--) {
          var p = list[i];
          p.age += dt;
          if (p.age >= p.life) { root.remove(p.spr); p.spr.material.dispose(); list.splice(i, 1); continue; }
          p.spr.position.addScaledVector(p.vel, dt);
          p.spr.position.x += Math.sin(p.age * 5 + i) * dt * 0.2;
          p.spr.scale.setScalar(p.size * (1 + p.grow * p.age));
          p.spr.material.opacity = Math.min(1, (p.life - p.age) * 2, p.age * 8);
        }
      },
      clear: function () { list.forEach(function (p) { root.remove(p.spr); p.spr.material.dispose(); }); list.length = 0; },
      // Where a point on one of the model's parts is, in the foe's own frame.
      at: function (obj, p) {
        var v = new THREE.Vector3(p[0], p[1], p[2]);
        obj.updateWorldMatrix(true, false);
        root.updateWorldMatrix(true, false);
        return root.worldToLocal(v.applyMatrix4(obj.matrixWorld));
      }
    };
  }

  // rec: { seed, name } (any saved or road enemy). Returns { group, focus, update(dt, t, s) }
  // where s = { mode, meter (1 full of mischief .. 0 won over), reactT (seconds since won), side (-1|1) }.
  // Gives each enemy its own colours (K.foeTint): colourful parts turn hue and lightness;
  // white-bodied enemies (ghost, raincloud) take a pastel tint. Eyes, black and white stay.
  var tc = new THREE.Color(), hsl = {};
  function tint(obj, t, pastel) {
    if (!t.variant) return;
    var pastelHue = (t.variant * 0.13 + 0.55) % 1;
    obj.traverse(function (o) {
      if (!o.isMesh || !o.geometry.attributes.color || o.geometry.userData.shared) return;
      var col = o.geometry.attributes.color;
      for (var i = 0; i < col.count; i++) {
        tc.fromBufferAttribute(col, i);
        var chroma = Math.max(tc.r, tc.g, tc.b) - Math.min(tc.r, tc.g, tc.b);
        tc.getHSL(hsl);
        if (chroma > 0.12) tc.setHSL((hsl.h + t.hue + 1) % 1, hsl.s, Math.min(0.95, Math.max(0.05, hsl.l + t.light)));
        else if (pastel && hsl.l > 0.45 && hsl.l < 0.995) tc.setHSL(pastelHue, 0.5, hsl.l - 0.03);
        else continue;
        col.setXYZ(i, tc.r, tc.g, tc.b);
      }
      col.needsUpdate = true;
    });
  }

  K.buildFoe = function (rec) {
    var kind = K.foeKind(rec);
    var root = new THREE.Group();
    var body = new THREE.Group();
    root.add(body);
    var fx = effects(root);
    var made = BUILD[kind.id](body, fx);
    tint(body, K.foeTint(rec), kind.id === 'ghost' || kind.id === 'cloud');
    var eyesG = made.eyes;
    var st = { t: 0, r: 0, pace: 1, hop: 1, naughty: false, mode: 'mischief', meter: 1, sleep: 0 };
    var blinkAt = 2 + Math.random() * 2, nextFx = 0;
    var baseFocus = new THREE.Vector3(made.focus[0], made.focus[1], made.focus[2]);
    var focus = baseFocus.clone();      // where the music goes: the face, wherever the body is
    var tmpV = new THREE.Vector3();
    function around(dx, dy) { return focus.clone().add(tmpV.set(dx, dy, 0)); }

    function update(dt, t, s) {
      st.t += dt;
      st.mode = s.mode;
      st.meter = s.meter === undefined ? 1 : s.meter;
      st.naughty = s.mode === 'mischief' || s.mode === 'cheeky';
      st.pace = s.mode === 'cheeky' ? 1.9 : 1;
      st.hop = s.mode === 'cheeky' ? 2.2 : 1;
      st.r = s.reactT || 0;
      var side = s.side || 1, reaction = kind.reaction;
      st.sleep = s.mode === 'react' && reaction === 'sleep' ? ease((st.r - 0.4) / 1.2) : 0;

      // Eyes: blink now and then; relax as the music works; squeeze shut to giggle; close to sleep.
      var open = 1;
      if (s.mode === 'charmed') open = 0.4 + 0.6 * st.meter;
      if (st.t > blinkAt) { if (st.t > blinkAt + 0.14) blinkAt = st.t + 2.5 + Math.random() * 2.5; else open = 0.1; }
      if (s.mode === 'react') open = reaction === 'sleep' ? kit.lerp(1, 0.08, st.sleep) : reaction === 'giggle' ? 0.18 : 1.1;
      eyesG.scale.y += (open - eyesG.scale.y) * Math.min(1, dt * 14);

      // Listening to the music: a gentle sway in time. Friends afterwards: a happy bob.
      if (s.mode === 'charmed') root.rotation.z = Math.sin(st.t * 2.4) * 0.07 * (1.2 - st.meter * 0.5);
      else if (s.mode === 'friendly') root.rotation.z = Math.sin(st.t * 2) * 0.06;
      else root.rotation.z *= 0.9;

      body.position.x = 0;
      if (!made.floats) {
        body.rotation.y = 0;
        if (!st.naughty) { body.rotation.z *= 0.9; body.position.y *= 0.85; }
      }
      made.anim(st, dt);
      if (s.mode === 'friendly' && !made.floats) body.position.y = Math.abs(Math.sin(st.t * 2.2)) * 0.1;

      if (s.mode === 'react') {
        // Step off the road so the knight can ride past.
        var aside = side * 3.8 * ease(st.r / 0.9);
        if (reaction === 'giggle') {
          body.rotation.z = st.r < 1.6 ? Math.sin(st.r * 32) * 0.09 : 0;
          body.position.y = st.r < 1.6 ? Math.abs(Math.sin(st.r * 16)) * 0.12 : Math.abs(Math.sin(st.r * 10)) * 0.25;
          var run = Math.max(0, st.r - 1.6);
          aside = side * (3.8 * ease(st.r / 0.9) + run * run * 4 + run * 3);
          body.rotation.y = side * Math.PI / 2 * ease((st.r - 1.4) / 0.35);
          root.visible = st.r < 5.5;
        } else if (reaction === 'cheer' && !made.floats) {
          body.position.y = st.r < 2.2 ? Math.abs(Math.sin(st.r * 7)) * 0.5 : 0;
        }
        body.position.x = aside;
      }
      focus.copy(baseFocus).add(body.position);
      if (s.mode === 'react') {
        if (reaction === 'giggle' && st.r > nextFx && st.r < 1.8) {
          nextFx = st.r + 0.28;
          fx.glyph(Math.random() < 0.5 ? 'ha' : 'hee', '#fff3a3', around(0, 0.3), new THREE.Vector3((Math.random() - 0.5) * 1.2, 1.1, 0.3), 1.1, 0.7);
        } else if (reaction === 'sleep' && st.r > 1.2 && st.r > nextFx) {
          nextFx = st.r + 0.9;
          fx.glyph(Math.random() < 0.5 ? 'z' : 'Z', '#c9d8ff', around(0.2, 0.2), new THREE.Vector3(0.35, 0.6, 0), 2.4, 0.55);
        } else if (reaction === 'cheer' && st.r > nextFx && st.r < 2.6) {
          nextFx = st.r + 0.18;
          fx.glyph(Math.random() < 0.5 ? '✦' : '★', Math.random() < 0.5 ? '#ffe066' : '#ff9ad5', around((Math.random() - 0.5) * 1.6, Math.random() - 0.5),
            new THREE.Vector3((Math.random() - 0.5) * 1.5, 1.2, 0.2), 1.0, 0.45);
        }
      } else {
        nextFx = 0;
      }
      fx.update(dt);
    }

    update(0, 0, { mode: 'still', meter: 1 });
    return { group: root, kind: kind, focus: focus, body: body, update: update, dispose: function () { fx.clear(); kit.dispose(root); } };
  };
})(globalThis.QQ = globalThis.QQ || {});
