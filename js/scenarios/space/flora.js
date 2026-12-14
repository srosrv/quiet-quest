// Alien plants and scenery for each planet's surface.
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  var mats = {};
  function mat(color, glow, extra) {
    var k = color + (glow ? '!' : '') + (extra ? JSON.stringify(extra) : '');
    if (!mats[k]) { mats[k] = S.creatures.toon(color, glow, extra); mats[k].userData.shared = true; }
    return mats[k];
  }
  function geo(key, make) { return S.creatures.shared('flora:' + key, make); }
  function sphere() { return geo('sphere', function () { return new THREE.SphereGeometry(1, 16, 12); }); }
  function cap() { return geo('cap', function () { return new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); }); }
  function cyl() { return geo('cyl', function () { var g = new THREE.CylinderGeometry(0.85, 1, 1, 10); g.translate(0, 0.5, 0); return g; }); }
  function cone() { return geo('cone', function () { var g = new THREE.ConeGeometry(1, 1, 8); g.translate(0, 0.5, 0); return g; }); }
  function crystal() { return geo('crystal', function () { var g = new THREE.OctahedronGeometry(1, 0); g.scale(0.35, 1, 0.35); g.translate(0, 0.8, 0); return g; }); }

  function mesh(g, m, x, y, z, sx, sy, sz) {
    var o = new THREE.Mesh(g, m);
    o.position.set(x || 0, y || 0, z || 0);
    o.scale.set(sx || 1, sy === undefined ? (sx || 1) : sy, sz === undefined ? (sx || 1) : sz);
    return o;
  }

  // Random spot in a ring around the centre, sitting on the terrain. Avoids
  // the ring the camera circles on (radius ~15) so nothing blocks the view.
  function spot(r, H, rMin, rMax) {
    var a = r.range(0, Math.PI * 2), d = Math.sqrt(r.range(rMin * rMin, rMax * rMax));
    for (var tries = 0; tries < 8 && d > 11.5 && d < 19; tries++) d = Math.sqrt(r.range(rMin * rMin, rMax * rMax));
    var x = Math.sin(a) * d, z = Math.cos(a) * d;
    return { x: x, z: z, y: H(x, z) };
  }

  function mushroom(r, H, palette, p, scale, glow) {
    var g = new THREE.Group();
    var h = scale * r.range(0.8, 1.3), w = scale * r.range(0.12, 0.2);
    g.add(mesh(cyl(), mat('#fff3d6', false), 0, 0, 0, w, h, w));
    var capColor = r.pick(palette);
    var cr = scale * r.range(0.45, 0.75);
    g.add(mesh(cap(), mat(capColor, glow), 0, h * 0.95, 0, cr, cr * 0.55, cr));
    g.add(mesh(sphere(), mat('#fff3d6', false), 0, h * 0.95, 0, cr * 0.98, cr * 0.08, cr * 0.98));
    var spots = scale > 3 ? r.int(3, 7) : 0;
    for (var i = 0; i < spots; i++) {
      var a = r.range(0, Math.PI * 2), e = r.range(0.25, 1.2);
      var sx = Math.sin(a) * Math.cos(e) * cr, sz = Math.cos(a) * Math.cos(e) * cr, sy = Math.sin(e) * cr * 0.55;
      g.add(mesh(sphere(), mat('#ffffff', glow), sx, h * 0.95 + sy, sz, cr * 0.1));
    }
    g.position.set(p.x, p.y - 0.1, p.z);
    g.rotation.set(r.range(-0.08, 0.08), r.range(0, 6.28), r.range(-0.08, 0.08));
    return g;
  }

  function tufts(group, r, H, color, count, rMax) {
    var im = new THREE.InstancedMesh(cone(), mat(color, false), count);
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (var i = 0; i < count; i++) {
      var p = spot(r, H, 2, rMax);
      e.set(r.range(-0.3, 0.3), 0, r.range(-0.3, 0.3));
      q.setFromEuler(e);
      var k = r.range(0.15, 0.35);
      m4.compose(v.set(p.x, p.y - 0.05, p.z), q, s.set(k * 0.5, k * 2.2, k * 0.5));
      im.setMatrixAt(i, m4);
    }
    group.add(im);
  }

  function flowerField(group, r, H, palette, count, rMax) {
    var stems = new THREE.InstancedMesh(cyl(), mat('#4caf50', false), count);
    var heads = new THREE.InstancedMesh(sphere(), mat('#ffffff', false), count);
    var hearts = new THREE.InstancedMesh(sphere(), mat('#ffe066', false), count);
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    for (var i = 0; i < count; i++) {
      var p = spot(r, H, 3, rMax), h = r.range(0.35, 0.9), k = r.range(0.18, 0.32);
      m4.compose(v.set(p.x, p.y, p.z), q.identity(), s.set(0.03, h, 0.03));
      stems.setMatrixAt(i, m4);
      m4.compose(v.set(p.x, p.y + h, p.z), q, s.set(k, k * 0.3, k));
      heads.setMatrixAt(i, m4);
      heads.setColorAt(i, c.set(r.pick(palette)));
      m4.compose(v.set(p.x, p.y + h + k * 0.15, p.z), q, s.set(k * 0.35, k * 0.25, k * 0.35));
      hearts.setMatrixAt(i, m4);
    }
    group.add(stems, heads, hearts);
  }

  function giantFlower(r, palette, p) {
    var g = new THREE.Group();
    var h = r.range(4, 9);
    g.add(mesh(cyl(), mat('#3fa34d', false), 0, 0, 0, 0.18, h, 0.18));
    var col = r.pick(palette), n = r.int(5, 8);
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2;
      var pet = mesh(sphere(), mat(col, false), Math.sin(a) * 1.1, h, Math.cos(a) * 1.1, 0.9, 0.18, 0.55);
      pet.rotation.y = a + Math.PI / 2;
      pet.rotation.z = 0.25;
      g.add(pet);
    }
    g.add(mesh(sphere(), mat('#ffd23f', false), 0, h + 0.1, 0, 0.6, 0.35, 0.6));
    g.position.set(p.x, p.y, p.z);
    g.rotation.set(r.range(-0.2, 0.2), 0, r.range(-0.2, 0.2));
    return g;
  }

  function coral(r, palette, p) {
    var g = new THREE.Group();
    var col = r.pick(palette), n = r.int(3, 6), size = r.range(0.6, 1.8);
    for (var i = 0; i < n; i++) {
      var branch = new THREE.Group();
      var h = size * r.range(1, 2.2);
      branch.add(mesh(cyl(), mat(col, false), 0, 0, 0, 0.12 * size, h, 0.12 * size));
      branch.add(mesh(sphere(), mat(col, false), 0, h, 0, 0.2 * size));
      branch.rotation.set(r.range(-0.6, 0.6), r.range(0, 6.28), r.range(-0.6, 0.6));
      g.add(branch);
    }
    g.position.set(p.x, p.y - 0.1, p.z);
    return g;
  }

  function floatingIsland(r, H, colors, p, height) {
    var g = new THREE.Group();
    var w = r.range(2, 5);
    var rock = mesh(cone(), mat(colors.rock, false), 0, 0, 0, w, -w * 1.2, w);
    g.add(rock);
    g.add(mesh(sphere(), mat(colors.top, false), 0, 0.05, 0, w * 1.02, w * 0.18, w * 1.02));
    if (colors.extra) g.add(colors.extra(r, w));
    g.position.set(p.x, p.y + height, p.z);
    g.userData.bob = { base: p.y + height, phase: r.range(0, 6.28), amp: r.range(0.3, 0.8) };
    return g;
  }

  function crystalCluster(r, palette, p, size) {
    var g = new THREE.Group();
    var n = r.int(3, 6);
    var m = mat(r.pick(palette), true, { transparent: true, opacity: 0.8 });
    for (var i = 0; i < n; i++) {
      var c = mesh(crystal(), m, r.range(-0.4, 0.4) * size, 0, r.range(-0.4, 0.4) * size, size * r.range(0.6, 1.1), size * r.range(0.8, 2), size * r.range(0.6, 1.1));
      c.rotation.set(r.range(-0.5, 0.5), r.range(0, 6.28), r.range(-0.5, 0.5));
      g.add(c);
    }
    g.position.set(p.x, p.y - 0.1, p.z);
    return g;
  }

  function fern(r, color, p, size) {
    var g = new THREE.Group();
    var n = r.int(5, 8);
    for (var i = 0; i < n; i++) {
      var frond = new THREE.Group();
      frond.add(mesh(sphere(), mat(color, false), 0, size * 0.9, 0, size * 0.18, size, size * 0.05));
      frond.rotation.set(r.range(0.4, 0.9), i / n * Math.PI * 2, 0, 'YXZ');
      g.add(frond);
    }
    g.position.set(p.x, p.y, p.z);
    return g;
  }

  function lavaTree(r, palette, p) {
    var g = new THREE.Group();
    var h = r.range(4, 8), w = r.range(0.6, 1);
    var glass = mat('#ffcf8a', false, { transparent: true, opacity: 0.45 });
    var tube = new THREE.Mesh(geo('capsule', function () { return new THREE.CapsuleGeometry(1, 1, 8, 16); }), glass);
    tube.scale.set(w, h / 3, w);
    tube.position.y = h / 2 + w;
    g.add(tube);
    var blobs = [];
    var bm = mat(r.pick(palette), true);
    for (var i = 0; i < r.int(3, 5); i++) {
      var b = mesh(sphere(), bm, 0, 0, 0, w * r.range(0.35, 0.6));
      b.userData.lava = { speed: r.range(0.2, 0.5), phase: r.range(0, 6.28), lo: w * 0.8, hi: h + w * 0.6 };
      g.add(b);
      blobs.push(b);
    }
    g.add(mesh(sphere(), mat(r.pick(palette), false), 0, h + w * 1.7, 0, w * 1.8, w * 0.7, w * 1.8));
    g.position.set(p.x, p.y - 0.2, p.z);
    g.userData.blobs = blobs;
    return g;
  }

  function candyTree(r, palette, p) {
    var g = new THREE.Group();
    var h = r.range(3, 6);
    g.add(mesh(cyl(), mat('#fff3d6', false), 0, 0, 0, 0.25, h, 0.25));
    var n = r.int(2, 3);
    for (var i = 0; i < n; i++) {
      var k = r.range(1.2, 2);
      g.add(mesh(sphere(), mat(r.pick(palette), false), r.range(-0.6, 0.6), h + i * 0.9, r.range(-0.6, 0.6), k));
    }
    g.position.set(p.x, p.y, p.z);
    return g;
  }

  function rainbow(x, z, radius, rotY) {
    var g = new THREE.Group();
    var colors = ['#ff5e5b', '#ff9f43', '#ffed66', '#7bed9f', '#48dbfb', '#5f6fff', '#a17fe0'];
    colors.forEach(function (c, i) {
      var t = new THREE.Mesh(new THREE.TorusGeometry(radius - i * 1.6, 0.8, 8, 64, Math.PI),
        new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75, fog: false }));
      g.add(t);
    });
    g.position.set(x, -2, z);
    g.rotation.y = rotY;
    return g;
  }

  function dotTexture() {
    return geo('dot', function () {
      var c = document.createElement('canvas');
      c.width = c.height = 32;
      var g = c.getContext('2d');
      var grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.4, 'rgba(255,255,255,0.6)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 32, 32);
      return new THREE.CanvasTexture(c);
    });
  }

  function sparkles(group, r, color, count, spread, yMax) {
    var pos = new Float32Array(count * 3), seeds = [];
    for (var i = 0; i < count; i++) {
      pos[i * 3] = r.range(-spread, spread);
      pos[i * 3 + 1] = r.range(0.3, yMax);
      pos[i * 3 + 2] = r.range(-spread, spread);
      seeds.push(r.range(0, 6.28));
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var pts = new THREE.Points(g, new THREE.PointsMaterial({ color: color, size: 7, sizeAttenuation: false, map: dotTexture(),
      transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    pts.userData.drift = { seeds: seeds, base: pos.slice() };
    group.add(pts);
    return pts;
  }

  // Builds the scenery for one stop. Returns a group with userData.update(t).
  S.buildFlora = function (stop, r, H) {
    var root = new THREE.Group();     // everything
    var group = new THREE.Group();    // static scenery, merged at the end
    var pal = stop.theme.palette;
    var moving = { bobbers: [], lava: [], drifters: [] };
    var i, p;

    switch (stop.flora) {
      case 'mushrooms':
        for (i = 0; i < 16; i++) group.add(mushroom(r, H, pal, spot(r, H, 20, 70), r.range(6, 14), false));
        for (i = 0; i < 40; i++) group.add(mushroom(r, H, pal, spot(r, H, 5, 32), r.range(0.6, 1.8), false));
        tufts(group, r, H, '#2f7d32', 500, 45);
        break;
      case 'coral':
        for (i = 0; i < 40; i++) group.add(coral(r, pal, spot(r, H, 5, 40)));
        for (i = 0; i < 7; i++) {
          var isl = floatingIsland(r, H, { rock: '#e8b48a', top: '#ffd6a5', extra: function (rr, w) { var c = coral(rr, pal, { x: 0, y: 0, z: 0 }); c.scale.setScalar(w * 0.5); return c; } },
            spot(r, H, 25, 70), r.range(10, 26));
          root.add(isl); moving.bobbers.push(isl);
        }
        moving.drifters.push(sparkles(root, r, '#ffffff', 200, 30, 12));
        break;
      case 'flowers':
        flowerField(group, r, H, pal, 900, 50);
        for (i = 0; i < 9; i++) group.add(giantFlower(r, pal, spot(r, H, 22, 60)));
        tufts(group, r, H, '#5aa83c', 300, 45);
        break;
      case 'glow':
        for (i = 0; i < 14; i++) group.add(mushroom(r, H, pal, spot(r, H, 20, 60), r.range(5, 10), true));
        for (i = 0; i < 45; i++) group.add(mushroom(r, H, pal, spot(r, H, 4, 32), r.range(0.6, 1.6), true));
        for (i = 0; i < 18; i++) { p = spot(r, H, 8, 45); group.add(crystalCluster(r, pal, p, r.range(0.5, 1.1))); }
        moving.drifters.push(sparkles(root, r, '#d4ff7a', 260, 35, 9));
        break;
      case 'crystals':
        var ice = ['#bfe9ff', '#d9c9ff', '#9fffe0'], frond = ['#e8f8ff', '#bfe3ff', '#d6fff4'];
        for (i = 0; i < 18; i++) group.add(crystalCluster(r, ice, spot(r, H, 22, 60), r.range(1.5, 3.2)));
        for (i = 0; i < 16; i++) group.add(crystalCluster(r, ice, spot(r, H, 5, 20), r.range(0.4, 0.9)));
        for (i = 0; i < 20; i++) group.add(fern(r, r.pick(frond), spot(r, H, 20, 45), r.range(1.2, 2.2)));
        for (i = 0; i < 26; i++) group.add(fern(r, r.pick(frond), spot(r, H, 4, 20), r.range(0.5, 1)));
        moving.drifters.push(sparkles(root, r, '#ffffff', 220, 35, 10));
        break;
      case 'lavalamps':
        for (i = 0; i < 18; i++) { var lt = lavaTree(r, pal, spot(r, H, 21, 60)); root.add(lt); moving.lava.push(lt); }
        tufts(group, r, H, '#e0a040', 700, 50);
        break;
      case 'floatrocks':
        for (i = 0; i < 16; i++) {
          var fi = floatingIsland(r, H, { rock: '#5d4a8f', top: '#a4e3a1', extra: function (rr, w) { return candyTree(rr, pal, { x: 0, y: 0, z: 0 }); } },
            spot(r, H, 20, 60), r.range(4, 22));
          root.add(fi); moving.bobbers.push(fi);
        }
        tufts(group, r, H, '#8c79c9', 400, 45);
        moving.drifters.push(sparkles(root, r, '#ffffff', 150, 30, 8));
        break;
      case 'rainbow':
        group.add(rainbow(-20, -85, 40, 0.3));
        group.add(rainbow(60, -50, 24, -0.7));
        for (i = 0; i < 10; i++) group.add(mushroom(r, H, pal, spot(r, H, 22, 65), r.range(5, 10), false));
        for (i = 0; i < 14; i++) group.add(candyTree(r, pal, spot(r, H, 21, 55)));
        for (i = 0; i < 10; i++) group.add(crystalCluster(r, pal, spot(r, H, 21, 50), r.range(0.8, 2)));
        flowerField(group, r, H, pal, 600, 45);
        for (i = 0; i < 6; i++) {
          var ri = floatingIsland(r, H, { rock: '#b48cd9', top: '#7bed9f' }, spot(r, H, 30, 70), r.range(12, 25));
          root.add(ri); moving.bobbers.push(ri);
        }
        moving.drifters.push(sparkles(root, r, '#fff6a0', 200, 30, 10));
        break;
    }

    S.creatures.mergeByMaterial(group);
    root.add(group);
    // Each floating island: merge its own parts so it bobs as one mesh per material.
    moving.bobbers.forEach(function (b) { S.creatures.mergeByMaterial(b); });

    root.userData.update = function (t) {
      moving.bobbers.forEach(function (b) {
        var u = b.userData.bob;
        b.position.y = u.base + Math.sin(t * 0.6 + u.phase) * u.amp;
      });
      moving.lava.forEach(function (tree) {
        tree.userData.blobs.forEach(function (b) {
          var l = b.userData.lava;
          b.position.y = l.lo + (l.hi - l.lo) * (0.5 + 0.5 * Math.sin(t * l.speed + l.phase));
        });
      });
      moving.drifters.forEach(function (pts) {
        var d = pts.userData.drift, arr = pts.geometry.attributes.position.array;
        for (var k = 0; k < d.seeds.length; k++) {
          arr[k * 3] = d.base[k * 3] + Math.sin(t * 0.5 + d.seeds[k]) * 0.8;
          arr[k * 3 + 1] = d.base[k * 3 + 1] + Math.sin(t * 0.8 + d.seeds[k] * 2) * 0.5;
        }
        pts.geometry.attributes.position.needsUpdate = true;
      });
    };
    return root;
  };
})(globalThis.QQ = globalThis.QQ || {});
