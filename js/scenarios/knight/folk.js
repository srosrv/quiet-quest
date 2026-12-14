// Castle folk for the courtyard (waving, juggling, dancing, sweeping, guards with banners)
// and the Crazy Princess herself. Everyone faces +z; the courtyard turns them.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;

  var SKIN = ['#f6d3b3', '#e8b48f', '#c98d63', '#a26a45', '#7a4a2e', '#f2c6a0'];
  var CLOTH = ['#e8455a', '#3d7be0', '#f2b33a', '#5fb04c', '#9a5bd6', '#2fb8a8', '#ff8a3d', '#d94f9a'];
  var HAIR = ['#3a2a1e', '#6a4022', '#c98a3a', '#e8d27a', '#1e1a1a', '#a8452a', '#8a8a8a'];

  function shade(hex, k) { return '#' + new THREE.Color(hex).multiplyScalar(k).getHexString(); }
  // A friendly face on a head of radius ~0.28 centred at y 0.18: eyes with a sparkle, brows,
  // a little nose, ears, rosy cheeks and a smile.
  function face(skin, hair, eye) {
    return [
      { g: 'smooth', c: skin, p: [0, 0.18, 0], s: [0.56, 0.58, 0.54] },
      { g: 'smooth', c: eye, p: [-0.1, 0.22, 0.25], s: [0.075, 0.09, 0.05] }, { g: 'smooth', c: eye, p: [0.1, 0.22, 0.25], s: [0.075, 0.09, 0.05] },
      { g: 'smooth', c: '#ffffff', p: [-0.088, 0.24, 0.272], s: 0.024 }, { g: 'smooth', c: '#ffffff', p: [0.112, 0.24, 0.272], s: 0.024 },
      { g: 'smooth', c: shade(hair, 0.9), p: [-0.1, 0.31, 0.24], s: [0.1, 0.025, 0.03], r: [0, 0, 0.15] },
      { g: 'smooth', c: shade(hair, 0.9), p: [0.1, 0.31, 0.24], s: [0.1, 0.025, 0.03], r: [0, 0, -0.15] },
      { g: 'smooth', c: shade(skin, 0.92), p: [0, 0.15, 0.28], s: [0.07, 0.07, 0.07] },                   // nose
      { g: 'smooth', c: skin, p: [-0.28, 0.17, 0], s: [0.07, 0.12, 0.08] }, { g: 'smooth', c: skin, p: [0.28, 0.17, 0], s: [0.07, 0.12, 0.08] },
      { g: 'smooth', c: '#ff9a9a', p: [-0.17, 0.11, 0.22], s: [0.1, 0.06, 0.03] }, { g: 'smooth', c: '#ff9a9a', p: [0.17, 0.11, 0.22], s: [0.1, 0.06, 0.03] },
      { g: 'torus', c: '#7a3a3a', p: [0, 0.06, 0.26], s: [0.09, 0.06, 0.1], r: [0, 0, Math.PI] }];
  }

  // r: an rng. opts: { job: 'wave'|'juggle'|'dance'|'sweep'|'guard'|'clap', hat: 'cap'|'tall'|'hood'|null, dress }
  K.buildFolk = function (r, opts) {
    opts = opts || {};
    var skin = r.pick(SKIN), cloth = r.pick(CLOTH), cloth2 = r.pick(CLOTH), hair = r.pick(HAIR);
    var dress = opts.dress === undefined ? r.chance(0.45) : opts.dress;
    var root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    var hose = dress ? skin : shade(cloth2, 0.55), trimC = shade(cloth, 0.7);
    var parts = [
      { g: 'cyl', c: hose, p: [-0.15, 0.42, 0], s: [0.17, 0.78, 0.17] }, { g: 'cyl', c: hose, p: [0.15, 0.42, 0], s: [0.17, 0.78, 0.17] },
      { g: 'smooth', c: '#3a2a22', p: [-0.15, 0.08, 0.06], s: [0.21, 0.16, 0.34] }, { g: 'smooth', c: '#3a2a22', p: [0.15, 0.08, 0.06], s: [0.21, 0.16, 0.34] },
      { g: 'cyl', c: skin, p: [0, 1.86, 0], s: [0.16, 0.16, 0.16] }];                                          // neck
    if (dress) parts.push(
      { g: 'cone', c: cloth, p: [0, 1.0, 0], s: [1.0, 1.3, 0.9] },                                             // skirt
      { g: 'torus', c: trimC, p: [0, 0.37, 0], s: [0.93, 0.84, 0.5], r: [Math.PI / 2, 0, 0] },                 // hem
      { g: 'smooth', c: cloth, p: [0, 1.56, 0], s: [0.5, 0.56, 0.4] },                                         // bodice
      { g: 'torus', c: cloth2, p: [0, 1.32, 0], s: [0.5, 0.42, 0.4], r: [Math.PI / 2, 0, 0] },                 // sash
      { g: 'box', c: '#fff6e8', p: [0, 0.92, 0.3], s: [0.42, 0.7, 0.04], r: [-0.33, 0, 0] });                   // apron
    else parts.push(
      { g: 'smooth', c: cloth, p: [0, 1.3, 0], s: [0.62, 1.0, 0.48] },                                          // tunic
      { g: 'cone', c: cloth, p: [0, 0.95, 0], s: [0.74, 0.46, 0.58] },                                         // flared hem
      { g: 'torus', c: '#5a3a22', p: [0, 1.04, 0], s: [0.55, 0.43, 0.3], r: [Math.PI / 2, 0, 0] },              // belt
      { g: 'box', c: '#e8c060', p: [0, 1.04, 0.215], s: [0.11, 0.09, 0.03] },                                  // buckle
      { g: 'smooth', c: cloth2, p: [0, 1.55, 0.208], s: 0.05 }, { g: 'smooth', c: cloth2, p: [0, 1.4, 0.235], s: 0.05 },
      { g: 'smooth', c: cloth2, p: [0, 1.25, 0.239], s: 0.05 },                                                // buttons
      { g: 'cyl', c: shade(cloth, 0.8), p: [0, 1.76, 0], s: [0.34, 0.08, 0.28] });                               // collar
    body.add(kit.mesh(parts));
    var head = new THREE.Group();
    head.position.set(0, 1.92, 0);
    var hp = face(skin, hair, '#1e1a26');
    if (opts.hat === 'tall') {
      var stripes = r.pick([['#ff5d8f', '#ffffff'], ['#48dbfb', '#ffd23f'], ['#9b7fff', '#5ee69a']]);
      for (var i = 0; i < 6; i++) hp.push({ g: 'cyl', c: stripes[i % 2], p: [0, 0.52 + i * 0.32, 0], s: [0.46, 0.32, 0.46] });
      hp.push({ g: 'smooth', c: stripes[0], p: [0.05, 2.5, 0], s: 0.32 });
    } else if (opts.hat === 'hood') {
      hp.push({ g: 'cone', c: cloth2, p: [0, 0.45, -0.04], s: [0.66, 0.6, 0.62] });
    } else if (opts.hat === 'cap' || r.chance(0.35)) {
      hp.push({ g: 'cyl', c: cloth2, p: [0, 0.42, 0], s: [0.6, 0.12, 0.6] }, { g: 'cone', c: cloth2, p: [0, 0.6, -0.06], s: [0.42, 0.42, 0.42], r: [-0.4, 0, 0] });
    } else {
      hp.push({ g: 'smooth', c: hair, p: [0, 0.3, -0.06], s: [0.62, 0.46, 0.6] },
        { g: 'smooth', c: hair, p: [0.06, 0.4, 0.18], s: [0.44, 0.16, 0.22], r: [0.3, 0, -0.2] });     // fringe
      if (dress) hp.push({ g: 'smooth', c: hair, p: [0, 0.0, -0.24], s: [0.5, 0.6, 0.3] },
        { g: 'smooth', c: hair, p: [-0.3, 0.12, -0.08], s: 0.2 }, { g: 'smooth', c: hair, p: [0.3, 0.12, -0.08], s: 0.2 });
    }
    head.add(kit.mesh(hp));
    body.add(head);
    function arm(sx) {
      var g = new THREE.Group();
      g.position.set(sx * 0.36, 1.58, 0);
      g.add(kit.mesh([
        { g: 'smooth', c: cloth, p: [0, -0.02, 0], s: [0.22, 0.22, 0.22] },                     // shoulder
        { g: 'cyl', c: cloth, p: [0, -0.26, 0], s: [0.15, 0.5, 0.15] },
        { g: 'cyl', c: dress ? cloth2 : trimC, p: [0, -0.5, 0], s: [0.17, 0.07, 0.17] },          // cuff
        { g: 'smooth', c: skin, p: [0, -0.61, 0.01], s: [0.13, 0.16, 0.1] },                    // hand
        { g: 'smooth', c: skin, p: [sx * -0.05, -0.58, 0.05], s: [0.05, 0.08, 0.05], r: [0, 0, sx * 0.5] }   // thumb
      ]));
      body.add(g);
      return g;
    }
    var armL = arm(-1), armR = arm(1);
    var job = opts.job || 'wave', extra = null, balls = [];
    if (job === 'sweep') {
      extra = new THREE.Group();
      extra.position.set(0, -0.6, 0.1);
      extra.add(kit.mesh([{ g: 'cyl6', c: '#8a6a48', p: [0, -0.4, 0.25], s: [0.06, 1.6, 0.06], r: [0.5, 0, 0] },
        { g: 'cone', c: '#d9b860', p: [0, -1.12, 0.62], s: [0.4, 0.45, 0.25], r: [0.5, 0, 0] }]));
      armR.add(extra);
    } else if (job === 'guard') {
      extra = new THREE.Group();
      extra.position.set(0, -0.6, 0);
      extra.add(kit.mesh([{ g: 'cyl6', c: '#8a6a48', p: [0, 0.6, 0], s: [0.07, 3.0, 0.07] },
        { g: 'box', c: cloth2, p: [0.35, 1.8, 0], s: [0.65, 0.45, 0.04] }, { g: 'round', c: '#ffd23f', p: [0, 2.12, 0], s: 0.14 }]));
      armR.add(extra);
    } else if (job === 'juggle') {
      var bg = new THREE.Group();
      bg.position.set(0, 2.55, 0.45);
      ['#ff5d8f', '#48dbfb', '#ffd23f'].forEach(function (c) {
        var b = new THREE.Mesh(kit.geo('smooth'), new THREE.MeshLambertMaterial({ color: c }));
        b.scale.setScalar(0.22);
        bg.add(b); balls.push(b);
      });
      body.add(bg);
    }
    var phase = r.range(0, 6), pace = r.range(0.85, 1.15);
    return {
      group: root, height: opts.hat === 'tall' ? 4.6 : 2.6,
      update: function (dt, t, mood) {
        var tt = t * pace + phase, party = mood === 'party';
        var j = party && job !== 'guard' ? 'dance' : job;
        armL.rotation.set(0, 0, 0); armR.rotation.set(0, 0, 0); body.rotation.set(0, 0, 0); body.position.y = 0; head.rotation.set(0, 0, 0);
        if (j === 'wave') {
          armR.rotation.z = 2.5 + Math.sin(tt * 6) * 0.35;
          head.rotation.z = Math.sin(tt * 1.5) * 0.08;
        } else if (j === 'juggle') {
          balls.forEach(function (b, i) { var a = tt * 4.5 + i * 2.09; b.position.set(Math.cos(a) * 0.42, Math.abs(Math.sin(a)) * 0.6, 0); });
          armL.rotation.x = -1.1 + Math.sin(tt * 9) * 0.25; armR.rotation.x = -1.1 - Math.sin(tt * 9) * 0.25;
        } else if (j === 'dance') {
          body.position.y = Math.abs(Math.sin(tt * 4)) * 0.22;
          body.rotation.y = Math.sin(tt * 2) * 0.6;
          armL.rotation.z = -2.4 + Math.sin(tt * 4) * 0.4; armR.rotation.z = 2.4 + Math.sin(tt * 4 + Math.PI) * 0.4;
          balls.forEach(function (b) { b.visible = false; });
        } else if (j === 'sweep') {
          armR.rotation.x = -0.4; armR.rotation.z = Math.sin(tt * 2.6) * 0.45;
          body.rotation.x = 0.12; head.rotation.y = Math.sin(tt * 0.7) * 0.3;
        } else if (j === 'guard') {
          armR.rotation.x = -0.15;
          body.rotation.z = Math.sin(tt * 0.9) * 0.03;
          head.rotation.y = Math.sin(tt * 0.4) * 0.35;
        } else if (j === 'clap') {
          var c = Math.abs(Math.sin(tt * 7));
          armL.rotation.x = -1.2; armR.rotation.x = -1.2; armL.rotation.z = -0.5 * c; armR.rotation.z = 0.5 * c;
          body.position.y = Math.abs(Math.sin(tt * 3.5)) * 0.08;
        }
      },
      dispose: function () { kit.dispose(root); }
    };
  };

  // The Crazy Princess: wild hair, a crown on sideways, odd boots, and a lot of dancing.
  K.buildPrincess = function () {
    var r = QQ.rng.create(QQ.rng.hash('princess'));
    var root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    var skin = '#f2c6a0', dress = '#ff7ac8', trim = '#ffd23f';
    body.add(kit.mesh([
      { g: 'cyl', c: '#f2c6a0', p: [-0.17, 0.42, 0], s: [0.17, 0.8, 0.17] }, { g: 'cyl', c: '#f2c6a0', p: [0.17, 0.42, 0], s: [0.17, 0.8, 0.17] },
      { g: 'smooth', c: '#3fbf5a', p: [-0.17, 0.1, 0.08], s: [0.28, 0.22, 0.42] },               // one green boot…
      { g: 'cyl', c: '#e8303a', p: [0.17, 0.2, 0], s: [0.25, 0.36, 0.25] },                      // …and one red-and-white one
      { g: 'cyl', c: '#ffffff', p: [0.17, 0.32, 0], s: [0.27, 0.1, 0.27] }, { g: 'smooth', c: '#e8303a', p: [0.17, 0.07, 0.1], s: [0.27, 0.16, 0.4] },
      { g: 'cone', c: dress, p: [0, 1.05, 0], s: [1.35, 1.5, 1.25] },
      { g: 'cone', c: '#ffb3e0', p: [0, 0.62, 0], s: [1.42, 0.6, 1.32] },                        // a frilly underskirt peeking out
      { g: 'torus', c: trim, p: [0, 0.38, 0], s: [1.28, 1.2, 1.0], r: [Math.PI / 2, 0, 0] },
      { g: 'torus', c: '#ffffff', p: [0, 0.72, 0], s: [1.0, 0.94, 0.5], r: [Math.PI / 2, 0, 0] },
      { g: 'smooth', c: '#c45ad6', p: [0, 1.62, 0], s: [0.56, 0.6, 0.44] },
      { g: 'torus', c: trim, p: [0, 1.36, 0], s: [0.54, 0.46, 0.4], r: [Math.PI / 2, 0, 0] },
      { g: 'cyl', c: skin, p: [0, 1.96, 0], s: [0.16, 0.16, 0.16] },
      { g: 'round', c: '#7affd4', p: [-0.3, 0.9, 0.42], s: 0.14 }, { g: 'round', c: '#ffd23f', p: [0.25, 0.7, 0.5], s: 0.14 },
      { g: 'round', c: '#48dbfb', p: [0.05, 1.1, 0.4], s: 0.12 }]));
    var head = new THREE.Group();
    head.position.set(0, 2.05, 0);
    var hp = [
      { g: 'smooth', c: skin, p: [0, 0.2, 0], s: [0.6, 0.62, 0.58] },
      { g: 'smooth', c: '#ffffff', p: [-0.11, 0.25, 0.25], s: [0.13, 0.15, 0.06] }, { g: 'smooth', c: '#ffffff', p: [0.11, 0.25, 0.25], s: [0.13, 0.15, 0.06] },
      { g: 'smooth', c: '#2a6a3a', p: [-0.11, 0.24, 0.28], s: 0.07 }, { g: 'smooth', c: '#2a6a3a', p: [0.11, 0.24, 0.28], s: 0.07 },
      { g: 'smooth', c: '#ffffff', p: [-0.095, 0.265, 0.305], s: 0.025 }, { g: 'smooth', c: '#ffffff', p: [0.125, 0.265, 0.305], s: 0.025 },
      { g: 'smooth', c: shade(skin, 0.92), p: [0, 0.16, 0.3], s: [0.07, 0.07, 0.07] },                  // nose
      { g: 'smooth', c: skin, p: [-0.3, 0.18, 0], s: [0.07, 0.12, 0.08] }, { g: 'smooth', c: skin, p: [0.3, 0.18, 0], s: [0.07, 0.12, 0.08] },
      { g: 'smooth', c: '#ff9a9a', p: [-0.2, 0.12, 0.23], s: [0.12, 0.07, 0.03] }, { g: 'smooth', c: '#ff9a9a', p: [0.2, 0.12, 0.23], s: [0.12, 0.07, 0.03] },
      { g: 'torus', c: '#c43a5a', p: [0, 0.07, 0.28], s: [0.12, 0.09, 0.1], r: [0, 0, Math.PI] }];
    // Wild, wild hair.
    for (var i = 0; i < 26; i++) {
      var a = r.range(0, Math.PI * 2), up = r.range(-0.3, 1);
      var rad = r.range(0.32, 0.62);
      hp.push({ g: 'ball', c: r.pick(['#ff8a3d', '#ff5d8f', '#ffb03d', '#ff6f6f']),
        p: [Math.sin(a) * rad, 0.35 + up * 0.45, Math.cos(a) * rad * 0.8 - 0.12], s: r.range(0.26, 0.42) });
    }
    head.add(kit.mesh(hp));
    // The crown, on sideways.
    var crown = new THREE.Group();
    crown.position.set(0.34, 0.78, 0);
    crown.rotation.z = -0.75;
    var cp = [{ g: 'cyl', c: trim, p: [0, 0, 0], s: [0.46, 0.18, 0.46] }];
    for (var k = 0; k < 5; k++) {
      var ca = k / 5 * Math.PI * 2;
      cp.push({ g: 'cone4', c: trim, p: [Math.sin(ca) * 0.2, 0.17, Math.cos(ca) * 0.2], s: [0.1, 0.18, 0.1] });
    }
    cp.push({ g: 'round', c: '#e8303a', p: [0, 0.02, 0.23], s: 0.09 });
    crown.add(kit.mesh(cp));
    head.add(crown);
    body.add(head);
    function arm(sx) {
      var g = new THREE.Group();
      g.position.set(sx * 0.38, 1.7, 0);
      g.add(kit.mesh([
        { g: 'smooth', c: '#c45ad6', p: [0, -0.06, 0], s: [0.3, 0.3, 0.3] },                    // puffy sleeve
        { g: 'torus', c: trim, p: [0, -0.18, 0], s: [0.24, 0.24, 0.3], r: [Math.PI / 2, 0, 0] },
        { g: 'cyl', c: skin, p: [0, -0.38, 0], s: [0.12, 0.46, 0.12] },
        { g: 'smooth', c: skin, p: [0, -0.63, 0.01], s: [0.13, 0.16, 0.1] },
        { g: 'smooth', c: skin, p: [sx * -0.05, -0.6, 0.05], s: [0.05, 0.08, 0.05], r: [0, 0, sx * 0.5] }
      ]));
      body.add(g);
      return g;
    }
    var armL = arm(-1), armR = arm(1);
    return {
      group: root, height: 3.2,
      update: function (dt, t) {
        // Twirl, hop and wave: she's having the best day.
        var spin = Math.sin(t * 0.9);
        body.rotation.y = spin * 2.2;
        body.position.y = Math.abs(Math.sin(t * 3.4)) * 0.3;
        armR.rotation.z = 2.6 + Math.sin(t * 7) * 0.4;
        armL.rotation.z = -1.4 - Math.sin(t * 3.4) * 0.8;
        head.rotation.z = Math.sin(t * 1.7) * 0.15;
        crown.rotation.z = -0.75 + Math.sin(t * 3.4) * 0.12;
      },
      dispose: function () { kit.dispose(root); }
    };
  };
})(globalThis.QQ = globalThis.QQ || {});
