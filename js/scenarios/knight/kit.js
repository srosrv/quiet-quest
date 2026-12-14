// Low-poly building kit for the Knight's Quest: models are made of simple coloured parts,
// merged into one geometry (vertex colours) so a whole tree or sheep is one draw call.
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
      case 'ball': g = new THREE.IcosahedronGeometry(0.5, 1); break;
      case 'ball0': g = new THREE.IcosahedronGeometry(0.5, 0); break;
      case 'smooth': g = new THREE.SphereGeometry(0.5, 14, 10); break;
      case 'cyl': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 10); break;
      case 'cyl6': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 6); break;
      case 'taper': g = new THREE.CylinderGeometry(0.34, 0.5, 1, 12); break;     // narrower at the top
      case 'cone': g = new THREE.ConeGeometry(0.5, 1, 10); break;
      case 'cone6': g = new THREE.ConeGeometry(0.5, 1, 6); break;
      case 'cone4': g = new THREE.ConeGeometry(0.5, 1, 4); break;
      case 'disc': g = new THREE.CylinderGeometry(0.5, 0.5, 0.05, 16); break;
      case 'torus': g = new THREE.TorusGeometry(0.5, 0.12, 6, 16); break;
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

  // Merges parts into one non-indexed geometry with per-vertex colours.
  kit.merge = function (parts) {
    var pos = [], nor = [], col = [], c = new THREE.Color();
    var nm = new THREE.Matrix3(), v = new THREE.Vector3();
    parts.forEach(function (pt) {
      var src = typeof pt.g === 'string' ? kit.geo(pt.g) : pt.g;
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

  // One material for everything vertex-coloured (flat, storybook shading).
  var mats = {};
  kit.mat = function (key) {
    key = key || 'flat';
    if (mats[key]) return mats[key];
    var m;
    if (key === 'flat') m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    else if (key === 'smooth') m = new THREE.MeshLambertMaterial({ vertexColors: true });
    else if (key === 'glow') m = new THREE.MeshBasicMaterial({ vertexColors: true });
    m.userData.shared = true;
    return (mats[key] = m);
  };

  kit.mesh = function (parts, matKey) { return new THREE.Mesh(kit.merge(parts), kit.mat(matKey)); };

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
