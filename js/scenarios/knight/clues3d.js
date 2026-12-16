// What the Crazy Princess left behind in each courtyard: one scene per clue in K.CLUES.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit, B = K.build;
  var WOOD = '#8a6038', PARTY = ['#ff5d8f', '#48bfe8', '#ffd23f', '#5ed68a', '#9b7fff'];

  function V(x, y, z) { return new THREE.Vector3(x || 0, y || 0, z || 0); }
  function metal(parts) { return kit.mesh(parts, 'metal'); }
  function both(f) { f(-1); f(1); }

  // ---------- ducks ----------
  // A puppet duck that bobs (in water) or hops along (on land).
  function duck(size) {
    var d = K.puppet(K.duckDesign());
    d.group.scale.setScalar(size);
    d.ph = Math.random() * 9;
    return d;
  }
  function bobDuck(d, dt, t, x, y, z, turn) {
    var s = Math.sin(t * 2.1 + d.ph);
    d.group.position.set(x, y + s * 0.025, z);
    d.group.rotation.y = turn;
    d.begin();
    d.bone.root.rotation.set(Math.sin(t * 1.7 + d.ph) * 0.09, 0, Math.cos(t * 2.3 + d.ph) * 0.1);
    d.bone.head.rotation.y = Math.sin(t * 0.9 + d.ph * 2) * 0.4;
    d.swing(dt);
  }
  function hopDuck(d, dt, t, x, z, turn, pace) {
    var k = ((t * pace + d.ph) % 1 + 1) % 1, air = k < 0.62 ? Math.sin(k / 0.62 * Math.PI) : 0, squash = k > 0.62 ? Math.sin((k - 0.62) / 0.38 * Math.PI) * 0.22 : 0;
    d.group.position.set(x, 0, z);
    d.group.rotation.y = turn;
    d.begin();
    d.bone.root.position.y = air * 0.26;
    d.bone.root.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
    d.bone.root.rotation.x = -Math.cos(Math.min(1, k / 0.62) * Math.PI) * 0.22 * (k < 0.62 ? 1 : 0);
    d.swing(dt);
  }

  var MAKE = {
    // The well is brim-full of rubber ducks, with more hopping round it in a line.
    ducks: function (group, ctx) {
      var r = ctx.r, stone = ctx.stone, parts = [], roof = ctx.roof;
      parts = parts.concat(B.ring({ r0: 1.14, r1: 1.56, y: 0, h: 0.37, n: 13, c: stone, r: r }), B.ring({ r0: 1.14, r1: 1.53, y: 0.37, h: 0.35, n: 13, c: stone, r: r, turn: 0.5 }), B.ring({ r0: 1.14, r1: 1.55, y: 0.72, h: 0.35, n: 13, c: stone, r: r, turn: 0.1 }),
        B.ring({ r0: 1.07, r1: 1.68, y: 1.07, h: 0.17, n: 11, c: B.shade(stone, 1.12), r: r, rough: 0.5 }));
      // Posts, braces, a windlass with its rope wound round, a crank and the bucket.
      both(function (s) {
        parts.push({ g: K.board(0.19, 2.5, 0.19, 0.022), c: WOOD, p: [s * 1.38, 2.46, 0] }, { g: K.board(0.1, 0.8, 0.1, 0.015), c: B.shade(WOOD, 0.88), p: [s * 1.38, 3.28, 0.36], r: [0.75, 0, 0] }, { g: K.board(0.1, 0.8, 0.1, 0.015), c: B.shade(WOOD, 0.88), p: [s * 1.38, 3.28, -0.36], r: [-0.75, 0, 0] },
          { g: K.board(0.17, 0.17, 2.3, 0.02), c: B.shade(WOOD, 0.95), p: [s * 1.38, 3.56, 0] });
      });
      var wind = new THREE.Group(), rope = [];
      wind.position.set(0, 2.72, 0);
      for (var w = 0; w < 9; w++) rope.push({ g: new THREE.TorusGeometry(0.135, 0.028, 8, 22), c: w % 2 ? '#d8bc85' : '#cbab70', p: [-0.22 + w * 0.052, 0, 0], r: [0, Math.PI / 2, 0.05] });
      wind.add(kit.mesh(rope.concat([{ g: 'cyl', c: B.shade(WOOD, 1.1), s: [0.22, 2.6, 0.22], r: [0, 0, Math.PI / 2] }])),
        metal([kit.seg('#6a6668', [1.28, 0, 0], [1.72, 0, 0], 0.032, 'cyl6'), kit.seg('#6a6668', [1.72, 0, 0], [1.72, -0.42, 0], 0.03, 'cyl6'), kit.seg('#b98a55', [1.7, -0.42, 0], [1.98, -0.42, 0], 0.045, 'cyl6')]));
      group.add(wind);
      // A shingled roof.
      var slope = 0.72, long = 3.5, rows = 6;
      both(function (s) {
        for (var q = 0; q < rows; q++) for (var n = 0; n < 8; n++) {
          var along = -long / 2 + (n + 0.5 + (q % 2 ? 0.25 : -0.25)) * long / 8, down = (rows - 1 - q) * 0.27 + 0.12;
          parts.push({ g: K.board(long / 8 - 0.02, 0.05, 0.42, 0.012), c: B.shade(roof, 0.8 + r.next() * 0.35), p: [along, 4.42 - Math.sin(slope) * down + q * 0.004, s * Math.cos(slope) * down], r: [s * (slope - 0.1), 0, 0] });
        }
        parts.push({ g: new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-1.05, 0), new THREE.Vector2(1.05, 0), new THREE.Vector2(0, 0.86)]), { depth: 0.07, bevelEnabled: false }), c: B.shade(WOOD, 1.12), p: [s * 1.38 - 0.035, 3.6, 0], r: [0, Math.PI / 2, 0] });
      });
      parts.push(kit.seg(B.shade(roof, 0.75), [-long / 2 - 0.06, 4.46, 0], [long / 2 + 0.06, 4.46, 0], 0.075, 'cyl'));
      group.add(kit.mesh(parts));
      var WATER = 0.86;                                       // well below the rim, so it can't be mistaken for the stone
      group.add(B.pool(1.2, ctx.night ? '#2f4a8a' : '#2f86b8', WATER, { height: 0.35 }));
      var bucket = new THREE.Group(), rider = duck(0.62), line = kit.mesh([{ g: 'cyl6', c: '#cbab70', p: [0, 0.5, 0], s: [0.035, 1, 0.035] }]);
      bucket.add(kit.mesh(B.tub(0.2, 0.26, 0.36, '#b98a55')), metal([{ g: new THREE.TorusGeometry(0.26, 0.014, 6, 20, Math.PI), c: '#6a6668', p: [0, 0.34, 0] }]), rider.group);
      group.add(bucket, line);
      var floating = [], marching = [], onRim = [];
      for (var i = 0; i < 8; i++) { var d = duck(i < 2 ? 0.95 : 0.72); d.at = i < 2 ? 0.3 : 0.82; d.a = i < 2 ? i * Math.PI : (i - 2) / 6 * Math.PI * 2; group.add(d.group); floating.push(d); }
      for (i = 0; i < 7; i++) { d = duck(i ? 0.85 : 1.6); d.ph = i * 0.23; group.add(d.group); marching.push(d); }
      [0.9, 2.5, 5.4].forEach(function (a) { d = duck(0.8); d.a = a; group.add(d.group); onRim.push(d); });
      return function (dt, t) {
        floating.forEach(function (d, i) { var a = d.a + t * (i < 2 ? 0.22 : 0.12); bobDuck(d, dt, t, Math.sin(a) * d.at, WATER - 0.05, Math.cos(a) * d.at, a * 1.4 + Math.sin(t * 0.4 + i) * 0.8); });
        onRim.forEach(function (d) { bobDuck(d, dt, t, Math.sin(d.a) * 1.38, 1.24, Math.cos(d.a) * 1.38, d.a + Math.sin(t * 0.5 + d.a) * 0.6); });
        var lead = t * 0.2;
        marching.forEach(function (d, i) { var a = lead - i * 0.3 - (i ? 0.14 : 0); hopDuck(d, dt, t, Math.sin(a) * 2.95, Math.cos(a) * 2.95, a + Math.PI / 2, i ? 1.9 : 1.3); });
        // Up comes the bucket with a passenger, and down again.
        var lift = Math.sin(t * 0.45) * 0.5 + 0.5, y = kit.lerp(1.12, 1.95, kit.ease(lift));
        wind.rotation.x = -y / 0.135;
        bucket.position.set(0, y, 0);
        bucket.rotation.set(Math.sin(t * 1.7) * 0.07, 0.5, Math.cos(t * 1.4) * 0.05);
        line.position.set(0, y + 0.6, 0); line.scale.y = Math.max(0.05, 2.62 - y - 0.6);
        bobDuck(rider, dt, t, 0, 0.2, 0, 0.3);
      };
    },

    // Two tiers of fountain, brim-full of wobbling jelly that plops from one to the other.
    jelly: function (group, ctx) {
      var r = ctx.r, stone = ctx.stone, pale = B.shade(stone, 1.12);
      var parts = B.ring({ r0: 2.2, r1: 2.72, y: 0, h: 0.36, n: 19, c: stone, r: r }).concat(B.ring({ r0: 2.2, r1: 2.68, y: 0.36, h: 0.34, n: 19, c: stone, r: r, turn: 0.5 }), B.ring({ r0: 2.12, r1: 2.84, y: 0.7, h: 0.16, n: 16, c: pale, r: r, rough: 0.5 }),
        [{ g: B.lathe([[0.75, 0], [0.75, 0.25], [0.5, 0.4], [0.28, 0.7], [0.24, 1.2], [0.34, 1.45], [0.26, 1.55], [0.3, 1.75], [0.8, 1.98], [1.22, 2.2], [1.36, 2.42], [1.4, 2.5], [1.32, 2.54], [1.2, 2.46], [0.6, 2.36], [0, 2.34]], 40), c: pale }]);
      group.add(kit.mesh(parts));
      var green = '#5fe04a', mat = B.jellyMat(green, 0.045), pool = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat);
      pool.scale.set(2.24, 0.62, 2.24); pool.position.y = 0.56; pool.receiveShadow = true;
      // The one on top came out of a fluted mould.
      var mould = B.lathe([[0.001, 1.02], [0.3, 1.0], [0.5, 0.9], [0.62, 0.72], [0.72, 0.68], [0.82, 0.5], [0.9, 0.4], [1.02, 0.15], [1.06, 0]].reverse(), 72, 30), P = mould.attributes.position;
      for (var i = 0; i < P.count; i++) { var a = Math.atan2(P.getX(i), P.getZ(i)), k = 1 + 0.06 * Math.cos(a * 12) * Math.min(1, (1.02 - P.getY(i)) * 2); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
      mould.computeVertexNormals();
      var top = new THREE.Group(), jiggle = new THREE.Mesh(mould, B.jellyMat(green, 0.02));
      jiggle.castShadow = true;
      top.position.y = 2.4;
      top.add(jiggle, kit.mesh([{ g: B.lathe([[0.001, 0.3], [0.05, 0.22], [0.16, 0.16], [0.14, 0.12], [0.25, 0.06], [0.22, 0.02], [0.28, -0.04], [0.2, -0.08], [0, -0.08]].reverse(), 24), c: '#fffaf0', p: [0, 1.03, 0] }], 'smooth'), metal([]));
      top.children.pop();
      top.add(kit.mesh([{ g: 'smooth', c: '#d81f36', p: [0, 1.36, 0], s: 0.27 }, kit.seg('#5a8a3a', [0, 1.46, 0], [0.1, 1.68, 0.03], 0.014, 'cyl6')], 'smooth'));
      group.add(pool, top);
      // Fruit set in the jelly, and a giant spoon somebody has already had a go with.
      var fruit = [];
      for (i = 0; i < 11; i++) { a = r.range(0, 6.28); var rr = r.range(0.9, 1.9); fruit.push({ g: 'smooth', c: r.pick(['#ff8a2a', '#e8303a', '#ffd23f', '#b04fd0']), p: [Math.sin(a) * rr, 0.56 + 0.5 * Math.sqrt(1 - rr * rr / 5.02) - 0.02, Math.cos(a) * rr], s: r.range(0.2, 0.3) }); }
      group.add(kit.mesh(fruit, 'smooth'));
      group.add(metal([kit.seg('#d7dde6', [1.45, 0.95, 1.2], [2.6, 2.85, 2.1], 0.07, 'cyl6'), { g: 'smooth', c: '#d7dde6', p: [1.3, 0.75, 1.08], s: [0.5, 0.75, 0.16], r: [0.45, 0.65, -0.45] }, { g: 'smooth', c: '#d7dde6', p: [2.63, 2.9, 2.13], s: 0.2 }]));
      var drips = [];
      for (i = 0; i < 9; i++) { var m = new THREE.Mesh(kit.geo('smooth'), mat); m.castShadow = true; m.userData.a = i / 9 * Math.PI * 2; m.userData.ph = r.next(); group.add(m); drips.push(m); }
      return function (dt, t) {
        var w = Math.sin(t * 6.2) * 0.07, s = Math.sin(t * 4.1) * 0.05;
        top.scale.set(1 + w, 1 - w * 1.2, 1 + w);
        top.rotation.set(s, 0, Math.cos(t * 4.1) * 0.05);
        pool.scale.y = 0.62 + Math.sin(t * 6.2 + 1) * 0.03;
        drips.forEach(function (d) {           // hang, stretch… plop
          var k = (t * 0.42 + d.userData.ph) % 1, A = d.userData.a, hang = Math.min(1, k / 0.6), fall = Math.max(0, (k - 0.6) / 0.28), gone = k > 0.88;
          var y = 2.4 - hang * 0.28 - fall * fall * 1.1, fat = 0.2 * (0.35 + 0.65 * hang);
          d.position.set(Math.sin(A) * 1.4, y, Math.cos(A) * 1.4);
          d.scale.set(gone ? 0.0001 : fat, fat * (1.2 + hang * 0.9 - fall * 0.8), gone ? 0.0001 : fat);
        });
      };
    },

    // A stage, bunting, and two cows who have learned to dance on their hind legs.
    cows: function (group, ctx) {
      var r = ctx.r, parts = [], n = 22, R = 3.7, i;
      for (i = 0; i < n; i++) { var x = -R + (i + 0.5) * 2 * R / n, l = 2 * Math.sqrt(R * R - x * x); parts.push({ g: K.board(2 * R / n - 0.02, 0.1, l, 0.012), c: B.shade('#b98a55', 0.85 + r.next() * 0.28), p: [x, 0.2, 0] }); }
      parts.push({ g: new THREE.CylinderGeometry(R - 0.02, R + 0.05, 0.17, 48), c: '#7a4f2c', p: [0, 0.085, 0] });
      var posts = [[-3.1, -2.6], [3.1, -2.6], [3.3, 2.5], [-3.3, 2.5]];
      posts.forEach(function (p, i) { if (i < 2) parts.push(kit.seg('#f4ead2', [p[0], 0, p[1]], [p[0], 4.6, p[1]], 0.07, 'cyl6'), { g: 'round', c: PARTY[i], p: [p[0], 4.7, p[1]], s: 0.3 }); });
      parts = parts.concat(B.bunting([-3.1, 4.5, -2.6], [3.1, 4.5, -2.6], 17, PARTY, 0.75));
      group.add(kit.mesh(parts));
      var cows = [0, 1].map(function (i) {
        var c = K.puppet(K.partyCowDesign(), i ? { patch: '#9a5a34', hat: '#48bfe8', collar: '#3d78cf' } : null);
        group.add(c.group);
        return c;
      });
      return function (dt, t) {
        var bt = t * 3.6, bar = Math.floor(bt / (Math.PI * 4)) % 3, spin = kit.ease(((bt / (Math.PI * 4)) % 1 - 0.75) / 0.25) * Math.PI * 2;
        cows.forEach(function (c, i) {
          var m = i ? -1 : 1, s = Math.sin(bt) * m, hop = Math.abs(Math.cos(bt)), b = c.bone, kickL = bar === 1 ? Math.max(0, s) : 0, kickR = bar === 1 ? Math.max(0, -s) : 0;
          c.group.position.set(-m * (1.5 + (bar === 2 ? 0.25 : 0)), 0.25, 0.15);
          c.group.rotation.y = m * 0.25 + (bar === 2 ? spin * m : 0);
          c.begin();
          var UP = 1.18;                                   // reared right up: body upright, head level again
          b.root.position.set(s * 0.14, hop * 0.14, 0);
          b.body.position.y = 1.37; b.body.position.z = -0.03;
          b.body.rotation.set(-UP, s * 0.16, 0); b.root.rotation.z = -s * 0.1;
          b.neck.rotation.set(0.62 + hop * 0.08, 0, 0); b.head.rotation.set(0.42 - hop * 0.12, s * 0.12, s * 0.22);
          b.legBL.rotation.set(UP - kickL * 1.25, 0, 0.1); b.legBR.rotation.set(UP - kickR * 1.25, 0, -0.1);
          b.shinBL.rotation.x = kickL * 0.4; b.shinBR.rotation.x = kickR * 0.4;
          var wave = bar === 0 ? 1 : 0.35;
          b.legFL.rotation.set(-0.35 - 0.6 * wave * Math.max(0, s) - 0.3 * hop, 0, -0.45); b.legFR.rotation.set(-0.35 - 0.6 * wave * Math.max(0, -s) - 0.3 * hop, 0, 0.45);
          b.shinFL.rotation.x = -0.55 + s * 0.4; b.shinFR.rotation.x = -0.55 - s * 0.4;
          b.tail.rotation.x = 0.7; b.tail.rotation.z = s * 0.6;
          c.face(dt, { open: 0.9, low: 0.6, lookX: 0, lookY: 0.1, mouth: 0.55 + 0.25 * hop, smile: 1, wide: 1.1 });
          c.swing(dt);
        });
      };
    },

    // A giant sock flying from every flagpole, a washing line of them, and a basket of spares.
    socks: function (group, ctx) {
      var r = ctx.r, pal = [{ a: '#e8455a', b: '#fff6e6' }, { a: '#48bfe8', b: '#ffd23f' }, { a: '#9b7fff', b: '#5ed68a' }, { a: '#ff8a3d', b: '#3a4a8a' }, { a: '#5ed68a', b: '#fff6e6' }, { a: '#ff7ac8', b: '#8a4ac0' }], socks = [];
      function sock(i, size) { var s = K.puppet(sockDesign(), pal[i % pal.length]); s.group.scale.setScalar(size); s.ph = r.range(0, 9); group.add(s.group); socks.push(s); return s; }
      (ctx.flags || []).forEach(function (f, i) {
        group.add(kit.mesh([{ g: 'cyl6', c: '#6a5038', p: [f[0], f[1] + 1.3, f[2]], s: [0.13, 2.6, 0.13] }, { g: 'round', c: '#f2c94c', p: [f[0], f[1] + 2.66, f[2]], s: 0.28 }]));
        var s = sock(i, 1.25); s.group.position.set(f[0] + 0.08, f[1] + 2.15, f[2]); s.fly = true;
      });
      // The washing line.
      var A = [-4.4, 3.5, -4.2], Z = [4.4, 3.5, -4.2], parts = [], N = 7;
      [A, Z].forEach(function (p) { parts.push({ g: K.board(0.16, 3.9, 0.16, 0.02), c: WOOD, p: [p[0], 1.9, p[2]] }, { g: K.board(0.12, 0.12, 1.3, 0.016), c: B.shade(WOOD, 0.9), p: [p[0], 3.62, p[2]] }, { g: 'ball', c: B.shade(ctx.stone, 0.9), p: [p[0], 0.05, p[2]], s: [0.7, 0.3, 0.7] }); });
      function line(k) { return [kit.lerp(A[0], Z[0], k), 3.62 - 0.42 * 4 * k * (1 - k), A[2]]; }
      for (var i = 0; i < 24; i++) parts.push(kit.seg('#f0e6d0', line(i / 24), line((i + 1) / 24), 0.014, 'cyl6'));
      for (i = 0; i < N; i++) {
        var at = line((i + 0.5 + r.range(-0.12, 0.12)) / N), s = sock(i + 1, 0.82);
        s.group.position.set(at[0], at[1] - 0.02, at[2]); s.fly = false;
        parts.push({ g: K.board(0.035, 0.16, 0.06, 0.006), c: '#d8b070', p: [at[0] - 0.12, at[1] + 0.01, at[2]] }, { g: K.board(0.035, 0.16, 0.06, 0.006), c: '#d8b070', p: [at[0] + 0.12, at[1] + 0.01, at[2]] });
      }
      parts = parts.concat(B.put(B.tub(0.62, 0.78, 0.62, '#c99a5e', '#a87a44'), [1.9, 0, -2.5]));
      group.add(kit.mesh(parts));
      var pile = K.puppet(K.foeDesigns.sockPile()), pile2 = K.puppet(K.foeDesigns.sockPile());
      pile.group.scale.setScalar(1.5); pile.group.position.set(1.9, 0.5, -2.6); pile2.group.scale.setScalar(1.35); pile2.group.position.set(0.5, 0, -2.2); pile2.group.rotation.y = 2;
      group.add(pile.group, pile2.group);
      return function (dt, t) {
        socks.forEach(function (s, i) {
          var b = s.bone, f = t * 3 + s.ph;
          s.begin();
          if (s.fly) {                                     // streaming out sideways in the wind, like a windsock
            b.root.rotation.z = 1.32 + Math.sin(f * 0.6) * 0.1; b.root.rotation.y = Math.sin(t * 0.7 + i) * 0.35;
            b.leg.rotation.x = Math.sin(f) * 0.22; b.foot.rotation.x = Math.sin(f - 1) * 0.3; b.toe.rotation.x = Math.sin(f - 2) * 0.35;
          } else { b.root.rotation.x = Math.sin(t * 1.6 + s.ph * 0.3) * 0.16; b.root.rotation.y = Math.PI / 2 + Math.sin(t * 0.9 + s.ph) * 0.5; b.leg.rotation.x = Math.sin(t * 1.6 + s.ph * 0.3 - 0.8) * 0.12; b.foot.rotation.x = Math.sin(f * 0.7) * 0.1; }
          s.swing(dt);
        });
      };
    },

    // Four tiers of cake, taller than the gate, with a ladder to reach the top.
    cake: function (group, ctx) {
      var r = ctx.r, parts = [], gloss = [], y = 0.42, tiers = [['#ffc4dd', 3.0, 1.95, '#fff6ea'], ['#fff0c4', 2.35, 1.85, '#ff9cc4'], ['#bfeaff', 1.72, 1.75, '#fff6ea'], ['#ffc4dd', 1.12, 1.6, '#c98adf']];
      gloss.push({ g: B.lathe([[0, 0.02], [1.3, 0.02], [1.25, 0.1], [0.5, 0.2], [0.5, 0.26], [3.3, 0.3], [3.5, 0.4], [3.46, 0.44], [3.2, 0.4], [0, 0.4]], 56), c: '#f4f8fb' });
      tiers.forEach(function (tr, ti) {
        var R = tr[1], h = tr[2], ice = tr[3], i, a, n;
        parts.push({ g: B.lathe([[0, 0], [R, 0], [R, h * 0.47], [R - 0.035, h * 0.49], [R - 0.035, h * 0.53], [R, h * 0.55], [R, h - 0.12], [R - 0.04, h - 0.03], [R - 0.14, h], [0, h]], 64), c: tr[0], p: [0, y, 0] });
        gloss.push({ g: B.lathe([[R + 0.05, h - 0.2], [R + 0.075, h - 0.1], [R + 0.03, h + 0.02], [R - 0.12, h + 0.07], [0, h + 0.06]], 64), c: ice, p: [0, y, 0] });
        n = Math.round(2 * Math.PI * R / 0.3);             // icing running down the sides
        for (i = 0; i < n; i++) { a = i / n * Math.PI * 2; var l = r.range(0.14, 0.75) * (i % 2 ? 1 : 0.6), w = r.range(0.085, 0.12); gloss.push(kit.seg(ice, [Math.sin(a) * (R + 0.025), y + h - 0.1, Math.cos(a) * (R + 0.025)], [Math.sin(a) * (R + 0.025), y + h - 0.16 - l, Math.cos(a) * (R + 0.025)], w, 'cyl6'), { g: 'round', c: ice, p: [Math.sin(a) * (R + 0.03), y + h - 0.16 - l, Math.cos(a) * (R + 0.03)], s: [w * 2.1, w * 2.7, w * 2.1] }); }
        n = Math.round(2 * Math.PI * R / 0.26);            // a piped border round the foot
        for (i = 0; i < n; i++) { a = i / n * Math.PI * 2; gloss.push({ g: 'round', c: '#fffaf2', p: [Math.sin(a) * (R + 0.05), y + 0.1, Math.cos(a) * (R + 0.05)], s: [0.27, 0.25, 0.3], r: [0, a + 0.5, 0] }); }
        for (i = 0; i < R * 16; i++) { a = r.range(0, 6.28); var sy = r.range(0.35, h * 0.62); parts.push({ g: 'cyl6', c: r.pick(PARTY), p: [Math.sin(a) * (R + 0.012), y + sy, Math.cos(a) * (R + 0.012)], s: [0.045, 0.16, 0.045], r: [r.range(-1, 1), a, r.range(-1.5, 1.5)] }); }
        var ledge = ti < 3 ? (R + tiers[ti + 1][1]) / 2 : 0.72;                   // dollops and strawberries in turn
        n = ti < 3 ? Math.round(2 * Math.PI * ledge / 0.78 / 2) * 2 : 0;
        for (i = 0; i < n; i++) {
          a = (i + 0.5 * (ti % 2)) / n * Math.PI * 2;
          var px = Math.sin(a) * ledge, pz = Math.cos(a) * ledge, py = y + h + 0.06;
          if (i % 2) gloss.push({ g: swirl(), c: '#fffaf2', p: [px, py, pz], s: 0.9, r: [0, a, 0] });
          else gloss.push({ g: strawberry(), c: '#e02436', p: [px, py + 0.17, pz], s: 1, r: [0.15, a, 0] }, { g: 'cone6', c: '#4f9a3f', p: [px, py + 0.03, pz], s: [0.28, 0.08, 0.28] });
        }
        y += h + 0.02;
      });
      var flames = [];
      for (var cd = 0; cd < 7; cd++) {
        var ca = cd / 7 * Math.PI * 2, cx = Math.sin(ca) * 0.68, cz = Math.cos(ca) * 0.68;
        for (var b = 0; b < 6; b++) gloss.push({ g: 'cyl6', c: b % 2 ? '#fffaf2' : PARTY[cd % 5], p: [cx, y + 0.12 + b * 0.15, cz], s: [0.13, 0.152, 0.13] });
        gloss.push({ g: 'cyl6', c: '#3a3030', p: [cx, y + 1.0, cz], s: [0.02, 0.12, 0.02] });
        flames.push([cx, y + 1.06, cz]);
      }
      gloss.push({ g: strawberry(), c: '#e02436', p: [0, y + 0.3, 0], s: 1.9 });
      group.add(kit.mesh(parts), kit.mesh(gloss, 'smooth'));
      group.add(kit.mesh(B.ladder([3.75, 0, 2.2], [2.5, 4.6, 0.95], 0.62, '#b98a55')));
      var teardrop = B.lathe([[0, 0], [0.05, 0.03], [0.07, 0.09], [0.045, 0.2], [0, 0.32]], 12, 14), fires = flames.map(function (f, i) { var m = kit.mesh([{ g: teardrop, c: '#ffc23a' }, { g: teardrop, c: '#fff3b0', p: [0, 0.02, 0], s: [0.5, 0.55, 0.5] }], 'glow'); m.position.set(f[0], f[1], f[2]); m.userData.ph = i * 1.7; group.add(m); return m; });
      return function (dt, t) { fires.forEach(function (f) { var p = f.userData.ph; f.scale.set(1 + Math.sin(t * 9 + p) * 0.08, 1 + Math.sin(t * 13 + p) * 0.14, 1); f.rotation.z = Math.sin(t * 3.1 + p) * 0.16; }); };
    },

    // A foaming tub, a giant wand, and bubbles everywhere (two with ducks in).
    bubbles: function (group, ctx) {
      var r = ctx.r, N = 130, foam = [], i;
      group.add(kit.mesh(B.tub(1.05, 1.3, 1.1, '#b98a55', '#c9a23a')));
      for (i = 0; i < 46; i++) { var a = i * 2.4, q = Math.sqrt(i / 46) * 1.2; foam.push({ g: 'round', c: i % 4 ? '#ffffff' : '#e6f6ff', p: [Math.sin(a) * q, 1.08 + (1.3 - q) * 0.28 + r.range(-0.05, 0.1), Math.cos(a) * q], s: r.range(0.35, 0.62) }); }
      for (i = 0; i < 12; i++) { a = r.range(0, 6.28); foam.push({ g: 'round', c: '#ffffff', p: [Math.sin(a) * r.range(1.25, 1.7), r.range(0.05, 0.2), Math.cos(a) * r.range(1.25, 1.7)], s: r.range(0.25, 0.55) }); }
      var froth = kit.mesh(foam, 'smooth'); group.add(froth);
      group.add(kit.mesh([{ g: new THREE.TorusGeometry(0.62, 0.06, 10, 36), c: '#ff5d8f', p: [2.15, 2.75, 0.1], r: [0, 0.5, 0] }, kit.seg('#ff5d8f', [1.0, 0.9, 0.35], [1.87, 2.2, 0.2], 0.06, 'cyl6'), { g: 'round', c: '#ffd23f', p: [1.87, 2.21, 0.2], s: 0.2 }], 'smooth'));
      var im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 24, 16), kit.bubbleMat(), N), list = [], M = new THREE.Matrix4(), P = V(), S = V(), Q = new THREE.Quaternion();
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      group.add(im);
      function start(b, first) { b.s = Math.pow(r.next(), 2) * 0.75 + 0.16; b.life = r.range(5, 12); b.age = first ? r.range(0, b.life) : 0; var tub = r.chance(0.35); b.x = tub ? r.range(-0.8, 0.8) : r.range(-13, 13); b.z = tub ? r.range(-0.8, 0.8) : r.range(-11, 13); b.y = tub ? 1.3 : r.range(0, 6); b.up = r.range(0.45, 1.0) / (0.7 + b.s); b.ph = r.range(0, 9); if (first) b.y += b.age * b.up; }
      for (i = 0; i < N; i++) { var bb = {}; start(bb, true); list.push(bb); }
      var inside = [0, 1].map(function (i) { var g = new THREE.Group(), d = duck(1.15), m = new THREE.Mesh(new THREE.SphereGeometry(0.85, 36, 24), kit.bubbleMat()); d.group.position.y = -0.4; g.add(d.group, m); group.add(g); return { g: g, d: d, i: i }; });
      return function (dt, t) {
        list.forEach(function (b, i) {
          b.age += dt; if (b.age > b.life) start(b);
          b.y += b.up * dt;
          var w = Math.sin(t * 5 + b.ph) * 0.05, pop = b.age > b.life - 0.1 ? 1 + (b.age - b.life + 0.1) * 5 : Math.min(1, b.age * 3);
          P.set(b.x + Math.sin(t * 0.7 + b.ph) * 0.5, b.y, b.z + Math.cos(t * 0.6 + b.ph) * 0.4);
          im.setMatrixAt(i, M.compose(P, Q, S.set(b.s * pop * (1 + w), b.s * pop * (1 - w), b.s * pop * (1 + w))));
        });
        im.instanceMatrix.needsUpdate = true;
        inside.forEach(function (o) {
          var s = o.i ? 1 : -1;
          o.g.position.set(s * 4.4 + Math.sin(t * 0.4 + o.i * 2) * 0.9, 2.9 + Math.sin(t * 0.6 + o.i) * 0.7, 1.2 + Math.cos(t * 0.33 + o.i) * 1.0);
          var w = Math.sin(t * 4 + o.i) * 0.025; o.g.children[1].scale.set(1 + w, 1 - w, 1 + w);
          bobDuck(o.d, dt, t, 0, -0.35, 0, t * 0.5 * s);
        });
        froth.scale.y = 1 + Math.sin(t * 2) * 0.02;
      };
    },

    // Sloshed onto the stonework with a very big brush.
    smiley: function (group, ctx) {
      var k = ctx.keep, r = ctx.r, c = document.createElement('canvas');
      c.width = 512; c.height = 640;
      var g = c.getContext('2d'), X = 256, Y = 258;
      g.lineCap = 'round';
      g.fillStyle = '#ffdc3a'; g.beginPath(); g.arc(X, Y, 205, 0, 7); g.fill();
      for (var i = 0; i < 70; i++) {                        // round and round with the brush
        var rr = 222 * Math.sqrt((i + 0.5) / 70), a0 = r.range(0, 6.28), w = r.range(22, 34);
        g.strokeStyle = r.pick(['#ffdc3a', '#ffe25a', '#ffd21f', '#ffe876']);
        g.lineWidth = w; g.beginPath(); g.ellipse(X, Y, rr, rr * 0.99, 0, a0, a0 + r.range(2.2, 5)); g.stroke();
      }
      for (i = 0; i < 9; i++) { var dx = X + r.range(-190, 190), from = Y + Math.sqrt(Math.max(0, 222 * 222 - (dx - X) * (dx - X))) - 22, len = r.range(30, 150), dw = r.range(8, 17); g.strokeStyle = '#ffd21f'; g.lineWidth = dw; g.beginPath(); g.moveTo(dx, from); g.lineTo(dx, from + len); g.stroke(); g.fillStyle = '#ffd21f'; g.beginPath(); g.arc(dx, from + len, dw * 0.72, 0, 7); g.fill(); }
      g.strokeStyle = g.fillStyle = '#2c2233';
      [-72, 70].forEach(function (x) { g.beginPath(); g.ellipse(X + x, Y - 62, 27, 44, x * 0.001, 0, 7); g.fill(); });
      g.lineWidth = 27; g.beginPath(); g.ellipse(X, Y + 18, 128, 118, 0, 0.22, Math.PI - 0.16); g.stroke();
      g.lineWidth = 18; g.beginPath(); g.moveTo(X - 150, Y + 30); g.lineTo(X - 106, Y + 48); g.moveTo(X + 106, Y + 50); g.lineTo(X + 150, Y + 28); g.stroke();
      g.lineWidth = 9; g.beginPath(); g.moveTo(X + 72, Y + 112); g.lineTo(X + 72, Y + 196); g.stroke();
      g.fillStyle = '#fffbe8'; [-64, 78].forEach(function (x) { g.beginPath(); g.ellipse(X + x, Y - 80, 8, 12, 0.3, 0, 7); g.fill(); });
      var tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      var paint = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 8.25), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      paint.position.set(0, k.y - 0.75, k.z + 0.03); paint.receiveShadow = true;
      group.add(paint);
      // The ladder, the pot, the brush, and a trail of painty footprints.
      var parts = B.ladder([3.0, 0, k.z + 2.4], [3.0, k.y - 1.2, k.z + 0.16], 0.8, '#a87a4a').concat(B.put(B.tub(0.36, 0.42, 0.6, '#8f9aa6', '#6a747e'), [4.5, 0, k.z + 2.2]));
      parts.push(kit.seg('#b98a55', [4.35, 0.35, k.z + 2.2], [5.0, 1.5, k.z + 1.9], 0.05, 'cyl6'));
      group.add(kit.mesh(parts));
      var wet = [{ g: 'cyl', c: '#ffd21f', p: [4.5, 0.5, k.z + 2.2], s: [0.74, 0.04, 0.74] }];
      for (i = 0; i < 8; i++) wet.push(kit.seg('#ffd21f', [4.5 + Math.sin(i) * 0.4, 0.58, k.z + 2.2 + Math.cos(i) * 0.4], [4.5 + Math.sin(i) * 0.41, 0.3 - (i % 3) * 0.08, k.z + 2.2 + Math.cos(i) * 0.41], 0.04, 'cyl6'));
      group.add(kit.mesh(wet, 'smooth'));
      var print = new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2), prints = [{ g: print, c: '#ffd21f', p: [4.7, 0.012, k.z + 2.7], s: [1.5, 1, 0.9], r: [0, 0.4, 0] }];
      for (i = 0; i < 11; i++) { var f = i / 10, px = 4.2 - f * 3.0 + Math.sin(f * 5) * 0.6, pz = k.z + 3.2 + f * 8, side = i % 2 ? 0.17 : -0.17; prints.push({ g: print, c: '#ffd21f', p: [px + side, 0.012, pz], s: [0.2, 1, 0.34], r: [0, -0.3, 0] }, { g: print, c: '#ffd21f', p: [px + side - 0.05, 0.012, pz - 0.27], s: [0.16, 1, 0.16] }); }
      var pm = new THREE.Mesh(kit.merge(prints), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      pm.receiveShadow = true;
      group.add(pm);
      return function () {};
    },

    // Snagged on the corner tower's roof, still tugging at its string.
    kite: function (group, ctx) {
      var kite = new THREE.Group(), W = 1.15, U = 1.05, D = 1.75, sail = new THREE.BufferGeometry(), P = [], C = [], col = new THREE.Color();
      [[0, U, W, 0, '#ff5d8f'], [0, U, -W, 0, '#ffd23f'], [0, -D, W, 0, '#48bfe8'], [0, -D, -W, 0, '#9b7fff']].forEach(function (t) {
        var tri = [[0, 0, 0.16], [t[0], t[1], 0], [t[2], t[3], 0]];
        if ((tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0]) < 0) tri.reverse();
        col.set(t[4]); tri.forEach(function (p) { P.push(p[0], p[1], p[2]); C.push(col.r, col.g, col.b); });
      });
      sail.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sail.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); sail.computeVertexNormals();
      var cloth = new THREE.Mesh(sail, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }));
      cloth.castShadow = true;
      kite.add(cloth, kit.mesh([kit.seg('#7a5232', [0, U, -0.02], [0, -D, -0.02], 0.03, 'cyl6'), kit.seg('#7a5232', [-W, 0, -0.02], [W, 0, -0.02], 0.03, 'cyl6'), { g: 'smooth', c: '#2c2233', p: [-0.34, 0.24, 0.15], s: [0.17, 0.26, 0.04] }, { g: 'smooth', c: '#2c2233', p: [0.34, 0.24, 0.15], s: [0.17, 0.26, 0.04] }, { g: new THREE.TorusGeometry(0.34, 0.045, 8, 20, Math.PI), c: '#2c2233', p: [0, -0.1, 0.15], r: [0, 0, Math.PI] }]));
      kite.scale.setScalar(1.45);
      group.add(kite);
      var bows = [], SEG = 9, i;
      for (i = 0; i < SEG; i++) { var b = kit.mesh([{ g: 'cone6', c: PARTY[i % 5], p: [0.16, 0, 0], s: [0.22, 0.3, 0.07], r: [0, 0, Math.PI / 2] }, { g: 'cone6', c: PARTY[i % 5], p: [-0.16, 0, 0], s: [0.22, 0.3, 0.07], r: [0, 0, -Math.PI / 2] }, { g: 'round', c: '#fff6e6', s: 0.09 }]); group.add(b); bows.push(b); }
      var string = new THREE.BufferGeometry(), sp = new Float32Array(26 * 3), tailG = new THREE.BufferGeometry(), tp = new Float32Array((SEG + 1) * 3);
      string.setAttribute('position', new THREE.BufferAttribute(sp, 3)); tailG.setAttribute('position', new THREE.BufferAttribute(tp, 3));
      var l1 = new THREE.Line(string, new THREE.LineBasicMaterial({ color: 0xf6f0e2 })), l2 = new THREE.Line(tailG, new THREE.LineBasicMaterial({ color: 0xf6f0e2 }));
      l1.frustumCulled = l2.frustumCulled = false;
      group.add(l1, l2);
      // The reel it came off, still rolling about.
      var reel = kit.mesh([kit.seg('#b98a55', [-0.45, 0, 0], [0.45, 0, 0], 0.06, 'cyl6'), { g: 'cyl', c: '#f6f0e2', s: [0.42, 0.4, 0.42], r: [0, 0, Math.PI / 2] }, { g: 'cyl', c: '#8a6038', p: [-0.23, 0, 0], s: [0.6, 0.06, 0.6], r: [0, 0, Math.PI / 2] }, { g: 'cyl', c: '#8a6038', p: [0.23, 0, 0], s: [0.6, 0.06, 0.6], r: [0, 0, Math.PI / 2] }]);
      var RX = -2.2, RZ = -4.6;
      reel.position.set(RX, 0.31, RZ); group.add(reel);
      var tw = ctx.tower, home = V(tw[0] + 1.9, Math.min(11.8, tw[2] - 2.6), tw[1] + 2.4), tipW = V();
      return function (dt, t) {
        var tug = Math.sin(t * 1.5) + 0.5 * Math.sin(t * 3.7);
        kite.position.set(home.x + Math.sin(t * 0.9) * 0.25, home.y + tug * 0.12, home.z);
        kite.rotation.set(-0.25 + tug * 0.05, Math.sin(t * 1.1) * 0.25 - 0.15, -0.28 + tug * 0.08);
        kite.updateMatrixWorld();
        kite.localToWorld(tipW.set(0, -D, 0)); group.worldToLocal(tipW);
        tp[0] = tipW.x; tp[1] = tipW.y; tp[2] = tipW.z;
        for (var i = 1; i <= SEG; i++) {
          var f = i / SEG, w = Math.sin(t * 3 - i * 0.7) * 0.4 * f;
          tp[i * 3] = tipW.x + f * 1.1 + w; tp[i * 3 + 1] = tipW.y - f * 2.6; tp[i * 3 + 2] = tipW.z + 0.15 + Math.cos(t * 2.6 - i * 0.6) * 0.25 * f;
          bows[i - 1].position.set(tp[i * 3], tp[i * 3 + 1], tp[i * 3 + 2]); bows[i - 1].rotation.set(0, Math.sin(t * 2 + i) * 0.5, w + i * 0.4);
        }
        for (i = 0; i <= 25; i++) { f = i / 25; sp[i * 3] = kit.lerp(kite.position.x, RX, f); sp[i * 3 + 1] = kit.lerp(kite.position.y, 0.35, f) - 4 * f * (1 - f) * (1.1 + tug * 0.12); sp[i * 3 + 2] = kit.lerp(kite.position.z, RZ, f) + 4 * f * (1 - f) * 0.4; }
        string.attributes.position.needsUpdate = tailG.attributes.position.needsUpdate = true;
        reel.rotation.x = tug * 0.35;
      };
    },

    // An open trunk of very tall, very silly hats (the guards have helped themselves).
    hats: function (group, ctx) {
      ctx.folk.push({ job: 'guard', hat: 'tall' }, { job: 'guard', hat: 'tall' }, { job: 'guard', hat: 'tall' });
      var r = ctx.r, parts = [], bits = [], red = '#a8433a', i;
      for (i = 0; i < 5; i++) both(function (s) { parts.push({ g: K.board(2.3, 0.19, 0.07, 0.012), c: B.shade(red, 0.86 + r.next() * 0.2), p: [0, 0.14 + i * 0.2, s * 0.62] }); });
      both(function (s) { for (i = 0; i < 5; i++) parts.push({ g: K.board(0.07, 0.19, 1.2, 0.012), c: B.shade(red, 0.86 + r.next() * 0.2), p: [s * 1.12, 0.14 + i * 0.2, 0] }); });
      for (i = 0; i < 6; i++) parts.push({ g: K.board(2.34, 0.06, 0.27, 0.012), c: B.shade(red, 0.9 + r.next() * 0.2), p: [0, 1.08 + Math.sin(0.5 + i * 0.42) * 0.62 + 0.3, -0.72 - Math.cos(0.5 + i * 0.42) * 0.34], r: [0.5 + i * 0.42 - Math.PI / 2 + 0.5, 0, 0] });
      [-0.85, 0, 0.85].forEach(function (x) { bits.push({ g: K.board(0.12, 1.06, 0.03, 0.006), c: '#c9a23a', p: [x, 0.54, 0.67] }); });
      bits.push({ g: 'cyl', c: '#c9a23a', p: [0, 0.9, 0.69], s: [0.26, 0.05, 0.26], r: [Math.PI / 2, 0, 0] });
      group.add(kit.mesh(parts), metal(bits));
      var pairs = [['#ff5d8f', '#fff3e0'], ['#48bfe8', '#ffd23f'], ['#9b7fff', '#b8f0a0'], ['#ff8a3d', '#fff3e0'], ['#5ed68a', '#ff7ac8']], hats = [];
      function hat(i, at, turn, tall, lean, s) { var m = kit.mesh(B.hat(pairs[i % 5][0], pairs[i % 5][1], tall, lean), 'smooth'); m.position.set(at[0], at[1], at[2]); m.rotation.set(turn[0], turn[1], turn[2]); m.scale.setScalar(s || 1); m.userData = { i: i, z: turn[2] }; group.add(m); hats.push(m); return m; }
      hat(0, [-0.65, 0.75, 0.05], [0, 0.4, 0.25], 1.9, 0.1); hat(1, [0.1, 0.8, -0.1], [0, 1.9, 0.02], 2.4, -0.12); hat(2, [0.75, 0.72, 0.1], [0, 2.6, -0.22], 1.8, 0.14);
      hat(3, [-2.2, 0.42, 1.0], [0, 0.6, Math.PI / 2], 1.8, 0.05); hat(4, [2.3, 0, 0.9], [0, 0.3, 0], 2.2, 0.16, 1.15);
      var stack = new THREE.Group(); stack.position.set(-2.7, 0, -1.2); group.add(stack);       // one wearing another wearing another
      var floors = [0, 1, 2, 3].map(function (i) { var g = new THREE.Group(); g.add(kit.mesh(B.hat(pairs[(i + 1) % 5][0], pairs[(i + 1) % 5][1], 1.0, 0), 'smooth')); (i ? floorsOf[i - 1] : stack).add(g); if (i) g.position.y = 1.12; g.scale.setScalar(i ? 0.94 : 1.3); floorsOf[i] = g; return g; });
      return function (dt, t) {
        floors.forEach(function (g, i) { g.rotation.z = Math.sin(t * 1.3 - i * 0.5) * 0.05 * (i + 0.4); g.rotation.x = Math.cos(t * 1.1 - i * 0.4) * 0.04 * i; });
        hats.forEach(function (h) { if (h.userData.i < 3) h.rotation.z = h.userData.z + Math.sin(t * 1.5 + h.userData.i * 2) * 0.05; });
      };
    },

    // The hedge, clipped into an enormous rabbit in a planter.
    rabbit: function (group, ctx) {
      var bun = K.puppet(bunnyDesign()), parts = [], r = ctx.r, i;
      for (i = 0; i < 3; i++) both(function (s) { parts.push({ g: K.board(3.5, 0.3, 0.14, 0.025), c: B.shade(WOOD, 0.88 + r.next() * 0.2), p: [0, 0.18 + i * 0.31, s * 1.68] }, { g: K.board(0.14, 0.3, 3.24, 0.025), c: B.shade(WOOD, 0.88 + r.next() * 0.2), p: [s * 1.68, 0.18 + i * 0.31, 0] }); });
      both(function (s) { both(function (q) { parts.push({ g: K.board(0.24, 1.14, 0.24, 0.03), c: B.shade(WOOD, 0.78), p: [s * 1.7, 0.57, q * 1.7] }, { g: 'round', c: B.shade(WOOD, 0.9), p: [s * 1.7, 1.22, q * 1.7], s: 0.26 }); }); });
      parts.push({ g: 'box', c: '#5a3d28', p: [0, 0.8, 0], s: [3.3, 0.14, 3.3] });
      // Clippings, a stepladder and the shears.
      for (i = 0; i < 34; i++) { var a = r.range(0, 6.28), q = r.range(2.2, 3.6); parts.push({ g: 'ball0', c: r.pick(['#4f9a3f', '#5fb04c', '#3f8a36']), p: [Math.sin(a) * q, 0.04, Math.cos(a) * q], s: [r.range(0.12, 0.26), 0.07, r.range(0.12, 0.2)], r: [0, a * 3, 0] }); }
      parts = parts.concat(B.ladder([2.75, 0, 1.2], [2.75, 2.9, 0.45], 0.62, '#b98a55'), [kit.seg('#a87a4a', [2.5, 0, -0.35], [2.5, 2.85, 0.4], 0.05, 'cyl6'), kit.seg('#a87a4a', [3.0, 0, -0.35], [3.0, 2.85, 0.4], 0.05, 'cyl6'), { g: K.board(0.75, 0.07, 0.4, 0.012), c: '#b98a55', p: [2.75, 2.92, 0.42] }]);
      group.add(kit.mesh(parts));
      group.add(bun.group);
      return function (dt, t) {
        var b = bun.bone, tw = Math.max(0, Math.sin(t * 0.9)) > 0.96 ? 1 : 0;
        bun.begin();
        b.head.rotation.set(Math.sin(t * 0.7) * 0.02, Math.sin(t * 0.35) * 0.06, Math.sin(t * 0.5) * 0.02);
        b.earL.rotation.z = Math.sin(t * 0.9) * 0.05 + tw * 0.1; b.earR.rotation.z = -Math.sin(t * 0.8 + 1) * 0.05;
        bun.swing(dt);
      };
    }
  };
  var floorsOf = [];

  // ---------- things sculpted for the scenes above ----------
  var swirlG = null, berryG = null;
  function swirl() {                       // a dollop of piped cream
    if (swirlG) return swirlG;
    var g = B.lathe([[0.001, 0.5], [0.05, 0.42], [0.1, 0.32], [0.18, 0.2], [0.24, 0.08], [0.22, 0], [0.001, 0]].reverse(), 42, 22), P = g.attributes.position;
    for (var i = 0; i < P.count; i++) { var x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), k = 1 + 0.16 * Math.cos(a * 7 + y * 9); P.setX(i, x * k); P.setZ(i, z * k); }
    g.computeVertexNormals();
    return (swirlG = g);
  }
  function strawberry() { return berryG || (berryG = B.lathe([[0.001, 0.2], [0.07, 0.17], [0.13, 0.08], [0.155, -0.02], [0.13, -0.11], [0.06, -0.15], [0.001, -0.15]].reverse(), 20, 16)); }

  // A long stripy sock hanging from its cuff (at the origin), toe toward +z.
  var sockDesign = K.design(function () {
    var L = [{ limb: [0, -0.06, 0], to: [0, -0.8, 0], r: [0.19, 0.175], c: 'a', b: 'leg' }, { limb: [0, -0.8, 0], to: [0, -1.16, 0.02], r: [0.175, 0.19], c: 'a', b: 'foot', k: 0.06 }, { limb: [0, -1.18, 0.04], to: [0, -1.24, 0.38], r: [0.185, 0.17], c: 'a', b: 'foot', k: 0.1 }, { limb: [0, -1.24, 0.38], to: [0, -1.26, 0.56], r: [0.17, 0.15], c: 'a', b: 'toe', k: 0.08 },
      { limb: [0, -0.07, 0], to: [0, -0.15, 0], r: 0.215, c: 'b', b: 'leg', k: 0.02 },
      { slab: [0, 0.16, 0], s: [1, 0.36, 1], r: 0.01, cut: true, k: 0.015 }, { limb: [0, 0.1, 0], to: [0, -0.2, 0], r: [0.165, 0.15], cut: true, k: 0.01 }];      // the open top
    [-0.3, -0.54, -0.78, -1.0].forEach(function (y) { L.push({ slab: [0, y, 0], s: [1, 0.11, 0.6], r: 0.005, c: 'b', paint: true, edge: 0.01 }); });
    L.push({ ball: [0, -1.27, 0.64], r: 0.2, c: 'b', paint: true, edge: 0.012 }, { ball: [0, -1.27, -0.14], r: 0.17, c: 'b', paint: true, edge: 0.012 }, { slab: [0, -1.2, 0.3], s: [1, 1, 0.1], r: 0.005, c: 'b', paint: true, edge: 0.01 });
    return { id: 'sock', bones: [['root', null, [0, 0, 0]], ['leg', 'root', [0, 0, 0]], ['foot', 'leg', [0, -0.8, 0]], ['toe', 'foot', [0, -1.24, 0.36]]], layers: [{ h: 0.032, k: 0.04, rough: 0.95, fuzz: 0.8, lumps: L }], bits: [], limbs: {},
      springs: [{ b: 'foot', tip: [0, -1.2, 0.1], stiff: 60, damp: 5, sag: 0 }, { b: 'toe', tip: [0, -1.26, 0.7], stiff: 50, damp: 5, sag: 0 }], palette: { a: '#e8455a', b: '#fff6e6' } };
  });

  var bunnyDesign = K.design(function () {
    var d = { id: 'bunny', bones: [['root', null, [0, 0, 0]], ['head', 'root', [0, 3.3, 0.2]], ['earL', 'head', [-0.35, 4.7, 0.1]], ['earR', 'head', [0.35, 4.7, 0.1]]], layers: [], bits: [], springs: [], limbs: {} };
    var core = [[[0, 1.95, -0.1], [1.2, 1.35, 1.15], 'root'], [[0.92, 1.35, 0.3], [0.5, 0.75, 0.85], 'root'], [[-0.92, 1.35, 0.3], [0.5, 0.75, 0.85], 'root'], [[0.42, 1.95, 1.0], [0.28, 0.5, 0.32], 'root'], [[-0.42, 1.95, 1.0], [0.28, 0.5, 0.32], 'root'],
      [[0, 3.85, 0.3], [0.95, 0.88, 0.88], 'head'], [[0.38, 3.6, 0.92], [0.36, 0.3, 0.3], 'head'], [[-0.38, 3.6, 0.92], [0.36, 0.3, 0.3], 'head'], [[0.45, 5.35, 0.02], [0.27, 0.95, 0.2], 'earR'], [[-0.45, 5.35, 0.02], [0.27, 0.95, 0.2], 'earL']];
    var L = [], greens = ['leafA', 'leafB', 'leafC'], n = 0;
    core.forEach(function (c) {
      L.push({ ball: c[0], r: c[1], c: 'leafB', b: c[2], k: 0.1 });
      var size = Math.max(c[1][0], c[1][2]), count = Math.round(14 + size * 62);      // clipped leaves all over
      for (var i = 0; i < count; i++) {
        var y = 1 - (i + 0.5) / count * 2, q = Math.sqrt(1 - y * y), a = i * 2.399963 + n, x = Math.cos(a) * q, z = Math.sin(a) * q, at = [c[0][0] + x * c[1][0], c[0][1] + y * c[1][1], c[0][2] + z * c[1][2]];
        if (at[1] < 0.95) continue;
        L.push({ ball: at, r: 0.12 + ((i * 7) % 5) * 0.014, c: greens[(i * 5 + n) % 3], b: c[2], k: 0.02 });
      }
      n++;
    });
    d.layers.push({ h: 0.1, k: 0.05, rough: 0.95, fuzz: 0.9, shade: 1.3, lumps: L });
    var tail = [{ ball: [0, 1.35, -1.25], r: 0.42, c: 'bloom', b: 'root' }];
    for (var i = 0; i < 18; i++) { var y = 1 - (i + 0.5) / 18 * 2, q = Math.sqrt(1 - y * y), a = i * 2.4; tail.push({ ball: [Math.cos(a) * q * 0.4, 1.35 + y * 0.4, -1.25 + Math.sin(a) * q * 0.4], r: 0.15, c: 'bloom', b: 'root', k: 0.03 }); }
    d.layers.push({ h: 0.07, rough: 0.95, fuzz: 1, lumps: tail });
    [-1, 1].forEach(function (s) {
      d.bits.push(K.bit({ g: 'smooth', c: 'berry', p: [0.43 * s, 4.05, 1.06], s: [0.36, 0.5, 0.28], r: [0, 0.36 * s, 0] }, 'head', { rough: 0.12 }), K.bit({ g: 'round', c: 'glint', p: [0.43 * s + 0.06, 4.17, 1.2], s: 0.11 }, 'head', { rough: 0.2 }));
      for (var w = 0; w < 3; w++) d.bits.push(K.bit(kit.seg('twig', [0.5 * s, 3.62 - w * 0.06, 1.12], [1.35 * s, 3.82 - w * 0.22, 1.25], 0.022, 'cyl6'), 'head', { rough: 0.9 }));
      d.bits.push(K.bit({ g: K.board(0.19, 0.34, 0.08, 0.02), c: 'bloom', p: [0.11 * s, 3.3, 1.22] }, 'head', { rough: 0.6 }));
    });
    for (var f = 0; f < 5; f++) d.bits.push(K.bit({ g: 'round', c: 'petal', p: [Math.sin(f * 1.2566) * 0.12, 3.82 + Math.cos(f * 1.2566) * 0.12, 1.28], s: [0.17, 0.17, 0.08] }, 'head', { rough: 0.8 }));
    d.bits.push(K.bit({ g: 'round', c: 'sun', p: [0, 3.82, 1.33], s: [0.14, 0.14, 0.08] }, 'head'));
    d.palette = { leafA: '#4c9a3e', leafB: '#3d8636', leafC: '#62b04c', bloom: '#fff8f0', petal: '#ff7aa8', sun: '#ffd23f', berry: '#2a1c2e', twig: '#7a5a36', glint: '#ffffff' };
    return d;
  });

  // id: a K.CLUES key. ctx: { r (dice), stone, roof, night, keep: { z, y, w, top } (front face),
  // tower: [x, z, top] (the back left one), flags: [[x, y, z]] }.
  // Returns { group, update(dt, t), folk: [extra folk to place] }.
  K.buildClue = function (id, ctx) {
    var group = new THREE.Group();
    ctx.folk = [];
    var update = MAKE[id](group, ctx);
    update(0, 0);
    return { group: group, update: update, folk: ctx.folk };
  };
  // Who has to be sculpted for each scene (see ahead.js); the rest are made of simpler things.
  K.clueDesigns = { ducks: [K.duckDesign], bubbles: [K.duckDesign], cows: [K.partyCowDesign], socks: [sockDesign, K.foeDesigns.sockPile], rabbit: [bunnyDesign] };
})(globalThis.QQ = globalThis.QQ || {});
