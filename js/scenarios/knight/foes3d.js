// The naughty enemies on the road. Each faces +z (toward the knight) and is animated in one
// of four moods: 'mischief' (up to no good), 'cheeky' (the class got loud: even naughtier),
// 'charmed' (listening to the knight's quiet music, relaxing as the meter drains), and
// 'react' (won over: giggles and runs home, nods off by the road, or cheers and waves goodbye).
// 'friendly' is how they hang around the courtyard afterwards; 'still' poses them for a portrait.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;
  var ease = function (x) { return kit.ease(x); };

  // ---------- shared by all the puppets ----------
  var D = K.foeDesigns;
  function V(x, y, z) { return new THREE.Vector3(x || 0, y || 0, z || 0); }
  function smooth01(x) { return kit.ease(x); }
  function follow(v, to, rate, dt) { if (dt > 0) v.lerp(to, 1 - Math.exp(-rate * dt)); else v.copy(to); }
  // The face that goes with a mood; `more` changes parts of it.
  function mood(st, more) {
    var f;
    if (st.mode === 'react') {
      f = st.reaction === 'giggle' ? { open: 0.2, low: 1, tilt: -0.25, brow: 0.8, browTilt: -0.3, mouth: 0.75 + 0.2 * Math.sin(st.t * 17), smile: 1, wide: 1.05 }
        : st.reaction === 'sleep' ? { open: 0.9 - st.sleep, low: st.sleep, tilt: -0.1, brow: 0.3, browTilt: -0.2, mouth: st.sleep * (0.16 + 0.14 * Math.sin(st.t * 1.6)), smile: 0.3, wide: 0.8 }
        : { open: 0.95, low: 0.5, tilt: -0.2, brow: 1, browTilt: -0.3, mouth: 0.75, smile: 1, wide: 1.05 };
      f.lookX = f.lookY = 0;
    } else if (st.mode === 'charmed') f = { open: 0.35 + 0.5 * st.meter, low: 1 - st.meter, tilt: -0.1, brow: 0.5, browTilt: -0.35, mouth: 0, smile: 0.75 - st.meter * 0.5, wide: 0.9, lookX: 0, lookY: 0.15 };
    else if (st.mode === 'cheeky') f = { open: 1, low: 0.2, tilt: 0.3, brow: 0.5, browTilt: 0.45, mouth: 0.6 + 0.2 * Math.sin(st.t * 9), smile: 1, wide: 1.1, lookX: 0, lookY: 0 };
    else if (st.mode === 'mischief') f = { open: 0.82, low: 0.3, tilt: 0.35, brow: 0, browTilt: 0.5, mouth: 0.12, smile: 0.85, wide: 1, lookX: 0, lookY: 0 };
    else f = { open: 0.95, low: 0.35, tilt: 0, brow: 0.4, browTilt: -0.25, mouth: st.mode === 'still' ? 0.4 : 0.2 + 0.15 * Math.sin(st.t * 1.3), smile: 0.95, wide: 1, lookX: 0, lookY: 0 };
    for (var k in more) if (more[k] !== undefined) f[k] = more[k];
    return f;
  }
  // Feet: planted, or running on the spot (run 0..1) while the body is carried along.
  var ft = V(), kneeOut = V(), fa = { dir: V(), up: V() };
  function feet(rig, st, run, x, ankle, spread) {
    [-1, 1].forEach(function (sx) {
      var a = st.runT * 13 + (sx > 0 ? Math.PI : 0), lift = Math.max(0, Math.sin(a));
      ft.set(x * sx * (spread || 1), ankle + run * lift * 0.28, run * Math.cos(a) * 0.3);
      fa.dir.set(sx * 0.18 * (1 - run), -run * lift * 0.7, 1); fa.up.set(0, 1, run * lift * 0.7);
      rig.reach(sx < 0 ? 'legL' : 'legR', ft, kneeOut.set(sx * 0.35 * (1 - run), 0, 1), fa);
    });
  }

  // ---------- the eight kinds ----------
  // Each returns { focus, anim(st, dt) } where st carries the mood and timings.
  var BUILD = {};

  BUILD.goblin = function (body, fx, st, tintOf) {
    var g = K.puppet(D.goblin(), tintOf(D.goblin().palette, ['skin', 'nose', 'blush', 'beret', 'lip', 'brow']));
    var sheep = K.puppet(K.spottySheepDesign(), { pink: '#ff5f9e', blue: '#4aa8f0', yellow: '#ffcf3d' });
    body.add(g.group);
    body.parent.add(sheep.group);
    sheep.group.scale.setScalar(1.25);
    var A = { hand: V(0.5, 0.9, 0.3), pot: V(-0.45, 0.8, 0.25), dab: 0, look: 0 }, to = V(), pole = V(), aim = { dir: V(), up: V() }, p = V();
    return {
      focus: [-0.5, 1.5, 0.5], rigs: [g, sheep],
      anim: function (st, dt) {
        var t = st.t * st.pace, b = g.bone, run = st.run, busy = st.naughty ? 1 : 0;
        // Side on to the sheep, dab dab dab, with a sly glance up the road now and then.
        var glance = busy ? smooth01(Math.sin(st.t * 0.7) * 4 - 2.6) : 1;
        A.look = K.damp(A.look, glance, 6, dt);
        g.group.position.set(-0.6, 0, 0.2);
        g.group.rotation.y = kit.lerp(0.5, 0.12, st.react ? 1 : st.calm * 0.7);
        // Side on, to be painted; afterwards it trots off the other way.
        var off = st.react ? smooth01((st.r - 0.5) / 1.6) : 0, trot = st.react ? Math.sin(Math.min(1, Math.max(0, (st.r - 0.5) / 1.6)) * Math.PI) : 0, away = -st.side;
        sheep.group.position.set(kit.lerp(0.75, away * 3.6, off), Math.abs(Math.sin(st.t * 13)) * 0.05 * trot, -0.3);
        sheep.group.rotation.y = kit.lerp(1.2, away > 0 ? 1.45 : -1.45, st.react ? smooth01((st.r - 0.3) / 0.4) : 0);

        g.begin();
        var dab = Math.sin(t * 7), press = Math.max(0, dab), bob = Math.abs(Math.sin(t * 3.5)) * 0.05 * st.hop * busy;
        b.hips.position.y += -0.03 + bob - 0.04 * st.laugh + Math.sin(st.t * 2) * 0.006;
        b.hips.rotation.y = busy * press * 0.1;
        b.spine.rotation.x = 0.1 * busy + press * 0.1 * busy + st.laugh * (0.35 + Math.sin(st.t * 17) * 0.06);
        b.chest.rotation.x = 0.06 + Math.sin(st.t * 2) * 0.015;
        b.chest.rotation.y = busy * (0.22 + press * 0.12);
        b.head.rotation.set(-0.12 - st.laugh * 0.5 + busy * (1 - A.look) * 0.1, busy * kit.lerp(0.35, -0.75, A.look) + (1 - busy) * -0.25 * (1 - run), Math.sin(st.t * 2.4) * 0.08 * st.calm + busy * 0.08);
        feet(g, st, run, 0.18, 0.11);

        // The brush: dabbing at the sheep, conducting the music, or clutched to a giggling tummy.
        if (busy) { to.set(0.5 + press * 0.14, 0.86 + Math.sin(t * 1.7) * 0.14, 0.3); aim.up.set(0.9, 0.2, 0.3); aim.dir.set(0.1, -0.1, 0.9); }
        else if (st.laugh > 0.1 || run > 0.1) { to.set(0.22, 0.72, 0.34); aim.up.set(0.1, 0.9, 0.3); aim.dir.set(-0.8, 0, 0.4); }
        else { to.set(0.46 + Math.sin(st.t * 2.4) * 0.1, 1.0 + Math.cos(st.t * 4.8) * 0.06, 0.36); aim.up.set(0.15 + Math.sin(st.t * 2.4) * 0.3, 1, 0.2); aim.dir.set(0.1, 0.1, 1); }
        follow(A.hand, to, 14, dt);
        g.reach('armR', A.hand, pole.set(0.6, -0.7, -0.5), aim);
        g.grip('R', 0.75);
        to.set(-0.42, st.laugh > 0.1 ? 0.68 : 0.78, 0.2 + busy * 0.1);
        follow(A.pot, to, 8, dt);
        aim.dir.set(-0.2, -1, 0.2); aim.up.set(0, 0.1, 1);
        g.reach('armL', A.pot, pole.set(-0.6, -0.5, -0.6), aim);
        g.grip('L', 0.9);
        g.pointOn('handL', D.goblin().hands.L.palm, p);
        b.pot.position.copy(p);
        b.pot.rotation.set(0, 0, Math.sin(t * 3.5) * 0.1 * (busy + run * 2));
        b.beret.rotation.z = Math.sin(t * 7) * 0.03 * busy;
        g.face(dt, mood(st, { lookX: busy ? kit.lerp(0.7, -0.5, A.look) : 0, smile: busy ? 0.95 : undefined }));
        g.swing(dt);

        // The sheep is not impressed.
        sheep.begin();
        var sb = sheep.bone, shy = busy * press;
        sb.body.position.x += shy * 0.03;
        sb.body.rotation.z = -shy * 0.04;
        K.trot(sheep, st.t * 2.2, trot * 0.6);
        sb.neck.rotation.y = -0.55 * (1 - off);
        sb.head.rotation.set(Math.sin(st.t * 1.3) * 0.05, kit.lerp(-0.7, -0.35, A.look) + Math.sin(st.t * 0.9) * 0.1, Math.sin(st.t * 1.1) * 0.06);
        sb.tail.rotation.y = Math.sin(st.t * 9) * 0.3 * (Math.sin(st.t * 0.8) > 0.3 ? 1 : 0.1);
        sheep.face(dt, st.mode === 'react' || st.calm > 0.5 ? { open: 0.75, tilt: -0.2, mouth: 0, smile: 0.6, lookX: -0.2 } : { open: 0.62, tilt: 0.1, mouth: 0.12 + 0.12 * Math.sin(st.t * 6), smile: -0.5, lookX: -0.6 });
        sheep.swing(dt);
      }
    };
  };

  BUILD.troll = function (body, fx, st, tintOf) {
    var g = K.puppet(D.troll(), tintOf(D.troll().palette, ['skin', 'belly', 'nose', 'shorts', 'lip']));
    body.add(g.group);
    var A = { up: 0, y: 0.95, z: 0.85, tilt: 0, ph: 0 }, to = V(), pole = V(), aim = { dir: V(), up: V() };
    return {
      focus: [0, 2.15, 0.6], rigs: [g],
      anim: function (st, dt) {
        var b = g.bone, busy = st.naughty ? 1 : 0, s = st.sleep;
        // Showing off with the stolen planks: heave… up over his head… wobble… and down.
        A.ph = (A.ph + dt * st.pace * 0.3) % 1;
        var lift = busy ? smooth01((A.ph - 0.12) / 0.16) * (1 - smooth01((A.ph - 0.72) / 0.14)) : 0;
        A.up = K.damp(A.up, lift, 14, dt);
        var strain = busy * Math.sin(Math.min(1, Math.max(0, (A.ph - 0.06) / 0.2)) * Math.PI), top = busy * smooth01(A.up * 3 - 2);
        var wob = Math.sin(st.t * 7 * st.pace) * top, breathe = Math.sin(st.t * (s > 0.5 ? 1.6 : 2)) * (s > 0.5 ? 0.05 : 0.015);
        A.tilt = K.damp(A.tilt, wob * 0.07 * st.hop * 0.6, 12, dt);

        g.begin();
        // Asleep, he sits down with a bump, legs out, planks across his knees.
        b.hips.position.y += -0.05 - strain * 0.12 - s * 0.36 + Math.sin(st.t * 2.4) * 0.02 * st.calm * (1 - s);
        b.hips.position.y += st.walk * Math.abs(Math.sin(st.runT * 11)) * 0.06;
        b.hips.rotation.z = st.walk * Math.sin(st.runT * 11) * 0.06;
        b.hips.position.x += wob * 0.05 + Math.sin(st.t * 2.4) * 0.05 * st.calm * (1 - s);
        b.hips.position.z -= s * 0.15;
        b.hips.rotation.z += wob * 0.03;
        b.spine.rotation.x = strain * 0.16 - A.up * 0.08 + s * 0.1;
        b.spine.scale.setScalar(1 + breathe);
        b.chest.scale.setScalar(1 - breathe * 0.5);
        b.neck.rotation.x = -A.up * 0.12 + s * 0.42 + Math.sin(st.t * 1.6) * 0.04 * s;
        b.head.rotation.set(s * 0.25, Math.sin(st.t * 0.8) * 0.18 * (1 - s) * (1 - A.up), wob * 0.05 + Math.sin(st.t * 2.4) * 0.07 * st.calm * (1 - s) + s * 0.16);

        var y = kit.lerp(kit.lerp(0.98 - strain * 0.1, 2.72 + Math.sin(st.t * 14) * 0.015 * top, A.up), 0.56, s), z = kit.lerp(kit.lerp(0.86, 0.12, A.up), 0.98, s);
        z += Math.sin(A.up * Math.PI) * 0.32;                                    // round his nose on the way
        b.planks.position.set(b.hips.position.x * 0.8, y, z);
        b.planks.rotation.z = A.tilt + strain * 0.03;
        [-1, 1].forEach(function (sx) {
          var t = sx < 0 ? 'L' : 'R', over = smooth01(A.up * 1.6 - 0.5);
          // Palms under the planks, whatever height they're at.
          to.set(b.planks.position.x + sx * kit.lerp(0.78, 0.66, s), y - 0.16 + sx * Math.sin(b.planks.rotation.z) * 0.78, z - 0.1);
          aim.dir.set(-sx * 0.15, kit.lerp(0.12, 0.35, over), kit.lerp(1, 0.9, over)); aim.up.set(sx, 0.1, 0);
          g.reach('arm' + t, to, pole.set(sx * 1, kit.lerp(-0.6, -0.2, over), kit.lerp(-0.7, 0.2, over)), aim);
          g.grip(t, 0.2);
          var a = st.runT * 11 + (sx > 0 ? Math.PI : 0);
          to.set(sx * kit.lerp(0.42, 0.5, s), 0.15 + st.walk * Math.max(0, Math.sin(a)) * 0.25, kit.lerp(0, 0.95, s) + st.walk * Math.cos(a) * 0.42);
          if (busy && top > 0.5) to.y += Math.max(0, sx * Math.sin(st.t * 7 * st.pace)) * 0.12 * st.hop * 0.6;      // a pleased little stomp
          aim.dir.set(sx * 0.25, s * 0.9, 1 - s * 0.5); aim.up.set(0, 1 - s * 0.4, -s * 0.9);
          g.reach('leg' + t, to, pole.set(sx * 0.4, s, 1), aim);
        });
        g.face(dt, mood(st, busy ? { mouth: strain > 0.3 ? 0.05 : 0.15 + top * 0.5, smile: strain > 0.3 ? -0.2 : 0.95, open: strain > 0.3 ? 0.35 : 0.85, low: strain > 0.3 ? 0.9 : 0.3 } : null));
        g.swing(dt);
      }
    };
  };

  BUILD.dragon = function (body, fx, st, tintOf) {
    var g = K.puppet(D.dragon(), tintOf(D.dragon().palette, ['skin', 'web', 'dark', 'blush', 'lip']));
    body.add(g.group);
    var snore = new THREE.Mesh(kit.geo('smooth'), kit.bubbleMat());
    snore.visible = false;
    g.hold('head', snore, [0.13, 1.56, 0.66]);
    var A = { hic: 0.4, since: 9, hop: 0, paw: V(0.4, 0.75, 0.45), side: 0 }, to = V(), pole = V(), aim = { dir: V(), up: V() }, at = V();
    return {
      focus: [0, 1.65, 0.5], rigs: [g], hops: true,
      anim: function (st, dt) {
        var b = g.bone, t = st.t, s = st.sleep, gap = st.mode === 'cheeky' ? 0.95 : 1.7;
        A.since += dt;
        if (st.naughty) {
          A.hic -= dt;
          if (A.hic <= 0) {                    // HIC! Out come the bubbles.
            A.hic = gap; A.since = 0;
            g.pointOn('head', [0, 1.46, 0.72], at);
            for (var n = 0; n < (st.mode === 'cheeky' ? 6 : 4); n++) fx.bubble(at.clone(), n);
          }
        } else A.hic = 0.7;
        var puff = st.naughty ? smooth01(1 - A.hic / 0.5) : 0, jolt = A.since < 0.32 ? Math.sin(A.since / 0.32 * Math.PI) : 0, oops = st.naughty ? smooth01((A.since - 0.3) / 0.15) * (1 - smooth01((A.since - gap * 0.62) / 0.15)) : 0;
        var breathe = Math.sin(t * (s > 0.5 ? 1.6 : 2.2));

        g.begin();
        b.root.position.y = jolt * 0.22 * (st.hop > 1 ? 1.5 : 1);
        b.root.scale.set(1 - jolt * 0.05 + puff * 0.03, 1 + jolt * 0.07 - puff * 0.04, 1 - jolt * 0.05 + puff * 0.03);
        b.hips.rotation.y = Math.sin(t * 1.1) * 0.06 * (1 - s);
        b.spine.rotation.set(-puff * 0.1 + jolt * 0.1 + s * 0.28, 0, Math.sin(t * 2.4) * 0.07 * st.calm * (1 - s));
        b.spine.scale.setScalar(1 + breathe * (0.012 + s * 0.02) + puff * 0.04);
        b.neck.rotation.x = -puff * 0.15 + s * 0.22;
        b.neck.rotation.z = -s * 0.28;
        b.head.rotation.set(-puff * 0.12 + jolt * 0.2 + s * 0.1 + breathe * 0.015, oops * 0.28 + Math.sin(t * 0.9) * 0.14 * (1 - s) * (1 - oops), Math.sin(t * 2.4 + 0.5) * 0.09 * st.calm * (1 - s) + oops * 0.1);
        b.cheekL.scale.setScalar(1 + puff * 0.4); b.cheekR.scale.setScalar(1 + puff * 0.4);
        var flap = st.naughty ? Math.sin(t * 5 * st.pace) * 0.22 + jolt * 0.9 : Math.sin(t * 2) * 0.12;
        [-1, 1].forEach(function (sx) {
          var tg = sx < 0 ? 'L' : 'R';
          b['wing' + tg].rotation.set(0, sx * (0.35 + s * 0.75 - flap * 0.5), sx * (flap * 0.8 - s * 0.55));
          b['flap' + tg].rotation.set(0, sx * (flap * 0.4 + s * 0.3), sx * (flap * 0.5 - s * 0.5));
          b['haunch' + tg].rotation.x = -jolt * 0.2;
          // Paws: tucked on the tummy, or clapped over the mouth. Oops!
          to.set(sx * 0.3, 0.74 - s * 0.16, 0.42); aim.dir.set(-sx * 0.6, 0.1, 0.8); aim.up.set(0, 1, 0);
          if (oops > 0.01 && sx > 0) { to.lerp(at.set(0.07, 1.26, 0.72), oops); aim.dir.lerp(at.set(-0.7, 0.75, -0.1), oops); aim.up.lerp(at.set(0.4, 0.4, 0.8), oops); }
          to.y += b.root.position.y;
          g.reach('arm' + tg, to, pole.set(sx, -0.6, -0.2), aim);
          g.grip(tg, 0.35);
        });
        b.tail1.rotation.y = Math.sin(t * 2) * 0.12 * (1 - s) + s * 0.25;
        b.tail2.rotation.y = Math.sin(t * 2 - 0.7) * 0.16 * (1 - s) + s * 0.3;
        b.tail3.rotation.y = Math.sin(t * 2 - 1.4) * 0.2 * (1 - s) + s * 0.35;
        b.tail4.rotation.x = Math.sin(t * 2 - 2.1) * 0.2;
        g.face(dt, mood(st, st.naughty ? { open: jolt > 0.2 ? 1.1 : puff > 0.5 ? 0.95 : 0.85, tilt: puff > 0.4 ? -0.35 : 0.05, brow: puff + jolt, browTilt: -0.4, mouth: jolt > 0.1 ? 0.95 : 0.04, smile: puff > 0.4 ? -0.3 : 0.7, wide: puff > 0.4 || jolt > 0.1 ? 0.55 : 1, lookX: oops * 0.6, lookY: puff * 0.3 } : null), 16);
        // A bubble at his nose grows and shrinks with every snore.
        snore.visible = s > 0.8;
        snore.scale.setScalar(0.1 + 0.11 * (1 + breathe));
        g.swing(dt);
      }
    };
  };

  BUILD.ghost = function (body, fx, st, tintOf) {
    var g = K.puppet(D.ghost(), st.pastel(D.ghost().palette, ['sheet'])), pile = K.puppet(D.sockPile());
    body.add(g.group);
    body.parent.add(pile.group);
    pile.group.position.set(1.35, 0, 0.3);
    pile.group.scale.setScalar(1.15);
    var A = { armL: -0.2, armR: 0.2, x: 0, go: 0 };
    return {
      focus: [0, 2.2, 0.5], floats: true, rigs: [g, pile],
      anim: function (st, dt) {
        var b = g.bone, t = st.t, busy = st.naughty ? 1 : 0, still = st.mode === 'still';
        // Swooping from side to side with a stolen sock in each hand.
        var sway = Math.sin(t * 1.1 * st.pace) * busy, turn = Math.cos(t * 1.1 * st.pace) * busy;
        A.x = K.damp(A.x, sway * 0.7 * (st.hop > 1 ? 1.35 : 1), 8, dt);
        A.go = st.react ? smooth01((st.r - 2.2) / 2.5) : 0;                         // and off he floats, waving
        body.position.x += A.x;
        body.position.y = (still ? 0.1 : 0.45 + Math.sin(t * 1.8) * 0.16 + Math.abs(turn) * 0.1) + A.go * 5;
        body.rotation.set(0, turn * 0.35, -turn * 0.16);
        body.scale.setScalar(Math.max(0.01, 1 - A.go * 0.75));
        if (st.react) body.rotation.y = Math.sin(Math.min(1, st.r / 1.1) * Math.PI) * 0.2 + (st.r < 1.4 ? smooth01(st.r / 1.4) * Math.PI * 2 : 0);

        g.begin();
        var breathe = Math.sin(t * 1.8);
        b.body.scale.set(1 + breathe * 0.02, 1 - breathe * 0.025, 1 + breathe * 0.02);
        b.head.rotation.set(0.05 - 0.1 * st.calm, turn * 0.15, Math.sin(t * 2.4) * 0.08 * st.calm + turn * -0.08);
        for (var i = 0; i < 8; i++) {                                             // the hem ripples round and round
          var a = (i + 0.5) / 8 * Math.PI * 2, w = Math.sin(t * 3 + i * 1.57) * 0.16;
          b['hem' + i].rotation.set(Math.cos(a) * w, 0, -Math.sin(a) * w);
        }
        var wave = st.react || st.mode === 'friendly' ? Math.sin(t * (st.react ? 9 : 4)) * 0.4 : 0, high = st.react ? 1.1 : still ? 0.5 : busy ? 0.55 + Math.sin(t * 5 * st.pace) * 0.45 : 0.1 + Math.sin(t * 2.4) * 0.12;
        A.armR = K.damp(A.armR, high + wave, 12, dt);
        A.armL = K.damp(A.armL, st.react ? 1.1 - wave : busy ? 0.55 - Math.sin(t * 5 * st.pace) * 0.45 : high * 0.6, 12, dt);
        b.armR.rotation.z = A.armR; b.armL.rotation.z = -A.armL;
        g.face(dt, mood(st, { tilt: 0, open: st.mode === 'charmed' ? 0.25 + 0.6 * st.meter : st.react ? 0.95 : 1, mouth: busy ? (st.hop > 1 ? 0.95 : 0.5 + 0.25 * Math.sin(t * 2.2)) : undefined, smile: busy ? 0.7 : undefined }));
        g.swing(dt);
        // Won over, he has the socks float themselves off the road, so the knight can get by.
        var off = st.react ? smooth01((st.r - 0.4) / 1.7) : 0;
        pile.group.position.set(kit.lerp(1.35, -st.side * 3.8, off), Math.sin(off * Math.PI) * 0.9, 0.3);
        pile.group.rotation.set(0, off * Math.PI * 2, Math.sin(off * Math.PI * 2) * 0.12);
        pile.group.visible = !still;
      }
    };
  };

  BUILD.cloud = function (body, fx, st) {
    var grey = D.cloud().palette, sunny = st.pastel({ cloud: '#f3f6ff', top: '#ffffff', blush: '#ffb9cf', brow: '#8a96b8' }, ['cloud']);
    var g = K.puppet(D.cloud()), shown = 0;
    body.add(g.group);
    // Rain: streaks that fall from the cloud to the ground, and the rings they make when they land.
    var N = 70, drops = [], R = 26, rings = [], m = new THREE.Matrix4();
    for (var i = 0; i < N; i++) drops.push({ x: (Math.random() - 0.5) * 2.1, z: (Math.random() - 0.5) * 1.3, y: Math.random() * 5, v: 7 + Math.random() * 3 });
    for (i = 0; i < R; i++) rings.push({ age: 9, x: 0, z: 0 });
    var rain = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.016, 0.34, 5), new THREE.MeshBasicMaterial({ color: 0xbfe2ff, transparent: true, opacity: 0.75, depthWrite: false }), N);
    var splash = new THREE.InstancedMesh(new THREE.RingGeometry(0.75, 1, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe6f5ff, transparent: true, opacity: 0.6, depthWrite: false }), R);
    rain.frustumCulled = splash.frustumCulled = false;
    body.add(rain, splash);
    var next = 0;
    // A rainbow with soft edges.
    var COL = ['#ff5f6b', '#ffa24a', '#ffe35c', '#7fe08a', '#5fb8ff', '#8f7bff', '#d58bff'], bp = [], bc = [], bi = [], SEG = 40, c = new THREE.Color();
    for (var q = 0; q <= COL.length + 1; q++) for (var s = 0; s <= SEG; s++) {
      var a = s / SEG * Math.PI, r = 2.35 - q * 0.115;
      bp.push(Math.cos(a) * r, Math.sin(a) * r, 0);
      c.set(COL[Math.min(COL.length - 1, Math.max(0, q - 1))]);
      var foot = Math.min(1, Math.sin(a) * 2.2);
      bc.push(c.r, c.g, c.b, (q === 0 || q === COL.length + 1 ? 0 : 0.85) * foot);
      if (q && s) { var k = q * (SEG + 1) + s; bi.push(k, k - 1, k - SEG - 1, k - 1, k - SEG - 2, k - SEG - 1); }
    }
    var bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
    bg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 4));
    bg.setIndex(bi);
    var bow = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    bow.position.set(0, -0.2, -0.7);
    body.add(bow);
    var rainK = 1, white = 0, arc = 0;
    return {
      focus: [0, 0, 0.6], floats: true, rigs: [g],
      anim: function (st, dt) {
        // Up to mischief: hovering right over the knight. Posing for a portrait: no offset.
        var b = g.bone, t = st.t, calm = st.mode === 'still' || st.mode === 'friendly', over = calm ? 0 : 1, happy = st.react || st.mode === 'friendly';
        var lift = st.react ? smooth01(st.r / 2) * 1.2 : 0, y0 = 1.4 + over * 1.95 + (st.mode === 'friendly' ? 1.7 : 0) + Math.sin(t * 1.5) * 0.12 + lift;
        body.position.set(body.position.x, y0, over * 4.9 * (1 - (st.react ? smooth01(st.r / 1.5) : 0)));      // cheered up, it drifts ahead where we can see its rainbow
        g.begin();
        var pour = st.naughty ? 0.5 + 0.5 * Math.sin(t * 2.6 * st.pace) : 0;                 // squeezes the rain out
        b.head.scale.set(1 + pour * 0.05 * st.hop, 1 - pour * 0.06 * st.hop, 1 + pour * 0.05 * st.hop);
        b.head.rotation.set(over * (st.react ? 0.1 : 0.3), Math.sin(t * 0.8) * 0.12, Math.sin(t * 2.4) * 0.06 * st.calm);
        for (var i = 1; i < 12; i++) b['puff' + i].scale.setScalar(1 + Math.sin(t * 1.9 + i * 2.1) * 0.035 + pour * 0.02);
        b.nubR.rotation.z = happy ? 0.9 + Math.sin(t * 8) * 0.35 : 0.1; b.nubL.rotation.z = happy ? -0.9 + Math.sin(t * 8) * 0.35 : -0.1;
        g.face(dt, mood(st, st.naughty ? { mouth: st.hop > 1 ? 0.7 : 0.15 + pour * 0.2, lookY: -0.5, browTilt: 0.8, tilt: 0.45 } : { lookY: over ? -0.4 : 0 }));
        // Grey while it rains; white once it's cheered up.
        white = K.damp(white, happy ? 1 : 0, 3, dt);
        if (dt === 0) white = happy ? 1 : 0;
        var step = Math.round(white * 12) / 12;
        if (step !== shown) {
          shown = step;
          var mix = {};
          Object.keys(sunny).forEach(function (n) { mix[n] = '#' + c.set(grey[n]).lerp(tc.set(sunny[n]), step).getHexString(); });
          g.repaint(mix);
        }
        var want = calm || st.react ? 0 : st.mode === 'charmed' ? 0.15 + 0.85 * st.meter : st.mode === 'cheeky' ? 1.6 : 1;
        rainK += (want - rainK) * Math.min(1, dt * 3);
        if (calm) rainK = 0;
        var active = Math.round(Math.min(1, rainK) * N), fast = Math.max(1, rainK);
        for (i = 0; i < N; i++) {
          var d = drops[i], show = i < active;
          d.y -= d.v * fast * dt;
          if (d.y < 0) {
            if (show) { var ring = rings[next++ % R]; ring.age = 0; ring.x = d.x; ring.z = d.z; }
            d.y += Math.max(1, y0 - 0.35); d.x = (Math.random() - 0.5) * 2.1; d.z = (Math.random() - 0.5) * 1.3;
          }
          m.makeScale(show ? 1 : 0, show ? 1 : 0, show ? 1 : 0).setPosition(d.x, d.y - y0 + 0.17, d.z);
          rain.setMatrixAt(i, m);
        }
        rain.instanceMatrix.needsUpdate = true;
        for (i = 0; i < R; i++) {
          var o = rings[i]; o.age += dt;
          var k = o.age < 0.35 ? Math.sin(o.age / 0.35 * Math.PI) * 0.16 + o.age * 0.2 : 0;
          m.makeScale(k, 1, k).setPosition(o.x, 0.05 - y0, o.z);
          splash.setMatrixAt(i, m);
        }
        splash.instanceMatrix.needsUpdate = true;
        rain.visible = splash.visible = rainK > 0.02;
        arc = K.damp(arc, st.react ? 1 : st.mode === 'friendly' ? 0.85 : 0, 2.5, dt);
        if (dt === 0) arc = st.mode === 'friendly' ? 0.85 : 0;
        bow.visible = arc > 0.02;
        bow.scale.setScalar(Math.max(0.001, arc));
        bow.material.opacity = Math.min(1, arc * 1.3);
      }
    };
  };

  BUILD.imp = function (body, fx, st, tintOf) {
    var g = K.puppet(D.imp(), tintOf(D.imp().palette, ['skin', 'nose', 'belly', 'inner', 'blush', 'shorts', 'lip']));
    body.add(g.group);
    var A = { beat: 0, handL: V(-0.3, 0.9, 0.4), handR: V(0.3, 0.9, 0.4), drop: null, high: 1 }, to = V(), pole = V(), aim = { dir: V(), up: V() }, apples = [0, 1, 2].map(function () { return V(); });
    // Where a juggling hand is, `s` beats after it last threw: empty across the top from inside to
    // outside, then scooping the next apple round underneath, outside to inside.
    var HOLD = 0.84;
    function handAt(sx, s, out) {
      var empty = 2 - HOLD, k = s < empty ? s / empty : (s - empty) / HOLD, e = smooth01(k);
      return s < empty ? out.set(sx * kit.lerp(0.17, 0.42, e), 0.9 + Math.sin(k * Math.PI) * 0.02, 0.4) : out.set(sx * kit.lerp(0.42, 0.17, e), 0.9 - Math.sin(k * Math.PI) * 0.12, 0.4);
    }
    var p0 = V(), p1 = V();
    return {
      focus: [0, 1.45, 0.4], rigs: [g],
      anim: function (st, dt) {
        var b = g.bone, t = st.t, busy = st.naughty ? 1 : 0, run = st.run, i;
        A.beat += dt / (st.mode === 'cheeky' ? 0.25 : busy ? 0.33 : 0.46);
        A.high = K.damp(A.high, st.mode === 'cheeky' ? 1.35 : busy ? 1 : 0.62, 4, dt);
        var bounce = Math.abs(Math.sin(A.beat * Math.PI / 2)) * 0.05 * st.hop * busy;

        g.begin();
        b.hips.position.y += -0.03 + bounce - st.laugh * 0.03;
        b.hips.rotation.z = Math.sin(A.beat * Math.PI) * 0.05 * busy;
        b.spine.rotation.x = -0.05 + st.laugh * (0.4 + Math.sin(t * 17) * 0.06) + run * 0.2;
        b.head.rotation.set((st.laugh > 0.1 ? -0.35 : -0.2 * busy) , Math.sin(A.beat * Math.PI) * 0.12 * busy, Math.sin(t * 2.4) * 0.1 * st.calm);
        feet(g, st, run, 0.14, 0.1);
        b.tail1.rotation.y = Math.sin(t * 3 * st.pace) * 0.5; b.tail2.rotation.y = Math.sin(t * 3 * st.pace - 0.8) * 0.4;

        if (!st.react) {
          A.drop = null;
          for (i = 0; i < 3; i++) {
            var u = (A.beat - i) / 3, n = Math.floor(u), f = (u - n) * 3, from = (((n * 3 + i) % 2) + 2) % 2 ? 1 : -1, FLY = 3 - HOLD;
            if (f < FLY) {                                              // in the air: up and over to the other hand
              handAt(from, 0, p0); handAt(-from, 2 - HOLD, p1);
              var k = f / FLY;
              apples[i].lerpVectors(p0, p1, k); apples[i].y += 4 * k * (1 - k) * A.high * 0.95 + 0.12;
            } else { handAt(-from, f - FLY + 2 - HOLD, apples[i]); apples[i].y += 0.12; }
          }
        } else {                                                        // whoops: down they all come
          if (!A.drop) A.drop = apples.map(function (p, j) { return { v: V((j - 1) * 0.9, 0.6, 0.5), spin: 0 }; });
          apples.forEach(function (p, j) {
            var d = A.drop[j];
            d.v.y -= 9 * dt;
            p.addScaledVector(d.v, dt);
            if (p.y < 0.14) { p.y = 0.14; d.v.y = Math.abs(d.v.y) > 0.8 ? -d.v.y * 0.45 : 0; d.v.x *= 0.7; d.v.z *= 0.7; }
            d.spin += dt * (Math.abs(d.v.x) + Math.abs(d.v.z)) * 6;
          });
        }
        for (i = 0; i < 3; i++) {
          var ab = b['apple' + i];
          ab.position.copy(apples[i]);
          ab.rotation.set(A.beat * 0.8 + i * 2, 0, (A.drop ? A.drop[i].spin : 0) + A.beat * 1.1 + i);
          ab.visible = run < 0.5;
          if (run >= 0.5) ab.scale.setScalar(0.001);                    // left behind when he runs
        }
        [-1, 1].forEach(function (sx) {
          var tg = sx < 0 ? 'L' : 'R', H = A['hand' + tg];
          if (!st.react) { handAt(sx, ((A.beat - (sx > 0 ? 1 : 0)) % 2 + 2) % 2, to); follow(H, to, 40, dt); aim.dir.set(-sx * 0.25, 0.25, 1); aim.up.set(sx, 0.2, 0); }
          else if (run > 0.1) { var sw = Math.sin(st.runT * 13 + (sx > 0 ? 0 : Math.PI)); follow(H, to.set(sx * 0.34, 1.0 + sw * 0.15, 0.1 + sw * 0.25), 18, dt); aim.dir.set(0, 0.6, 1); aim.up.set(0, 1, 0); }
          else { follow(H, to.set(sx * 0.13, 0.66, 0.26), 12, dt); aim.dir.set(-sx * 0.9, 0, 0.3); aim.up.set(0, 1, 0); }
          g.reach('arm' + tg, H, pole.set(sx * 0.7, -1, -0.5), aim);
          g.grip(tg, st.react ? 0.5 : 0.15);
        });
        var top = apples[0].y > apples[1].y ? (apples[0].y > apples[2].y ? 0 : 2) : apples[1].y > apples[2].y ? 1 : 2;
        g.face(dt, mood(st, busy || st.mode === 'charmed' ? { lookX: apples[top].x * 1.6, lookY: 0.75, tilt: 0.1, mouth: busy ? 0.35 : 0.05 } : st.mode === 'still' ? { lookY: 0.2 } : null));
        g.swing(dt);
      }
    };
  };

  BUILD.ogre = function (body, fx, st, tintOf) {
    var g = K.puppet(D.ogre(), tintOf(D.ogre().palette, ['skin', 'nose', 'blush', 'vest', 'lip'])), pies = K.puppet(D.pies());
    body.add(pies.group, g.group);
    var A = { ph: 0.2, handR: V(0.7, 1.9, 0.8), handL: V(-0.6, 1.9, 0.7), chew: 0 }, to = V(), pole = V(), aim = { dir: V(), up: V() }, p = V(), crumb = 0;
    return {
      focus: [0, 2.95, 0.55], rigs: [g, pies], hops: true,
      anim: function (st, dt) {
        var b = g.bone, t = st.t, s = st.sleep, busy = st.naughty ? 1 : 0, eating = busy || st.mode === 'friendly' ? 1 : 0;
        // Pie up… CHOMP… chew, chew, chew… pie down… and again.
        A.ph = (A.ph + dt * 0.36 * st.pace * (busy ? 1 : 0.5) * eating) % 1;
        var up = eating * smooth01((A.ph - 0.1) / 0.16) * (1 - smooth01((A.ph - 0.38) / 0.16)), gape = eating * smooth01((A.ph - 0.16) / 0.08) * (1 - smooth01((A.ph - 0.275) / 0.035));
        if (st.mode === 'still') up = 0.35;
        var chewing = A.ph > 0.32 && A.ph < 0.92 ? eating : 0;
        A.chew = K.damp(A.chew, chewing, 10, dt);
        var munch = Math.sin(t * 11 * Math.sqrt(st.pace)) * A.chew, breathe = Math.sin(t * (s > 0.5 ? 1.5 : 2));

        g.begin();
        b.hips.rotation.z = Math.sin(t * 2.4) * 0.05 * st.calm * (1 - s) + Math.sin(t * 1.5) * 0.02 * busy * st.hop;
        b.spine.scale.setScalar(1 + breathe * (0.012 + 0.03 * s));
        b.spine.rotation.x = -0.03 - s * 0.12;
        b.chest.rotation.x = up * 0.06;
        b.neck.rotation.set(up * 0.1 + s * 0.34, 0, s * 0.12);
        b.head.rotation.set(munch * 0.03 - gape * 0.12 + s * 0.12 + breathe * 0.02 * s, Math.sin(t * 0.7) * 0.16 * (1 - up) * (1 - s), s * 0.2 + Math.sin(t * 2.4) * 0.07 * st.calm * (1 - s));
        b.cheekL.scale.setScalar(1 + A.chew * (0.16 + munch * 0.14)); b.cheekR.scale.setScalar(1 + A.chew * (0.16 - munch * 0.14));
        b.shinL.rotation.x = -0.12 + Math.sin(t * 2.6 * st.pace) * 0.32 * (1 - s); b.shinR.rotation.x = -0.12 - Math.sin(t * 2.6 * st.pace) * 0.32 * (1 - s);

        // The pie hand, from his knee to his mouth; asleep, it rests in his lap.
        to.set(kit.lerp(kit.lerp(0.74, 0.24, up), 0.5, s), kit.lerp(kit.lerp(1.86, 2.56, up), 1.74, s), kit.lerp(kit.lerp(0.86, 0.86, up), 0.84, s) - gape * 0.08);
        follow(A.handR, to, 16, dt);
        aim.dir.set(-0.75, 0.2, 0.6); aim.up.set(0.3, 0.15, 0.9);
        g.reach('armR', A.handR, pole.set(1, -0.5, -0.1), aim);
        g.grip('R', 0.15);
        g.pointOn('handR', D.ogre().hands.R.palm, p);
        b.pie.position.set(p.x - 0.05, p.y + 0.12, p.z + 0.02);
        b.pie.rotation.set(up * -0.5, 0.4, up * 0.15);
        // The other one pats his tummy.
        to.set(-0.46, 1.96 + Math.sin(t * 4 * st.pace) * 0.1 * (1 - s) * (busy || st.mode === 'friendly' ? 1 : 0.3) - s * 0.1, 0.84);
        follow(A.handL, to, 12, dt);
        aim.dir.set(0.8, 0, 0.35); aim.up.set(0, 1, 0);
        g.reach('armL', A.handL, pole.set(-1, -0.5, 0), aim);
        g.grip('L', 0.1);
        if (gape < 0.2 && up > 0.8 && dt > 0 && (crumb -= dt) <= 0) { crumb = 0.07; fx.crumb(g.pointOn('head', [0, 2.72, 0.6], p).clone()); }
        g.face(dt, mood(st, busy ? { mouth: gape > 0.05 ? gape : A.chew * (0.06 + 0.05 * munch), smile: gape > 0.2 ? 0.1 : 0.7, low: gape > 0.3 ? 0.9 : 0.35, open: gape > 0.3 ? 0.5 : 0.85, wide: gape > 0.2 ? 0.9 : 1, browTilt: 0.15, brow: 0.3 + up * 0.5 } : null), 16);
        g.swing(dt);
      }
    };
  };

  BUILD.fox = function (body, fx, st, tintOf) {
    var g = K.puppet(D.fox(), tintOf(D.fox().palette, ['fur', 'scarf']));
    body.add(g.group);
    // The signpost it keeps spinning the wrong way.
    var post = new THREE.Group(), boards = [];
    post.add(kit.mesh([{ g: 'cyl6', c: '#8a6038', p: [0, 0.95, 0], s: [0.13, 1.9, 0.13] }, { g: 'cone6', c: '#8a6038', p: [0, 1.96, 0], s: [0.18, 0.14, 0.18] },
      { g: 'ball', c: '#8d8778', p: [0.05, 0.03, 0.03], s: [0.5, 0.22, 0.44] }, { g: 'ball', c: '#a09a8a', p: [-0.16, 0.02, 0.12], s: [0.26, 0.16, 0.24] }]));
    [['This way', 1.66, '#d9b27a'], ['That way', 1.36, '#c89a60']].forEach(function (w, i) {
      var arm = new THREE.Group(), s = kit.sign(w[0], 1.3, w[2]);
      s.position.set(0.3, 0, 0.085);
      arm.position.y = w[1];
      arm.rotation.y = i ? 2.6 : 0.2;
      arm.add(s);
      post.add(arm); boards.push(arm);
    });
    post.position.set(1.25, 0, 0);
    body.parent.add(post);
    var A = { ph: 0, spin: 0, turn: 0, hand: V(0.5, 1.2, 0.3), handL: V(-0.3, 0.8, 0.2), dizzy: 0, hit: false }, to = V(), pole = V(), aim = { dir: V(), up: V() };
    return {
      focus: [0, 1.6, 0.5], rigs: [g],
      anim: function (st, dt) {
        var b = g.bone, t = st.t, busy = st.naughty ? 1 : 0, run = st.run;
        // Wind up, swat, and watch it whirl.
        A.ph = busy ? (A.ph + dt * 0.75 * st.pace) % 1 : 0;
        var wind = busy * smooth01(A.ph / 0.3) * (1 - smooth01((A.ph - 0.3) / 0.1)), swat = busy * smooth01((A.ph - 0.3) / 0.1) * (1 - smooth01((A.ph - 0.5) / 0.25));
        if (busy && A.ph > 0.36 && !A.hit) { A.hit = true; A.spin += 8 * st.hop; }
        if (A.ph < 0.3) A.hit = false;
        A.spin *= Math.exp(-1.1 * dt);
        A.turn += A.spin * dt;
        // Won over, it's put right: the post hops to the roadside, out of the knight's way, and its
        // boards come to rest pointing properly (on up the road, and back down it).
        var off = st.react ? Math.min(1, Math.max(0, (st.r - 0.4) / 1.6)) : 0, spun = [0.2 + A.turn, 2.6 - A.turn * 0.83];
        if (!off) A.rest = null;
        else if (!A.rest) A.rest = [1.1, -2.0].map(function (a, i) { return a + Math.PI * 2 * Math.round((spun[i] - a) / (Math.PI * 2)); });
        boards.forEach(function (o, i) { o.rotation.y = off ? kit.lerp(spun[i], A.rest[i], smooth01(off)) : spun[i]; });
        post.position.set(kit.lerp(1.25, -st.side * 3.8, smooth01(off)), off < 1 ? Math.abs(Math.sin(off * Math.PI * 3)) * 0.45 : 0, 0);
        post.rotation.z = Math.sin(t * 20) * 0.012 * Math.min(1, A.spin / 6) + Math.sin(off * Math.PI * 3) * 0.08;

        g.group.position.set(0, 0, 0.1);
        g.group.rotation.y = kit.lerp(0.5, 0.1, st.react ? 1 : st.calm * 0.8);
        g.begin();
        var lean = 0.14 * busy;
        b.hips.position.y += -0.035 - wind * 0.04 + Math.abs(Math.sin(t * 4)) * 0.03 * busy * (st.hop - 1);
        b.hips.position.x += swat * 0.06;
        b.hips.rotation.y = -wind * 0.25 + swat * 0.35;
        b.spine.rotation.set(0.04 + st.laugh * (0.4 + Math.sin(t * 17) * 0.06) + run * 0.35, -wind * 0.2 + swat * 0.25, -lean * 0.3);
        b.chest.rotation.y = -wind * 0.2 + swat * 0.25;
        b.chest.scale.setScalar(1 + Math.sin(t * 2.1) * 0.012);
        var follows = busy * smooth01((A.ph - 0.5) / 0.1) * (1 - smooth01((A.ph - 0.92) / 0.08));
        b.head.rotation.set(-0.06 - st.laugh * 0.4 + follows * Math.sin(t * 9) * 0.07, busy * (0.2 + swat * 0.1) + follows * Math.cos(t * 9) * 0.2 - (1 - busy) * 0.1, Math.sin(t * 2.4) * 0.1 * st.calm + wind * -0.12);
        feet(g, st, run, 0.15, 0.1);
        var wag = Math.sin(t * (busy ? 6 * st.pace : 2.6));
        b.tail1.rotation.y = wag * 0.28; b.tail2.rotation.y = wag * 0.22; b.tail3.rotation.x = -run * 0.5;

        if (busy) { to.set(0.42 + swat * 0.2 - wind * 0.1, 1.22 + wind * 0.22, 0.42 - swat * 0.42 + wind * 0.12); aim.dir.set(0.8 - wind * 0.7, 0.35 + wind * 0.6, 0.2 + wind * 0.3); aim.up.set(-0.2, 1, 0.3); }
        else if (st.react && run > 0.1) { var sw = Math.sin(st.runT * 13); to.set(0.28, 0.86 + sw * 0.1, 0.15 + sw * 0.3); aim.dir.set(0, 0.2, 1); aim.up.set(0, 1, 0); }
        else if (st.laugh > 0.1) { to.set(0.1, 1.28, 0.42); aim.dir.set(-0.7, 0.6, 0.1); aim.up.set(0.5, 0.5, 0.5); }
        else { to.set(0.28, 0.82 + Math.sin(t * 2.4) * 0.04, 0.2); aim.dir.set(-0.3, -0.2, 0.9); aim.up.set(0, 1, 0); }
        follow(A.hand, to, 22, dt);
        g.reach('armR', A.hand, pole.set(0.7, -0.8, -0.4), aim);
        g.grip('R', 0.3);
        if (st.react && run > 0.1) { sw = -Math.sin(st.runT * 13); to.set(-0.28, 0.86 + sw * 0.1, 0.15 + sw * 0.3); aim.dir.set(0, 0.2, 1); aim.up.set(0, 1, 0); }
        else if (busy) { to.set(-0.25, 0.72, 0.05); aim.dir.set(0.6, -0.4, 0.2); aim.up.set(0, 0.5, 1); }                            // paw on hip
        else { to.set(-0.28, 0.8 + Math.sin(t * 2.4 + 1) * 0.04, 0.2); aim.dir.set(0.3, -0.2, 0.9); aim.up.set(0, 1, 0); }
        follow(A.handL, to, 14, dt);
        g.reach('armL', A.handL, pole.set(-0.9, -0.3, -0.5), aim);
        g.grip('L', 0.4);
        g.face(dt, mood(st, busy ? { lookX: follows ? Math.cos(t * 9) : 0.55, lookY: follows ? Math.sin(t * 9) * 0.5 : 0, mouth: 0.1 + swat * 0.5, smile: 1 } : null));
        g.swing(dt);
      }
    };
  };

  // ---------- little effects: bubbles, z's, giggles and sparkles ----------
  var crumbMat = null;
  function effects(root, body) {
    var list = [];
    function drop(p) { root.remove(p.spr); if (!p.bubble) p.spr.material.dispose(); }
    function spawn(tex, color, at, vel, life, size, grow) {
      var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: color, transparent: true, depthWrite: false }));
      spr.position.copy(at);
      spr.scale.setScalar(size);
      root.add(spr);
      list.push({ spr: spr, vel: vel, life: life, age: 0, size: size, grow: grow || 0 });
    }
    return {
      bubble: function (at, i) {
        at.add(body.position);
        var m = new THREE.Mesh(kit.geo('smooth'), kit.bubbleMat()), size = 0.14 + Math.random() * 0.2;
        m.position.copy(at);
        m.scale.setScalar(0.01);
        root.add(m);
        list.push({ spr: m, bubble: true, vel: new THREE.Vector3((i % 3 - 1) * 0.5 + (Math.random() - 0.5) * 0.4, 0.5 + Math.random() * 0.5, 0.9 + Math.random() * 0.6), life: 2 + Math.random() * 1.4, age: 0, size: size, grow: 0 });
      },
      crumb: function (at) {
        at.add(body.position);
        var m = new THREE.Mesh(kit.geo('ball0'), crumbMat || (crumbMat = new THREE.MeshStandardMaterial({ color: 0xe0a458, roughness: 0.9 })));
        crumbMat.userData.shared = true;
        m.position.copy(at);
        m.scale.setScalar(0.03 + Math.random() * 0.035);
        root.add(m);
        list.push({ spr: m, bubble: true, crumb: true, vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.6 + Math.random(), 0.5 + Math.random() * 0.8), life: 1.1, age: 0 });
      },
      glyph: function (ch, color, at, vel, life, size) { spawn(kit.glyph(ch, color), 0xffffff, at, vel, life, size || 0.6, 0.15); },
      update: function (dt) {
        for (var i = list.length - 1; i >= 0; i--) {
          var p = list[i];
          p.age += dt;
          if (p.age >= p.life) { drop(p); list.splice(i, 1); continue; }
          p.spr.position.addScaledVector(p.vel, dt);
          if (p.crumb) { p.vel.y -= 7 * dt; continue; }
          if (p.bubble) {                       // puffs out, slows, drifts up wobbling, and pops
            p.vel.multiplyScalar(Math.exp(-0.9 * dt)); p.vel.y += 0.35 * dt;
            var w = 1 + Math.sin(p.age * 9 + i) * 0.06, pop = Math.max(0, p.age - p.life + 0.08) / 0.08, k = p.size * Math.min(1, p.age * 6) * (1 + pop * 0.5);
            p.spr.scale.set(k * w, k * (2 - w), k * w);
            p.spr.visible = pop < 0.6;
            continue;
          }
          p.spr.position.x += Math.sin(p.age * 5 + i) * dt * 0.2;
          p.spr.scale.setScalar(p.size * (1 + p.grow * p.age));
          p.spr.material.opacity = Math.min(1, (p.life - p.age) * 2, p.age * 8);
        }
      },
      clear: function () { list.forEach(drop); list.length = 0; }
    };
  }

  // rec: { seed, name } (any saved or road enemy). Returns { group, focus, update(dt, t, s) }
  // where s = { mode, meter (1 full of mischief .. 0 won over), reactT (seconds since won), side (-1|1) }.
  var tc = new THREE.Color(), hsl = {};
  // Each enemy's own colours: the named slots turn hue and lightness together.
  function tintPalette(palette, names, t) {
    var out = {};
    names.forEach(function (n) {
      tc.set(palette[n]).getHSL(hsl);
      out[n] = '#' + tc.setHSL((hsl.h + t.hue + 1) % 1, hsl.s, Math.min(0.95, Math.max(0.05, hsl.l + t.light))).getHexString();
    });
    return out;
  }

  // White-bodied ones (ghost, happy raincloud) take a pastel instead.
  function pastelPalette(palette, names, t) {
    var out = Object.assign({}, palette);
    if (t.variant) names.forEach(function (n) {
      tc.set(palette[n]).getHSL(hsl);
      out[n] = '#' + tc.setHSL((t.variant * 0.13 + 0.55) % 1, 0.75, Math.min(0.93, hsl.l - 0.02)).getHexString();
    });
    return out;
  }

  K.buildFoe = function (rec) {
    var kind = K.foeKind(rec);
    var root = new THREE.Group();
    var body = new THREE.Group();
    root.add(body);
    var fx = effects(root, body);
    var tn = K.foeTint(rec);
    var st = { t: 0, r: 0, pace: 1, hop: 1, naughty: false, mode: 'mischief', meter: 1, sleep: 0, laugh: 0, run: 0, runT: 0, calm: 0, react: false, reaction: kind.reaction,
      pastel: function (palette, names) { return pastelPalette(palette, names, tn); } };
    var made = BUILD[kind.id](body, fx, st, function (palette, names) { return tintPalette(palette, names, tn); });
    var nextFx = 0;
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
      st.react = s.mode === 'react';
      // Sleepers walk to the side of the road, then settle; gigglers laugh, then run for it.
      st.sleep = st.react && reaction === 'sleep' ? ease((st.r - 1.35) / 1.1) : 0;
      st.walk = st.react && reaction === 'sleep' ? ease(st.r / 0.2) * (1 - ease((st.r - 1.1) / 0.3)) : 0;
      st.run = st.react && reaction === 'giggle' ? ease((st.r - 1.0) / 0.25) : 0;
      st.laugh = st.react && reaction === 'giggle' ? ease(st.r / 0.2) * (1 - st.run) : 0;
      st.runT += dt * Math.max(st.run, st.walk);
      st.side = side;
      st.calm = K.damp(st.calm, s.mode === 'charmed' ? 1 - st.meter * 0.5 : st.naughty ? 0 : 1, 4, dt);

      // Listening to the music: a gentle sway in time.
      if (s.mode === 'charmed' || s.mode === 'friendly') root.rotation.z = Math.sin(st.t * 2.4) * 0.03;
      else root.rotation.z *= 0.9;

      body.position.x = 0;
      if (!made.floats) { body.rotation.y = 0; body.position.y = 0; }
      if (st.react) {
        // Off the road, so the knight can ride past.
        if (reaction === 'giggle') {
          var gone = Math.max(0, st.r - 1.0);
          body.position.x = side * 5.5 * gone * gone / (gone + 0.35);
          body.rotation.y = side * Math.PI / 2 * ease((st.r - 0.92) / 0.22);
          root.visible = st.r < 5.5;
        } else {
          body.position.x = side * 3.7 * ease(st.r / 1.35);
          if (made.hops) body.position.y = st.r < 1.35 ? Math.abs(Math.sin(st.r / 1.35 * Math.PI * 3)) * 0.34 : 0;       // boing, boing, boing
          else if (!made.floats) body.rotation.y = side * 1.25 * st.walk;
        }
      }
      made.anim(st, dt);
      focus.copy(baseFocus).add(body.position);
      if (s.mode === 'react') {
        if (reaction === 'giggle' && st.r > nextFx && st.r < 1.5) {
          nextFx = st.r + 0.28;
          fx.glyph(Math.random() < 0.5 ? 'ha' : 'hee', '#fff3a3', around(0, 0.3), new THREE.Vector3((Math.random() - 0.5) * 1.2, 1.1, 0.3), 1.1, 0.7);
        } else if (reaction === 'sleep' && st.r > 2.2 && st.r > nextFx) {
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
    return { group: root, kind: kind, focus: focus, body: body, update: update, dispose: function () { fx.clear(); (made.rigs || []).forEach(function (r) { r.dispose(); }); kit.dispose(root); } };
  };
})(globalThis.QQ = globalThis.QQ || {});
