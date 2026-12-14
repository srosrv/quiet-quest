// Castles, built from the stop's `castle` recipe. Gate and drawbridge face +z.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;

  var W = 11;            // half the width of the curtain walls
  var WALL_H = 6, GATE_W = 3.8, GATE_H = 4.6;

  function shade(hex, k) { return new THREE.Color(hex).multiplyScalar(k).getStyle(); }

  // stop: a K.STOPS entry. Returns { group, setBridge(0..1), update(t), front, radius }.
  K.buildCastle = function (stop) {
    var c = stop.castle, r = QQ.rng.create(QQ.rng.hash('castle:' + stop.id));
    var group = new THREE.Group();
    var stone = [], roofs = [], lit = [], own = [];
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
      var len = Math.hypot(x1 - x0, z1 - z0);
      stone.push({ g: 'box', c: c.stone, p: [(x0 + x1) / 2, h / 2, (z0 + z1) / 2], s: [1.4, h, len], r: [0, Math.atan2(x1 - x0, z1 - z0), 0] });
      merlons(x0, z0, x1, z1, h);
    }
    function windowAt(x, y, z, rotY) {
      (glow ? lit : stone).push({ g: 'box', c: glow ? '#ffd76a' : '#2a2430', p: [x, y, z], s: [0.5, 0.9, 0.12], r: [0, rotY, 0] });
    }
    function tower(x, z, rad, h, roofH) {
      if (topsy) return;
      stone.push({ g: 'cyl', c: c.stone, p: [x, h / 2, z], s: [rad * 2, h, rad * 2] });
      stone.push({ g: 'cyl', c: dark, p: [x, h + 0.25, z], s: [rad * 2.25, 0.5, rad * 2.25] });
      roofs.push({ g: 'cone', c: c.roof, p: [x, h + 0.5 + roofH / 2, z], s: [rad * 2.5, roofH, rad * 2.5] });
      if (c.snow) roofs.push({ g: 'cone', c: '#ffffff', p: [x, h + 0.5 + roofH * 0.82, z], s: [rad * 1.0, roofH * 0.38, rad * 1.0] });
      for (var w = 0; w < 3; w++) {
        var a = Math.atan2(x, z) + (w - 1) * 0.9 + (z > 0 ? 0 : Math.PI);
        windowAt(x + Math.sin(a) * rad * 1.01, h * (0.45 + 0.18 * (w % 2)), z + Math.cos(a) * rad * 1.01, a);
      }
      flags.push([x, h + 0.5 + roofH, z]);
    }
    var flags = [];

    if (!topsy) {
      // Curtain walls with a gap for the gate at the front.
      var gx = GATE_W / 2 + 0.9;
      wall(-W, W, -gx, W, WALL_H); wall(gx, W, W, W, WALL_H);
      wall(-W, -W, W, -W, WALL_H); wall(-W, -W, -W, W, WALL_H); wall(W, -W, W, W, WALL_H);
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
      merlons(-4.5, 2, 4.5, 2, keepH); merlons(-4.5, -6, 4.5, -6, keepH);
      roofs.push({ g: 'cone4', c: roofDark, p: [0, keepH + 3, -2], s: [11.5, 6, 10.5], r: [0, Math.PI / 4, 0] });
      if (c.snow) roofs.push({ g: 'cone4', c: '#ffffff', p: [0, keepH + 4.7, -2], s: [5, 2.6, 4.6], r: [0, Math.PI / 4, 0] });
      for (var wy = 0; wy < 2; wy++) for (var wx = -1; wx <= 1; wx++) windowAt(wx * 2.6, keepH * (0.55 + wy * 0.22), 2.06, 0);
      flags.push([0, keepH + 6, -2]);
      if (c.towers === 5) tower(0, -2, 1.8, keepH + 6, 8);
    } else {
      // The Topsy-Turvy Tower: wider at the top than the bottom, with wonky turrets.
      var body = new THREE.CylinderGeometry(6.5, 3.2, 20, 12);
      own.push(body);
      stone.push({ g: body, c: c.stone, p: [0, 10, -3] });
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
      wall(-8, W - 3, -8, -9, 4); wall(8, W - 3, 8, -9, 4); wall(-8, -9, 8, -9, 4);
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
        stone.push({ g: 'ball0', c: r.chance(0.3) ? '#c43a3a' : '#5a3424', p: p, s: r.range(0.25, 0.45) });
      }
    }

    group.add(kit.mesh(stone));
    if (roofs.length) group.add(kit.mesh(roofs));
    if (lit.length) group.add(kit.mesh(lit, 'glow'));
    own.forEach(function (g) { g.dispose(); });

    // The dark passage through the gate.
    var passage = new THREE.Mesh(kit.geo('box'), new THREE.MeshBasicMaterial({ color: 0x120e0b }));
    passage.scale.set(GATE_W - 0.1, GATE_H - 0.1, 3.2);
    passage.position.set(0, (GATE_H - 0.1) / 2, W - 0.6);
    group.add(passage);

    // Water: a moat round the walls, or a whole lake with a wooden causeway.
    var water = new THREE.MeshLambertMaterial({ color: stop.night ? 0x3a4a8a : 0x5aaee0 });
    var moatIn = W + 1.2, moatOut = W + 4.6;
    if (c.shape === 'lake') {
      var lake = new THREE.Mesh(new THREE.CircleGeometry(70, 40), water);
      lake.rotation.x = -Math.PI / 2; lake.position.y = 0.04;
      group.add(lake);
      var island = new THREE.Mesh(new THREE.CircleGeometry(W + 1.1, 28), new THREE.MeshLambertMaterial({ color: stop.land.ground2 }));
      island.rotation.x = -Math.PI / 2; island.position.y = 0.08;
      group.add(island);
      group.add(kit.mesh([{ g: 'box', c: '#a77b4f', p: [0, 0.12, W + 37], s: [GATE_W, 0.25, 64] },
        { g: 'box', c: '#7a5634', p: [GATE_W / 2 + 0.15, 0.45, W + 37], s: [0.2, 0.6, 64] },
        { g: 'box', c: '#7a5634', p: [-GATE_W / 2 - 0.15, 0.45, W + 37], s: [0.2, 0.6, 64] }]));
    } else {
      var moat = new THREE.Mesh(new THREE.RingGeometry(moatIn, moatOut, 4, 1, Math.PI / 4), water);
      moat.rotation.x = -Math.PI / 2; moat.position.y = 0.05;
      moat.scale.set(Math.SQRT2, Math.SQRT2, 1);
      group.add(moat);
    }

    // Drawbridge: hinged at the foot of the gate, swinging down over the moat.
    var bridge = new THREE.Group();
    bridge.position.set(0, 0.22, W + 0.8);
    bridge.add(kit.mesh([
      { g: 'box', c: '#9a6b40', p: [0, 0, 2.6], s: [GATE_W - 0.2, 0.3, 5.2] },
      { g: 'box', c: '#6e4a2a', p: [0, 0.17, 1.0], s: [GATE_W - 0.2, 0.06, 0.18] },
      { g: 'box', c: '#6e4a2a', p: [0, 0.17, 2.6], s: [GATE_W - 0.2, 0.06, 0.18] },
      { g: 'box', c: '#6e4a2a', p: [0, 0.17, 4.2], s: [GATE_W - 0.2, 0.06, 0.18] }
    ]));
    group.add(bridge);
    function setBridge(k) { bridge.rotation.x = -Math.PI / 2 * (1 - kit.ease(k)); }
    setBridge(0);

    // Flags that flutter.
    var flagMeshes = flags.map(function (f, i) {
      var g = new THREE.Group();
      g.position.set(f[0], f[1], f[2]);
      g.add(kit.mesh([{ g: 'cyl6', c: '#5a4632', p: [0, 0.9, 0], s: [0.12, 1.8, 0.12] },
        { g: 'box', c: c.flag, p: [0.75, 1.45, 0], s: [1.4, 0.8, 0.06] }]));
      g.userData.phase = i * 1.3;
      group.add(g);
      return g;
    });

    return {
      group: group,
      setBridge: setBridge,
      front: W + 0.8,               // z of the gate's threshold
      bridgeEnd: W + 6,             // z where the lowered drawbridge meets the road
      radius: c.shape === 'lake' ? 70 : W + 5,
      update: function (t) {
        flagMeshes.forEach(function (g) { g.rotation.y = Math.sin(t * 2.2 + g.userData.phase) * 0.35; });
      },
      dispose: function () { kit.dispose(group); }
    };
  };
})(globalThis.QQ = globalThis.QQ || {});
