// Puppets: sculpted characters (sculpt.js) on a skeleton. Hands reach for things and feet stay
// planted, ears and tails swing after the body, eyes look and blink behind real eyelids, and
// mouths open, smile and sulk. A whole character is one drawn mesh plus its mouth.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  // Eases a toward b at the same pace whatever the frame rate.
  K.damp = function (a, b, rate, dt) { return b + (a - b) * Math.exp(-rate * dt); };

  // Where a bent limb's middle joint goes: from → to with bones of length l1 and l2, bending
  // toward `pole`. All are [x,y,z]; returns { mid, end } (end falls short if `to` is out of reach).
  K.bendLimb = function (from, to, l1, l2, pole) {
    var d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], len = Math.hypot(d[0], d[1], d[2]) || 1e-6;
    d = [d[0] / len, d[1] / len, d[2] / len];
    var c = clamp(len, Math.abs(l1 - l2) + 0.02 * (l1 + l2), (l1 + l2) * 0.998);
    var along = pole[0] * d[0] + pole[1] * d[1] + pole[2] * d[2];
    var p = [pole[0] - d[0] * along, pole[1] - d[1] * along, pole[2] - d[2] * along], pl = Math.hypot(p[0], p[1], p[2]);
    if (pl < 1e-5) { p = Math.abs(d[1]) < 0.9 ? [-d[0] * d[1], 1 - d[1] * d[1], -d[2] * d[1]] : [1, 0, 0]; pl = Math.hypot(p[0], p[1], p[2]); }
    var cosA = clamp((l1 * l1 + c * c - l2 * l2) / (2 * l1 * c), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    var mid = [0, 1, 2].map(function (i) { return from[i] + d[i] * l1 * cosA + p[i] / pl * l1 * sinA; });
    return { mid: mid, end: [from[0] + d[0] * c, from[1] + d[1] * c, from[2] + d[2] * c] };
  };

  // ---------- the surface ----------
  var clay = null, lips = null;
  function clayMat() {
    if (clay) return clay;
    clay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
    clay.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surface;\nvarying vec3 vSurface;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurface = surface;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurface;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurface.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurface.y;')
        // Soft light round the edges, like felt or fur (fuzz) and, a little, like skin.
        .replace('#include <opaque_fragment>', 'float edge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);\n' +
          'outgoingLight += reflectedLight.indirectDiffuse * edge * (0.5 + vSurface.z * 1.6) * (1.0 - vSurface.y);\n#include <opaque_fragment>');
    };
    clay.customProgramCacheKey = function () { return 'qq-clay'; };
    clay.userData.shared = true;
    return clay;
  }
  function lipMat() {
    if (lips) return lips;
    lips = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    lips.userData.shared = true;
    return lips;
  }

  // ---------- ready-made hard pieces ----------
  // A kit part ({ g, c, p, s, r }) as a bit for a sculpt, following bone b.
  var kit = K.kit;
  function bit(part, b, opts) {
    var g = kit.shapeFor(part), m = kit.partMatrix(part).clone(), nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3();
    var P = g.attributes.position, N = g.attributes.normal, pos = [], nor = [];
    for (var i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
    }
    return Object.assign({ position: pos, normal: nor, index: g.index ? Array.from(g.index.array) : null, c: part.c, b: b }, opts);
  }
  K.bit = bit;

  // One eye: a glossy ball with iris and pupil, a catch-light, and two lids with a lash line.
  // at: middle of the ball. Returns bits; the bones are added by K.face.
  function eyeBits(at, r, side, o) {
    var S = 22, pos = [], nor = [], col = [], idx = [];
    var pupil = o.pupil || 0.4, iris = o.iris || 0.74;
    var bands = [[0, pupil, 'pupil'], [pupil, iris * 0.86, 'iris'], [iris * 0.86, iris, 'irisEdge'], [iris, 1.1, 'eyewhite'], [1.1, 1.6, 'eyewhite'], [1.6, 2.3, 'eyewhite']];
    bands.forEach(function (b) {
      var base = pos.length / 3, rows = b[2] === 'eyewhite' ? 3 : 2;
      for (var q = 0; q < rows; q++) for (var s = 0; s <= S; s++) {
        var t = lerp(b[0], b[1], q / (rows - 1)), a = s / S * Math.PI * 2, n = [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)];
        pos.push(at[0] + n[0] * r, at[1] + n[1] * r, at[2] + n[2] * r); nor.push(n[0], n[1], n[2]); col.push(b[2]);
      }
      for (q = 0; q < rows - 1; q++) for (s = 0; s < S; s++) {
        var i = base + q * (S + 1) + s;
        idx.push(i, i + S + 1, i + 1, i + 1, i + S + 1, i + S + 2);
      }
    });
    var tag = side < 0 ? 'L' : 'R', out = [{ position: pos, normal: nor, index: idx, c: col, b: 'eye' + tag, rough: 0.12 }];
    // Catch-lights stay put as the eye moves, the way reflections do.
    [[0.34, 0.5, 0.2], [-0.3, -0.34, 0.1]].forEach(function (l) {
      var d = new THREE.Vector3(l[0], l[1], 1).normalize().multiplyScalar(r * 1.015);
      out.push(Object.assign(bit({ g: new THREE.SphereGeometry(0.5, 12, 8), c: 'glint', p: [at[0] + d.x, at[1] + d.y, at[2] + d.z], s: [r * l[2] * 2, r * l[2] * 2, r * 0.08], r: [-Math.atan2(l[1], 1), Math.atan2(l[0], 1), 0] }), { b: 'sock' + tag, rough: 0.1 }));
    });
    if (o.lids !== false) {
      var up = new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      out.push(Object.assign(bit({ g: up, c: o.lid || 'skin', p: at, s: r * 1.1 }), { b: 'lid' + tag, rough: 0.65 }));
      out.push(Object.assign(bit({ g: up, c: o.lidLow || o.lid || 'skin', p: at, s: r * 1.075, r: [Math.PI, 0, 0] }), { b: 'low' + tag, rough: 0.65 }));
      out.push(Object.assign(bit({ g: new THREE.TorusGeometry(1, o.lash || 0.07, 8, 30), c: 'lash', p: at, s: r * 1.09, r: [Math.PI / 2, 0, 0] }), { b: 'lid' + tag, rough: 0.6 }));
    }
    return out;
  }

  // ---------- designing characters ----------
  // Adds eyes (both sides) and their bones to a design. o: { at: [x,y,z] of the right eye, r,
  // shape: [sx,sy,sz], turn: how far each looks outward, lids: false for painted-on eyes, … }
  K.addEyes = function (design, o) {
    [-1, 1].forEach(function (sx) {
      var tag = sx < 0 ? 'L' : 'R', at = [o.at[0] * sx, o.at[1], o.at[2]];
      design.bones.push(['sock' + tag, o.bone || 'head', at], ['eye' + tag, 'sock' + tag, at], ['lid' + tag, 'sock' + tag, at], ['low' + tag, 'sock' + tag, at]);
      eyeBits(at, o.r, sx, o).forEach(function (b) { design.bits.push(b); });
    });
    design.eyes = o;
  };

  // Eyebrows: a soft bar over each eye, laid on the face. o: { at: [x,y], len, r, c, over: lumps of the face, k }
  K.addBrows = function (design, o) {
    var front = K.frontOf(o.over, o.k), l = o.len / 2, mid = front(o.at[0], o.at[1]);
    // Hugs the face, so it stays on when it tilts.
    function on(dx, dy) { var z = front(o.at[0] + dx, o.at[1] + dy); return Math.max(z === null ? mid - 0.1 : z, mid - 0.14) + o.r * 0.25; }
    [-1, 1].forEach(function (sx) {
      var tag = sx < 0 ? 'L' : 'R', x = o.at[0] * sx, y = o.at[1], b = 'brow' + tag;
      design.bones.push([b, o.bone || 'head', [x, y, mid]]);
      design.layers.push({ h: Math.max(0.014, o.r * 0.5), k: o.r, rough: 0.85, fuzz: 0.3, shade: 0.4, lumps: [
        { limb: [x - sx * l, y - l * 0.12, on(-l, 0)], to: [x, y + l * 0.12, on(0, 0)], r: [o.r * 1.1, o.r], c: o.c || 'brow', b: b },
        { limb: [x, y + l * 0.12, on(0, 0)], to: [x + sx * l, y - l * 0.1, on(l, 0)], r: [o.r, o.r * 0.6], c: o.c || 'brow', b: b }] });
    });
    design.brows = o;
  };

  // A hand at the end of an arm: three fingers (on a 'grip' bone, so they can curl) and a thumb.
  // w: wrist, d: which way the arm points, s: size, c: colour slot
  K.handLumps = function (sx, w, d, s, c) {
    var tag = sx < 0 ? 'L' : 'R', n = [d[1] * sx, -d[0] * sx, 0], t = [0, 0, 1];         // n: the way the palm faces
    function at(a, b, e) { return [w[0] + s * (d[0] * a + t[0] * b + n[0] * e), w[1] + s * (d[1] * a + t[1] * b + n[1] * e), w[2] + s * (d[2] * a + t[2] * b + n[2] * e)]; }
    var L = [{ limb: at(0.1, 0, 0), to: at(0.5, 0.02, 0), r: [0.26 * s, 0.36 * s], c: c, b: 'hand' + tag, k: 0.1 * s },
      { limb: at(0.22, 0.24, 0.05), to: at(0.6, 0.56, 0.2), r: [0.15 * s, 0.125 * s], c: c, b: 'hand' + tag, k: 0.14 * s }];
    [-0.28, 0.0, 0.28].forEach(function (f, i) {
      var long = i === 1 ? 1 : 0.9;
      L.push({ limb: at(0.62, f, 0), to: at(0.62 + 0.34 * long, f * 1.08, 0.1), r: 0.145 * s, c: c, b: 'grip' + tag, k: 0.07 * s, bend: 0.05 * s },
        { limb: at(0.62 + 0.34 * long, f * 1.08, 0.1), to: at(0.62 + 0.52 * long, f * 1.08, 0.3), r: [0.14 * s, 0.12 * s], c: c, b: 'grip' + tag, k: 0.06 * s });
    });
    return { lumps: L, knuckles: at(0.6, 0, 0), palm: at(0.62, 0, 0.3) };
  };

  // The skeleton of anything with two arms and two legs, standing at rest with its arms out a little.
  // o: { hip, waist, chest, neck, head (heights), hipX, shoulder, elbow, wrist, knee, ankle (right side, [x,y,z]), handS }
  K.biped = function (o) {
    var bones = [['root', null, [0, 0, 0]], ['hips', 'root', [0, o.hip, 0]], ['spine', 'hips', [0, o.waist, 0]], ['chest', 'spine', [0, o.chest, 0]],
      ['neck', 'chest', [0, o.neck, o.neckZ || 0]], ['head', 'neck', [0, o.head, o.headZ || o.neckZ || 0]]];
    var limbs = {}, hands = {};
    [-1, 1].forEach(function (sx) {
      var tag = sx < 0 ? 'L' : 'R';
      function m(p) { return [p[0] * sx, p[1], p[2]]; }
      var s = m(o.shoulder), e = m(o.elbow), w = m(o.wrist), d = [w[0] - e[0], w[1] - e[1], w[2] - e[2]], l = Math.hypot(d[0], d[1], d[2]);
      d = [d[0] / l, d[1] / l, d[2] / l];
      var hand = K.handLumps(sx, w, d, o.handS, o.handC || 'skin');
      hands[tag] = { lumps: hand.lumps, palm: hand.palm, dir: d };
      bones.push(['arm' + tag, 'chest', s], ['fore' + tag, 'arm' + tag, e], ['hand' + tag, 'fore' + tag, w], ['grip' + tag, 'hand' + tag, hand.knuckles]);
      limbs['arm' + tag] = { a: 'arm' + tag, b: 'fore' + tag, c: 'hand' + tag, pole: [0, 0, -1], dir: d, up: [0, 0, 1] };
      if (o.knee) {
        bones.push(['leg' + tag, 'hips', [o.hipX * sx, o.hip, 0]], ['shin' + tag, 'leg' + tag, m(o.knee)], ['foot' + tag, 'shin' + tag, m(o.ankle)]);
        limbs['leg' + tag] = { a: 'leg' + tag, b: 'shin' + tag, c: 'foot' + tag, pole: [0, 0, 1], dir: [0, 0, 1], up: [0, 1, 0] };
      }
    });
    return { bones: bones, limbs: limbs, hands: hands, bits: [], layers: [], springs: [] };
  };

  // ---------- bringing one to life ----------
  var sculpts = {}, jobs = {};       // each design is only ever sculpted once; jobs: the ones under way
  K.sculptOf = function (design) {
    while (!sculpts[design.id]) sculptStep(design);         // now, all in one go (or whatever's left of it)
    return sculpts[design.id];
  };
  function sculptStep(design) {
    var job = jobs[design.id] || (jobs[design.id] = K.sculpting(design)), r = job.next(), raw = r.value;
    if (!r.done) return;
    delete jobs[design.id];
    sculpts[design.id] = {
      position: new Float32Array(raw.position), normal: new Float32Array(raw.normal), surface: new Float32Array(raw.surface),
      index: raw.position.length / 3 > 65535 ? new Uint32Array(raw.index) : new Uint16Array(raw.index),
      skinIndex: new Uint16Array(raw.skinIndex), skinWeight: new Float32Array(raw.skinWeight),
      slotA: new Uint8Array(raw.slotA), slotB: new Uint8Array(raw.slotB), mix: new Float32Array(raw.mix), shade: new Float32Array(raw.shade), slots: raw.slots
    };
    design.bits = design.layers = null;            // done with
  }

  // Sculpting ahead: characters that will be needed soon are made a few milliseconds at a time, so
  // that nothing stutters when they turn up. wanted: design functions, the most urgent first.
  var ahead = [];
  K.sculptAhead = function (wanted) { ahead = wanted.slice(); };
  K.sculptSome = function (ms) {
    var until = performance.now() + ms;
    while (ahead.length && performance.now() < until) {
      var design = ahead[0]();
      if (sculpts[design.id]) ahead.shift();
      else for (var i = 0; i < 4 && !sculpts[design.id]; i++) sculptStep(design);
    }
    return ahead.length;
  };
  K.isSculpted = function (id) { return !!sculpts[id]; };

  var EYE_COLOURS = { eyewhite: '#ffffff', pupil: '#17131c', iris: '#6a4a2a', irisEdge: '#3a2616', glint: '#ffffff', lash: '#2a2026', mouth: '#5a1f2c', tongue: '#e8737f', teeth: '#fffaf0', lip: '#4a2630' };

  // design → a character: { group, bone, begin, reach, face, swing, hold, dispose }
  K.puppet = function (design, palette) {
    var sc = K.sculptOf(design), colours = Object.assign({}, EYE_COLOURS, design.palette, palette);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sc.position, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(sc.normal, 3));
    geo.setAttribute('surface', new THREE.BufferAttribute(sc.surface, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(K.paintSculpt(sc, colours), 3));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(sc.skinIndex, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(sc.skinWeight, 4));
    geo.setIndex(new THREE.BufferAttribute(sc.index, 1));

    var group = new THREE.Group(), bone = {}, rest = {}, list = [];
    design.bones.forEach(function (b) {
      var o = new THREE.Bone(), par = b[1] ? rest[b[1]].at : [0, 0, 0];
      o.name = b[0];
      rest[b[0]] = { at: b[2], local: new THREE.Vector3(b[2][0] - par[0], b[2][1] - par[1], b[2][2] - par[2]) };
      o.position.copy(rest[b[0]].local);
      (b[1] ? bone[b[1]] : group).add(o);
      bone[b[0]] = o;
      list.push(o);
    });
    var mesh = new THREE.SkinnedMesh(geo, clayMat());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    group.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(list), new THREE.Matrix4());

    var limbs = {};
    Object.keys(design.limbs || {}).forEach(function (n) {
      var l = design.limbs[n], A = rest[l.a].at, B = rest[l.b].at, C = rest[l.c].at;
      var d1 = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), d2 = new THREE.Vector3(C[0] - B[0], C[1] - B[1], C[2] - B[2]);
      var pole = new THREE.Vector3().fromArray(l.pole);
      limbs[n] = { a: bone[l.a], b: bone[l.b], c: bone[l.c], l1: d1.length(), l2: d2.length(), d1: d1.normalize(), d2: d2.normalize(), pole: pole,
        dir: new THREE.Vector3().fromArray(l.dir), up: new THREE.Vector3().fromArray(l.up) };
    });

    var rig = { group: group, mesh: mesh, bone: bone, rest: rest, design: design, colours: colours };

    // Everything back to the resting pose; call first, each frame.
    rig.begin = function () {
      for (var i = 0; i < list.length; i++) {
        list[i].position.copy(rest[list[i].name].local);
        list[i].quaternion.identity();
        list[i].scale.setScalar(1);
      }
      if (design.eyes && design.eyes.shape) {
        bone.sockL.scale.fromArray(design.eyes.shape); bone.sockR.scale.fromArray(design.eyes.shape);
      }
      if (design.eyes && design.eyes.turn) { bone.sockL.rotation.y = -design.eyes.turn; bone.sockR.rotation.y = design.eyes.turn; }
    };

    // Where a bone is, in the character's own space (not the world's).
    var mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), inv = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qp = new THREE.Quaternion(), qx = new THREE.Quaternion();
    var v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), vs = new THREE.Vector3();
    rig.matrixOf = function (o, out) {
      out.identity();
      while (o && o !== group) { o.updateMatrix(); out.premultiply(o.matrix); o = o.parent; }
      return out;
    };
    rig.pointOn = function (name, p, out) {          // p: a point in the resting pose, carried along by the bone
      var r = rest[name].at;
      return out.set(p[0] - r[0], p[1] - r[1], p[2] - r[2]).applyMatrix4(rig.matrixOf(bone[name], mB));
    };

    // The turn taking direction d0 (with side p0) to direction d1 (with side p1).
    var bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3(), B0 = new THREE.Matrix4(), B1 = new THREE.Matrix4();
    function basis(d, p, M) {
      bx.copy(d).normalize();
      bz.crossVectors(bx, p);
      if (bz.lengthSq() < 1e-8) bz.crossVectors(bx, by.set(bx.y * 0.3 + 0.1, bx.z + 0.2, bx.x - 0.7));
      bz.normalize(); by.crossVectors(bz, bx);
      return M.makeBasis(bx, by, bz);
    }
    function turnTo(d0, p0, d1, p1, out) {
      basis(d1, p1, B1); basis(d0, p0, B0).transpose();
      return out.setFromRotationMatrix(B1.multiply(B0));
    }

    // Puts a hand or foot at `to` (in the character's own space), bending the elbow or knee
    // toward `pole`. aim: { dir, up } turns the hand itself (else it carries on from the forearm).
    rig.reach = function (name, to, pole, aim) {
      var l = limbs[name], parent = l.a.parent;
      rig.matrixOf(parent, mA);
      inv.copy(mA).invert();
      qp.setFromRotationMatrix(mA);
      v1.copy(to).applyMatrix4(inv);
      v2.copy(pole).applyQuaternion(qx.copy(qp).invert()).normalize();
      var s = l.a.position, r = K.bendLimb([s.x, s.y, s.z], [v1.x, v1.y, v1.z], l.l1, l.l2, [v2.x, v2.y, v2.z]);
      v3.set(r.mid[0] - s.x, r.mid[1] - s.y, r.mid[2] - s.z);
      turnTo(l.d1, l.pole, v3, v2, q1);
      l.a.quaternion.copy(q1);
      v4.set(r.end[0] - r.mid[0], r.end[1] - r.mid[1], r.end[2] - r.mid[2]);
      turnTo(l.d2, l.pole, v4, v2, q2);                       // in the parent's space…
      l.b.quaternion.copy(q1).invert().multiply(q2);          // …then as seen from the upper bone
      if (aim) {
        turnTo(l.dir, l.up, aim.dir, aim.up, q1);
        l.c.quaternion.copy(qp.multiply(q2)).invert().multiply(q1);
      }
    };

    // ---------- face ----------
    var blink = { next: 1 + Math.random() * 3, t: 0 };
    var f = { open: 1, tilt: 0, low: 0, lookX: 0, lookY: 0, brow: 0, browTilt: 0, mouth: 0, smile: 0.5, wide: 1 };
    var mouth = design.mouth ? makeMouth(design, colours) : null;
    if (mouth) {
      var hb = design.mouth.bone || 'head', h0 = rest[hb].at;
      mouth.mesh.position.set(-h0[0], -h0[1], -h0[2]);
      bone[hb].add(mouth.mesh);
    }
    // want: any of open (lids 0..1), tilt (>0 cross, <0 worried), low (cheeks pushing up), lookX,
    // lookY, brow (up), browTilt, mouth (open 0..1), smile (-1..1), wide. Eased in unless dt is 0.
    rig.face = function (dt, want, rate) {
      rate = rate || 10;
      for (var k in want) f[k] = dt > 0 ? K.damp(f[k], want[k], k === 'mouth' ? rate * 1.8 : rate, dt) : want[k];
      blink.t += dt;
      var shut = 0;
      if (blink.t > blink.next) {
        var b = (blink.t - blink.next) / 0.17;
        if (b >= 1) { blink.t = 0; blink.next = Math.random() < 0.2 ? 0.25 : 2 + Math.random() * 3; } else shut = Math.sin(b * Math.PI);
      }
      if (design.eyes) {
        var open = clamp(f.open * (1 - shut), 0, 1.15);
        ['L', 'R'].forEach(function (s, i) {
          var sx = i ? 1 : -1, eye = bone['eye' + s], lid = bone['lid' + s], low = bone['low' + s];
          eye.rotation.set(-f.lookY * 0.45, f.lookX * 0.55, 0);
          if (design.eyes.lids === false) { eye.scale.set(1, Math.max(0.06, open), 1); bone['sock' + s].scale.y *= 1; return; }
          lid.rotation.set(lerp(0.52, design.eyes.wide || -0.85, open) - f.lookY * 0.2 * open, 0, sx * f.tilt * 0.5);
          low.rotation.set(lerp(0.85, 0.5, Math.max(f.low, 1 - open * 2)), 0, 0);
        });
      }
      if (design.brows) ['L', 'R'].forEach(function (s, i) {
        var sx = i ? 1 : -1, br = bone['brow' + s];
        br.position.y += f.brow * (design.brows.lift || 0.07);
        br.rotation.z = sx * f.browTilt * 0.5;
      });
      if (mouth) mouth.set(f);
    };
    rig.faceNow = f;

    // ---------- things that swing ----------
    // Each spring bone's tip chases where it would be if it were stiff, a little late.
    var springs = (design.springs || []).map(function (s) {
      var at = rest[s.b].at;
      return { bone: bone[s.b], tip: new THREE.Vector3(s.tip[0] - at[0], s.tip[1] - at[1], s.tip[2] - at[2]), stiff: s.stiff || 120, damp: s.damp || 10, sag: s.sag || 0,
        at: new THREE.Vector3(), vel: new THREE.Vector3(), started: false };
    });
    var w1 = new THREE.Vector3(), w2 = new THREE.Vector3(), w3 = new THREE.Vector3();
    rig.swing = function (dt) {
      if (!springs.length) return;
      group.updateWorldMatrix(true, false);
      bone.root.updateMatrixWorld(true);
      for (var i = 0; i < springs.length; i++) {
        var s = springs[i], o = s.bone;
        w1.setFromMatrixPosition(o.matrixWorld);                          // the joint
        w2.copy(s.tip).applyMatrix4(o.matrixWorld);                       // where the tip wants to be
        var len = w2.distanceTo(w1);
        if (!s.started || !(dt > 0) || s.at.distanceTo(w2) > len * 3 + 1) { s.at.copy(w2); s.vel.set(0, 0, 0); s.started = true; continue; }
        var n = Math.min(8, Math.ceil(dt * 90)), h = Math.min(dt, 0.1) / n;
        for (var k = 0; k < n; k++) {
          w3.copy(w2).sub(s.at).multiplyScalar(s.stiff);
          w3.y -= s.sag;
          s.vel.addScaledVector(w3, h).multiplyScalar(Math.exp(-s.damp * h));
          s.at.addScaledVector(s.vel, h);
        }
        w3.copy(s.at).sub(w1);
        if (w3.lengthSq() < 1e-8) continue;
        w3.normalize(); w2.sub(w1).normalize();
        if (w3.dot(w2) < 0.2) { w3.addScaledVector(w2, 0.2 - w3.dot(w2)).normalize(); s.at.copy(w1).addScaledVector(w3, len); }     // never folds right over
        q1.setFromUnitVectors(w2, w3);
        o.parent.getWorldQuaternion(q2);
        o.quaternion.premultiply(q1.premultiply(qx.copy(q2).invert()).multiply(q2));
        o.updateMatrixWorld(true);
      }
    };

    // Hangs an object on a bone; its position is given as in the resting pose.
    rig.hold = function (name, obj, at) {
      var r = rest[name].at;
      obj.position.set(at[0] - r[0], at[1] - r[1], at[2] - r[2]);
      bone[name].add(obj);
      return obj;
    };
    // Curls the fingers: 0 relaxed, 1 a fist.
    rig.grip = function (side, k) { bone['grip' + side].rotation.z = (side === 'L' ? 1 : -1) * k * 1.25; };
    rig.repaint = function (pal) { Object.assign(colours, pal); K.paintSculpt(sc, colours, geo.attributes.color.array); geo.attributes.color.needsUpdate = true; };
    rig.dispose = function () { mesh.skeleton.dispose(); kit.dispose(group); };
    rig.begin();
    return rig;
  };

  // A puppet as it stands now, as plain unjointed geometry (to draw with K.clay()).
  K.freeze = function (rig, scale) {
    rig.group.updateMatrixWorld(true);
    rig.mesh.skeleton.update();
    var src = rig.mesh.geometry, n = src.attributes.position.count, P = new Float32Array(n * 3), v = new THREE.Vector3(), g = new THREE.BufferGeometry();
    for (var i = 0; i < n; i++) { rig.mesh.getVertexPosition(i, v); v.multiplyScalar(scale || 1).toArray(P, i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setIndex(src.index);
    ['color', 'surface'].forEach(function (a) { g.setAttribute(a, src.attributes[a].clone()); });
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  };
  K.clay = clayMat;

  // A mouth that lies on the face: a line when shut; open, it shows teeth and a tongue.
  // design.mouth: { at: [x,y], w: half width, h: how far it opens, line: thickness, teeth, curve, over: lumps of the face, k }
  var COLS = 26;
  function makeMouth(design, colours) {
    var o = design.mouth, front = design.mouthFront || (design.mouthFront = depthMap(o));
    var rows = [['lip', 'lip'], ['teeth', 'teeth'], ['mouth', 'mouth'], ['tongue', 'tongue'], ['lip', 'lip']];
    if (!o.teeth) rows.splice(1, 1);
    var n = rows.length * 2 * (COLS + 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = [];
    rows.forEach(function (r, ri) {
      var c = K.linearColor(colours[r[0]]);
      for (var e = 0; e < 2; e++) for (var i = 0; i <= COLS; i++) {
        var v = (ri * 2 + e) * (COLS + 1) + i;
        C[v * 3] = c[0]; C[v * 3 + 1] = c[1]; C[v * 3 + 2] = c[2];
      }
      for (i = 0; i < COLS; i++) { var a = ri * 2 * (COLS + 1) + i, b = a + COLS + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setIndex(I);
    var mesh = new THREE.Mesh(g, lipMat());
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    var was = '';
    function put(row, i, x, y) {
      var v = (row * (COLS + 1) + i) * 3, e = 0.02, z = front(x, y);
      P[v] = x; P[v + 1] = y; P[v + 2] = z + 0.006;
      var gx = (front(x - e, y) - front(x + e, y)) / (2 * e), gy = (front(x, y - e) - front(x, y + e)) / (2 * e), l = Math.hypot(gx, gy, 1);
      N[v] = gx / l; N[v + 1] = gy / l; N[v + 2] = 1 / l;
    }
    return {
      mesh: mesh,
      set: function (f) {
        var key = f.mouth.toFixed(3) + f.smile.toFixed(3) + f.wide.toFixed(3);
        if (key === was) return;
        was = key;
        var open = clamp(f.mouth, 0, 1.2), W = o.w * f.wide * (1 + 0.12 * f.smile - 0.2 * open * (1 - Math.max(0, f.smile)));
        for (var i = 0; i <= COLS; i++) {
          var u = i / COLS * 2 - 1, round = Math.pow(Math.max(0, 1 - u * u), 0.55), x = o.at[0] + u * W;
          var mid = o.at[1] + f.smile * (o.curve || 0.35) * W * (u * u - 0.35);
          var up = mid + open * o.h * 0.22 * round, low = mid - open * o.h * 0.78 * round;
          var line = o.line * (0.35 + 0.65 * Math.pow(Math.max(0, 1 - u * u), 0.35)), gap = up - low;
          var cut = [up + line * 0.5, up - Math.min(gap * 0.5, line * 0.5)];            // the lip line…
          var bottom = low + Math.min(gap * 0.5, line * 0.5), y = [cut[0], cut[1]], top = cut[1];
          if (o.teeth) { var t = Math.max(bottom, top - Math.min(gap * 0.42, o.teeth)); y.push(top, t); top = t; }
          var tg = Math.max(bottom, Math.min(top, low + gap * 0.42 * (1 - u * u * 0.9)));
          y.push(top, tg, tg, bottom, bottom, low - line * 0.5);
          for (var r = 0; r < y.length; r++) put(r, i, x, y[r]);
        }
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      }
    };
  }
  // The face's surface round the mouth, measured once and looked up from then on.
  function depthMap(o) {
    var f = K.frontOf(o.over, o.k), S = 28, x0 = o.at[0] - o.w * 1.5, y0 = o.at[1] - o.h * 1.4 - o.w * 0.6, w = o.w * 3, h = o.h * 2 + o.w * 1.4, Z = [], last = 0;
    for (var j = 0; j <= S; j++) for (var i = 0; i <= S; i++) {
      var z = f(x0 + w * i / S, y0 + h * j / S);
      if (z === null) z = last; else last = z;
      Z.push(z);
    }
    return function (x, y) {
      var a = clamp((x - x0) / w, 0, 0.9999) * S, b = clamp((y - y0) / h, 0, 0.9999) * S, i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * (S + 1) + i;
      return lerp(lerp(Z[k], Z[k + 1], u), lerp(Z[k + S + 1], Z[k + S + 2], u), v);
    };
  }
})(globalThis.QQ = globalThis.QQ || {});
