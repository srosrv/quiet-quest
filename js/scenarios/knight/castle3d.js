// Castles, built from the stop's `castle` recipe. The front gate and its drawbridge face +z; the
// knight leaves by the back gate, which faces -z (its bridge is always down).
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;

  var W = 11;            // half the width of the curtain walls
  var WALL_H = 6, GATE_W = 3.8, GATE_H = 4.6;

  function shade(hex, k) { return new THREE.Color(hex).multiplyScalar(k).getStyle(); }
  function mix(a, b, k) { return new THREE.Color(a).lerp(new THREE.Color(b), k).getStyle(); }

  // Textured surfaces and pieces from the village and props kits (see assets.js). Without them
  // (not loaded) the castle is built in plain colours, as before.
  function kitReady() { return !!(K.assets && K.assets.ready && K.assetMaterial('MI_UnevenBrick')); }
  function surface(name) { return K.recolored(K.assetMaterial(name), { color: '#ffffff', contrast: 0.8, vertexColors: true }); }
  var glowGlass = null;
  function glass() {
    if (!glowGlass) { glowGlass = new THREE.MeshBasicMaterial({ color: 0xffd76a }); glowGlass.userData.shared = true; }
    return glowGlass;
  }
  // A premade piece wrapped so that its centre (or its base, or its top) sits at the wrapper's origin.
  var boxes = {};
  function piece(name, swap, anchor) {
    var m = swap ? K.modelWith(name, swap) : K.model(name);
    if (!m) return null;
    var b = boxes[name] || (boxes[name] = new THREE.Box3().setFromObject(K.model(name)));
    var cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    var cy = anchor === 'base' ? b.min.y : anchor === 'top' ? b.max.y : (b.min.y + b.max.y) / 2;
    m.position.set(-cx, -cy, -cz);
    var g = new THREE.Group();
    g.add(m);
    g.userData.size = b.getSize(new THREE.Vector3());
    return g;
  }
  // Where a hanging thing hangs: the middle of its lowest part (in the wrapper's space).
  function lowest(g) {
    var pts = [], v = new THREE.Vector3();
    g.updateMatrixWorld(true);
    g.traverse(function (o) {
      if (!o.isMesh) return;
      var P = o.geometry.attributes.position;
      for (var i = 0; i < P.count; i++) pts.push(v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).clone());
    });
    var minY = Math.min.apply(null, pts.map(function (p) { return p.y; }));
    var low = pts.filter(function (p) { return p.y < minY + 0.35; }), sum = new THREE.Vector3();
    low.forEach(function (p) { sum.add(p); });
    return sum.divideScalar(Math.max(1, low.length));
  }
  function texturedMesh(parts, mat, tile) {
    var m = new THREE.Mesh(kit.mergeUV(parts, tile), mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  function roofTint(c) { return c.snow ? mix(c.roof, '#ffffff', 0.55) : c.roof; }
  // A tiled conical roof with a spire, sized to a tower of radius tr.rad: { x, y (base), z, rad, h, tilt }.
  function addTowerRoof(group, tr, tint) {
    var g = piece('Roof_Tower_RoundTiles', function (m) { return m.name === 'MI_RoundTiles' ? K.recolored(m, { color: tint, contrast: 0.8 }) : m; }, 'base');
    var sz = g.userData.size, k = tr.rad * 2.5 / Math.max(sz.x, sz.z);
    g.scale.set(k, tr.h * 1.35 / sz.y, k);
    g.position.set(tr.x, tr.y, tr.z);
    if (tr.tilt) g.rotation.z = tr.tilt;
    group.add(g);
  }
  // An arched window centred on { x, y, z }, facing rot (lit at night).
  function addWindow(group, w, glow, scale) {
    var g = piece('Window_Thin_Round1', glow ? function (m) { return m.name === 'MI_WindowGlass' ? glass() : m; } : null);
    g.scale.setScalar(scale || 0.72);
    g.rotation.y = w.rot;
    g.position.set(w.x, w.y, w.z);
    group.add(g);
  }
  // A lantern on a bracket; its top at { x, y }, its back against a wall at z facing rot (0: +z).
  function addLantern(group, x, y, z, rot, lit) {
    var g = piece('Lantern_Wall', null, 'top'), at = lowest(g);
    if (lit !== false) g.add(kit.mesh([{ g: 'ball0', c: '#ffd27a', p: [at.x, at.y + 0.08, at.z], s: [0.16, 0.22, 0.16] }], 'glow'));
    g.scale.setScalar(1.5);
    g.rotation.y = rot;
    var out = g.userData.size.z * 0.75;
    g.position.set(x + Math.sin(rot) * out, y, z + Math.cos(rot) * out);
    group.add(g);
    return g;
  }
  // A banner in `color`, hanging from { x, y (top), z }, facing rot.
  function addBanner(group, x, y, z, rot, color, scale, second) {
    var g = piece(second ? 'Banner_2_Cloth' : 'Banner_1_Cloth', function (m) { return m.name === 'MI_Banner' ? K.recolored(m, { color: color, contrast: 0.6 }) : m; }, 'top');
    g.scale.setScalar(scale);
    g.rotation.y = rot;
    g.position.set(x, y, z);
    group.add(g);
  }
  // The courtyard builds with the same pieces.
  K.castleParts = { ready: kitReady, surface: surface, piece: piece, glass: glass, texturedMesh: texturedMesh, mix: mix,
    roofTint: roofTint, addTowerRoof: addTowerRoof, addWindow: addWindow, addLantern: addLantern, addBanner: addBanner };

  // stop: a K.STOPS entry. Returns { group, setBridge(0..1), update(t), front, radius, deck(d),
  // back: { x, front } (where the back gate is, and how far behind the middle its threshold is) }.
  K.buildCastle = function (stop) {
    var c = stop.castle, r = QQ.rng.create(QQ.rng.hash('castle:' + stop.id));
    var group = new THREE.Group();
    var stone = [], roofs = [], lit = [], own = [], deco = [], caps = [];
    var fancy = kitReady(), wins = [], towerRoofs = [];
    var tall = c.shape === 'tall', topsy = c.shape === 'topsy';
    var towerH = tall ? 16 : 10.5, keepH = tall ? 22 : 15;
    var dark = shade(c.stone, 0.72), roofDark = shade(c.roof, 0.8);
    var glow = c.windows || stop.night;

    function merlons(x0, z0, x1, z1, y) {
      var len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(len / 1.6));
      var ang = Math.atan2(x1 - x0, z1 - z0);
      for (var i = 0; i <= n; i++) {
        var k = i / n;
        stone.push({ g: 'box', c: c.stone, p: [x0 + (x1 - x0) * k, y + 0.45, z0 + (z1 - z0) * k], s: [0.9, 0.9, 0.9], r: [0, ang, 0] });
      }
    }
    function wall(x0, z0, x1, z1, h) {
      var len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      stone.push({ g: 'box', c: c.stone, p: [mx, h / 2, mz], s: [1.4, h, len], r: [0, ang, 0] });
      stone.push({ g: 'box', c: dark, p: [mx, 0.45, mz], s: [1.9, 0.9, len + 0.5], r: [0, ang, 0] });          // plinth
      stone.push({ g: 'box', c: dark, p: [mx, h - 0.18, mz], s: [1.75, 0.36, len + 0.35], r: [0, ang, 0] });   // ledge under the battlements
      merlons(x0, z0, x1, z1, h);
    }
    function windowAt(x, y, z, rotY) {
      if (fancy) { wins.push({ x: x, y: y, z: z, rot: rotY }); return; }
      (glow ? lit : stone).push({ g: 'box', c: glow ? '#ffd76a' : '#2a2430', p: [x, y, z], s: [0.5, 0.9, 0.12], r: [0, rotY, 0] });
    }
    function tower(x, z, rad, h, roofH) {
      if (topsy) return;
      stone.push({ g: 'cyl', c: c.stone, p: [x, h / 2, z], s: [rad * 2, h, rad * 2] });
      stone.push({ g: 'cyl', c: dark, p: [x, 0.5, z], s: [rad * 2.2, 1.0, rad * 2.2] });                    // plinth
      stone.push({ g: 'cyl', c: dark, p: [x, h + 0.25, z], s: [rad * 2.25, 0.5, rad * 2.25] });
      if (fancy) towerRoofs.push({ x: x, y: h + 0.5, z: z, rad: rad, h: roofH });
      else {
        roofs.push({ g: 'cone', c: c.roof, p: [x, h + 0.5 + roofH / 2, z], s: [rad * 2.5, roofH, rad * 2.5] });
        if (c.snow) caps.push({ g: 'cone', c: '#ffffff', p: [x, h + 0.5 + roofH * 0.82, z], s: [rad * 1.0, roofH * 0.38, rad * 1.0] });
      }
      for (var w = 0; w < 3; w++) {
        var a = Math.atan2(x, z) + (w - 1) * 0.9 + (z > 0 ? 0 : Math.PI);
        windowAt(x + Math.sin(a) * (rad + 0.06), h * (0.45 + 0.18 * (w % 2)), z + Math.cos(a) * (rad + 0.06), a);
      }
      flags.push([x, h + 0.5 + roofH, z]);
    }
    var flags = [], lanterns = [];
    var backX = topsy ? -4.4 : -5.6, backZ = topsy ? -9 : -W;      // the back gate: beside the keep, not behind it
    // The stonework of the back gate: a gap in the wall with a lintel and two squat posts.
    function backGate(h, col, postCol) {
      var bx0 = GATE_W / 2 + 0.9;
      stone.push({ g: 'box', c: col, p: [backX, (GATE_H + h + 1.2) / 2, backZ], s: [bx0 * 2, h + 1.2 - GATE_H, 1.6] });
      merlons(backX - bx0, backZ, backX + bx0, backZ, h + 1.2);
      [-1, 1].forEach(function (sx) {
        stone.push({ g: 'box', c: postCol, p: [backX + sx * (GATE_W / 2 + 0.6), (h + 1.2) / 2, backZ - 0.1], s: [1.2, h + 1.2, 2.0] });
      });
      return bx0;
    }

    if (!topsy) {
      // Curtain walls with a gap for the gate at the front.
      var gx = GATE_W / 2 + 0.9;
      wall(-W, W, -gx, W, WALL_H); wall(gx, W, W, W, WALL_H);
      var bg = backGate(WALL_H, c.stone, dark);
      wall(-W, -W, backX - bg, -W, WALL_H); wall(backX + bg, -W, W, -W, WALL_H);
      wall(-W, -W, -W, W, WALL_H); wall(W, -W, W, W, WALL_H);
      stone.push({ g: 'box', c: c.stone, p: [0, (GATE_H + WALL_H + 1.5) / 2, W], s: [gx * 2, WALL_H + 1.5 - GATE_H, 1.6] });
      merlons(-gx, W, gx, W, WALL_H + 1.5);
      // Gatehouse towers.
      [-1, 1].forEach(function (sx) {
        stone.push({ g: 'box', c: dark, p: [sx * (gx + 0.6), (WALL_H + 2) / 2, W + 0.2], s: [1.6, WALL_H + 2, 2.2] });
        merlons(sx * (gx + 0.1), W + 0.2, sx * (gx + 1.1), W + 0.2, WALL_H + 2);
      });
      // Corner towers, the keep, and windows.
      var corners = [[-W, -W], [W, -W], [-W, W], [W, W]];
      if (c.towers === 3) corners = [[-W, -W], [-W, W], [W, W]];
      corners.forEach(function (p) { tower(p[0], p[1], tall ? 2.2 : 2.6, towerH + r.range(-0.8, 1.2), tall ? 7 : 4.5); });
      stone.push({ g: 'box', c: c.stone, p: [0, keepH / 2, -2], s: [9, keepH, 8] });
      stone.push({ g: 'box', c: dark, p: [0, 0.5, -2], s: [9.6, 1.0, 8.6] });
      stone.push({ g: 'box', c: dark, p: [0, keepH - 0.18, -2], s: [9.4, 0.36, 8.4] });
      merlons(-4.5, 2, 4.5, 2, keepH); merlons(-4.5, -6, 4.5, -6, keepH);
      roofs.push({ g: 'cone4', c: roofDark, p: [0, keepH + 3, -2], s: [11.5, 6, 10.5], r: [0, Math.PI / 4, 0] });
      if (c.snow) caps.push({ g: 'cone4', c: '#ffffff', p: [0, keepH + 4.7, -2], s: [5, 2.6, 4.6], r: [0, Math.PI / 4, 0] });
      for (var wy = 0; wy < 2; wy++) for (var wx = -1; wx <= 1; wx++) windowAt(wx * 2.6, keepH * (0.55 + wy * 0.22), 2.08, 0);
      flags.push([0, keepH + 6, -2]);
      if (c.towers === 5) tower(0, -2, 1.8, keepH + 6, 8);
    } else {
      // The Topsy-Turvy Tower: wider at the top than the bottom, with wonky turrets.
      var body = new THREE.CylinderGeometry(6.5, 3.2, 20, 12);
      own.push(body);
      stone.push({ g: body, c: c.stone, p: [0, 10, -3], uvSize: [9.7, 20, 9.7] });
      stone.push({ g: 'cyl', c: shade(c.stone, 0.85), p: [0, 20.4, -3], s: [13.6, 0.8, 13.6] });
      [[-4, 0.35], [3.5, -0.3], [0.5, 0.15]].forEach(function (t, i) {
        var tx = t[0], tilt = t[1];
        stone.push({ g: 'cyl', c: i === 1 ? '#c9f2ff' : '#fff2c9', p: [tx, 23.5, -3 + (i - 1) * 2], s: [2.6, 5, 2.6], r: [0, 0, tilt] });
        roofs.push({ g: 'cone', c: i === 2 ? '#7affd4' : c.roof, p: [tx - Math.sin(tilt) * 3.6, 27.5, -3 + (i - 1) * 2], s: [3.4, 3.6, 3.4], r: [0, 0, tilt] });
        flags.push([tx - Math.sin(tilt) * 5.4, 29.5, -3 + (i - 1) * 2]);
      });
      // Little round windows spiralling up, and a low wavy wall with the gate.
      for (var i2 = 0; i2 < 10; i2++) {
        var a2 = i2 * 1.1, y2 = 3 + i2 * 1.6, rad2 = 3.2 + (y2 / 20) * 3.3;
        lit.push({ g: 'smooth', c: i2 % 2 ? '#ffd1f0' : '#fff3a3', p: [Math.sin(a2) * rad2, y2, -3 + Math.cos(a2) * rad2], s: [0.8, 0.8, 0.3], r: [0, a2, 0] });
      }
      var gx2 = GATE_W / 2 + 0.9;
      wall(-8, W - 3, -gx2, W, 4); wall(gx2, W, 8, W - 3, 4);
      wall(-8, W - 3, -8, -9, 4); wall(8, W - 3, 8, -9, 4);
      var bg2 = backGate(4.6, '#ffb3e0', '#ffd1f0');
      wall(backX + bg2, -9, 8, -9, 4);
      stone.push({ g: 'box', c: '#ffb3e0', p: [0, (GATE_H + 6.2) / 2, W], s: [gx2 * 2, 6.2 - GATE_H, 1.6] });
      [-1, 1].forEach(function (sx) {
        stone.push({ g: 'cyl', c: '#ffd1f0', p: [sx * (gx2 + 0.5), 3.4, W + 0.2], s: [2, 6.8, 2] });
        roofs.push({ g: 'cone', c: '#9a5bd6', p: [sx * (gx2 + 0.5), 7.8, W + 0.2], s: [2.6, 2, 2.6] });
      });
    }

    if (c.shape === 'speckled') {
      // Fruit-pudding stone: raisins and cherries dotted over the walls.
      for (var s = 0; s < 120; s++) {
        var side = r.int(0, 3), along = r.range(-W, W), y = r.range(0.5, WALL_H - 0.4);
        var p = side === 0 ? [along, y, -W - 0.72] : side === 1 ? [-W - 0.72, y, along] : side === 2 ? [W + 0.72, y, along] : [along, y, W + 0.82];
        if (side === 3 && Math.abs(along) < GATE_W / 2 + 1.6) continue;
        deco.push({ g: 'ball0', c: r.chance(0.3) ? '#c43a3a' : '#5a3424', p: p, s: r.range(0.25, 0.45) });
      }
    }

    group.add(fancy ? texturedMesh(stone, surface(topsy ? 'MI_Plaster' : 'MI_UnevenBrick'), topsy ? 3 : 2) : kit.mesh(stone));   // the Tower is smooth sugar-plaster
    if (roofs.length) group.add(fancy ? texturedMesh(roofs, surface('MI_RoundTiles'), 1.8) : kit.mesh(roofs));
    if (deco.length) group.add(kit.mesh(deco));
    if (caps.length) group.add(kit.mesh(caps));
    if (lit.length) group.add(kit.mesh(lit, 'glow'));
    own.forEach(function (g) { g.dispose(); });
    if (fancy) dress();

    // Premade pieces: tiled tower roofs with spires, windows (lit at night), an arched gateway,
    // banners in the castle's colour, lanterns, and brambles on Bramblewick.
    function dress() {
      var tint = roofTint(c);
      towerRoofs.forEach(function (tr) { addTowerRoof(group, tr, tint); });
      wins.forEach(function (w) { addWindow(group, w, glow); });
      var rock = function (m) { return m.name === 'MI_RockTrim' ? K.recolored(m, { color: shade(c.stone, 1.05), contrast: 0.8 }) : m; };
      var arch = piece('DoorFrame_Round_Brick', rock, 'base');
      arch.scale.set((GATE_W + 1.0) / arch.userData.size.x, (GATE_H + 0.8) / arch.userData.size.y, 2.4);
      arch.position.set(0, 0, W + 0.85);
      group.add(arch);
      var arch2 = piece('DoorFrame_Round_Brick', rock, 'base');
      arch2.scale.copy(arch.scale);
      arch2.rotation.y = Math.PI;
      arch2.position.set(backX, 0, backZ - 0.85);
      group.add(arch2);
      [-1, 1].forEach(function (sx) {
        if (!topsy) addBanner(group, backX + sx * (GATE_W / 2 + 0.6), WALL_H + 0.9, backZ - 1.14, Math.PI, c.flag, 0.85, sx > 0);
        if (glow) lanterns.push(addLantern(group, backX + sx * (GATE_W / 2 + 0.6), 3.4, backZ - 1.1, Math.PI));
      });
      var hang = topsy ? [] : [[-3.0, keepH - 0.7, 2.06, 1.5], [3.0, keepH - 0.7, 2.06, 1.5]];
      if (!topsy) [-1, 1].forEach(function (sx) { hang.push([sx * (GATE_W / 2 + 1.5), WALL_H + 1.7, W + 1.33, 1.05]); });
      hang.forEach(function (h, i) { addBanner(group, h[0], h[1], h[2], 0, c.flag, h[3], i % 2); });
      if (glow) [-1, 1].forEach(function (sx) { lanterns.push(addLantern(group, sx * (GATE_W / 2 + 3.2), 4.6, W + 0.7, 0)); });
      if (c.vines) {
        var spots = [[-8.5, W + 0.72, 0, 1.6], [-5.5, W + 0.72, 0, 1.9], [5.2, W + 0.72, 0, 1.7], [8.8, W + 0.72, 0, 1.5],
          [-W - 0.72, 6, -Math.PI / 2, 1.8], [-W - 0.72, -4, -Math.PI / 2, 1.6], [W + 0.72, 3, Math.PI / 2, 1.9], [W + 0.72, -6, Math.PI / 2, 1.7]];
        var vines = ['Prop_Vine1', 'Prop_Vine2', 'Prop_Vine5', 'Prop_Vine4', 'Prop_Vine6'];
        spots.forEach(function (sp, i) {
          var g = piece(vines[i % vines.length], null, 'base');
          g.scale.setScalar(sp[3]);
          g.rotation.y = sp[2];
          if (Math.abs(sp[2]) > 0) g.position.set(sp[0], 0, sp[1]); else g.position.set(sp[0], 0, sp[1]);
          group.add(g);
        });
      }
    }

    // The dark passages through the gates.
    var dim = new THREE.MeshBasicMaterial({ color: 0x120e0b });
    [[0, W - 0.9], [backX, backZ + 0.9]].forEach(function (at) {
      var passage = new THREE.Mesh(kit.geo('box'), dim);
      passage.scale.set(GATE_W - 0.1, GATE_H + 0.3, 3.0);           // behind the raised drawbridge, up into the arch
      passage.position.set(at[0], (GATE_H + 0.3) / 2, at[1]);
      group.add(passage);
    });

    // Water: a moat round the walls, or a whole lake with a wooden causeway.
    var water = K.build.waterMat(stop.night ? '#33448a' : '#3f93cc', { height: 0.3, scale: c.shape === 'lake' ? 0.5 : 0.8 });
    water.polygonOffset = true; water.polygonOffsetFactor = -1; water.polygonOffsetUnits = -8;      // never flickers against the ground, however far off
    var moatIn = W + 1.2, moatOut = W + 4.6;
    if (c.shape === 'lake') {
      var lake = new THREE.Mesh(new THREE.CircleGeometry(70, 64).rotateX(-Math.PI / 2), water);
      lake.position.y = 0.04;
      group.add(lake);
      var island = new THREE.Mesh(new THREE.CircleGeometry(W + 1.1, 28), new THREE.MeshLambertMaterial({ color: stop.land.ground2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -16 }));
      island.rotation.x = -Math.PI / 2; island.position.y = 0.08;
      group.add(island);
      // Causeways to both gates: planks on posts, with a rail each side.
      var way = [];
      [[0, 1], [backX, -1]].forEach(function (w) {
        var x = w[0], d = w[1];
        way.push({ g: 'box', c: '#8a6238', p: [x, 0.1, d * (W + 37)], s: [GATE_W - 0.3, 0.16, 64] });
        for (var pz = 0; pz < 64; pz += 1) way.push({ g: 'box', c: ['#a77b4f', '#9c7147', '#b08558'][Math.floor(pz * 2.6) % 3],
          p: [x, 0.2, d * (W + 5.5 + pz)], s: [GATE_W + 0.2, 0.09, 0.92] });
        [-1, 1].forEach(function (sx) {
          for (var q = 0; q <= 16; q++) way.push({ g: 'cyl6', c: '#6e4d2e', p: [x + sx * (GATE_W / 2 + 0.2), 0.5, d * (W + 5.2 + q * 4)], s: [0.22, 1.5, 0.22] });
          way.push({ g: 'box', c: '#7a5634', p: [x + sx * (GATE_W / 2 + 0.2), 1.0, d * (W + 37)], s: [0.1, 0.14, 64] });
        });
      });
      group.add(kit.mesh(way));
    } else {
      var moat = new THREE.Mesh(new THREE.RingGeometry(moatIn * Math.SQRT2, moatOut * Math.SQRT2, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), water);
      moat.position.y = 0.05;
      group.add(moat);
    }

    // Drawbridge: hinged at the foot of the gate, swinging down over the moat.
    var bridgeParts = [];
    for (var pl = 0; pl < 6; pl++) bridgeParts.push({ g: 'box', c: ['#9a6b40', '#8f6238', '#a67648'][pl % 3],
      p: [(pl - 2.5) * (GATE_W - 0.2) / 6, 0, 2.6], s: [(GATE_W - 0.2) / 6 - 0.03, 0.26, 5.2] });       // planks lengthways…
    [0.8, 2.6, 4.4].forEach(function (z) { bridgeParts.push({ g: 'box', c: '#4c4a50', p: [0, 0, z], s: [GATE_W - 0.12, 0.31, 0.2] }); });   // …in iron bands
    var bridge = new THREE.Group();
    bridge.position.set(0, 0.22, W + 0.8);
    bridge.add(kit.mesh(bridgeParts));
    group.add(bridge);
    var backBridge = kit.mesh(bridgeParts);
    backBridge.position.set(backX, 0.22, backZ - 0.8);
    backBridge.rotation.y = Math.PI;
    group.add(backBridge);
    function setBridge(k) { bridge.rotation.x = -Math.PI / 2 * (1 - kit.ease(k)); }
    setBridge(0);

    // Flags that flutter.
    var flagMeshes = flags.map(function (f, i) {
      var g = K.build.flagpole(c.flag, 2.3, 1.9, 1.05);
      g.position.set(f[0], f[1], f[2]);
      g.userData.phase = i * 1.3;
      group.add(g);
      return g;
    });

    var made = {
      group: group,
      setBridge: setBridge,
      front: W + 0.8,               // z of the gate's threshold
      bridgeEnd: W + 6,             // z where the lowered drawbridge meets the road
      radius: c.shape === 'lake' ? 70 : W + 5,
      back: { x: backX, front: -backZ + 0.8, deck: function (d) { return this.way(d + W + backZ); }, way: null },
      // How high the way in is, d metres from the castle's middle (the causeway, then the bridge).
      deck: function (d) {
        var h = c.shape === 'lake' ? 0.245 * kit.ease((W + 70 - d) / 2) : 0;
        return Math.max(h, 0.36 * kit.ease((W + 6.6 - d) / 1.2)) * kit.ease((d - W + 1) / 1.5);
      },
      update: function (t) {
        flagMeshes.forEach(function (g) { g.rotation.y = Math.sin(t * 2.2 + g.userData.phase) * 0.35; });
      },
      dispose: function () { kit.dispose(group); }
    };
    made.back.way = made.deck;
    return made;
  };
})(globalThis.QQ = globalThis.QQ || {});
