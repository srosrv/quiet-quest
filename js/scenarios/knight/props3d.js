// Building pieces for courtyards and castles: planks with worn edges, rings of cut stone, rippling
// water, planked doors, waving cloth, striped hats, ladders, pies-and-cakes sort of shapes.
// Most return kit parts ({ g, c, p, s, r }) to merge into one mesh.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;
  var B = K.build = {};

  function V2(x, y) { return new THREE.Vector2(x, y); }
  B.shade = function (c, k) { return '#' + new THREE.Color(c).multiplyScalar(k).getHexString(); };
  B.mix = function (a, b, k) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(); };
  B.lathe = function (profile, n, smooth) {
    var pts = profile.map(function (p) { return V2(Math.max(0.0005, p[0]), p[1]); });
    if (smooth) pts = new THREE.SplineCurve(pts).getPoints(smooth);
    return new THREE.LatheGeometry(pts, n || 32);
  };

  // A plank (or any block) with its edges knocked off, middle at the origin.
  K.board = B.board = function (w, h, d, edge) {
    var e = edge || 0.01, g = new THREE.ExtrudeGeometry(new THREE.Shape([V2(-w / 2 + e, -h / 2 + e), V2(w / 2 - e, -h / 2 + e), V2(w / 2 - e, h / 2 - e), V2(-w / 2 + e, h / 2 - e)]),
      { depth: d - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 1 });
    return g.translate(0, 0, -d / 2 + e);
  };

  // One curved block of a stone ring: from radius r0 to r1, `a` radians round, `h` high, sitting at y 0,
  // middle of the block toward +z.
  function wedge(r0, r1, a, h, e) {
    var s = new THREE.Shape(), n = 5, i, q;
    for (i = 0; i <= n; i++) { q = -a / 2 + a * i / n; s[i ? 'lineTo' : 'moveTo'](Math.sin(q) * (r1 - e), Math.cos(q) * (r1 - e)); }
    for (i = n; i >= 0; i--) { q = -a / 2 + a * i / n; s.lineTo(Math.sin(q) * (r0 + e), Math.cos(q) * (r0 + e)); }
    var g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e * 0.8, bevelSegments: 2, curveSegments: 1 });
    // The shape lies in x-y and is pushed along z: stand it up so y is up.
    return g.rotateX(Math.PI / 2).translate(0, h - e, 0);
  }
  // A course of blocks. o: { r0, r1, y, h, n, c, r: dice, turn, rough: how uneven }
  B.ring = function (o) {
    var a = Math.PI * 2 / o.n, g = wedge(o.r0, o.r1, a - 0.035 / o.r1, o.h, Math.min(0.045, o.h * 0.16)), out = [];
    for (var i = 0; i < o.n; i++) {
      var k = o.rough === undefined ? 1 : o.rough, wob = 1 + (o.r.next() - 0.5) * 0.035 * k;
      out.push({ g: g, c: B.shade(o.c, 0.86 + o.r.next() * 0.2), p: [0, o.y + (o.r.next() - 0.5) * 0.012 * k, 0], s: [wob, 1, wob], r: [0, a * (i + (o.turn || 0)), 0] });
    }
    return out;
  };

  // ---------- water (and jelly) ----------
  // Everything that ripples or waves shares one clock, moved on by whichever scene is showing.
  B.clock = { value: 0 };
  B.waterMat = function (color, o) {
    o = o || {};
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: o.rough || 0.08, metalness: 0, transparent: o.opacity !== undefined, opacity: o.opacity === undefined ? 1 : o.opacity });
    var fine = (o.scale || 1).toFixed(3), tall = (o.height || 0.5).toFixed(3), rim = o.rim ? o.rim.toFixed(3) : null;
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = B.clock;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPool;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPool = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vPool;\n' +
          'vec2 ripple(vec2 p, float t) { vec2 g = vec2(0.0);\n' +
          '  g += vec2(0.8, 0.6) * cos(dot(p, vec2(0.8, 0.6)) * 3.1 + t * 1.3) * 0.5; g += vec2(-0.5, 0.87) * cos(dot(p, vec2(-0.5, 0.87)) * 5.3 + t * 1.9) * 0.34;\n' +
          '  g += vec2(0.2, -0.98) * cos(dot(p, vec2(0.2, -0.98)) * 8.7 - t * 2.4) * 0.22; g += vec2(-0.93, -0.36) * cos(dot(p, vec2(-0.93, -0.36)) * 13.0 + t * 3.1) * 0.15; return g; }')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec2 wave = ripple(vPool.xz * ' + fine + ', uTime) * ' + tall + ' * (1.0 - smoothstep(30.0, 160.0, length(vViewPosition)) * 0.85);\n' +
          'normal = normalize(normal + mat3(viewMatrix) * vec3(-wave.x, 0.0, -wave.y) * 0.35);')
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec2 lap = ripple(vPool.xz * ' + fine + ' * 0.6, uTime * 0.7);\ndiffuseColor.rgb *= 0.92 + 0.16 * lap.x;\n' +
          (rim ? 'float edgeIn = length(vPool.xz) / ' + rim + ';\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.97, 1.0), 0.55 * smoothstep(0.93 + 0.02 * lap.y, 0.99, edgeIn));' : ''));
    };
    m.customProgramCacheKey = function () { return 'qq-water ' + fine + ' ' + tall + ' ' + rim; };
    return m;
  };
  // A round pool of it.
  B.pool = function (radius, color, y, o) {
    var m = new THREE.Mesh(new THREE.CircleGeometry(radius, 48).rotateX(-Math.PI / 2), B.waterMat(color, Object.assign({ rim: radius, scale: 1.6 }, o)));
    m.position.y = y;
    m.receiveShadow = true;
    return m;
  };
  // Glossy see-through stuff that wobbles all over.
  B.jellyMat = function (color, wobble) {
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: 0.07, emissive: new THREE.Color(color).multiplyScalar(0.22), transparent: true, opacity: 0.86 });
    var w = (wobble || 0.05).toFixed(3);
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = B.clock;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * ' + w + ' * (sin(position.x * 3.0 + uTime * 6.5) * cos(position.z * 3.4 - uTime * 5.2) + 0.6 * sin(position.y * 6.0 - uTime * 8.0));');
    };
    m.customProgramCacheKey = function () { return 'qq-jelly ' + w; };
    return m;
  };

  // ---------- cloth ----------
  // A flag flying along +x from its pole at x 0, hung from y 0 downward. tail: how deep the swallow tail is.
  var clothMats = {};
  function clothMat(color, flap) {
    var key = color + flap;
    if (clothMats[key]) return clothMats[key];
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: 0.85, side: THREE.DoubleSide });
    m.userData.shared = true;
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = B.clock;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nvec2 flutter(float x, float y, float k) { float a = x * 4.2 - uTime * ' + (5.2 * flap).toFixed(2) + ' + k + y * 0.9; return vec2(sin(a) * 0.17, cos(a) * 0.17 * 4.2) * min(1.0, x * 1.3); }')
        .replace('#include <beginnormal_vertex>', 'float place = modelMatrix[3][0] * 1.7 + modelMatrix[3][2];\nvec2 fl = flutter(position.x, position.y, place);\nvec3 objectNormal = normalize(vec3(-fl.y, 0.0, 1.0));\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
        .replace('#include <begin_vertex>', 'vec3 transformed = position;\ntransformed.z += fl.x;\ntransformed.y -= position.x * 0.07;');
    };
    m.customProgramCacheKey = function () { return 'qq-cloth ' + flap; };
    return (clothMats[key] = m);
  }
  B.flag = function (w, h, color, tail, flap) {
    var X = 14, Y = 5, P = [], I = [], g = new THREE.BufferGeometry();
    for (var j = 0; j <= Y; j++) for (var i = 0; i <= X; i++) { var v = j / Y, u = i / X; P.push(u * w * (1 - (tail || 0) * (1 - Math.abs(v - 0.5) * 2)), -v * h, 0); }
    for (j = 0; j < Y; j++) for (i = 0; i < X; i++) { var a = j * (X + 1) + i, b = a + X + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    var m = new THREE.Mesh(g, clothMat(color, flap || 1));
    m.castShadow = true;
    return m;
  };
  // A pole with a gold ball on top and its flag, standing on the origin.
  B.flagpole = function (color, tall, w, h) {
    var g = new THREE.Group(), f = B.flag(w || 1.5, h || 0.85, color, 0.28);
    tall = tall || 2.1;
    g.add(kit.mesh([{ g: 'cyl6', c: '#6a5038', p: [0, tall / 2, 0], s: [0.09, tall, 0.09] }, { g: 'round', c: '#f2c94c', p: [0, tall + 0.06, 0], s: 0.2 }]));
    f.position.set(0.04, tall - 0.06, 0);
    g.add(f);
    return g;
  };

  // ---------- doors, ladders, bunting ----------
  // Tall double doors of planks under a round arch, with iron bands and rings, in a stone surround.
  // Front faces +z, standing on the origin. w: width of the opening, h: to the top of the arch.
  B.doorway = function (w, h, o) {
    var out = [], R = w / 2, spring = h - R, n = 4, wood = o.wood || '#7a4f2c', pw = R / n, depth = 0.14, i;
    [-1, 1].forEach(function (sx) {
      for (i = 0; i < n; i++) {
        var x0 = i * pw + 0.012, x1 = (i + 1) * pw - 0.012, s = new THREE.Shape(), k;
        s.moveTo(x0, 0); s.lineTo(x1, 0);
        for (k = 0; k <= 4; k++) { var x = x1 + (x0 - x1) * k / 4; s.lineTo(x, spring + Math.sqrt(Math.max(0, (R - 0.02) * (R - 0.02) - x * x))); }
        var g = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.01, bevelSegments: 1, curveSegments: 1 });
        out.push({ g: g, c: B.shade(wood, 0.85 + o.r.next() * 0.28), s: [1, 1, 1], p: [0, 0.02, 0], r: [0, sx > 0 ? 0 : Math.PI, 0] });
        if (sx < 0) out[out.length - 1].p[2] = depth;            // turned round: bring it back level
      }
      [0.16, 0.5, 0.82].forEach(function (f) {
        var y = f * spring + 0.1;
        out.push({ g: K.board(R * 0.86, h * 0.032, 0.05, 0.008), c: '#3a3638', p: [sx * R * 0.53, y, depth + 0.03] }, { g: 'round', c: '#3a3638', p: [sx * R * 0.1, y, depth + 0.04], s: [h * 0.05, h * 0.05, 0.05] });
        for (var b = 0; b < 4; b++) out.push({ g: 'ball0', c: '#5a5658', p: [sx * R * (0.24 + b * 0.2), y, depth + 0.06], s: 0.06 });
      });
      out.push({ g: new THREE.TorusGeometry(h * 0.034, h * 0.008, 8, 20), c: '#c9a23a', p: [sx * R * 0.16, h * 0.36, depth + 0.08] }, { g: 'round', c: '#c9a23a', p: [sx * R * 0.16, h * 0.395, depth + 0.07], s: h * 0.028 });
    });
    out.push({ g: K.board(0.05, spring, 0.05, 0.008), c: B.shade(wood, 0.6), p: [0, spring / 2, depth + 0.01] });
    // Stone jambs, then blocks fanning over the arch with a keystone.
    var c = o.stone, T = o.thick || 0.5, jn = Math.max(2, Math.round(spring / 0.62));
    [-1, 1].forEach(function (sx) {
      for (i = 0; i < jn; i++) out.push({ g: K.board(T + (i % 2 ? 0.14 : 0), spring / jn - 0.025, 0.42, 0.035), c: B.shade(c, 0.84 + o.r.next() * 0.2), p: [sx * (R + T / 2 + (i % 2 ? 0.07 : 0)), (i + 0.5) * spring / jn, 0.1] });
    });
    var vn = 9, a = Math.PI / vn, block = wedge(R + 0.015, R + T, a - 0.03, 0.42, 0.035).rotateX(-Math.PI / 2);
    for (i = 0; i < vn; i++) {
      var key = i === (vn - 1) / 2;
      out.push({ g: block, c: B.shade(c, key ? 1.08 : 0.84 + o.r.next() * 0.2), p: [0, spring, key ? 0.37 : 0.31], s: key ? [1.06, 1.06, 1] : 1, r: [0, 0, Math.PI / 2 - a * (i + 0.5)] });
    }
    return out;
  };
  // From p to q, rails `w` apart sideways (along x), with round rungs.
  B.ladder = function (p, q, w, c) {
    var len = Math.hypot(q[1] - p[1], q[2] - p[2], q[0] - p[0]), n = Math.floor(len / 0.42), out = [];
    [-1, 1].forEach(function (sx) { out.push(kit.seg(c, [p[0] + sx * w / 2, p[1], p[2]], [q[0] + sx * w / 2, q[1], q[2]], 0.055, 'cyl6')); });
    for (var i = 1; i < n; i++) {
      var k = i / n, x = kit.lerp(p[0], q[0], k), y = kit.lerp(p[1], q[1], k), z = kit.lerp(p[2], q[2], k);
      out.push(kit.seg(B.shade(c, i % 2 ? 1.1 : 0.95), [x - w / 2, y, z], [x + w / 2, y, z], 0.034, 'cyl6'));
    }
    return out;
  };
  // Little triangular flags along a sagging string.
  B.bunting = function (p, q, n, colours, sag) {
    var out = [], tri = new THREE.ExtrudeGeometry(new THREE.Shape([V2(-0.2, 0), V2(0.2, 0), V2(0, -0.42)]), { depth: 0.012, bevelEnabled: false }), last = p;
    for (var i = 1; i <= n; i++) {
      var k = i / n, s = -sag * 4 * k * (1 - k), at = [kit.lerp(p[0], q[0], k), kit.lerp(p[1], q[1], k) + s, kit.lerp(p[2], q[2], k)], mid = [(at[0] + last[0]) / 2, (at[1] + last[1]) / 2, (at[2] + last[2]) / 2];
      out.push(kit.seg('#f4ead2', last, at, 0.012, 'cyl6'), { g: tri, c: colours[i % colours.length], p: mid, r: [0.12 * Math.sin(i * 2.1), -Math.atan2(at[2] - last[2], at[0] - last[0]), Math.atan2(at[1] - last[1], Math.hypot(at[0] - last[0], at[2] - last[2])) * 0.6] });
      last = at;
    }
    return out;
  };
  // A very tall, very silly, striped hat standing on its brim.
  B.hat = function (a, b, tall, lean) {
    var out = [{ g: B.lathe([[0.2, 0], [0.4, 0], [0.43, 0.025], [0.4, 0.05], [0.2, 0.06]], 28), c: a }], n = 6, y = 0.03, x = 0;
    for (var i = 0; i < n; i++) {
      var h = tall / n, r0 = 0.235 + 0.012 * i;
      out.push({ g: B.lathe([[r0 - 0.02, 0], [r0 + 0.012, h * 0.2], [r0 + 0.02, h * 0.5], [r0 + 0.012, h * 0.82], [r0 - 0.015, h], [0.001, h]], 24), c: i % 2 ? b : a, p: [x, y, 0], r: [0, 0, -lean * i * 0.5] });
      x += Math.sin(lean * i * 0.5) * h; y += Math.cos(lean * i * 0.5) * h;
    }
    out.push({ g: 'round', c: b, p: [x + Math.sin(lean * 3) * 0.12, y + 0.12, 0], s: 0.3 });
    return out;
  };
  // A low soft heap (snow, or turf) with a wandering edge, r across from its middle, sunk a touch
  // so its rim melts into the ground.
  B.mound = function (r, h, dice) {
    var g = B.lathe([[r, -0.05], [r * 0.93, h * 0.12], [r * 0.78, h * 0.42], [r * 0.5, h * 0.8], [r * 0.2, h * 0.98], [0, h]], 40, 14), P = g.attributes.position;
    var a1 = dice.range(0, 6), a2 = dice.range(0, 6), a3 = dice.range(0, 6);
    for (var i = 0; i < P.count; i++) {
      var x = P.getX(i), z = P.getZ(i), a = Math.atan2(x, z), k = 1 + 0.12 * Math.sin(a * 2 + a1) + 0.07 * Math.sin(a * 3 + a2) + 0.045 * Math.sin(a * 5 + a3);
      P.setXYZ(i, x * k, P.getY(i) * (1 + 0.18 * Math.sin(x * 2.1 + a1) * Math.cos(z * 1.9 + a2)), z * k);
    }
    g.computeVertexNormals();
    return g;
  };
  // A little daisy on a stem, standing on the origin.
  B.daisy = function (c, dice) {
    var h = dice.range(0.3, 0.5), lean = dice.range(-0.15, 0.15), out = [kit.seg('#4f8a3a', [0, 0, 0], [lean, h, 0.04], 0.014, 'cyl6'), { g: 'round', c: '#ffc93a', p: [lean, h + 0.015, 0.05], s: [0.075, 0.05, 0.075] }];
    for (var i = 0; i < 6; i++) { var a = i * 1.0472; out.push({ g: 'round', c: c, p: [lean + Math.sin(a) * 0.07, h, 0.05 + Math.cos(a) * 0.07], s: [0.06, 0.022, 0.1], r: [0, a, 0] }); }
    [-1, 1].forEach(function (sx) { out.push({ g: 'round', c: '#5fa044', p: [sx * 0.06, h * 0.35, 0.02], s: [0.13, 0.02, 0.05], r: [0, 0.4, sx * 0.5] }); });
    return out;
  };
  // Moves parts bodily: turned about y, scaled, then placed.
  B.put = function (parts, at, turn, s) {
    var M = new THREE.Matrix4().compose(new THREE.Vector3(at[0], at[1], at[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(turn && turn.length ? turn[0] : 0, turn && turn.length ? turn[1] : turn || 0, turn && turn.length ? turn[2] : 0)), new THREE.Vector3(1, 1, 1).multiplyScalar(s || 1));
    return parts.map(function (pt) {
      var g = kit.shapeFor(pt).clone().applyMatrix4(kit.partMatrix(pt)).applyMatrix4(M);
      return { g: g, c: pt.c };
    });
  };
  // A wooden tub or bucket made of staves with two hoops.
  B.tub = function (r0, r1, h, c, hoop) {
    var out = [], n = 16, a = Math.PI * 2 / n;
    for (var i = 0; i < n; i++) {
      var q = i * a, s = new THREE.Shape([V2(-r0 * Math.tan(a / 2) * 0.96, 0), V2(r0 * Math.tan(a / 2) * 0.96, 0), V2(r1 * Math.tan(a / 2) * 0.96, h), V2(-r1 * Math.tan(a / 2) * 0.96, h)]);
      var g = new THREE.ExtrudeGeometry(s, { depth: 0.05 * Math.max(0.6, h), bevelEnabled: false });
      out.push({ g: g, c: B.shade(c, i % 3 ? 1 : 0.86), p: [Math.sin(q) * (r0 - 0.05 * h), 0, Math.cos(q) * (r0 - 0.05 * h)], r: [Math.atan2(r1 - r0, h), q, 0] });
      out[out.length - 1].r = [0, q, 0];
      g.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.atan2(r1 - r0, h)));
    }
    [0.2, 0.78].forEach(function (k) { out.push({ g: new THREE.TorusGeometry(kit.lerp(r0, r1, k) + 0.012, 0.022 * Math.max(0.7, h), 8, 40), c: hoop || '#5a5658', p: [0, h * k, 0], s: [1, 1, 1.5], r: [Math.PI / 2, 0, 0] }); });
    out.push({ g: 'cyl', c: B.shade(c, 0.7), p: [0, 0.04, 0], s: [r0 * 1.9, 0.06, r0 * 1.9] });
    return out;
  };
})(globalThis.QQ = globalThis.QQ || {});
