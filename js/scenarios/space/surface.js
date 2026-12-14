// Landing on a planet: terrain, sky, plants and wandering creatures.
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  var HILLS = { verdalia: 9, coralis: 5, bloomhaven: 6, glimmerdeep: 8, frostfern: 13, emberglow: 5, mistvale: 10, lumora: 7 };
  var SWOOP = 5;      // seconds for the camera to swoop down (when not landing)
  var PAD = S.PAD;   // the ship parks this far from the centre, inside the clear ring (journey.js)
  var SHIP_SCALE = 2.2;
  var FOLLOW = { side: 12, back: 4, up: 3 };   // camera offset while following the ship down

  function makeNoise(seed) {
    function h(x, y) {
      var n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed) | 0;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    }
    function sm(t) { return t * t * (3 - 2 * t); }
    function noise(x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi);
      var a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    return function (x, y) {
      var v = 0, amp = 0.5, f = 1;
      for (var i = 0; i < 4; i++) { v += amp * noise(x * f, y * f); f *= 2; amp *= 0.5; }
      return v / 0.9375;
    };
  }
  S.makeNoise = makeNoise;

  function smoothstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  function heightFn(stop, seed) {
    var n = makeNoise(seed), amp = HILLS[stop.id] || 7;
    var water = stop.id === 'coralis';
    return function (x, z) {
      var d = Math.sqrt(x * x + z * z);
      var y = (n(x * 0.03, z * 0.03) - 0.5) * amp * (0.15 + 0.85 * smoothstep(10, 40, d));
      y += smoothstep(55, 110, d) * amp * 1.6;          // hills around the horizon
      if (water) y -= smoothstep(22, 38, d) * 3.2 * (1 - smoothstep(70, 110, d));
      return y;
    };
  }

  function skyDome(stop) {
    return new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(stop.sky[0]) }, bottom: { value: new THREE.Color(stop.sky[1]) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = normalize(vP).y; gl_FragColor = vec4(mix(bottom, top, smoothstep(-0.05, 0.6, h)), 1.0); }'
    }));
  }

  function nightStars(r) {
    var n = 700, pos = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      var a = r.range(0, Math.PI * 2), e = r.range(0.05, 1.5);
      pos[i * 3] = Math.cos(e) * Math.sin(a) * 400;
      pos[i * 3 + 1] = Math.sin(e) * 400;
      pos[i * 3 + 2] = Math.cos(e) * Math.cos(a) * 400;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false }));
  }

  function terrain(stop, H, seed) {
    var size = 240, seg = 120;
    var g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    var pos = g.attributes.position, cols = new Float32Array(pos.count * 3);
    var c0 = new THREE.Color(stop.ground[0]), c1 = new THREE.Color(stop.ground[1]), c = new THREE.Color();
    var n = makeNoise(seed + 99);
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), z = pos.getZ(i);
      var y = H(x, z);
      pos.setY(i, y);
      c.copy(c0).lerp(c1, Math.max(0, Math.min(1, n(x * 0.08, z * 0.08) * 1.3 - 0.15)));
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  }

  function disposeTree(obj) {
    obj.traverse(function (o) {
      if (o.isInstancedMesh) o.dispose();   // frees its per-instance buffers
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
      if (o.material && !o.material.userData.shared) {
        if (o.material.map && !o.material.map.userData.shared) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }

  function smooth01(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  S.createSurface = function (renderer) {
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 1200);
    var world = null, critters = null, flora = null, fx = null, enteredAt = null, orbitStart = 0;
    var H = function () { return 0; };
    var stop = null;

    // Our ship lives in the scene for good (so its engine light never changes the light count).
    var ship = S.buildShip();
    ship.scale.setScalar(SHIP_SCALE);
    ship.rotation.order = 'YXZ';
    ship.visible = false;
    scene.add(ship);
    var standY = ship.userData.standHeight * SHIP_SCALE;
    var pad = new THREE.Vector3(), outward = new THREE.Vector3(), side = new THREE.Vector3(), shipAngle = 0;

    // The scripted part: a landing ('intro') or a take-off, or nothing.
    var seq = null;        // { kind, tl, t, reduced, on, fired:{} }
    var orbitT = 0;        // seconds the camera has been circling
    var dummy = new THREE.Object3D(), qDive = new THREE.Quaternion(), qUp = new THREE.Quaternion(), qRoll = new THREE.Quaternion();
    var v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), look = new THREE.Vector3(), lookFrom = new THREE.Vector3(), from = null;
    var swoop = true;      // false after a landing: the camera is already down among the creatures
    var Z = new THREE.Vector3(0, 0, 1);

    function clear() {
      if (world) { scene.remove(world); disposeTree(world); }
      world = null; critters = null; flora = null; fx = null; seq = null;
      ship.visible = false;
    }

    function dustKind() { return stop.id === 'frostfern' ? 'snow' : 'dust'; }
    function dustColor() { return stop.id === 'frostfern' ? '#ffffff' : S.creatures.mix(stop.ground[0], '#ffffff', 0.35); }
    function fire(name) { if (seq && !seq.fired[name]) { seq.fired[name] = true; if (seq.on) seq.on(name); } }

    // opts: { landing: true, reduced, on(event) } plays the landing; events: 'touchdown', 'landed'.
    function enter(stopIndex, speciesSeeds, opts) {
      clear();
      opts = opts || {};
      stop = S.STOPS[stopIndex];
      var seed = QQ.rng.hash('surface:' + stop.id);
      var r = QQ.rng.create(seed);
      H = heightFn(stop, seed);
      world = new THREE.Group();
      scene.add(world);

      scene.fog = new THREE.Fog(stop.fog, 35, 170);
      world.add(skyDome(stop));
      if (stop.night) world.add(nightStars(r));
      world.add(new THREE.HemisphereLight(stop.sky[0], stop.ground[0], stop.night ? 0.7 : 1.5));
      var sun = new THREE.DirectionalLight(stop.night ? 0x8fa0ff : 0xfff2dd, stop.night ? 0.6 : 2.0);
      sun.position.set(40, 70, 30);
      world.add(sun);
      world.add(terrain(stop, H, seed));
      if (stop.id === 'coralis') {
        var water = new THREE.Mesh(new THREE.CircleGeometry(200, 64), new THREE.MeshLambertMaterial({ color: '#5fd3e8', transparent: true, opacity: 0.75 }));
        water.rotation.x = -Math.PI / 2;
        water.position.y = -0.9;
        world.add(water);
      }
      flora = S.buildFlora(stop, r, H);
      world.add(flora);

      critters = S.spawnCritters(speciesSeeds, { world: world, stop: stop, stopIndex: stopIndex, H: H });
      fx = S.createFx(world);
      enteredAt = null;
      orbitT = 0;
      swoop = !opts.landing;
      // The landing pad, and where the camera starts circling: just beside the ship, so the
      // landing's last shot flows straight into the circling view.
      shipAngle = r.range(0, Math.PI * 2);
      outward.set(Math.sin(shipAngle), 0, Math.cos(shipAngle));
      side.set(Math.cos(shipAngle), 0, -Math.sin(shipAngle));
      pad.set(outward.x * PAD, 0, outward.z * PAD);
      pad.y = H(pad.x, pad.z);
      orbitStart = shipAngle + Math.atan2(FOLLOW.side, PAD - FOLLOW.back);
      qUp.setFromEuler(new THREE.Euler(Math.PI / 2, Math.atan2(-outward.x, -outward.z), 0, 'YXZ'));  // nose up, cockpit to the centre
      ship.visible = true;
      if (opts.landing) {
        seq = { kind: 'intro', tl: S.timeline('landing', !!opts.reduced), t: 0, reduced: !!opts.reduced, on: opts.on, fired: {} };
        dummy.up.copy(outward);
        scene.fog.near = 1; scene.fog.far = 25;
      } else {
        park();
      }
    }

    function park() {
      ship.position.set(pad.x, pad.y + standY, pad.z);
      ship.quaternion.copy(qUp);
      ship.userData.setLegs(1);
      ship.userData.setThrust(0);
    }

    // Where the ship is on its way down, for u from 0 (out of the clouds) to 1 (feet on the ground).
    // Reduced motion: a shorter, straight-down descent.
    function descentPos(u, out) {
      var k = 1 - Math.max(0, Math.min(1, u)), red = seq && seq.reduced;
      var drop = red ? 40 : 95, swing = red ? 0 : 28;
      return out.set(pad.x + outward.x * swing * Math.pow(k, 1.5), pad.y + standY + drop * k * k, pad.z + outward.z * swing * Math.pow(k, 1.5));
    }
    // Camera while following: beside the ship and a little toward the centre, higher at first.
    function followCam(shipPos, u, out) {
      return out.copy(shipPos).addScaledVector(side, FOLLOW.side).addScaledVector(outward, -FOLLOW.back).add(v2.set(0, FOLLOW.up + 10 * (1 - u), 0));
    }
    // The circling view; it steps in toward the middle when passing the parked ship.
    function orbitCam(ang, heightUp, radiusScale, out) {
      var radius = S.orbitRadius(ang - shipAngle) * radiusScale;
      var x = Math.sin(ang) * radius, z = Math.cos(ang) * radius;
      return out.set(x, H(x, z) + heightUp, z);
    }

    function updateIntro(dt, t) {
      var ph = S.phaseAt(seq.tl, seq.t), red = seq.reduced;
      var touch = seq.tl.phases[2], contactAt = touch.start + (touch.end - touch.start) * 0.72;
      var u = Math.min(1, seq.t / contactAt);
      // Speed falls steadily to zero at touchdown: a soft, braking landing.
      descentPos(u, ship.position);
      // Nose-down dive, then a flip (with a barrel roll) to land tail-first. Reduced motion: upright all the way.
      var descent = seq.tl.phases[1];
      var flip = red ? 1 : smooth01((seq.t - descent.start) / (descent.end - descent.start) * 2.2 - 0.55);
      descentPos(Math.min(1, u + 0.02), v1).sub(ship.position);
      dummy.position.copy(ship.position);
      dummy.lookAt(v2.copy(ship.position).sub(v1));      // +z away from travel, so the nose (-z) leads
      qDive.copy(dummy.quaternion);
      ship.quaternion.slerpQuaternions(qDive, qUp, flip);
      if (!red) ship.quaternion.multiply(qRoll.setFromAxisAngle(Z, Math.PI * 2 * smooth01(flip * 1.15)));
      ship.userData.setLegs((seq.t - (descent.end - 1.2 * (red ? 0.5 : 1))) / (red ? 0.6 : 1.2));
      var thrust = 0.35 + 0.85 * flip;
      if (seq.t > contactAt) thrust *= Math.max(0, 1 - (seq.t - contactAt) / 0.35);
      ship.userData.setThrust(thrust);
      // Engine wash kicks up dust near the ground, and a big puff at touchdown.
      var above = ship.position.y - standY - pad.y;
      if (above < 9 && seq.t < contactAt && Math.random() < 0.6) fx.burst(dustKind(), pad.x, pad.y, pad.z, dustColor(), 2, 0.6 + (9 - above) / 9);
      if (seq.t >= contactAt && !seq.fired.touchdown) { fx.burst(dustKind(), pad.x, pad.y, pad.z, dustColor(), red ? 30 : 70, 1.2); fire('touchdown'); }
      // Fog lifts as we drop out of the clouds.
      var clearing = seq.tl.phases[0];
      var fogK = smooth01(seq.t / (clearing.end + 0.6));
      scene.fog.near = 1 + 34 * fogK; scene.fog.far = 25 + 145 * fogK;
      // Camera: follow the ship down, then turn to the creatures as the circling view begins.
      followCam(ship.position, u, v1);
      look.copy(ship.position).y -= 3 * (1 - u);
      if (ph.name === 'hello' || ph.done) {
        var k = smooth01(ph.done ? 1 : ph.p);
        orbitCam(orbitStart, 4.2, 1, v2);
        camera.position.lerpVectors(v1, v2, k);
        look.lerp(v2.set(0, 1.4, 0), k);
      } else {
        camera.position.copy(v1);
      }
      camera.lookAt(look);
      if (ph.done) { var on = seq.on; park(); seq = null; if (on) on('landed'); }
    }
    var doneCb = null;   // take-off's 'gone' callback

    function updateTakeoff(dt, t) {
      var ph = S.phaseAt(seq.tl, seq.t), red = seq.reduced;
      var lift = seq.tl.phases[0], riseAt = lift.end * 0.3, rise = Math.max(0, seq.t - riseAt);
      ship.userData.setThrust(Math.min(1.2, seq.t / (lift.end * 0.3) * 1.2));
      ship.userData.setLegs(1 - (seq.t - lift.end * 0.45) / (lift.end * 0.35));
      ship.position.set(pad.x, pad.y + standY + (red ? 18 : 12.6) * rise * rise, pad.z);
      ship.quaternion.copy(qUp);
      if (!red) ship.quaternion.multiply(qRoll.setFromAxisAngle(Z, rise * rise * 0.6));
      var above = ship.position.y - standY - pad.y;
      if (seq.t > lift.end * 0.12 && above < 10 && Math.random() < 0.7) fx.burst(dustKind(), pad.x, pad.y, pad.z, dustColor(), 3, 0.8);
      // Camera swings round (the short way) to just beside the pad, then looks up to follow.
      var k = smooth01(seq.t / (lift.end * 0.45));
      var a0 = from;   // the camera's starting angle, radius and height
      var swing = S.takeoffCam(a0, orbitStart, k, shipAngle);   // dips in past the ship, never through it
      var cx = Math.sin(swing.ang) * swing.r, cz = Math.cos(swing.ang) * swing.r;
      camera.position.set(cx, H(cx, cz) + a0.h + (3 - a0.h) * k + rise * 1.5, cz);
      look.copy(lookFrom).lerp(v1.set(pad.x, pad.y + standY * 1.5, pad.z), k);
      look.lerp(ship.position, smooth01(rise / 1.5));
      camera.lookAt(look);
      var climb = seq.tl.phases[1];
      var fogK = smooth01((seq.t - climb.start) / (climb.end - climb.start));
      scene.fog.near = 35 - 34 * fogK; scene.fog.far = 170 - 150 * fogK;
      if (ph.done) { seq = null; if (doneCb) { var cb = doneCb; doneCb = null; cb('gone'); } }
    }

    // Lift off and climb into the clouds; done('gone') once hidden in them.
    function takeOff(reduced, done) {
      if (!world) { done('gone'); return; }
      // Remember where the camera is (as an angle round the middle) so it can swing smoothly.
      from = { ang: Math.atan2(camera.position.x, camera.position.z), r: Math.hypot(camera.position.x, camera.position.z),
        h: camera.position.y - H(camera.position.x, camera.position.z) };
      lookFrom.set(0, 1.4, 0);
      park();
      seq = { kind: 'takeoff', tl: S.timeline('takeoff', !!reduced), t: 0, reduced: !!reduced, on: null, fired: {} };
      doneCb = done;
    }

    var env = { cam: camera.position, fx: null };
    function update(dt, t) {
      if (!world) return;
      env.fx = fx;
      if (critters) critters.update(dt, t, env);
      if (flora) flora.userData.update(t);
      if (fx) fx.update(dt, t);
      ship.userData.update(t, {});
      if (seq) {
        seq.t += dt;
        if (seq.kind === 'intro') updateIntro(dt, t); else updateTakeoff(dt, t);
        return;
      }
      if (enteredAt === null) enteredAt = t;
      var e = swoop ? smooth01(Math.min(1, (t - enteredAt) / SWOOP)) : 1;
      e = e * e * (3 - 2 * e);
      orbitT += dt;
      var ang = orbitStart + orbitT * 0.045;
      orbitCam(ang, 70 + (4.2 - 70) * e, 1 + (95 / 15 - 1) * (1 - e), camera.position);
      camera.lookAt(0, 1.4 * e, 0);
    }

    // What the scripted part is doing now, for the cloud cover: { kind, name, p } or null.
    function phase() {
      if (!seq) return null;
      var ph = S.phaseAt(seq.tl, seq.t);
      return { kind: seq.kind, name: ph.name, p: ph.p };
    }

    function resize(w, h) {
      camera.aspect = w / h;
      camera.fov = w / h < 1.2 ? 65 : 50;
      camera.updateProjectionMatrix();
    }

    return { scene: scene, camera: camera, enter: enter, update: update, resize: resize, clear: clear,
      takeOff: takeOff, phase: phase };
  };
})(globalThis.QQ = globalThis.QQ || {});
