// Sights on the way: slow, silent wonders that drift past the ship during a leg.
// Each builder returns { object, duration, update(p, t, dt) } with p going 0 → 1.
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  function smooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function env(p, fadeIn, fadeOut) { return smooth(0, fadeIn || 0.12, p) * (1 - smooth(1 - (fadeOut || 0.15), 1, p)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  var texCache = {};
  function canvasTex(key, w, h, draw) {
    if (!texCache[key]) {
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      var t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.userData.shared = true;           // kept for the whole session
      texCache[key] = t;
    }
    return texCache[key];
  }
  // A long soft streak, bright at the left end.
  function tailTex() {
    return canvasTex('tail', 256, 64, function (g, w, h) {
      var grd = g.createLinearGradient(0, 0, w, 0);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.3, 'rgba(255,255,255,0.55)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(0, h / 2);
      g.quadraticCurveTo(w * 0.35, 0, w, h * 0.3);
      g.lineTo(w, h * 0.7);
      g.quadraticCurveTo(w * 0.35, h, 0, h / 2);
      g.fill();
    });
  }
  function ringTex() {
    return canvasTex('ring', 128, 128, function (g) {
      var grd = g.createRadialGradient(64, 64, 40, 64, 64, 64);
      grd.addColorStop(0, 'rgba(255,255,255,0)');
      grd.addColorStop(0.6, 'rgba(255,255,255,0.35)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 128, 128);
    });
  }

  function glow(tex, color, size, opacity) {
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: color, transparent: true, opacity: opacity === undefined ? 1 : opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.set(size, size, 1);
    return s;
  }
  // Points with a per-point colour and alpha (itemSize 4), one draw call for many glows.
  function glowPoints(n, size, tex) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    var pts = new THREE.Points(g, new THREE.PointsMaterial({ size: size, map: tex, vertexColors: true, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    pts.frustumCulled = false;
    return pts;
  }
  function setRGBA(attr, i, c, a) { attr.setXYZW(i, c.r, c.g, c.b, a); }

  var B = {};

  // ☄️ A comet glides across the far sky with a long double tail and a sparkly wake.
  B.comet = function (ctx) {
    var group = new THREE.Group(), dir = new THREE.Vector3(-240, -25, 0).normalize();
    var head = glow(ctx.glowTex, '#e6fbff', 20);
    var core = glow(ctx.glowTex, '#ffffff', 8);
    var tail = glow(tailTex(), '#bfefff', 1, 0.9), ion = glow(tailTex(), '#8fb8ff', 1, 0.5);
    tail.scale.set(110, 16, 1); ion.scale.set(150, 9, 1);
    tail.material.rotation = ion.material.rotation = Math.atan2(-dir.y, -dir.x);
    var wake = glowPoints(40, 2.4, ctx.glowTex), seeds = [];
    for (var i = 0; i < 40; i++) seeds.push([ctx.rng.range(4, 70), ctx.rng.range(-4, 4), ctx.rng.range(0, 6.28)]);
    [ion, tail, head, core, wake].forEach(function (o) { group.add(o); });
    var white = new THREE.Color('#dff6ff');
    return { object: group, duration: 17, update: function (p, t) {
      var e = env(p, 0.1, 0.12);
      var pos = new THREE.Vector3(lerp(60, -150, p), lerp(40, 16, p), -210);
      head.position.copy(pos); core.position.copy(pos);
      tail.position.copy(pos).addScaledVector(dir, -55); ion.position.copy(pos).addScaledVector(dir, -75).add(new THREE.Vector3(0, 3, 0));
      [head, core, tail].forEach(function (s) { s.material.opacity = e; });
      ion.material.opacity = 0.5 * e;
      var pa = wake.geometry.attributes.position, ca = wake.geometry.attributes.color;
      seeds.forEach(function (sd, k) {
        var back = sd[0] + ((t * 6 + sd[2] * 10) % 20);
        pa.setXYZ(k, pos.x - dir.x * back, pos.y - dir.y * back + sd[1] + Math.sin(t + sd[2]), pos.z);
        setRGBA(ca, k, white, e * (1 - back / 95) * (0.5 + 0.5 * Math.sin(t * 3 + sd[2])));
      });
      pa.needsUpdate = ca.needsUpdate = true;
    } };
  };

  // 🐋 A family of gentle space whales swims past, tails sweeping slowly.
  function whale(color, belly, glowTex) {
    var w = new THREE.Group(), m = S.creatures.toon(color), mb = S.creatures.toon(belly);
    var ball = S.creatures.ball;
    w.add(ball(m, 1, 0.8, 2.6));
    var b = ball(mb, 0.85, 0.55, 2.3); b.position.set(0, -0.3, -0.1); w.add(b);
    var eyeW = new THREE.MeshBasicMaterial({ color: 0xffffff }), eyeB = new THREE.MeshBasicMaterial({ color: 0x1d1530 });
    [-1, 1].forEach(function (s) {
      var e = ball(eyeW, 0.2); e.position.set(s * 0.72, 0.12, -1.55); w.add(e);
      var pu = ball(eyeB, 0.11); pu.position.set(s * 0.82, 0.14, -1.62); w.add(pu);
      var fin = ball(m, 0.95, 0.12, 0.45); fin.position.set(s * 1.0, -0.35, -0.4); fin.rotation.z = s * -0.5; w.add(fin);
    });
    var tail = new THREE.Group(); tail.position.z = 2.3; w.add(tail);
    var stem = ball(m, 0.45, 0.35, 0.9); stem.position.z = 0.4; tail.add(stem);
    [-1, 1].forEach(function (s) { var f = ball(m, 1.3, 0.13, 0.55); f.position.set(s * 0.85, 0, 1.1); f.rotation.y = s * 0.45; tail.add(f); });
    for (var i = 0; i < 6; i++) { var sp = glow(glowTex, '#bff8ff', 0.55, 0.9); sp.position.set((i % 2 ? 0.3 : -0.3), 0.72, -1.2 + i * 0.5); w.add(sp); }
    w.userData.tail = tail;
    return w;
  }
  B.whales = function (ctx) {
    var group = new THREE.Group(), pod = [];
    [[6, '#7f8cff', '#d6e0ff', 0, 0, 0], [5, '#9b7fff', '#e6dcff', -16, 9, -14], [3, '#8fd3ff', '#e2f6ff', 10, -6, 8]].forEach(function (d, i) {
      var w = whale(d[1], d[2], ctx.glowTex);
      w.scale.setScalar(d[0]);
      w.rotation.y = -Math.PI / 2;        // swim toward +x
      group.add(w);
      pod.push({ m: w, off: new THREE.Vector3(d[3], d[4], d[5]), ph: i * 1.7 });
    });
    return { object: group, duration: 22, update: function (p, t) {
      var x = lerp(-190, 70, p);
      pod.forEach(function (w) {
        w.m.position.set(x + w.off.x, 6 + w.off.y + Math.sin(t * 0.6 + w.ph) * 2.5, -115 + w.off.z);
        w.m.rotation.z = Math.sin(t * 0.6 + w.ph) * 0.08;
        w.m.userData.tail.rotation.x = Math.sin(t * 1.4 + w.ph) * 0.35;
      });
    } };
  };

  // 💫 Glowing jellyfish pulse upward on both sides of the ship.
  B.jellies = function (ctx) {
    var group = new THREE.Group(), jellies = [], r = ctx.rng;
    var colors = ['#ff9ad5', '#9be7ff', '#c3a6ff', '#a6ffcb', '#ffd59a'];
    var domeGeo = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    for (var i = 0; i < 9; i++) {
      var col = r.pick(colors);
      var j = new THREE.Group();
      var dome = new THREE.Mesh(domeGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
      j.add(dome);
      var inner = glow(ctx.glowTex, col, 3.2, 0.8); inner.position.y = 0.3; j.add(inner);
      var segs = 5 * 7, lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segs * 6), 3));
      var lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.8,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      lines.frustumCulled = false;
      j.add(lines);
      var side = i % 2 ? 1 : -1;
      j.userData = { dome: dome, inner: inner, lines: lines, ph: r.range(0, 6.28), size: r.range(2.2, 4),
        start: new THREE.Vector3(side > 0 ? r.range(-10, 25) : r.range(-80, -30), r.range(-28, 10), r.range(-170, -60)) };
      j.scale.setScalar(j.userData.size);
      group.add(j);
      jellies.push(j);
    }
    return { object: group, duration: 18, update: function (p, t) {
      var e = env(p, 0.15, 0.2);
      jellies.forEach(function (j) {
        var u = j.userData, pulse = Math.sin(t * 2 + u.ph);
        j.position.set(u.start.x, u.start.y + p * 26 + Math.max(0, pulse) * 0.8, u.start.z + p * 60);
        u.dome.scale.set(1 - 0.1 * pulse, 0.8 + 0.18 * pulse, 1 - 0.1 * pulse);
        u.dome.material.opacity = 0.5 * e; u.inner.material.opacity = 0.8 * e; u.lines.material.opacity = 0.8 * e;
        var pa = u.lines.geometry.attributes.position, k = 0;
        for (var tn = 0; tn < 5; tn++) {
          var a = tn / 5 * Math.PI * 2, rx = Math.cos(a) * 0.55, rz = Math.sin(a) * 0.55;
          for (var s = 0; s < 7; s++) {
            var y0 = -s * 0.42, y1 = -(s + 1) * 0.42;
            var w0 = Math.sin(t * 2.5 + u.ph + s * 0.7 + tn) * 0.12 * s, w1 = Math.sin(t * 2.5 + u.ph + (s + 1) * 0.7 + tn) * 0.12 * (s + 1);
            pa.setXYZ(k++, rx + w0, y0, rz); pa.setXYZ(k++, rx + w1, y1, rz);
          }
        }
        pa.needsUpdate = true;
      });
    } };
  };

  // 🌠 A shower of shooting stars streaks across the sky: soft ribbons, bright at the head.
  B.meteors = function (ctx) {
    var n = 16, r = ctx.rng, list = [];
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4 * 4), 4));
    var idx = [];
    for (var q = 0; q < n; q++) { var b = q * 4; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    g.setIndex(idx);
    var ribbons = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    ribbons.frustumCulled = false;
    var heads = glowPoints(n, 9, ctx.glowTex);
    var group = new THREE.Group(); group.add(ribbons); group.add(heads);
    var tints = ['#ffffff', '#ffe7b0', '#bfe3ff', '#ffc6ec'].map(function (c) { return new THREE.Color(c); });
    for (var i = 0; i < n; i++) {
      list.push({ t0: r.range(0, 0.78) * 12, life: r.range(1.3, 2.1), c: r.pick(tints),
        p0: new THREE.Vector3(r.range(-130, 60), r.range(18, 60), r.range(-230, -150)),
        v: new THREE.Vector3(r.range(-80, -55), r.range(-42, -28), 0) });
    }
    var dur = 13, now = new THREE.Vector3(), side = new THREE.Vector3();
    return { object: group, duration: dur, update: function (p) {
      var time = p * dur, pa = g.attributes.position, ca = g.attributes.color, ha = heads.geometry.attributes.position, hc = heads.geometry.attributes.color;
      list.forEach(function (m, i) {
        var a = (time - m.t0) / m.life;
        var alpha = a > 0 && a < 1 ? Math.sin(Math.PI * a) : 0;
        now.copy(m.p0).addScaledVector(m.v, Math.max(0, Math.min(1, a)) * m.life);
        side.set(-m.v.y, m.v.x, 0).normalize().multiplyScalar(0.7);
        var tx = now.x - m.v.x * 0.4, ty = now.y - m.v.y * 0.4, b = i * 4;
        pa.setXYZ(b, now.x + side.x, now.y + side.y, now.z);
        pa.setXYZ(b + 1, now.x - side.x, now.y - side.y, now.z);
        pa.setXYZ(b + 2, tx, ty, now.z);
        pa.setXYZ(b + 3, tx, ty, now.z);
        ca.setXYZW(b, m.c.r, m.c.g, m.c.b, alpha); ca.setXYZW(b + 1, m.c.r, m.c.g, m.c.b, alpha);
        ca.setXYZW(b + 2, m.c.r, m.c.g, m.c.b, 0); ca.setXYZW(b + 3, m.c.r, m.c.g, m.c.b, 0);
        ha.setXYZ(i, now.x, now.y, now.z);
        setRGBA(hc, i, m.c, alpha);
      });
      pa.needsUpdate = ca.needsUpdate = ha.needsUpdate = hc.needsUpdate = true;
    } };
  };

  // 🪐 A giant ringed planet glides past on the right.
  B.giant = function (ctx) {
    var r = ctx.rng;
    var pal = r.pick([['#c084fc', '#fde68a'], ['#fb923c', '#fef3c7'], ['#38bdf8', '#f0abfc'], ['#f472b6', '#a5f3fc']]);
    var g = S.buildTravelPlanet({ id: 'giant' + r.int(0, 9999), planet: { base: pal[0], band: pal[1], ring: true }, ground: ['#ffffff', '#ffffff'] }, ctx.glowTex);
    g.scale.setScalar(1.5);
    var holder = new THREE.Group(); holder.add(g);
    return { object: holder, duration: 24, update: function (p, t, dt) {
      var q = p * p * (3 - 2 * p);
      g.position.set(lerp(150, 105, q), lerp(-5, -22, q), lerp(-760, -40, q));
      g.userData.spin.rotation.y += dt * 0.08;
      g.userData.clouds.rotation.y += dt * 0.1;
      g.userData.moons.forEach(function (m) { m.angle += dt * m.speed * 2; m.mesh.position.set(Math.cos(m.angle) * m.dist, Math.sin(m.angle) * m.dist * m.tilt, Math.sin(m.angle) * m.dist); });
    } };
  };

  // 🌈 The ship flies through a soft rainbow cloud.
  B.rainbow = function (ctx) {
    var n = 280, r = ctx.rng, pts = glowPoints(n, 30, ctx.glowTex), seeds = [];
    var hue = new THREE.Color();
    for (var i = 0; i < n; i++) {
      var a = r.range(0, Math.PI * 2), rad = r.range(9, 45);
      seeds.push({ x: Math.cos(a) * rad - 4, y: Math.sin(a) * rad * 0.7 + 2, z: r.range(-560, -120), c: hue.setHSL((a / (Math.PI * 2) + r.range(-0.04, 0.04) + 1) % 1, 0.85, 0.65).clone(), ph: r.range(0, 6.28) });
    }
    return { object: pts, duration: 14, update: function (p, t) {
      var pa = pts.geometry.attributes.position, ca = pts.geometry.attributes.color, e = env(p, 0.08, 0.12);
      seeds.forEach(function (s, k) {
        var z = s.z + p * 600;
        pa.setXYZ(k, s.x + Math.sin(t * 0.5 + s.ph) * 1.5, s.y + Math.cos(t * 0.4 + s.ph) * 1.5, z);
        setRGBA(ca, k, s.c, e * 0.32 * (1 - smooth(-30, 6, z)));
      });
      pa.needsUpdate = ca.needsUpdate = true;
    } };
  };

  // 🛰️ A friendly robot satellite drifts by and waves.
  B.robot = function (ctx) {
    var bot = new THREE.Group();
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), S.creatures.toon('#d7deff'));
    bot.add(body);
    var screen = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.06), new THREE.MeshBasicMaterial({ color: 0x1d2440 }));
    screen.position.z = 0.62; bot.add(screen);
    var eyeMat = new THREE.MeshBasicMaterial({ color: 0x7ff7ff });
    var eyes = [-0.27, 0.27].map(function (x) { var e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), eyeMat); e.position.set(x, 0.06, 0.67); bot.add(e); return e; });
    var smile = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 6, 16, Math.PI), eyeMat);
    smile.position.set(0, -0.12, 0.66); smile.rotation.z = Math.PI; bot.add(smile);
    var panelMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 }), frameMat = S.creatures.toon('#9aa6d8');
    [-1, 1].forEach(function (s) {
      var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 8), frameMat);
      arm.rotation.z = Math.PI / 2; arm.position.x = s * 1.2; bot.add(arm);
      var panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 1.3), panelMat);
      panel.position.x = s * 2.9; bot.add(panel);
    });
    var dish = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), frameMat);
    dish.position.y = 0.85; dish.rotation.x = Math.PI; bot.add(dish);
    var bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), bulbMat); bulb.position.y = 1.25; bot.add(bulb);
    var waver = new THREE.Group(); waver.position.set(0.85, -0.2, 0.2); bot.add(waver);
    var limb = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 8), frameMat); limb.position.y = 0.45; waver.add(limb);
    var hand = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), frameMat); hand.position.y = 0.95; waver.add(hand);
    var halo = glow(ctx.glowTex, '#9be7ff', 7, 0.25); bot.add(halo);
    bot.scale.setScalar(2.1);
    return { object: bot, duration: 16, update: function (p, t) {
      var q = p * p * (3 - 2 * p);
      bot.position.set(lerp(-46, -15, q), lerp(9, 3.5, q) + Math.sin(t * 0.8) * 0.4, lerp(-130, 6, q));
      bot.lookAt(ctx.camera.position);
      bot.rotateZ(Math.sin(t * 0.5) * 0.1);
      waver.rotation.z = -0.6 + Math.sin(t * 6) * 0.55;
      var blink = (t % 3) < 0.12 ? 0.15 : 1;
      eyes.forEach(function (e) { e.scale.y = blink; });
      bulbMat.color.setHex(Math.sin(t * 5) > 0 ? 0xffd23f : 0x6b5a1a);
    } };
  };

  // 🌅 Two suns rise together, circling each other.
  B.twinsuns = function (ctx) {
    var group = new THREE.Group();
    var a = new THREE.Group(), b = new THREE.Group();
    a.add(glow(ctx.glowTex, '#ffb347', 140, 0.9)); a.add(glow(ctx.glowTex, '#fff3c4', 46)); a.add(glow(ringTex(), '#ffd59a', 230, 0.5));
    b.add(glow(ctx.glowTex, '#ff6fb5', 100, 0.85)); b.add(glow(ctx.glowTex, '#ffe0f0', 32)); b.add(glow(ringTex(), '#ffb3d9', 170, 0.45));
    group.add(a); group.add(b);
    return { object: group, duration: 20, update: function (p, t) {
      var e = env(p, 0.15, 0.2), rise = smooth(0, 0.7, p);
      var cx = -230, cy = lerp(-330, 40, rise), z = -820, ang = t * 0.25;
      a.position.set(cx + Math.cos(ang) * 70, cy + Math.sin(ang) * 22, z);
      b.position.set(cx - Math.cos(ang) * 70, cy - Math.sin(ang) * 22, z + 10);
      group.traverse(function (o) { if (o.isSprite) { if (o.userData.base === undefined) o.userData.base = o.material.opacity; o.material.opacity = o.userData.base * e; } });
    } };
  };

  // ✨ A shimmering aurora curtain ripples ahead.
  B.aurora = function (ctx) {
    var mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { time: { value: 0 }, opacity: { value: 0 } },
      vertexShader: [
        'uniform float time; varying vec2 vUv;',
        'void main(){ vUv = uv; vec3 p = position;',
        ' p.y += sin(p.x * 0.02 + time * 0.6) * 9.0 + sin(p.x * 0.051 - time * 0.4) * 4.0;',
        ' p.z += sin(p.x * 0.013 + time * 0.5) * 24.0;',
        ' gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }'].join('\n'),
      fragmentShader: [
        'uniform float time; uniform float opacity; varying vec2 vUv;',
        'void main(){',
        ' float rays = 0.55 + 0.45 * sin(vUv.x * 60.0 + time * 1.5) * sin(vUv.x * 23.0 - time * 0.7);',
        ' float a = smoothstep(0.0, 0.25, vUv.y) * pow(1.0 - vUv.y, 1.4) * rays * smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);',
        ' vec3 col = mix(vec3(0.35, 1.0, 0.62), vec3(0.69, 0.48, 1.0), smoothstep(0.2, 0.9, vUv.y));',
        ' gl_FragColor = vec4(col, a * opacity * 0.85); }'].join('\n')
    });
    var curtain = new THREE.Mesh(new THREE.PlaneGeometry(460, 95, 160, 1), mat);
    curtain.position.set(-80, 55, -360);
    curtain.lookAt(ctx.camera.position.x, 55, ctx.camera.position.z);
    curtain.frustumCulled = false;
    return { object: curtain, duration: 20, update: function (p, t) {
      mat.uniforms.time.value = t;
      mat.uniforms.opacity.value = env(p, 0.2, 0.25);
      curtain.position.z = -360 + p * 120;
    } };
  };

  // 💎 Sparkling crystal rocks tumble past all around.
  B.crystals = function (ctx) {
    var group = new THREE.Group(), r = ctx.rng, rocks = [];
    var geo = new THREE.OctahedronGeometry(1, 0);
    var cols = ['#a5f3fc', '#f0abfc', '#c4b5fd', '#fde68a', '#bbf7d0'];
    // Rocks stream past on every side but never through the camera or the ship (see crystalLayout).
    var cam = ctx.camera.position;
    var layout = S.crystalLayout(r, 16, [{ x: cam.x, y: cam.y, clear: 6 }, { x: 0, y: 0, clear: 3 }]);
    layout.forEach(function (k) {
      var c = r.pick(cols);
      var m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.3, flatShading: true }));
      var s = k.s;
      m.scale.set(s, s * r.range(1.6, 2.6), s);
      m.userData = { x: k.x, y: k.y, z: r.range(-430, -130), spin: new THREE.Vector3(r.range(-0.6, 0.6), r.range(-0.8, 0.8), 0) };
      group.add(m);
      rocks.push(m);
    });
    var sparkle = glowPoints(110, 1.6, ctx.glowTex), sp = [], white = new THREE.Color('#ffffff');
    for (var k = 0; k < 110; k++) sp.push({ rock: rocks[k % rocks.length], off: new THREE.Vector3(r.range(-3, 3), r.range(-4, 4), r.range(-3, 3)), ph: r.range(0, 6.28), sp: r.range(2, 5) });
    group.add(sparkle);
    return { object: group, duration: 17, update: function (p, t, dt) {
      var travel = p * 520, e = env(p, 0.08, 0.1);
      rocks.forEach(function (m) {
        var u = m.userData;
        m.position.set(u.x, u.y, u.z + travel);
        m.rotation.x += u.spin.x * dt; m.rotation.y += u.spin.y * dt;
        m.visible = m.position.z < 12;
      });
      var pa = sparkle.geometry.attributes.position, ca = sparkle.geometry.attributes.color;
      sp.forEach(function (s, k) {
        pa.setXYZ(k, s.rock.position.x + s.off.x, s.rock.position.y + s.off.y, s.rock.position.z + s.off.z);
        setRGBA(ca, k, white, e * Math.max(0, Math.sin(t * s.sp + s.ph)) * (s.rock.position.z < 10 ? 1 : 0));
      });
      pa.needsUpdate = ca.needsUpdate = true;
    } };
  };

  // ctx: { glowTex, camera, rng }
  S.buildSight = function (id, ctx) { return B[id] ? B[id](ctx) : null; };
})(globalThis.QQ = globalThis.QQ || {});
