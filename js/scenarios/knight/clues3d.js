// What the Crazy Princess left behind in each courtyard: one prop per clue in K.CLUES.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;

  function cow(c) { return K.cowParts(c, false); }
  function legs(group, pts) {
    return pts.map(function (p) {
      var g = new THREE.Group();
      g.position.set(p[0], 0.62, p[1]);
      g.add(kit.mesh([{ g: 'cyl6', c: '#e8e2d8', p: [0, -0.31, 0], s: [0.18, 0.62, 0.18] }, { g: 'box', c: '#3a3030', p: [0, -0.58, 0], s: [0.2, 0.08, 0.2] }]));
      group.add(g);
      return g;
    });
  }
  function duck(s) {
    return [{ g: 'smooth', c: '#ffd34d', p: [0, 0.25, 0], s: [0.55 * s, 0.4 * s, 0.7 * s] }, { g: 'smooth', c: '#ffd34d', p: [0, 0.55 * s, 0.22 * s], s: 0.36 * s },
      { g: 'cone', c: '#ff8a3d', p: [0, 0.52 * s, 0.42 * s], s: [0.12 * s, 0.2 * s, 0.12 * s], r: [Math.PI / 2, 0, 0] },
      { g: 'ball0', c: '#1e1a26', p: [0.1 * s, 0.62 * s, 0.34 * s], s: 0.06 * s }, { g: 'ball0', c: '#1e1a26', p: [-0.1 * s, 0.62 * s, 0.34 * s], s: 0.06 * s }];
  }

  // id: a K.CLUES key. ctx: { r (rng), stone, keep: { z, y, w } (front face), towers: [[x, z, top]], flags: [[x, y, z]] }.
  // Returns { group, update(dt, t), folk: [extra folk to place], keepClear } .
  K.buildClue = function (id, ctx) {
    var r = ctx.r, group = new THREE.Group(), anim = function () {}, folk = [];
    if (id === 'jelly') {
      group.add(kit.mesh([
        { g: 'cyl', c: ctx.stone, p: [0, 0.45, 0], s: [5.2, 0.9, 5.2] },
        { g: 'torus', c: ctx.stone, p: [0, 0.9, 0], s: [2.5, 2.5, 2.2], r: [Math.PI / 2, 0, 0] },
        { g: 'cyl6', c: ctx.stone, p: [0, 1.6, 0], s: [0.5, 2.2, 0.5] }, { g: 'cyl', c: ctx.stone, p: [0, 2.7, 0], s: [1.6, 0.25, 1.6] }]));
      var jelly = new THREE.Group();
      jelly.position.set(0, 0.9, 0);
      jelly.add(kit.mesh([{ g: 'smooth', c: '#6ee05a', p: [0, 0, 0], s: [4.6, 1.2, 4.6] },
        { g: 'smooth', c: '#9cf28a', p: [-0.8, 0.35, 0.6], s: [1.2, 0.5, 1.0] }, { g: 'smooth', c: '#9cf28a', p: [1.0, 0.3, -0.5], s: [0.9, 0.4, 0.8] }], 'smooth'));
      var top = new THREE.Group();
      top.position.set(0, 2.85, 0);
      top.add(kit.mesh([{ g: 'smooth', c: '#6ee05a', p: [0, 0.2, 0], s: [1.4, 0.7, 1.4] }, { g: 'smooth', c: '#e8303a', p: [0, 0.65, 0], s: 0.35 }], 'smooth'));
      group.add(jelly, top);
      anim = function (dt, t) {
        var w = Math.sin(t * 5.5) * 0.06;
        jelly.scale.set(1 + w, 1 - w * 1.6, 1 + w);
        top.scale.set(1 - w, 1 + w * 1.8, 1 - w);
      };
    } else if (id === 'cows') {
      var cows = [-2.4, 2.4].map(function (x, i) {
        var g = new THREE.Group();
        g.position.set(x, 0, 0);
        g.add(kit.mesh(cow(i ? '#48dbfb' : '#ff5d8f')));
        var ls = legs(g, [[0.32, 0.6], [-0.32, 0.6], [0.32, -0.6], [-0.32, -0.6]]);
        group.add(g);
        return { g: g, legs: ls, ph: i * Math.PI };
      });
      anim = function (dt, t) {
        cows.forEach(function (c) {
          var b = t * 4 + c.ph;
          c.g.position.y = Math.abs(Math.sin(b)) * 0.5;
          c.g.rotation.y = Math.sin(t * 1.3 + c.ph) * 1.2;
          c.g.rotation.z = Math.sin(b) * 0.12;
          c.legs.forEach(function (l, k) { l.rotation.x = Math.sin(b + k * 1.6) * 0.6; });
        });
      };
    } else if (id === 'socks') {
      // A stripy sock on every flagpole, and a heap of spares.
      var socks = (ctx.flags || []).map(function (f, i) {
        var g = new THREE.Group();
        g.position.set(f[0], f[1], f[2]);
        var cols = [['#e8455a', '#ffffff'], ['#48dbfb', '#ffd23f'], ['#9b7fff', '#5ee69a'], ['#ff8a3d', '#2a2a6a']][i % 4];
        var p = [{ g: 'cyl6', c: '#5a4632', p: [0, 0.9, 0], s: [0.12, 1.8, 0.12] }];
        for (var k = 0; k < 4; k++) p.push({ g: 'box', c: cols[k % 2], p: [0.4, 1.5 - k * 0.32, 0], s: [0.42, 0.32, 0.2] });
        p.push({ g: 'box', c: cols[0], p: [0.68, 0.38 + 0.1, 0], s: [0.7, 0.3, 0.2] });
        g.add(kit.mesh(p));
        group.add(g);
        return g;
      });
      var heap = [];
      for (var s = 0; s < 14; s++) heap.push({ g: 'box', c: r.pick(['#e8455a', '#48dbfb', '#ffd23f', '#9b7fff', '#ffffff', '#5ee69a']),
        p: [r.range(-1.4, 1.4), 0.12 + s * 0.06, r.range(-1.2, 1.2)], s: [0.9, 0.18, 0.35], r: [0, r.range(0, 3), 0] });
      group.add(kit.mesh(heap));
      anim = function (dt, t) { socks.forEach(function (g, i) { g.rotation.y = Math.sin(t * 2.4 + i) * 0.5; }); };
    } else if (id === 'cake') {
      var tiers = [['#ffd1e8', 6.4, 2.0], ['#fff3c9', 5.0, 1.9], ['#c9f2ff', 3.7, 1.8], ['#ffd1e8', 2.5, 1.7]], y = 0, cp = [];
      tiers.forEach(function (tr, i) {
        cp.push({ g: 'cyl', c: tr[0], p: [0, y + tr[2] / 2, 0], s: [tr[1], tr[2], tr[1]] });
        cp.push({ g: 'torus', c: '#ffffff', p: [0, y + tr[2], 0], s: [tr[1] / 2, tr[1] / 2, 1.6], r: [Math.PI / 2, 0, 0] });
        for (var c = 0; c < 8; c++) {
          var a = c / 8 * Math.PI * 2 + i;
          cp.push({ g: 'smooth', c: '#e8303a', p: [Math.sin(a) * tr[1] * 0.42, y + tr[2] + 0.18, Math.cos(a) * tr[1] * 0.42], s: 0.32 });
        }
        y += tr[2];
      });
      for (var cd = 0; cd < 5; cd++) {
        var ca = cd / 5 * Math.PI * 2;
        cp.push({ g: 'cyl6', c: ['#ff5d8f', '#48dbfb', '#ffd23f', '#5ee69a', '#9b7fff'][cd], p: [Math.sin(ca) * 0.7, y + 0.5, Math.cos(ca) * 0.7], s: [0.16, 1.0, 0.16] });
      }
      group.add(kit.mesh(cp, 'smooth'));
      var flames = kit.mesh([0, 1, 2, 3, 4].map(function (k) {
        var a = k / 5 * Math.PI * 2;
        return { g: 'cone', c: '#ffcf4a', p: [Math.sin(a) * 0.7, y + 1.15, Math.cos(a) * 0.7], s: [0.16, 0.32, 0.16] };
      }), 'glow');
      group.add(flames);
      anim = function (dt, t) { flames.scale.y = 1 + Math.sin(t * 13) * 0.04; };
    } else if (id === 'bubbles') {
      var N = 140, bp = [], bv = [];
      for (var b = 0; b < N; b++) { bp.push(r.range(-14, 14), r.range(0, 14), r.range(-14, 12)); bv.push(r.range(0.5, 1.3)); }
      var bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
      var pts = new THREE.Points(bg, new THREE.PointsMaterial({ size: 0.9, map: kit.dot(), color: 0xcff4ff, transparent: true, depthWrite: false, opacity: 0.85 }));
      pts.frustumCulled = false;
      group.add(pts);
      group.add(kit.mesh([{ g: 'cyl', c: '#9a6b40', p: [0, 0.7, 0], s: [1.6, 1.4, 1.6] }, { g: 'disc', c: '#cff4ff', p: [0, 1.42, 0], s: [1.4, 1, 1.4] },
        { g: 'torus', c: '#ff5d8f', p: [0.9, 2.0, 0], s: [0.5, 0.5, 0.5] }, { g: 'cyl6', c: '#ff5d8f', p: [0.9, 1.45, 0], s: [0.07, 0.7, 0.07] }]));
      anim = function (dt, t) {
        var P = bg.attributes.position;
        for (var i = 0; i < N; i++) {
          var yy = P.getY(i) + bv[i] * dt;
          if (yy > 14) yy = 0.5;
          P.setY(i, yy);
          P.setX(i, P.getX(i) + Math.sin(t * 0.8 + i) * dt * 0.3);
        }
        P.needsUpdate = true;
      };
    } else if (id === 'smiley') {
      var k = ctx.keep, sm = [{ g: 'cyl', c: '#ffe066', p: [0, 0, 0], s: [6, 0.12, 6], r: [Math.PI / 2, 0, 0] },
        { g: 'smooth', c: '#2a2236', p: [-1.0, 0.8, 0.1], s: [0.6, 0.9, 0.12] }, { g: 'smooth', c: '#2a2236', p: [1.0, 0.8, 0.1], s: [0.6, 0.9, 0.12] },
        { g: new THREE.TorusGeometry(1.6, 0.16, 6, 20, Math.PI), c: '#2a2236', p: [0, -0.2, 0.1], r: [0, 0, Math.PI] }];
      var face = new THREE.Group();
      face.position.set(0, k.y, k.z + 0.08);
      face.add(kit.mesh(sm));
      group.add(face);
      // A ladder and a pot of yellow paint left at the bottom.
      group.add(kit.mesh([{ g: 'box', c: '#8a6a48', p: [2.6, 3.0, k.z + 0.7], s: [0.12, 6, 0.12], r: [-0.12, 0, 0] },
        { g: 'box', c: '#8a6a48', p: [3.6, 3.0, k.z + 0.7], s: [0.12, 6, 0.12], r: [-0.12, 0, 0] },
        { g: 'cyl', c: '#ffe066', p: [4.4, 0.3, k.z + 1.6], s: [0.6, 0.6, 0.6] }]
        .concat([0, 1, 2, 3, 4, 5, 6, 7].map(function (n) { return { g: 'box', c: '#8a6a48', p: [3.1, 0.5 + n * 0.7, k.z + 0.7 + (3 - n * 0.7) * 0.12], s: [1.0, 0.1, 0.1] }; }))));
    } else if (id === 'kite') {
      var kp = ctx.keep;
      var kite = new THREE.Group();
      kite.position.set(7.4, kp.top - 1.2, kp.z + 0.9);     // snagged on the corner of the keep
      kite.add(kit.mesh([{ g: 'cone4', c: '#ff5d8f', p: [0, 0.6, 0], s: [1.8, 1.2, 0.08], r: [0, Math.PI / 4, 0] },
        { g: 'cone4', c: '#48dbfb', p: [0, -0.9, 0], s: [1.8, 1.8, 0.08], r: [Math.PI, Math.PI / 4, 0] }]));
      var tail = [];
      for (var q = 0; q < 5; q++) tail.push({ g: 'box', c: ['#ffd23f', '#5ee69a', '#9b7fff'][q % 3], p: [0.25 * q, -2.1 - q * 0.45, 0], s: [0.35, 0.18, 0.05], r: [0, 0, 0.6] });
      kite.add(kit.mesh(tail));
      group.add(kite);
      var line = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(7.4, kp.top - 2.2, kp.z + 0.9), new THREE.Vector3(3.2, 0.9, -5)]);
      group.add(new THREE.Line(line, new THREE.LineBasicMaterial({ color: 0xf6f0e2 })));
      anim = function (dt, t) { kite.rotation.z = Math.sin(t * 1.7) * 0.15; kite.rotation.y = Math.sin(t * 1.1) * 0.3; };
    } else if (id === 'ducks') {
      group.add(kit.mesh([{ g: 'cyl', c: ctx.stone, p: [0, 0.6, 0], s: [2.8, 1.2, 2.8] }, { g: 'cyl', c: '#3a5a8a', p: [0, 1.15, 0], s: [2.3, 0.1, 2.3] },
        { g: 'box', c: '#7a5232', p: [-1.25, 2.0, 0], s: [0.18, 2.2, 0.18] }, { g: 'box', c: '#7a5232', p: [1.25, 2.0, 0], s: [0.18, 2.2, 0.18] },
        { g: 'cone4', c: '#a8432f', p: [0, 3.6, 0], s: [3.6, 1.2, 2.2], r: [0, Math.PI / 4, 0] }]));
      var dp = [];
      for (var d = 0; d < 12; d++) { var dd = duck(0.9); dd.forEach(function (pt) { var a = d * 0.52; pt.p = [pt.p[0] + Math.sin(a) * (0.3 + (d % 3) * 0.3), pt.p[1] + 1.1 + Math.floor(d / 4) * 0.4, pt.p[2] + Math.cos(a) * (0.3 + (d % 3) * 0.3)]; dp.push(pt); }); }
      for (var e = 0; e < 9; e++) { var a2 = r.range(0, Math.PI * 2), rr = r.range(1.8, 4); duck(1).forEach(function (pt) { pt.p = [pt.p[0] + Math.sin(a2) * rr, pt.p[1], pt.p[2] + Math.cos(a2) * rr]; dp.push(pt); }); }
      var ducks = kit.mesh(dp, 'smooth');
      group.add(ducks);
      anim = function (dt, t) { ducks.position.y = Math.abs(Math.sin(t * 2)) * 0.05; };
    } else if (id === 'hats') {
      for (var h = 0; h < 3; h++) folk.push({ job: 'guard', hat: 'tall' });
      group.add(kit.mesh([{ g: 'cyl', c: '#ff5d8f', p: [0, 0.4, 0], s: [0.5, 0.8, 0.5] }, { g: 'cyl', c: '#ffffff', p: [0, 1.2, 0], s: [0.5, 0.8, 0.5] },
        { g: 'cyl', c: '#ff5d8f', p: [0, 2.0, 0], s: [0.5, 0.8, 0.5] }, { g: 'smooth', c: '#ffd23f', p: [0, 2.6, 0], s: 0.35 },
        { g: 'box', c: '#8a6a48', p: [1.2, 0.35, 0.4], s: [1.6, 0.7, 1.0] }]));
    } else if (id === 'rabbit') {
      var g1 = '#3f8a36', g2 = '#4f9a3f';
      var bun = new THREE.Group();
      bun.add(kit.mesh([
        { g: 'box', c: '#8a6a48', p: [0, 0.4, 0], s: [3.2, 0.8, 3.2] },
        { g: 'ball', c: g1, p: [0, 2.2, 0], s: [3.2, 3.0, 3.6] }, { g: 'ball', c: g2, p: [0, 4.4, 0.9], s: [2.2, 2.0, 2.0] },
        { g: 'ball', c: g1, p: [-0.5, 6.4, 0.6], s: [0.7, 2.8, 0.5], r: [0, 0, 0.15] }, { g: 'ball', c: g1, p: [0.5, 6.4, 0.6], s: [0.7, 2.8, 0.5], r: [0, 0, -0.15] },
        { g: 'ball', c: '#ffffff', p: [0, 1.6, -1.8], s: 1.1 },
        { g: 'ball0', c: '#1e1a26', p: [-0.5, 4.7, 1.82], s: 0.25 }, { g: 'ball0', c: '#1e1a26', p: [0.5, 4.7, 1.82], s: 0.25 },
        { g: 'ball0', c: '#ff8ab8', p: [0, 4.3, 1.95], s: 0.3 }]));
      group.add(bun);
      group.add(kit.mesh([{ g: 'cyl6', c: '#a0a0a0', p: [2.4, 0.9, 1.2], s: [0.1, 1.8, 0.1], r: [0, 0, 0.5] },
        { g: 'box', c: '#7a7a7a', p: [2.9, 0.15, 1.2], s: [0.6, 0.06, 0.12] }]));     // the hedge trimmers left behind
      anim = function (dt, t) { bun.rotation.y = Math.sin(t * 0.5) * 0.08; };
    }
    return { group: group, update: anim, folk: folk };
  };
})(globalThis.QQ = globalThis.QQ || {});
