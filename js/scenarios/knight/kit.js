// Building kit for the Knight's Quest's code-built models: smooth coloured parts, merged into one
// geometry (vertex colours) so a whole troublemaker or sheep is one draw call.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit = {};

  var tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();

  // Shared primitive geometries (never disposed).
  var G = {};
  kit.geo = function (name) {
    if (G[name]) return G[name];
    var g;
    switch (name) {
      case 'box': g = new THREE.BoxGeometry(1, 1, 1); break;
      case 'ball': g = new THREE.IcosahedronGeometry(0.5, 3); break;
      case 'ball0': g = new THREE.IcosahedronGeometry(0.5, 1); break;          // small round bits (smooth-shaded, 80 triangles)
      case 'round': g = new THREE.IcosahedronGeometry(0.5, 2); break;          // character parts: round outline, 320 triangles
      case 'smooth': g = new THREE.SphereGeometry(0.5, 32, 20); break;
      case 'cyl': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 24); break;
      case 'cyl6': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 14); break;
      case 'taper': g = new THREE.CylinderGeometry(0.34, 0.5, 1, 24); break;     // narrower at the top
      case 'cone': g = new THREE.ConeGeometry(0.5, 1, 24); break;
      case 'cone6': g = new THREE.ConeGeometry(0.5, 1, 12); break;
      case 'cone4': g = new THREE.ConeGeometry(0.5, 1, 4); break;
      case 'disc': g = new THREE.CylinderGeometry(0.5, 0.5, 0.05, 32); break;
      case 'torus': g = new THREE.TorusGeometry(0.5, 0.12, 10, 28); break;
      case 'plane': g = new THREE.PlaneGeometry(1, 1); break;
      default: throw new Error('no kit geometry ' + name);
    }
    g.userData.shared = true;
    G[name] = g;
    return g;
  };

  // A part: { g: 'box' | geometry, c: colour, p: [x,y,z], s: [sx,sy,sz] | number, r: [rx,ry,rz] }
  function partMatrix(pt) {
    var s = pt.s === undefined ? 1 : pt.s;
    if (typeof s === 'number') tmpS.set(s, s, s); else tmpS.set(s[0], s[1], s[2]);
    var p = pt.p || [0, 0, 0], r = pt.r || [0, 0, 0];
    tmpP.set(p[0], p[1], p[2]);
    tmpQ.setFromEuler(tmpE.set(r[0], r[1], r[2]));
    return tmpM.compose(tmpP, tmpQ, tmpS);
  }
  kit.partMatrix = partMatrix;

  // Small round bits (eyes, buttons, noses) don't need a fine sphere: under 22 cm they get a
  // 320-triangle one, under 6 cm an 80-triangle one. Nobody can tell, and it saves a lot.
  function shapeFor(pt) {
    if (typeof pt.g !== 'string') return pt.g;
    if (pt.g === 'smooth' || pt.g === 'ball' || pt.g === 'round') {
      var s = pt.s === undefined ? 1 : pt.s, big = typeof s === 'number' ? s : Math.max(s[0], s[1], s[2]);
      if (big < 0.06) return kit.geo('ball0');
      if (big < 0.22) return kit.geo('round');
    }
    return kit.geo(pt.g);
  }
  kit.shapeFor = shapeFor;

  // Merges parts into one non-indexed geometry with per-vertex colours.
  kit.merge = function (parts) {
    var pos = [], nor = [], col = [], c = new THREE.Color();
    var nm = new THREE.Matrix3(), v = new THREE.Vector3();
    parts.forEach(function (pt) {
      var src = shapeFor(pt);
      var g = src.index ? src.toNonIndexed() : src;
      var m = partMatrix(pt);
      nm.getNormalMatrix(m);
      c.set(pt.c);
      var P = g.attributes.position, N = g.attributes.normal;
      for (var i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
        col.push(c.r, c.g, c.b);
      }
      if (g !== src) g.dispose();
    });
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
  };

  // Like merge, plus texture coordinates in metres / tile, so a texture repeats every `tile` metres
  // whatever the part's size. Box faces map flat (heights are absolute, so brick courses line up
  // from part to part); round parts wrap round their sides, with a whole number of repeats.
  // A part may carry uv: false to be left plain (it takes a texture corner).
  kit.mergeUV = function (parts, tile) {
    var pos = [], nor = [], col = [], uvs = [], c = new THREE.Color();
    var nm = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3();
    parts.forEach(function (pt) {
      var kind = typeof pt.g === 'string' ? pt.g : 'custom';
      var src = typeof pt.g === 'string' ? kit.geo(pt.g) : pt.g;
      var g = src.index ? src.toNonIndexed() : src;
      var sc = pt.s === undefined ? 1 : pt.s, S = pt.uvSize || (typeof sc === 'number' ? [sc, sc, sc] : sc);   // uvSize: a ready-made shape's real size
      var P0 = pt.p || [0, 0, 0];
      var m = partMatrix(pt);
      nm.getNormalMatrix(m);
      c.set(pt.c);
      var P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      var flat = kind === 'box' || pt.uv === 'flat';
      var around = Math.max(1, Math.round(Math.PI * S[0] / tile)) * tile;          // circumference, whole repeats
      var slant = kind.indexOf('cone') === 0 ? Math.hypot(S[1], S[0] / 2) : S[1];
      for (var i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
        var u = 0, w = 0;
        if (pt.uv === false) { u = 0; w = 0; }
        else if (flat) {
          var ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
          if (ax >= ay && ax >= az) { u = v.z * S[2] + P0[0] + P0[2]; w = v.y * S[1] + P0[1]; }
          else if (ay >= az) { u = v.x * S[0] + P0[0]; w = v.z * S[2] + P0[2]; }
          else { u = v.x * S[0] + P0[0] + P0[2]; w = v.y * S[1] + P0[1]; }
        } else if (Math.abs(n.y) > 0.95 && kind !== 'custom' && kind.indexOf('cone') !== 0) {
          u = v.x * S[0]; w = v.z * S[2];                                             // a cylinder's flat end
        } else if (U) {
          u = U.getX(i) * around; w = U.getY(i) * slant + P0[1] - S[1] / 2;
        }
        uvs.push(u / tile, w / tile);
        v.applyMatrix4(m); pos.push(v.x, v.y, v.z);
        n.applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z);
        col.push(c.r, c.g, c.b);
      }
      if (g !== src) g.dispose();
    });
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    out.computeBoundingSphere();
    return out;
  };

  // Shared materials for everything vertex-coloured. 'flat' and 'smooth' are now the same smooth,
  // softly lit surface (the names stay so older parts keep working); 'metal' is for armour.
  var mats = {};
  kit.mat = function (key) {
    key = key || 'flat';
    if (mats[key]) return mats[key];
    var m;
    if (key === 'flat' || key === 'smooth') m = mats.flat || mats.smooth || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
    else if (key === 'metal') m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75 });
    else if (key === 'glow') m = new THREE.MeshBasicMaterial({ vertexColors: true });
    m.userData.shared = true;
    return (mats[key] = m);
  };

  kit.mesh = function (parts, matKey) {
    var m = new THREE.Mesh(kit.merge(parts), kit.mat(matKey));
    m.castShadow = m.receiveShadow = matKey !== 'glow';
    return m;
  };

  // A part spanning from point a to point b, r thick at a (default 'taper': two-thirds as thick at b;
  // pass 'cyl' for an even thickness).
  var segUp = new THREE.Vector3(0, 1, 0), segDir = new THREE.Vector3(), segQ = new THREE.Quaternion(), segE = new THREE.Euler();
  kit.seg = function (c, a, b, r, g) {
    segDir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    var len = segDir.length();
    segQ.setFromUnitVectors(segUp, segDir.multiplyScalar(1 / len));
    segE.setFromQuaternion(segQ);
    return { g: g || 'taper', c: c, p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], s: [r * 2, len, r * 2], r: [segE.x, segE.y, segE.z] };
  };

  // An InstancedMesh of a merged model, with room for `count` copies.
  kit.instanced = function (parts, count, matKey) {
    var im = new THREE.InstancedMesh(kit.merge(parts), kit.mat(matKey), count);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    im.castShadow = im.receiveShadow = true;
    return im;
  };
  kit.setInstance = function (im, i, x, y, z, rotY, sx, sy, sz) {
    tmpS.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
    tmpQ.setFromEuler(tmpE.set(0, rotY || 0, 0));
    tmpP.set(x, y, z);
    im.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS));
  };

  // Frees what an object owns, keeping shared geometry, materials and textures.
  kit.dispose = function (obj) {
    if (!obj) return;
    obj.traverse(function (o) {
      if (o.isInstancedMesh) o.dispose();                    // frees its per-copy placement buffers
      if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
      if (o.geometry && !o.isSprite && !o.geometry.userData.shared) o.geometry.dispose();   // sprites share one geometry
      var ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach(function (m) {
        if (m.userData.shared) return;
        if (m.map && !m.map.userData.shared) m.map.dispose();
        if (m.uniforms) Object.keys(m.uniforms).forEach(function (k) {
          var v = m.uniforms[k].value;
          if (v && v.isTexture && !v.userData.shared) v.dispose();
        });
        m.dispose();
      });
    });
  };

  // A soft round dot texture for glowing points (fireflies, sparkles, music notes' glow).
  var dotTex = null;
  kit.dot = function () {
    if (dotTex) return dotTex;
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.3, 'rgba(255,255,255,0.7)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    dotTex = new THREE.CanvasTexture(c);
    dotTex.colorSpace = THREE.SRGBColorSpace;
    dotTex.userData.shared = true;
    return dotTex;
  };

  // An arrow-shaped wooden signboard with words on it, pointing along +x, `w` metres long.
  kit.sign = function (words, w, colour) {
    var h = w * 0.21, c = document.createElement('canvas');
    c.width = 512; c.height = 112;
    var x = c.getContext('2d');
    x.fillStyle = colour || '#b98a55'; x.fillRect(0, 0, 512, 112);
    x.strokeStyle = 'rgba(90,58,28,0.35)'; x.lineWidth = 3;
    for (var n = 0; n < 5; n++) { x.beginPath(); x.moveTo(0, 12 + n * 23); x.bezierCurveTo(170, 4 + n * 24, 340, 22 + n * 22, 512, 12 + n * 23); x.stroke(); }
    var size = 62;
    do { x.font = '800 ' + size + 'px "Trebuchet MS", sans-serif'; size -= 3; } while (x.measureText(words).width > 430 && size > 20);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#3a2412';
    x.fillText(words, 238, 60);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    var l = w / 2, t = w * 0.13, v = function (a, b) { return new THREE.Vector2(a, b); };
    var g = new THREE.ExtrudeGeometry(new THREE.Shape([v(l, 0), v(l - t, h / 2), v(-l, h / 2), v(-l, -h / 2), v(l - t, -h / 2)]), { depth: w * 0.026, bevelEnabled: false });
    var uv = g.attributes.uv, P = g.attributes.position, N = g.attributes.normal;
    for (var q = 0; q < uv.count; q++) {                  // the words read the right way round on both faces
      var u = (P.getX(q) + l) / w;
      uv.setXY(q, N.getZ(q) < -0.5 ? 1 - u : u, (P.getY(q) + h / 2) / h);
    }
    g.translate(0, 0, -w * 0.013);
    var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  // Soap bubbles: clear in the middle, rainbow-tinted toward the rim, with a bright window reflection.
  var bubbleMat = null;
  kit.bubbleMat = function () {
    if (bubbleMat) return bubbleMat;
    bubbleMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP;\n#include <common>\nvoid main() { vec4 m = vec4(position, 1.0); vec3 n = normal;\n#ifdef USE_INSTANCING\n m = instanceMatrix * m; n = mat3(instanceMatrix) * n;\n#endif\n' +
        'm = modelViewMatrix * m; vN = normalize(normalMatrix * n); vV = normalize(-m.xyz); vP = position; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main() { vec3 n = normalize(vN); float rim = 1.0 - max(0.0, dot(n, vV));' +
        'vec3 film = 0.62 + 0.38 * cos(6.2831 * (rim * 1.3 + vP.y * 0.5 + vec3(0.0, 0.33, 0.67)));' +
        'float shine = smoothstep(0.93, 0.97, dot(n, normalize(vec3(-0.45, 0.6, 0.65)))) + 0.5 * smoothstep(0.96, 0.99, dot(n, normalize(vec3(0.5, -0.55, 0.65))));' +
        'gl_FragColor = vec4(mix(film, vec3(1.0), min(1.0, shine)), min(0.95, 0.1 + 0.75 * pow(rim, 2.2) + shine)); }'
    });
    bubbleMat.userData.shared = true;
    return bubbleMat;
  };

  // A small canvas sprite texture of a glyph (♪, z, ✦…), cached.
  var glyphs = {};
  kit.glyph = function (ch, color) {
    var key = ch + color;
    if (glyphs[key]) return glyphs[key];
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d');
    g.font = 'bold 48px sans-serif';
    var w = g.measureText(ch).width;                  // short words ("hee") shrink to fit
    if (w > 56) g.font = 'bold ' + Math.floor(48 * 56 / w) + 'px sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 6; g.strokeStyle = 'rgba(40,30,60,0.55)';
    g.strokeText(ch, 32, 34);
    g.fillStyle = color;
    g.fillText(ch, 32, 34);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.userData.shared = true;
    return (glyphs[key] = t);
  };

  kit.ease = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  kit.lerp = function (a, b, k) { return a + (b - a) * k; };
})(globalThis.QQ = globalThis.QQ || {});
