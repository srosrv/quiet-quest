// The knight on the horse. No weapons: a shield, a plume, and a lute for winning over
// naughty enemies with (silent) music.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;

  var COL = {
    horse: '#b0703f', horseDark: '#94592f', mane: '#3e2416', hoof: '#2e241e', muzzle: '#e0b994', sock: '#f3ead8',
    blaze: '#f6efe2', nostril: '#5a3a2a', eye: '#1d1820', shine: '#ffffff', earIn: '#e9a8a0',
    leather: '#6b3d22', leatherDark: '#4a2915', blanket: '#3f6fd8', trim: '#f2c94c',
    armour: '#d3dae4', armourDark: '#9aa5b5', tabard: '#3f6fd8', skin: '#f1c7a0', cheek: '#f29a9a',
    plume: '#e8455a', boot: '#5a3420', lute: '#c98a4b', luteDark: '#7a4a24', rein: '#5a3018'
  };
  var seg = function () { return kit.seg.apply(null, arguments); };

  // Faces -z. The group's origin is on the ground under the horse's middle.
  K.buildRider = function () {
    var root = new THREE.Group();
    // Rearing tips the horse up around its hind hooves.
    var rearPivot = new THREE.Group();
    rearPivot.position.set(0, 0, 0.66);
    root.add(rearPivot);
    var body = new THREE.Group();          // everything that bobs and rocks with the gait
    body.position.set(0, 0, -0.66);
    rearPivot.add(body);

    // ---------- horse ----------
    body.add(kit.mesh([
      { g: 'smooth', c: COL.horse, p: [0, 1.53, 0.04], s: [0.88, 0.84, 1.7] },        // barrel
      { g: 'smooth', c: COL.horse, p: [0, 1.58, -0.6], s: [0.82, 0.92, 0.84] },       // chest
      { g: 'smooth', c: COL.horseDark, p: [0, 1.62, 0.66], s: [0.92, 0.9, 0.9] },    // rump
      { g: 'smooth', c: COL.horse, p: [0.24, 1.42, -0.62], s: [0.36, 0.44, 0.44] },   // shoulders
      { g: 'smooth', c: COL.horse, p: [-0.24, 1.42, -0.62], s: [0.36, 0.44, 0.44] },
      { g: 'smooth', c: COL.horseDark, p: [0.25, 1.45, 0.68], s: [0.44, 0.58, 0.62] },  // haunches
      { g: 'smooth', c: COL.horseDark, p: [-0.25, 1.45, 0.68], s: [0.44, 0.58, 0.62] },
      // Blanket (caparison) with gold trim, and the saddle on top.
      { g: 'smooth', c: COL.trim, p: [0, 1.7, 0.04], s: [1.01, 0.68, 1.12] },
      { g: 'smooth', c: COL.blanket, p: [0, 1.72, 0.04], s: [1.0, 0.68, 1.06] },
      { g: 'smooth', c: COL.leather, p: [0, 1.98, 0.02], s: [0.56, 0.16, 0.7] },
      { g: 'smooth', c: COL.leather, p: [0, 2.04, 0.3], s: [0.48, 0.22, 0.16] },       // cantle
      { g: 'smooth', c: COL.leatherDark, p: [0, 2.05, -0.3], s: [0.22, 0.2, 0.16] },  // pommel
      { g: 'box', c: COL.leatherDark, p: [0, 1.5, -0.14], s: [0.9, 0.1, 0.12] }        // girth strap
    ], 'smooth'));

    // Neck, arched forward; the head hangs from its top.
    var neck = new THREE.Group();
    neck.position.set(0, 1.8, -0.82);
    neck.rotation.x = -0.62;
    body.add(neck);
    var maneParts = [
      seg(COL.horse, [0, -0.05, 0], [0, 0.95, 0.02], 0.3),
      { g: 'smooth', c: COL.horse, p: [0, 0.02, 0.02], s: [0.62, 0.6, 0.66] }
    ];
    for (var m = 0; m < 6; m++) {          // the mane: a crest of tufts down the back of the neck
      var y = 0.1 + m * 0.16;
      maneParts.push({ g: 'smooth', c: COL.mane, p: [(m % 2 ? 0.04 : -0.04), y, 0.2 - m * 0.012], s: [0.13, 0.26, 0.2], r: [0.35, 0, 0] });
    }
    neck.add(kit.mesh(maneParts, 'smooth'));

    var head = new THREE.Group();
    head.position.set(0, 0.95, 0.02);
    neck.add(head);
    head.add(kit.mesh([
      { g: 'smooth', c: COL.horse, p: [0, 0.04, -0.1], s: [0.42, 0.44, 0.52] },        // skull
      { g: 'smooth', c: COL.horse, p: [0, -0.04, -0.42], s: [0.34, 0.36, 0.72] },      // face
      { g: 'smooth', c: COL.muzzle, p: [0, -0.1, -0.72], s: [0.33, 0.3, 0.34] },        // muzzle
      { g: 'smooth', c: COL.blaze, p: [0, 0.11, -0.42], s: [0.1, 0.06, 0.62], r: [0.1, 0, 0] },
      { g: 'ball0', c: COL.nostril, p: [0.08, -0.08, -0.88], s: [0.06, 0.05, 0.03] },
      { g: 'ball0', c: COL.nostril, p: [-0.08, -0.08, -0.88], s: [0.06, 0.05, 0.03] },
      { g: 'smooth', c: COL.eye, p: [0.19, 0.08, -0.24], s: [0.08, 0.15, 0.13] },       // big friendly eyes
      { g: 'smooth', c: COL.eye, p: [-0.19, 0.08, -0.24], s: [0.08, 0.15, 0.13] },
      { g: 'smooth', c: COL.shine, p: [0.225, 0.12, -0.28], s: 0.04 },
      { g: 'smooth', c: COL.shine, p: [-0.225, 0.12, -0.28], s: 0.04 },
      { g: 'cone', c: COL.horse, p: [0.11, 0.33, -0.02], s: [0.12, 0.28, 0.09], r: [0.15, 0, -0.25] },   // ears
      { g: 'cone', c: COL.horse, p: [-0.11, 0.33, -0.02], s: [0.12, 0.28, 0.09], r: [0.15, 0, 0.25] },
      { g: 'cone', c: COL.earIn, p: [0.11, 0.32, -0.05], s: [0.06, 0.18, 0.03], r: [0.15, 0, -0.25] },
      { g: 'cone', c: COL.earIn, p: [-0.11, 0.32, -0.05], s: [0.06, 0.18, 0.03], r: [0.15, 0, 0.25] },
      { g: 'smooth', c: COL.mane, p: [0, 0.27, -0.16], s: [0.16, 0.12, 0.22], r: [-0.3, 0, 0] },        // forelock
      { g: 'torus', c: COL.leatherDark, p: [0, -0.06, -0.6], s: [0.37, 0.36, 0.5] },                     // bridle
      { g: 'torus', c: COL.leatherDark, p: [0, 0.06, -0.08], s: [0.46, 0.5, 0.5], r: [0, Math.PI / 2, 0.35] },
      { g: 'ball0', c: COL.trim, p: [0.17, -0.12, -0.66], s: 0.05 },
      { g: 'ball0', c: COL.trim, p: [-0.17, -0.12, -0.66], s: 0.05 }
    ], 'smooth'));

    // Tail: two joints, so it swishes and streams out at a gallop.
    var tail = new THREE.Group();
    tail.position.set(0, 1.84, 1.08);
    body.add(tail);
    tail.add(kit.mesh([{ g: 'smooth', c: COL.mane, p: [0, -0.24, 0], s: [0.22, 0.56, 0.24] }], 'smooth'));
    var tailTip = new THREE.Group();
    tailTip.position.set(0, -0.46, 0);
    tail.add(tailTip);
    tailTip.add(kit.mesh([
      { g: 'smooth', c: COL.mane, p: [0, -0.3, 0], s: [0.3, 0.72, 0.28] },
      { g: 'cone', c: COL.mane, p: [0, -0.72, 0], s: [0.22, 0.34, 0.2], r: [Math.PI, 0, 0] }
    ], 'smooth'));

    // Legs: a hip or shoulder joint and a knee, so the hooves fold up as they swing forward.
    var legs = [];
    [[0.27, -0.6, false], [-0.27, -0.6, false], [0.27, 0.68, true], [-0.27, 0.68, true]].forEach(function (L) {
      var hip = new THREE.Group();
      hip.position.set(L[0], 1.27, L[1]);
      var thick = L[2] ? 0.2 : 0.16;
      hip.add(kit.mesh([
        seg(L[2] ? COL.horseDark : COL.horse, [0, 0.1, 0], [0, -0.58, 0], thick),
        { g: 'smooth', c: COL.horse, p: [0, -0.58, 0], s: 0.2 }
      ], 'smooth'));
      var knee = new THREE.Group();
      knee.position.set(0, -0.58, 0);
      knee.add(kit.mesh([
        seg(COL.horse, [0, 0, 0], [0, -0.46, 0], 0.095, 'cyl'),
        { g: 'smooth', c: COL.sock, p: [0, -0.47, 0], s: [0.25, 0.2, 0.25] },
        seg(COL.hoof, [0, -0.54, 0], [0, -0.69, 0], 0.13)
      ], 'smooth'));
      hip.add(knee);
      body.add(hip);
      legs.push({ hip: hip, knee: knee, back: L[2] });
    });

    // ---------- knight ----------
    var knight = new THREE.Group();
    knight.position.set(0, 2.02, 0.02);
    body.add(knight);
    knight.add(kit.mesh([
      seg(COL.tabard, [0, 0.0, 0], [0, 0.66, 0], 0.3),                                  // tabard
      { g: 'smooth', c: COL.tabard, p: [0, 0.02, 0], s: [0.6, 0.22, 0.5] },
      { g: 'disc', c: COL.trim, p: [0, 0.4, -0.25], s: [0.24, 0.24, 0.24], r: [Math.PI / 2, 0, 0] },
      { g: 'box', c: COL.leatherDark, p: [0, 0.14, 0], s: [0.56, 0.08, 0.46] },          // belt
      { g: 'smooth', c: COL.armour, p: [0, 0.7, 0], s: [0.5, 0.18, 0.4] },               // collar
      { g: 'smooth', c: COL.armour, p: [0.31, 0.66, 0], s: [0.26, 0.2, 0.28] },          // pauldrons
      { g: 'smooth', c: COL.armour, p: [-0.31, 0.66, 0], s: [0.26, 0.2, 0.28] },
      // Legs astride the horse: thigh forward and out, shin down, boot in the stirrup.
      seg(COL.armour, [0.17, 0.02, -0.02], [0.47, -0.16, -0.3], 0.12, 'cyl'),
      seg(COL.armour, [-0.17, 0.02, -0.02], [-0.47, -0.16, -0.3], 0.12, 'cyl'),
      seg(COL.armour, [0.47, -0.16, -0.3], [0.5, -0.62, -0.18], 0.1, 'cyl'),
      seg(COL.armour, [-0.47, -0.16, -0.3], [-0.5, -0.62, -0.18], 0.1, 'cyl'),
      { g: 'smooth', c: COL.armourDark, p: [0.47, -0.16, -0.3], s: 0.17 },
      { g: 'smooth', c: COL.armourDark, p: [-0.47, -0.16, -0.3], s: 0.17 },
      { g: 'smooth', c: COL.boot, p: [0.51, -0.66, -0.25], s: [0.15, 0.13, 0.3] },
      { g: 'smooth', c: COL.boot, p: [-0.51, -0.66, -0.25], s: [0.15, 0.13, 0.3] },
      { g: 'torus', c: COL.armourDark, p: [0.51, -0.72, -0.22], s: [0.2, 0.2, 0.3], r: [0, Math.PI / 2, 0] },
      { g: 'torus', c: COL.armourDark, p: [-0.51, -0.72, -0.22], s: [0.2, 0.2, 0.3], r: [0, Math.PI / 2, 0] },
      seg(COL.leatherDark, [0.42, -0.04, 0.0], [0.51, -0.68, -0.2], 0.02, 'cyl'),          // stirrup straps
      seg(COL.leatherDark, [-0.42, -0.04, 0.0], [-0.51, -0.68, -0.2], 0.02, 'cyl')
    ], 'smooth'));

    // Head: an open-faced helmet with a friendly face and a plume.
    var helm = new THREE.Group();
    helm.position.set(0, 1.02, 0);
    helm.add(kit.mesh([
      { g: 'smooth', c: COL.armour, p: [0, -0.18, 0], s: [0.22, 0.2, 0.22] },             // neck
      { g: 'smooth', c: COL.armour, p: [0, 0.05, 0.03], s: [0.56, 0.58, 0.56] },
      { g: 'smooth', c: COL.skin, p: [0, 0.0, -0.13], s: [0.36, 0.38, 0.3] },
      { g: 'smooth', c: COL.eye, p: [0.08, 0.04, -0.28], s: [0.05, 0.07, 0.04] },
      { g: 'smooth', c: COL.eye, p: [-0.08, 0.04, -0.28], s: [0.05, 0.07, 0.04] },
      { g: 'smooth', c: COL.cheek, p: [0.13, -0.06, -0.25], s: [0.07, 0.04, 0.03] },
      { g: 'smooth', c: COL.cheek, p: [-0.13, -0.06, -0.25], s: [0.07, 0.04, 0.03] },
      { g: 'torus', c: COL.eye, p: [0, -0.08, -0.28], s: [0.07, 0.05, 0.06], r: [0, 0, Math.PI] },   // smile
      { g: 'box', c: COL.armourDark, p: [0, 0.2, -0.24], s: [0.5, 0.06, 0.1] },
      { g: 'cyl', c: COL.trim, p: [0, 0.34, 0.02], s: [0.06, 0.12, 0.06] },
      { g: 'smooth', c: COL.plume, p: [0, 0.46, 0.08], s: [0.2, 0.22, 0.34], r: [0.4, 0, 0] },
      { g: 'smooth', c: COL.plume, p: [0, 0.44, 0.3], s: [0.16, 0.18, 0.36], r: [0.8, 0, 0] }
    ], 'smooth'));
    knight.add(helm);

    // Arms hang from the shoulders and reach forward to the reins.
    function arm(side) {
      var g = new THREE.Group();
      g.position.set(side * 0.33, 0.62, 0);
      g.add(kit.mesh([
        seg(COL.armour, [0, 0, 0], [side * 0.06, -0.3, -0.16], 0.1),
        { g: 'smooth', c: COL.armourDark, p: [side * 0.06, -0.3, -0.16], s: 0.15 },
        seg(COL.armour, [side * 0.06, -0.3, -0.16], [side * -0.08, -0.4, -0.46], 0.085, 'cyl'),
        { g: 'smooth', c: COL.armourDark, p: [side * -0.09, -0.4, -0.49], s: [0.15, 0.14, 0.17] }
      ], 'smooth'));
      knight.add(g);
      return g;
    }
    var armL = arm(-1), armR = arm(1);
    // The shield rides on the left arm, facing out.
    armL.add(kit.mesh([
      { g: 'smooth', c: COL.trim, p: [-0.12, -0.3, -0.12], s: [0.08, 0.66, 0.56] },
      { g: 'smooth', c: COL.tabard, p: [-0.15, -0.3, -0.12], s: [0.06, 0.6, 0.5] },
      { g: 'smooth', c: COL.trim, p: [-0.185, -0.28, -0.12], s: [0.02, 0.2, 0.2] }
    ], 'smooth'));
    var handL = new THREE.Vector3(0.09, -0.4, -0.5), handR = new THREE.Vector3(-0.09, -0.4, -0.5);

    // The lute: on the knight's back while riding, in front while playing.
    var lute = new THREE.Group();
    lute.add(kit.mesh([
      { g: 'smooth', c: COL.lute, p: [0, 0, 0], s: [0.42, 0.52, 0.16] },
      { g: 'disc', c: COL.luteDark, p: [0, 0.02, -0.08], s: [0.13, 0.13, 0.13], r: [Math.PI / 2, 0, 0] },
      { g: 'box', c: COL.luteDark, p: [0, 0.48, 0], s: [0.07, 0.5, 0.05] },
      { g: 'box', c: COL.luteDark, p: [0, 0.75, 0.02], s: [0.1, 0.12, 0.07], r: [0.4, 0, 0] }
    ], 'smooth'));
    knight.add(lute);

    // Reins from the bit to the knight's hands (or draped on the saddle while the lute plays).
    var reinPos = new Float32Array(12);
    var reinGeo = new THREE.BufferGeometry();
    reinGeo.setAttribute('position', new THREE.BufferAttribute(reinPos, 3));
    var reins = new THREE.LineSegments(reinGeo, new THREE.LineBasicMaterial({ color: COL.rein }));
    reins.frustumCulled = false;
    body.add(reins);
    var bitL = new THREE.Vector3(-0.17, -0.12, -0.66), bitR = new THREE.Vector3(0.17, -0.12, -0.66), pommel = new THREE.Vector3(0, 2.05, -0.3);
    var va = new THREE.Vector3(), vb = new THREE.Vector3();
    function updateReins() {
      root.updateMatrixWorld(true);
      [[bitL, armL, handL], [bitR, armR, handR]].forEach(function (r, i) {
        body.worldToLocal(head.localToWorld(va.copy(r[0])));
        body.worldToLocal(r[1].localToWorld(vb.copy(r[2])));
        vb.lerp(pommel, playing);
        reinPos.set([va.x, va.y, va.z, vb.x, vb.y, vb.z], i * 6);
      });
      reinGeo.attributes.position.needsUpdate = true;
    }

    var gaitPhase = 0, playing = 0, spook = 0, wasBack = false, rear = 0;
    var tmpBack = new THREE.Vector3(0.05, 0.6, 0.32), tmpFront = new THREE.Vector3(0.1, 0.36, -0.42);

    // s: { speed (road units/s; negative = backing up), lute (playing), nervous (0..1) }
    function update(dt, t, s) {
      var sp = s.speed || 0, a = Math.abs(sp), dir = sp < 0 ? -1 : 1;
      var gallop = a > 5;
      gaitPhase += dt * dir * (a < 0.05 ? 0 : (gallop ? 1.9 : 1.1 + a * 0.25));
      var amp = Math.min(gallop ? 0.52 : 0.45, a * (gallop ? 0.07 : 0.14));
      var ph = gaitPhase * Math.PI * 2;

      // A spooked horse rears up for a moment when it starts backing away.
      var backing = sp < -0.3;
      if (backing && !wasBack) rear = 1;
      wasBack = backing;
      rear = Math.max(0, rear - dt * 1.3);
      var rearUp = rear > 0 ? Math.sin((1 - rear) * Math.PI) * 0.42 : 0;
      rearPivot.rotation.x = rearUp;
      spook += ((s.nervous || 0) - spook) * Math.min(1, dt * 3);

      // Gallop: front pair then back pair, slightly staggered; walk: diagonal pairs.
      // Each leg reaches forward from the hip and folds at the knee as it swings through.
      var offs = gallop ? [0, 0.1, 0.52, 0.62] : [0, 0.5, 0.5, 0];
      legs.forEach(function (L, i) {
        var q = ph + offs[i] * Math.PI * 2;
        var reach = Math.sin(q) * amp;
        var lift = Math.max(0, Math.cos(q) * dir) * amp * (gallop ? 1.8 : 1.5);
        L.hip.rotation.x = reach + (L.back ? -0.06 : 0.04) * Math.min(1, a / 3);
        L.knee.rotation.x = -lift - (!L.back ? rearUp * 2.4 : 0);
        if (!L.back) L.hip.rotation.x += rearUp * 1.2;
      });

      var bob = gallop ? Math.max(0, Math.sin(ph)) * amp * 0.22 : Math.abs(Math.sin(ph * 2)) * amp * 0.06;
      body.position.y = bob;
      body.rotation.x = (gallop ? Math.sin(ph + 1.2) * 0.07 : 0) + Math.sin(t * 23) * 0.012 * spook;
      neck.rotation.x = -0.62 + (gallop ? Math.sin(ph + 2.2) * 0.12 : Math.sin(ph * 2) * amp * 0.1) + Math.sin(t * 0.8) * 0.03 + rearUp * 0.5 + spook * 0.12;
      head.rotation.x = -0.12 - (neck.rotation.x + 0.62) * 0.6;
      tail.rotation.x = -0.35 - Math.min(1, a / 9) * 0.75 + (gallop ? Math.sin(ph) * 0.12 : 0);
      tail.rotation.z = Math.sin(t * 2.3) * 0.22;
      tailTip.rotation.x = -0.2 - Math.min(1, a / 9) * 0.4 + Math.sin(t * 2.3 + 0.8) * 0.12;
      knight.rotation.x = -body.rotation.x * 0.6 - rearUp * 0.55;
      knight.position.y = 2.02 - bob * 0.25;

      // Lute: swing it round to the front and strum.
      playing += ((s.lute ? 1 : 0) - playing) * Math.min(1, dt * 4);
      lute.position.lerpVectors(tmpBack, tmpFront, playing);
      lute.rotation.set(0.2 - 0.1 * playing, Math.PI * (1 - playing), (1 - playing) * 0.5 - playing * 0.9);
      armR.rotation.x = playing * (-0.25 + Math.sin(t * 9) * 0.2) + (gallop ? Math.sin(ph) * 0.06 : 0);
      armR.rotation.z = playing * 0.35;
      armL.rotation.x = playing * -0.1 + (gallop ? Math.sin(ph) * 0.06 : 0);
      armL.rotation.y = playing * -0.35;
      helm.rotation.z = playing * Math.sin(t * 3) * 0.12;
      helm.rotation.y = Math.sin(t * 0.5) * 0.1 * (1 - playing);
      updateReins();
    }
    update(0, 0, { speed: 0 });

    return { group: root, update: update, height: 3.4 };
  };
})(globalThis.QQ = globalThis.QQ || {});
