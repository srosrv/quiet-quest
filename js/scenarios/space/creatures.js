// Alien creatures, built from parts. genome() and name() are pure and
// deterministic (same seed → same creature); build() makes the 3D model.
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  // ---------- names ----------
  var START = ['Glim', 'Fluff', 'Wib', 'Zor', 'Blo', 'Snor', 'Quib', 'Mib', 'Tuz', 'Pip', 'Gor', 'Wum',
    'Fizz', 'Bop', 'Yam', 'Nub', 'Kip', 'Lum', 'Sprock', 'Dib', 'Mox', 'Vel', 'Jib', 'Zib', 'Flor',
    'Hum', 'Plo', 'Skwee', 'Tib', 'Bram', 'Cruff', 'Dweeb', 'Grom', 'Hob', 'Jum', 'Noo', 'Pom', 'Ruff',
    'Tup', 'Woz'];
  var MID = ['ber', 'a', 'i', 'o', 'el', 'um', 'in', 'ar', 'oo', 'ip', 'ab', 'ek', 'ly', 'za'];
  var END = ['wump', 'nork', 'zle', 'bit', 'gloop', 'fin', 'doodle', 'snoot', 'pop', 'muff', 'bean',
    'wig', 'plum', 'ster', 'kin', 'dle', 'sprout', 'ix', 'zap', 'bop', 'blob', 'tot', 'mite', 'puff',
    'squish', 'noodle', 'whisk', 'boo'];

  function name(seed) {
    var r = QQ.rng.create(QQ.rng.hash('name:' + seed));
    var a = r.pick(START), b = r.chance(0.6) ? r.pick(MID) : '', c = r.pick(END);
    var n = a + b + c;
    if (n.length > 14) n = a + c;
    return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
  }

  // ---------- genome ----------
  function hexToRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgbToHex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, t) {
    var x = hexToRgb(a), y = hexToRgb(b);
    return rgbToHex([0, 1, 2].map(function (i) { return x[i] + (y[i] - x[i]) * t; }));
  }
  function round2(v) { return Math.round(v * 100) / 100; }

  function genome(seed, theme) {
    var r = QQ.rng.create(seed);
    var body = r.pick(theme.bodies);
    var move = r.pick(theme.moves);
    var limbs = 'none', limbCount = 0;
    if (move === 'walk') { limbs = 'legs'; limbCount = r.pick([2, 4, 4, 6]); }
    else if (move === 'hop') { if (r.chance(0.7)) { limbs = 'legs'; limbCount = 2; } }
    else if (move === 'float') { if (r.chance(0.65)) limbs = 'tentacles'; }
    else if (move === 'slither') { if (r.chance(0.3)) limbs = 'tentacles'; }
    else if (r.chance(0.4)) { limbs = 'legs'; limbCount = 2; }
    if (body === 'jelly' && limbs === 'none') limbs = 'tentacles';
    if (limbs === 'tentacles') limbCount = r.int(3, 6);
    var main = r.pick(theme.palette);
    var accent = r.pick(theme.palette.filter(function (c) { return c !== main; }));
    return {
      body: body,
      size: round2(r.range(0.6, 1.6)),
      stretch: round2(r.range(0.85, 1.25)),
      colors: [main, accent, mix(main, '#ffffff', 0.55)],
      eyes: r.pick([1, 2, 2, 2, 3, 3, 4, 5]),
      stalks: r.chance(0.3),
      limbs: limbs,
      limbCount: limbCount,
      wings: move === 'fly' || r.chance(0.06),
      fins: r.chance(0.2),
      antennae: r.pick([0, 0, 1, 2]),
      horns: r.chance(0.22),
      pattern: r.pick(['spots', 'stripes', 'plain', 'spots']),
      mouth: r.pick(['smile', 'smile', 'o', 'tongue']),
      cheeks: r.chance(0.6),
      move: move,
      detail: r.int(1, 1000000000)
    };
  }

  // ---------- 3D model ----------
  var cache = {};
  function shared(key, make) {
    if (!cache[key]) {
      var o = make();
      if (o && o.userData) o.userData.shared = true; // never disposed between planets
      cache[key] = o;
    }
    return cache[key];
  }
  function sphereGeo() { return shared('sphere', function () { return new THREE.SphereGeometry(1, 20, 14); }); }
  function gradient() {
    return shared('grad', function () {
      var t = new THREE.DataTexture(new Uint8Array([110, 180, 235, 255]), 4, 1, THREE.RedFormat);
      t.minFilter = t.magFilter = THREE.NearestFilter;
      t.needsUpdate = true;
      return t;
    });
  }
  function toon(color, glow, extra) {
    var m = new THREE.MeshToonMaterial(Object.assign({ color: color, gradientMap: gradient() }, extra || {}));
    if (glow) { m.emissive = new THREE.Color(color); m.emissiveIntensity = 0.5; }
    return m;
  }
  function ball(mat, sx, sy, sz) {
    var m = new THREE.Mesh(sphereGeo(), mat);
    m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
    return m;
  }
  // A point on an ellipsoid's surface: azimuth a (0 = front, +Z), elevation e.
  function onSurface(c, rx, ry, rz, a, e, k) {
    k = k || 1;
    return new THREE.Vector3(c.x + rx * Math.sin(a) * Math.cos(e) * k, c.y + ry * Math.sin(e) * k, c.z + rz * Math.cos(a) * Math.cos(e) * k);
  }

  // Merges all static meshes under root into one mesh per material, so a
  // planet full of plants and creatures needs far fewer draw calls.
  // skip(mesh) → true keeps a mesh separate (e.g. parts that animate).
  function mergeByMaterial(root, skip) {
    root.updateMatrixWorld(true);
    var inv = root.matrixWorld.clone().invert();
    var buckets = new Map(), victims = [];
    root.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || (skip && skip(o))) return;
      var list = buckets.get(o.material);
      if (!list) { list = []; buckets.set(o.material, list); }
      list.push({ g: o.geometry, m: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) });
      victims.push(o);
    });
    victims.forEach(function (o) { o.parent.remove(o); });
    var v = new THREE.Vector3(), nm = new THREE.Matrix3();
    buckets.forEach(function (list, material) {
      var vCount = 0, iCount = 0;
      list.forEach(function (e) {
        vCount += e.g.attributes.position.count;
        iCount += e.g.index ? e.g.index.count : e.g.attributes.position.count;
      });
      var pos = new Float32Array(vCount * 3), nor = new Float32Array(vCount * 3);
      var idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);
      var vo = 0, io = 0;
      list.forEach(function (e) {
        var p = e.g.attributes.position, n = e.g.attributes.normal, index = e.g.index;
        nm.getNormalMatrix(e.m);
        var flip = e.m.determinant() < 0;
        for (var i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(e.m);
          pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
          v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
          nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
        }
        var count = index ? index.count : p.count;
        for (var j = 0; j < count; j += 3) {
          var a = index ? index.getX(j) : j, b = index ? index.getX(j + 1) : j + 1, c = index ? index.getX(j + 2) : j + 2;
          idx[io++] = a + vo; idx[io++] = (flip ? c : b) + vo; idx[io++] = (flip ? b : c) + vo;
        }
        vo += p.count;
      });
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
      root.add(new THREE.Mesh(geo, material));
    });
  }

  function makeEye(e, white, black, shine) {
    var g = new THREE.Group();
    g.add(ball(white, e));
    var pupil = ball(black, e * 0.55, e * 0.6, e * 0.35);
    pupil.position.z = e * 0.72;
    g.add(pupil);
    var hl = ball(shine, e * 0.2);
    hl.position.set(e * 0.28, e * 0.32, e * 0.93);
    g.add(hl);
    g.userData.pupil = pupil;
    return g;
  }

  function build(g, opts) {
    opts = opts || {};
    var glow = !!opts.glow;
    var rnd = QQ.rng.create(g.detail);
    var R = 0.5 * g.size;
    var M = toon(g.colors[0], glow), A = toon(g.colors[1], glow), B = toon(g.colors[2], false);
    var white = toon('#ffffff', false), black = new THREE.MeshBasicMaterial({ color: 0x1d1530 });
    var shine = new THREE.MeshBasicMaterial({ color: 0xffffff }), pink = toon('#ff8fb3', false);

    var root = new THREE.Group();
    var bob = new THREE.Group();
    root.add(bob);
    var parts = { legs: [], tentacles: [], wings: [], eyes: [], antennae: [] };

    var legLen = g.limbs === 'legs' ? R * 0.75 : 0;
    var rx = R, rz = R, ry = R * g.stretch * (g.body === 'egg' ? 1.25 : 0.9);
    var cy = legLen + ry * 0.92;
    var head; // { c, rx, ry, rz } surface for eyes/mouth/antennae

    if (g.body === 'segmented') {
      var segs = 3;
      for (var i = segs; i >= 1; i--) {
        var s = 0.85 - i * 0.12;
        var seg = ball(i % 2 ? M : A, rx * s, ry * s * 0.9, rz * s);
        seg.position.set(0, legLen + ry * s * 0.82, -i * R * 0.62);
        bob.add(seg);
      }
      var hr = 0.85;
      var hd = ball(M, rx * hr, ry * hr, rz * hr);
      hd.position.set(0, cy, R * 0.25);
      bob.add(hd);
      head = { c: hd.position.clone(), rx: rx * hr, ry: ry * hr, rz: rz * hr };
    } else if (g.body === 'jelly') {
      var domeGeo = shared('dome', function () { return new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2); });
      var jm = toon(g.colors[0], true, { transparent: true, opacity: 0.88 });
      cy = R * 1.3;
      var dome = new THREE.Mesh(domeGeo, jm);
      dome.scale.set(rx * 1.1, ry * 1.25, rz * 1.1);
      dome.position.y = cy;
      bob.add(dome);
      var skirt = ball(A, rx * 1.12, R * 0.12, rz * 1.12);
      skirt.position.y = cy;
      bob.add(skirt);
      head = { c: new THREE.Vector3(0, cy, 0), rx: rx * 1.1, ry: ry * 1.25, rz: rz * 1.1 };
    } else {
      var body = ball(M, rx, ry, rz);
      body.position.y = cy;
      bob.add(body);
      var belly = ball(B, rx * 0.68, ry * 0.62, rz * 0.4);
      belly.position.set(0, cy - ry * 0.2, rz * 0.66);
      bob.add(belly);
      head = { c: new THREE.Vector3(0, cy, 0), rx: rx, ry: ry, rz: rz };
    }

    // Pattern on the main body.
    if (g.body !== 'jelly' && g.pattern === 'spots') {
      var n = rnd.int(5, 8);
      for (var k = 0; k < n; k++) {
        var a = rnd.range(Math.PI * 0.35, Math.PI * 1.65), el = rnd.range(-0.2, 0.9);
        var spot = ball(A, R * rnd.range(0.1, 0.17), R * 0.06, R * rnd.range(0.1, 0.17));
        spot.position.copy(onSurface(head.c, head.rx, head.ry, head.rz, a, el, 0.97));
        spot.lookAt(head.c);
        spot.rotateX(Math.PI / 2);
        bob.add(spot);
      }
    } else if (g.body !== 'jelly' && g.body !== 'segmented' && g.pattern === 'stripes') {
      [0.35, 0.05, -0.25].forEach(function (h) {
        var f = Math.sqrt(Math.max(0.05, 1 - h * h));
        var band = ball(A, head.rx * f * 1.025, ry * 0.09, head.rz * f * 1.025);
        band.position.set(0, head.c.y + ry * h, 0);
        bob.add(band);
      });
    }

    // Eyes.
    var eSize = head.rx * (g.eyes === 1 ? 0.5 : g.eyes === 2 ? 0.36 : 0.27);
    var spread = g.eyes <= 2 ? 0.55 : 0.42;
    for (var ei = 0; ei < g.eyes; ei++) {
      var off = ei - (g.eyes - 1) / 2;
      var az = off * spread;
      var elv = 0.38 + (g.eyes >= 3 && Math.abs(off) < 0.6 ? 0.22 : 0);
      var eye = makeEye(eSize, white, black, shine);
      if (g.stalks) {
        var base = onSurface(head.c, head.rx, head.ry, head.rz, az * 0.6, 1.05, 0.95);
        var len = head.ry * 0.7;
        var stalkGeo = shared('stalk', function () { return new THREE.CylinderGeometry(0.5, 0.6, 1, 8); });
        var stalk = new THREE.Mesh(stalkGeo, M);
        stalk.scale.set(eSize * 0.35, len, eSize * 0.35);
        stalk.position.set(base.x, base.y + len / 2, base.z);
        bob.add(stalk);
        eye.position.set(base.x, base.y + len + eSize * 0.6, base.z);
      } else {
        eye.position.copy(onSurface(head.c, head.rx, head.ry, head.rz, az, elv, 0.9));
      }
      bob.add(eye);
      parts.eyes.push(eye);
    }

    // Mouth and cheeks.
    var hasBelly = g.body === 'blob' || g.body === 'egg';
    var mouthPos = onSurface(head.c, head.rx, head.ry, head.rz, 0, g.stalks ? 0.1 : -0.08, hasBelly ? 1.08 : 1.0);
    if (g.mouth === 'o') {
      var o = ball(black, head.rx * 0.11, head.rx * 0.13, head.rx * 0.06);
      o.position.copy(mouthPos);
      bob.add(o);
    } else {
      var smileGeo = shared('smile', function () { return new THREE.TorusGeometry(1, 0.22, 6, 14, Math.PI); });
      var smile = new THREE.Mesh(smileGeo, black);
      var sr = head.rx * 0.2;
      smile.scale.set(sr, sr, sr);
      smile.rotation.z = Math.PI;
      smile.position.copy(mouthPos);
      smile.position.y += sr * 0.4;
      bob.add(smile);
      if (g.mouth === 'tongue') {
        var tongue = ball(pink, sr * 0.45, sr * 0.35, sr * 0.25);
        tongue.position.set(mouthPos.x, mouthPos.y - sr * 0.55, mouthPos.z + sr * 0.1);
        bob.add(tongue);
      }
    }
    if (g.cheeks) {
      [-1, 1].forEach(function (side) {
        var ch = ball(pink, head.rx * 0.13, head.rx * 0.08, head.rx * 0.04);
        ch.position.copy(onSurface(head.c, head.rx, head.ry, head.rz, side * 0.75, 0.05, 1.0));
        ch.lookAt(ch.position.clone().multiplyScalar(2).sub(head.c));
        bob.add(ch);
      });
    }

    // Antennae and horns.
    for (var ai = 0; ai < g.antennae; ai++) {
      var side = g.antennae === 1 ? 0 : (ai ? 1 : -1);
      var ant = new THREE.Group();
      ant.position.copy(onSurface(head.c, head.rx, head.ry, head.rz, side * 0.35, 1.2, 0.95));
      ant.rotation.z = -side * 0.35;
      var antLen = head.ry * 0.8;
      var stem = new THREE.Mesh(shared('stalk', function () { return new THREE.CylinderGeometry(0.5, 0.6, 1, 8); }), black);
      stem.scale.set(R * 0.05, antLen, R * 0.05);
      stem.position.y = antLen / 2;
      ant.add(stem);
      var tip = ball(toon(g.colors[1], true), R * 0.12);
      tip.position.y = antLen;
      ant.add(tip);
      bob.add(ant);
      parts.antennae.push(ant);
    }
    if (g.horns) {
      var hornGeo = shared('horn', function () { return new THREE.ConeGeometry(0.5, 1, 10); });
      [-1, 1].forEach(function (side) {
        var horn = new THREE.Mesh(hornGeo, B);
        horn.scale.set(R * 0.22, R * 0.4, R * 0.22);
        horn.position.copy(onSurface(head.c, head.rx, head.ry, head.rz, side * 0.8, 0.85, 0.92));
        horn.rotation.z = -side * 0.5;
        bob.add(horn);
      });
    }

    // Fins and wings.
    if (g.fins) {
      var fin = new THREE.Mesh(shared('horn', function () { return new THREE.ConeGeometry(0.5, 1, 10); }), A);
      fin.scale.set(R * 0.12, R * 0.6, R * 0.5);
      fin.position.set(0, head.c.y + head.ry * 0.95, -R * 0.2);
      bob.add(fin);
    }
    if (g.wings) {
      var wingMat = toon(g.colors[1], glow, { transparent: true, opacity: 0.85 });
      [-1, 1].forEach(function (side) {
        var pivot = new THREE.Group();
        pivot.position.set(side * head.rx * 0.75, head.c.y + head.ry * 0.45, -R * 0.15);
        var wing = ball(wingMat, R * 0.7, R * 0.07, R * 0.4);
        wing.position.x = side * R * 0.65;
        pivot.add(wing);
        pivot.userData.side = side;
        bob.add(pivot);
        parts.wings.push(pivot);
      });
    }

    // Legs.
    if (g.limbs === 'legs') {
      var legGeo = shared('leg', function () { var c = new THREE.CylinderGeometry(0.5, 0.42, 1, 8); c.translate(0, -0.5, 0); return c; });
      var perSide = g.limbCount / 2;
      for (var li = 0; li < g.limbCount; li++) {
        var sideL = li % 2 ? 1 : -1;
        var row = Math.floor(li / 2);
        var zPos = perSide === 1 ? 0 : (row / (perSide - 1) - 0.5) * R * 1.1;
        var hip = new THREE.Group();
        hip.position.set(sideL * R * 0.45, legLen, zPos + (g.body === 'segmented' ? -R * 0.3 : 0));
        var leg = new THREE.Mesh(legGeo, A);
        leg.scale.set(R * 0.22, legLen, R * 0.22);
        hip.add(leg);
        var foot = ball(A, R * 0.17, R * 0.1, R * 0.24);
        foot.position.set(0, -legLen + R * 0.05, R * 0.07);
        hip.add(foot);
        hip.userData.phase = (row + (sideL > 0 ? 0.5 : 0)) * Math.PI;
        root.add(hip);
        parts.legs.push(hip);
      }
    }

    // Tentacles: chains of shrinking balls that sway.
    if (g.limbs === 'tentacles') {
      var bottomY = g.body === 'jelly' ? cy : cy - ry * 0.75;
      for (var ti = 0; ti < g.limbCount; ti++) {
        var ang = (ti / g.limbCount) * Math.PI * 2;
        var ring = (g.body === 'jelly' ? 0.75 : 0.5) * R;
        var parent = new THREE.Group();
        parent.position.set(Math.sin(ang) * ring, bottomY, Math.cos(ang) * ring);
        bob.add(parent);
        var chain = [parent];
        var link = parent;
        for (var si = 0; si < 4; si++) {
          var sz = R * (0.16 - si * 0.025);
          var b = ball(si % 2 ? A : M, sz);
          link.add(b);
          var next = new THREE.Group();
          next.position.y = -sz * 1.6;
          link.add(next);
          link = next;
          chain.push(next);
        }
        chain.phase = ang;
        parts.tentacles.push(chain);
      }
    }

    // Animation. motion = { speed: 0..1, airborne: boolean }
    var nextBlink = rnd.range(1, 4), blinkUntil = 0;
    var phase = rnd.range(0, Math.PI * 2);
    function animate(t, motion) {
      var speed = motion ? motion.speed : 0;
      var breathe = Math.sin(t * 2.2 + phase);
      bob.scale.set(1 - 0.02 * breathe, 1 + 0.04 * breathe, 1 - 0.02 * breathe);
      if (t > nextBlink) { blinkUntil = t + 0.14; nextBlink = t + rnd.range(2, 5); }
      var blink = t < blinkUntil ? 0.12 : 1;
      parts.eyes.forEach(function (e, i) {
        e.scale.y = blink;
        var p = e.userData.pupil;
        p.position.x = Math.sin(t * 0.7 + phase + i) * eSize * 0.18;
      });
      parts.legs.forEach(function (h) {
        h.rotation.x = Math.sin(t * 9 + h.userData.phase) * 0.6 * speed;
      });
      parts.tentacles.forEach(function (chain) {
        for (var c = 0; c < chain.length; c++) {
          chain[c].rotation.x = Math.sin(t * 2.4 + chain.phase + c * 0.7) * (0.18 + 0.2 * speed);
          chain[c].rotation.z = Math.cos(t * 2.0 + chain.phase + c * 0.6) * 0.15;
        }
      });
      parts.wings.forEach(function (w) {
        var flapSpeed = motion && motion.airborne ? 16 : 3;
        var amp = motion && motion.airborne ? 0.7 : 0.15;
        w.rotation.z = w.userData.side * Math.sin(t * flapSpeed + phase) * amp;
      });
      parts.antennae.forEach(function (a, i) {
        a.rotation.x = Math.sin(t * 3 + phase + i) * 0.2;
      });
    }

    // Body, belly, spots, mouth, horns... never move on their own: merge them.
    mergeByMaterial(bob, function (o) { return o.parent !== bob; });

    var top = head.c.y + head.ry + (g.stalks ? head.ry * 0.8 : 0) + (g.antennae ? head.ry * 0.8 : 0);
    root.userData = { animate: animate, radius: R * (g.body === 'segmented' ? 1.6 : 1.1), height: top, move: g.move };
    return root;
  }

  S.creatures = { genome: genome, name: name, build: build, mix: mix, toon: toon, ball: ball, shared: shared, mergeByMaterial: mergeByMaterial };
})(globalThis.QQ = globalThis.QQ || {});
