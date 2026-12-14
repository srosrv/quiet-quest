// The creatures on a planet, each species acting out the one thing it is known for
// (see behaviors.js for who does what).
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  var ROAM = 9;      // creatures wander within this radius of the centre
  var LIMIT = 10;    // and never go further (the ship is parked at 13)
  var TAU = Math.PI * 2;

  function smooth01(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function clampTo(p, max) {
    var d = Math.sqrt(p.x * p.x + p.z * p.z);
    if (d > max) { p.x *= max / d; p.z *= max / d; }
    return p;
  }

  // ---------- one creature: gets a goal and a pace, and moves there its own way ----------
  function Critter(model, genome, r, H, scale) {
    this.m = model; this.move = genome.move; this.r = r; this.H = H;
    this.s = scale * 1.3;
    model.scale.setScalar(this.s);
    model.rotation.order = 'YXZ';
    var a = r.range(0, TAU), d = r.range(2, ROAM);
    this.x = Math.sin(a) * d; this.z = Math.cos(a) * d;
    this.heading = r.range(0, TAU);
    this.phase = r.range(0, TAU);
    this.air = this.move === 'fly' || this.move === 'float';
    this.flyH = this.move === 'fly' ? r.range(3, 5.5) : 1.4 + this.s * 0.45;
    this.base = { walk: 1.3, slither: 0.8, hop: 1.6, float: 0.7, fly: 2.0 }[this.move] * (0.8 + 0.4 * r.next());
    this.goal = { x: this.x, z: this.z };
    this.pace = 0;            // 0 stands still; 1 is its normal speed
    this.face = null;         // a direction to turn to while standing
    this.hopT = -1; this.hopWait = 0; this.hopped = false;
    this.jumpT = -1;          // a little jump for joy (or surprise)
    this.size = (model.userData.radius || 0.6) * this.s;
    this.top = (model.userData.height || 1) * this.s;
    // Pose extras a behavior may set each frame.
    this.lift = 0; this.squash = 1; this.roll = 0; this.pitch = 0; this.spin = 0;
    this.pinned = false;      // a behavior is placing it directly this frame
  }
  Critter.prototype.setGoal = function (x, z, max) {
    this.goal.x = x; this.goal.z = z;
    clampTo(this.goal, max || LIMIT);
  };
  Critter.prototype.wanderGoal = function (radius) {
    var a = this.r.range(0, TAU), d = Math.sqrt(this.r.next()) * (radius || ROAM);
    this.setGoal(Math.sin(a) * d, Math.cos(a) * d);
  };
  Critter.prototype.dist = function (x, z) { var dx = x - this.x, dz = z - this.z; return Math.sqrt(dx * dx + dz * dz); };
  Critter.prototype.atGoal = function (tol) { return this.dist(this.goal.x, this.goal.z) < (tol || 0.5); };
  Critter.prototype.turnTo = function (want, rate) {
    var diff = Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading));
    this.heading += diff * Math.min(1, rate);
  };
  Critter.prototype.jump = function () { if (this.jumpT < 0) this.jumpT = 0; };
  Critter.prototype.headPos = function (out) { return out.set(this.x, this.m.position.y + this.top * 0.9, this.z); };
  Critter.prototype.step = function (dt, t) {
    var speed = 0, hopY = 0;
    this.hopped = false;
    var dx = this.goal.x - this.x, dz = this.goal.z - this.z, dist = Math.sqrt(dx * dx + dz * dz);
    if (this.pinned) {
      speed = Math.min(1, this.pace);
    } else if (this.move === 'hop' && (this.pace > 0 && dist > 0.3 || this.hopT >= 0)) {
      if (this.hopT < 0) {
        this.hopWait -= dt * Math.max(0.5, this.pace);
        if (this.hopWait <= 0) this.hopT = 0;
      } else {
        this.turnTo(Math.atan2(dx, dz), dt * 8);
        this.hopT += dt / 0.55;
        var stepLen = Math.min(dist, dt / 0.55 * this.base);
        this.x += Math.sin(this.heading) * stepLen; this.z += Math.cos(this.heading) * stepLen;
        hopY = Math.sin(Math.PI * Math.min(1, this.hopT)) * 0.85 * this.s;
        speed = 0.6;
        if (this.hopT >= 1) { this.hopT = -1; this.hopWait = this.r.range(0.2, 0.9) / Math.max(0.6, this.pace); this.hopped = true; }
      }
    } else if (this.pace > 0 && dist > 0.15) {
      this.turnTo(Math.atan2(dx, dz), dt * (this.air ? 2.5 : 3.5));
      var v = Math.min(dist, this.base * this.pace * dt * Math.min(1, dist + 0.3));
      this.x += Math.sin(this.heading) * v; this.z += Math.cos(this.heading) * v;
      speed = Math.min(1.2, this.pace);
    } else if (this.face !== null) {
      this.turnTo(this.face, dt * 4);
    }
    if (this.jumpT >= 0) {
      this.jumpT += dt / 0.5;
      hopY += Math.sin(Math.PI * Math.min(1, this.jumpT)) * 0.7 * this.s;
      if (this.jumpT >= 1) { this.jumpT = -1; this.hopped = true; }
    }
    var y = this.H(this.x, this.z) + hopY + this.lift;
    if (this.air) y += this.flyH + Math.sin(t * (this.move === 'fly' ? 1.7 : 1.3) + this.phase) * (this.move === 'fly' ? 0.6 : 0.35);
    var m = this.m;
    m.position.set(this.x, y, this.z);
    m.rotation.set(this.pitch, this.heading + this.spin + (this.move === 'slither' && speed ? Math.sin(t * 7 + this.phase) * 0.35 : 0), this.roll);
    m.scale.set(this.s, this.s * this.squash, this.s);
    m.userData.animate(t, { speed: speed, airborne: this.air });
    this.lift = 0; this.squash = 1; this.roll = 0; this.pitch = 0; this.pinned = false;
  };

  // Walk about: go somewhere, wait a bit, go somewhere else.
  function wander(c, dt, opts) {
    opts = opts || {};
    if (c.waitT > 0) { c.waitT -= dt; c.pace = 0; return false; }
    if (!c.going || c.atGoal(0.6)) {
      if (c.going) { c.going = false; c.pace = 0; c.waitT = c.r.range(opts.waitMin || (c.air ? 0.4 : 0.8), opts.waitMax || (c.air ? 1.5 : 3.5)); return true; }
      c.wanderGoal(opts.radius);
      c.going = true;
    }
    c.pace = opts.pace || 1;
    return false;
  }

  var tmp = new THREE.Vector3();

  // ---------- the acts ----------
  var ACTS = {};

  // Tag: one is "it" and chases; the others run away. A tag passes it on.
  ACTS.tag = function (list) {
    var it = 0, immune = [], restUntil = 0;
    return function (dt, t) {
      var chaser = list[it];
      list.forEach(function (c, i) {
        if (i === it) return;
        var d = c.dist(chaser.x, chaser.z);
        if (d < 4.5) {
          var ax = c.x - chaser.x, az = c.z - chaser.z, n = Math.max(0.01, Math.sqrt(ax * ax + az * az));
          var gx = c.x + ax / n * 3, gz = c.z + az / n * 3;
          if (Math.sqrt(gx * gx + gz * gz) > ROAM) { var sx = -az / n, sz = ax / n; gx = c.x + sx * 3; gz = c.z + sz * 3; }   // cornered: dodge sideways
          c.setGoal(gx, gz, ROAM); c.going = false; c.pace = 1.45;
        } else {
          wander(c, dt, { pace: 0.6, waitMax: 1.5 });
        }
      });
      if (t < restUntil) { chaser.pace = 0; return; }       // the new "it" counts to three
      var target = -1, best = Infinity;
      list.forEach(function (c, i) {
        if (i === it || (immune[i] || 0) > t) return;
        var d = c.dist(chaser.x, chaser.z);
        if (d < best) { best = d; target = i; }
      });
      if (target < 0) { wander(chaser, dt); return; }
      var tc = list[target];
      chaser.setGoal(tc.x, tc.z); chaser.pace = 1.7;
      if (best < (chaser.size + tc.size) * 0.9 + 0.3) {
        immune[it] = t + 2.5;
        it = target;
        restUntil = t + 1.2;
        tc.jump();
      }
    };
  };

  // Herd (or flock): they travel together behind a leader.
  ACTS.herd = function (list, r) {
    var lead = list[0];
    var slots = [[0, 0], [-1.3, -1.4], [1.3, -1.4], [0, -2.8], [-1.6, -3.2], [1.6, -3.2]];
    return function (dt, t) {
      wander(lead, dt, { pace: 0.75, waitMin: 2, waitMax: 5, radius: ROAM - 2 });
      var h = lead.heading, sp = Math.max(1, lead.size * 1.6);
      list.forEach(function (c, i) {
        if (i === 0) return;
        var s = slots[i % slots.length];
        var ox = s[0] * sp, oz = s[1] * sp;
        c.setGoal(lead.x + Math.cos(h) * ox + Math.sin(h) * oz, lead.z - Math.sin(h) * ox + Math.cos(h) * oz);
        var d = c.dist(c.goal.x, c.goal.z);
        c.pace = d > 0.4 ? Math.min(1.6, 0.4 + d * 0.6) : 0;
        if (!c.pace) c.face = h;
      });
    };
  };

  // A parent with a line of babies following behind.
  ACTS.babies = function (list) {
    var parent = list[0];
    return function (dt, t) {
      wander(parent, dt, { pace: 0.6, waitMin: 1.5, waitMax: 3.5 });
      for (var i = 1; i < list.length; i++) {
        var c = list[i], ahead = list[i - 1];
        var gap = (ahead.size + c.size) * 1.05 + 0.25;
        var d = c.dist(ahead.x, ahead.z);
        if (d > gap) {
          var k = (d - gap) / d;
          c.setGoal(c.x + (ahead.x - c.x) * k, c.z + (ahead.z - c.z) * k);
          c.pace = Math.min(1.8, 0.5 + (d - gap) * 1.5);
        } else {
          c.pace = 0;
          c.face = Math.atan2(ahead.x - c.x, ahead.z - c.z);
        }
      }
    };
  };

  // Greeters walk up to the camera now and then to say hello.
  ACTS.greeter = function (list, r) {
    list.forEach(function (c, i) { c.mode = 'wander'; c.nextGreet = r.range(3, 10); c.clock = 0; c.side = (i % 3 - 1) * 1.8; });
    return function (dt, t, env) {
      var cam = env.cam;
      list.forEach(function (c) {
        c.clock += dt;
        if (c.mode === 'wander') {
          wander(c, dt);
          if (c.clock > c.nextGreet) { c.mode = 'go'; c.clock = 0; }
        } else if (c.mode === 'go') {
          var ax = cam.x - c.x, az = cam.z - c.z, n = Math.max(0.01, Math.sqrt(ax * ax + az * az));
          // Stop a few steps short of the camera, a little to one side, so the view stays clear.
          var stand = 5.5 + c.size;
          c.setGoal(cam.x - ax / n * stand - az / n * c.side, cam.z - az / n * stand + ax / n * c.side);
          c.pace = 1.3;
          if (c.atGoal(0.6) || c.clock > 8) { c.mode = 'hello'; c.clock = 0; }
        } else if (c.mode === 'hello') {
          c.pace = 0;
          c.face = Math.atan2(cam.x - c.x, cam.z - c.z);
          c.lift = Math.abs(Math.sin(c.clock * 6)) * 0.35 * c.s;
          c.roll = Math.sin(c.clock * 9) * 0.15;
          if (c.clock > 2.4) { c.mode = 'wander'; c.going = false; c.clock = 0; c.nextGreet = r.range(12, 22); }
        }
      });
    };
  };

  // Shy ones scurry away from the camera, duck down, and peek out.
  ACTS.shy = function (list, r) {
    list.forEach(function (c) { c.hiding = false; c.peekAt = r.range(2, 4); c.clock = 0; });
    return function (dt, t, env) {
      var cam = env.cam;
      list.forEach(function (c) {
        var near = c.dist(cam.x, cam.z);
        if (!c.hiding && near < 11) { c.hiding = true; c.clock = 0; var ax = c.x - cam.x, az = c.z - cam.z, n = Math.max(0.01, near); c.setGoal(c.x + ax / n * 3.5, c.z + az / n * 3.5, ROAM); }
        if (c.hiding && near > 14) { c.hiding = false; c.going = false; }
        if (!c.hiding) { wander(c, dt, { pace: 0.8 }); return; }
        c.clock += dt;
        if (!c.atGoal(0.5) && c.clock < 2.5) { c.pace = 1.6; return; }
        c.pace = 0;
        var cycle = c.clock % (c.peekAt + 0.8);
        if (cycle > c.peekAt) { c.face = Math.atan2(cam.x - c.x, cam.z - c.z); c.squash = 0.85; }   // a quick peek
        else { c.face = Math.atan2(c.x - cam.x, c.z - cam.z); c.squash = 0.55; c.lift = -0.06 * c.s; }
      });
    };
  };

  // Grazers wander between snack bushes and nibble them.
  ACTS.grazer = function (list, r, ctx) {
    var bushes = [];
    var pal = ctx.stop.theme.palette;
    var LEAVES = [[0, 0.45, 0, 0.6], [0.4, 0.35, 0.2, 0.45], [-0.35, 0.33, 0.25, 0.42], [0.1, 0.32, -0.4, 0.4]];
    var BERRIES = [];
    for (var k = 0; k < 5; k++) { var ba = k / 5 * TAU; BERRIES.push([Math.sin(ba) * 0.5, 0.45 + (k % 2) * 0.25, Math.cos(ba) * 0.5, 0.09]); }
    // All the bushes share two instanced meshes (leaves, berries): two draw calls in all.
    var ballGeo = new THREE.SphereGeometry(1, 14, 10);
    var leaves = new THREE.InstancedMesh(ballGeo, S.creatures.toon(S.creatures.mix(ctx.stop.ground[0], pal[0], 0.35)), 3 * LEAVES.length);
    var berries = new THREE.InstancedMesh(ballGeo, S.creatures.toon(pal[1 % pal.length], true), 3 * BERRIES.length);
    ctx.world.add(leaves); ctx.world.add(berries);
    for (var bi = 0; bi < 3; bi++) {
      var a = r.range(0, TAU), d = r.range(3, ROAM - 1);
      var x = Math.sin(a) * d, z = Math.cos(a) * d;
      bushes.push({ x: x, y: ctx.H(x, z), z: z, size: 1, shown: -1, eaters: 0 });
    }
    var mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
    function placeBushes() {
      var changed = false;
      bushes.forEach(function (b, i) {
        if (Math.abs(b.size - b.shown) < 0.004) return;
        b.shown = b.size; changed = true;
        [[leaves, LEAVES], [berries, BERRIES]].forEach(function (pair) {
          pair[1].forEach(function (p, j) {
            pos.set(b.x + p[0] * b.size, b.y + p[1] * b.size, b.z + p[2] * b.size);
            scl.setScalar(p[3] * b.size);
            pair[0].setMatrixAt(i * pair[1].length + j, mtx.compose(pos, q, scl));
          });
        });
      });
      if (changed) { leaves.instanceMatrix.needsUpdate = true; berries.instanceMatrix.needsUpdate = true; leaves.computeBoundingSphere(); berries.computeBoundingSphere(); }
    }
    placeBushes();
    list.forEach(function (c) { c.bush = null; c.clock = 0; c.mode = 'walk'; });
    function pickBush(c) {
      var free = bushes.filter(function (b) { return b !== c.bush; }).sort(function (p, q) { return p.eaters - q.eaters; });
      var b = free[0];
      if (c.bush) c.bush.eaters--;
      c.bush = b; b.eaters++;
      var ang = Math.atan2(c.x - b.x, c.z - b.z) + r.range(-0.6, 0.6);
      c.setGoal(b.x + Math.sin(ang) * (0.9 + c.size), b.z + Math.cos(ang) * (0.9 + c.size));
    }
    return function (dt, t) {
      list.forEach(function (c) {
        if (!c.bush) pickBush(c);
        if (c.mode === 'walk') {
          c.pace = 0.8;
          if (c.atGoal(0.4)) { c.mode = 'nibble'; c.clock = 0; c.munch = r.range(4, 7); }
        } else {
          c.pace = 0;
          c.clock += dt;
          c.face = Math.atan2(c.bush.x - c.x, c.bush.z - c.z);
          c.pitch = 0.3 + Math.sin(c.clock * 8 + c.phase) * 0.16;
          c.bush.size = Math.max(0.7, c.bush.size - dt * 0.03);
          if (c.clock > c.munch) { c.mode = 'walk'; pickBush(c); }
        }
      });
      bushes.forEach(function (b) {
        if (!b.eaters || list.every(function (c) { return c.bush !== b || c.mode !== 'nibble'; })) b.size = Math.min(1, b.size + dt * 0.02);
      });
      placeBushes();
    };
  };

  // Dancers hold hands in a ring that turns, bounces to the beat, and changes direction with a twirl.
  ACTS.dance = function (list, r) {
    var a = r.range(0, TAU), d = r.range(1.5, ROAM - 4);
    var cx = Math.sin(a) * d, cz = Math.cos(a) * d;
    var maxSize = Math.max.apply(null, list.map(function (c) { return c.size; }));
    var ringR = Math.max(1.4, maxSize * 2.2 + list.length * 0.25);
    var angle = r.range(0, TAU), dir = 1, flipAt = 7, clock = 0;
    return function (dt, t) {
      clock += dt;
      if (clock > flipAt) { clock = 0; dir = -dir; flipAt = r.range(6, 9); list.forEach(function (c) { c.twirl = 0; }); }
      angle += dir * 0.55 * dt;
      list.forEach(function (c, i) {
        var ang = angle + i / list.length * TAU;
        var sx = cx + Math.sin(ang) * ringR, sz = cz + Math.cos(ang) * ringR;
        var far = c.dist(sx, sz);
        if (far > 1.2 && !c.inRing) { c.setGoal(sx, sz); c.pace = 1.4; return; }
        c.inRing = far < 2.5;
        c.x += (sx - c.x) * Math.min(1, dt * 5); c.z += (sz - c.z) * Math.min(1, dt * 5);
        c.heading = ang + dir * Math.PI / 2;
        c.pinned = true; c.pace = 0.8;
        c.lift = Math.abs(Math.sin(clock * 4.2)) * 0.3 * c.s;
        if (c.twirl !== undefined && c.twirl < 1) { c.twirl += dt / 0.8; c.spin = TAU * smooth01(c.twirl); }
      });
    };
  };

  // Nappers wander for a while, then curl up for a snooze (with z's).
  ACTS.nap = function (list, r) {
    list.forEach(function (c) { c.asleep = false; c.clock = 0; c.until = r.range(3, 9); c.zAt = 0; });
    return function (dt, t, env) {
      list.forEach(function (c) {
        c.clock += dt;
        if (c.clock > c.until) {
          c.asleep = !c.asleep; c.clock = 0; c.until = c.asleep ? r.range(10, 18) : r.range(6, 11);
          if (!c.asleep) { c.jump(); c.going = false; }
        }
        if (!c.asleep) { wander(c, dt, { pace: 0.7 }); return; }
        c.pace = 0;
        c.squash = 0.8 + Math.sin(t * 1.5 + c.phase) * 0.04;
        c.roll = 0.28;
        c.zAt -= dt;
        if (c.zAt <= 0) {
          c.zAt = 1.6;
          c.headPos(tmp);
          env.fx.emit('zzz', tmp.x, tmp.y, tmp.z, 0.25, 0.5, 0.05, 2.6, '#ffffff');
        }
      });
    };
  };

  // Coralis: bubble-blowers.
  ACTS.bubbles = function (list, r) {
    list.forEach(function (c) { c.blowAt = r.range(0, 1); });
    return function (dt, t, env) {
      list.forEach(function (c) {
        wander(c, dt, { pace: 0.8 });
        c.blowAt -= dt;
        if (c.blowAt <= 0) {
          c.blowAt = c.pace ? r.range(0.8, 1.6) : r.range(0.2, 0.45);
          c.headPos(tmp);
          env.fx.emit('bubbles', tmp.x, tmp.y, tmp.z, r.range(-0.3, 0.3), r.range(0.4, 0.8), r.range(-0.3, 0.3), r.range(2.5, 4), r.pick(['#ffffff', '#c9f6ff', '#ffd6f5']));
        }
      });
    };
  };

  // Mistvale: little firefly friends swirl around them.
  ACTS.fireflies = function (list, r) {
    return function (dt, t, env) {
      list.forEach(function (c) {
        wander(c, dt, { pace: 0.6, waitMax: 4.5 });
        if (r.next() < dt * 5) {
          var a = r.range(0, TAU), rad = c.size + r.range(0.4, 1.2);
          env.fx.emit('fireflies', c.x + Math.sin(a) * rad, c.m.position.y + c.top * r.range(0.3, 1.2), c.z + Math.cos(a) * rad,
            r.range(-0.4, 0.4), r.range(-0.1, 0.3), r.range(-0.4, 0.4), r.range(1.2, 2.2), r.pick(['#eaff7a', '#9dffb0', '#fff3a6']));
        }
      });
    };
  };

  // Emberglow: every hop ends in a shower of sparks.
  ACTS.sparks = function (list, r) {
    list.forEach(function (c) { c.hopAt = r.range(1, 3); });
    return function (dt, t, env) {
      list.forEach(function (c) {
        wander(c, dt, { pace: 0.8 });
        if (c.move !== 'hop') { c.hopAt -= dt; if (c.hopAt <= 0) { c.jump(); c.hopAt = r.range(1.6, 3); } }
        if (c.hopped) {
          for (var k = 0; k < 10; k++) {
            var a = r.range(0, TAU), s = r.range(0.6, 1.6);
            env.fx.emit('sparks', c.x, c.m.position.y + 0.15, c.z, Math.sin(a) * s, r.range(1.2, 2.6), Math.cos(a) * s, r.range(0.6, 1.1), r.pick(['#ffd23f', '#ff8a3d', '#fff1a8']));
          }
        }
      });
    };
  };

  ACTS.wander = function (list) { return function (dt) { list.forEach(function (c) { wander(c, dt); }); }; };

  // Builds every species' creatures into ctx.world. ctx: { world, stop, stopIndex, H }.
  // Returns { update(dt, t, env) } with env: { cam (camera position), fx }.
  S.spawnCritters = function (speciesSeeds, ctx) {
    var behaviors = S.behaviorsFor(speciesSeeds, ctx.stopIndex);
    var acts = [], all = [];
    speciesSeeds.forEach(function (sd, si) {
      var b = behaviors[si] || 'wander';
      var g = S.creatures.genome(sd, ctx.stop.theme);
      var cr = QQ.rng.create(sd ^ 0x5bd1e995);
      var count = S.BEHAVIORS[b] ? S.groupSize(b, speciesSeeds.length) : 2;
      var list = [];
      for (var k = 0; k < count; k++) {
        var model = S.creatures.build(g, { glow: ctx.stop.night });
        var scale;
        if (b === 'babies') scale = k === 0 ? 1.1 : cr.range(0.5, 0.58);
        else scale = k === count - 1 && cr.chance(0.6) ? 0.6 : cr.range(0.9, 1.15);   // sometimes a baby
        ctx.world.add(model);
        list.push(new Critter(model, g, cr, ctx.H, scale));
      }
      if (b === 'herd' || b === 'babies') {          // start bunched up so the group is plain to see
        list.forEach(function (c, i) { if (i) { c.x = list[0].x + cr.range(-1.5, 1.5); c.z = list[0].z + cr.range(-1.5, 1.5); } });
      }
      acts.push((ACTS[b] || ACTS.wander)(list, cr, ctx));
      all = all.concat(list);
    });
    return {
      behaviors: behaviors,
      count: all.length,
      update: function (dt, t, env) {
        acts.forEach(function (act) { act(dt, t, env); });
        all.forEach(function (c) { c.step(dt, t); });
      }
    };
  };
})(globalThis.QQ = globalThis.QQ || {});
