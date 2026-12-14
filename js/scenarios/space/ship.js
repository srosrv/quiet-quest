// The class spaceship: a chunky cartoon rocket with a tiny pilot. Faces -Z.
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  function lathe(points, segments) {
    var g = new THREE.LatheGeometry(points.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), segments || 28);
    g.rotateX(-Math.PI / 2); // lathe axis y → -z (nose forward)
    return g;
  }

  function flameMaterial(color, opacity) {
    return new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity,
      blending: THREE.AdditiveBlending, depthWrite: false });
  }

  S.buildShip = function () {
    var ship = new THREE.Group();
    var hull = new THREE.Group(); // shakes/tilts inside ship
    ship.add(hull);

    var white = new THREE.MeshStandardMaterial({ color: 0xf4f1ff, roughness: 0.45, metalness: 0.1 });
    var red = new THREE.MeshStandardMaterial({ color: 0xff5470, roughness: 0.5 });
    var orange = new THREE.MeshStandardMaterial({ color: 0xffa630, roughness: 0.5 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x3a3f5c, roughness: 0.6, metalness: 0.4 });
    var glass = new THREE.MeshStandardMaterial({ color: 0x7fe7ff, roughness: 0.1, metalness: 0.2,
      transparent: true, opacity: 0.55, emissive: 0x1a6680, emissiveIntensity: 0.4 });

    // Body and nose.
    hull.add(new THREE.Mesh(lathe([[0, -0.2], [0.42, -0.2], [0.55, 0.3], [0.58, 0.9], [0.5, 1.5], [0.36, 1.85]]), white));
    hull.add(new THREE.Mesh(lathe([[0.36, 1.85], [0.26, 2.15], [0.12, 2.38], [0, 2.45]]), red));
    // Stripe ring.
    var stripe = new THREE.Mesh(new THREE.TorusGeometry(0.575, 0.05, 8, 32), orange);
    stripe.position.z = -0.75;
    hull.add(stripe);
    // Engine nozzle.
    var nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.35, 20, 1, true), dark);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.z = 0.35;
    hull.add(nozzle);

    // Fins (four, chunky).
    var finShape = new THREE.Shape();
    finShape.moveTo(0, 0); finShape.lineTo(0.75, -0.35); finShape.lineTo(0.75, 0.15); finShape.lineTo(0, 0.95); finShape.lineTo(0, 0);
    var finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    finGeo.translate(0, 0, -0.04);
    for (var i = 0; i < 4; i++) {
      var fin = new THREE.Mesh(finGeo, i % 2 ? orange : red);
      var holder = new THREE.Group();
      holder.rotation.z = i * Math.PI / 2 + Math.PI / 4;
      fin.rotation.x = -Math.PI / 2;    // shape's y axis runs along the ship, toward the nose
      fin.position.set(0.42, 0, 0.2);
      holder.add(fin);
      hull.add(holder);
    }

    // Landing legs between the fins: folded flat along the hull in space, swung out for landing.
    var legs = [], legMat = dark, footMat = orange;
    var strutGeo = new THREE.CylinderGeometry(0.045, 0.06, 0.85, 8);
    strutGeo.rotateX(Math.PI / 2); strutGeo.translate(0, 0, 0.425);   // runs along +z from the pivot
    var footGeo = new THREE.SphereGeometry(0.1, 12, 8);
    for (var li = 0; li < 4; li++) {
      var mount = new THREE.Group();
      mount.rotation.z = li * Math.PI / 2;          // local +x points straight out from the hull
      var arm = new THREE.Group();
      arm.position.set(0.47, 0, 0.12);
      var strut = new THREE.Mesh(strutGeo, legMat);
      arm.add(strut);
      var foot = new THREE.Mesh(footGeo, footMat);
      foot.position.z = 0.85; foot.scale.set(1.3, 1.3, 0.7);
      arm.add(foot);
      mount.add(arm);
      hull.add(mount);
      legs.push(arm);
    }
    var FOLDED = Math.PI - 0.22, OUT = 0.64;   // angle from +z (the tail) toward the outside
    function setLegs(v) {
      v = Math.max(0, Math.min(1, v));
      var e = v * v * (3 - 2 * v);
      legs.forEach(function (arm) { arm.rotation.y = FOLDED + (OUT - FOLDED) * e; arm.visible = true; });
    }
    setLegs(0);

    // Cockpit bubble with a tiny pilot.
    var cockpit = new THREE.Group();
    cockpit.position.set(0, 0.42, -0.95);
    var pilotSkin = new THREE.MeshStandardMaterial({ color: 0x7bed9f, roughness: 0.6 });
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), pilotSkin);
    head.position.y = 0.05;
    cockpit.add(head);
    var eyeW = new THREE.MeshBasicMaterial({ color: 0xffffff }), eyeB = new THREE.MeshBasicMaterial({ color: 0x1d1530 });
    [-1, 1].forEach(function (s) {
      var e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), eyeW);
      e.position.set(s * 0.07, 0.1, -0.13);
      cockpit.add(e);
      var p = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), eyeB);
      p.position.set(s * 0.07, 0.1, -0.18);
      cockpit.add(p);
    });
    var antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 6), eyeB);
    antenna.position.set(0, 0.26, 0);
    cockpit.add(antenna);
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
    bulb.position.set(0, 0.35, 0);
    cockpit.add(bulb);
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    cockpit.add(dome);
    hull.add(cockpit);

    // Warning light that blinks during turbulence.
    var warnMat = new THREE.MeshBasicMaterial({ color: 0x552222 });
    var warn = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), warnMat);
    warn.position.set(0, 0.6, -0.2);
    hull.add(warn);

    // Flame: two nested additive cones pointing back (+Z), plus a light.
    var flame = new THREE.Group();
    flame.position.z = 0.5;
    var outer = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.6, 20, 1, true), flameMaterial(0xff7a30, 0.75));
    var inner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.1, 16, 1, true), flameMaterial(0xfff1a8, 0.95));
    // Wide end at the nozzle, tip trailing behind (+Z).
    outer.geometry.translate(0, 0.8, 0);
    inner.geometry.translate(0, 0.55, 0);
    [outer, inner].forEach(function (m) { m.rotation.x = Math.PI / 2; flame.add(m); });
    hull.add(flame);
    var glow = new THREE.PointLight(0xff9a40, 2, 6, 1.5);
    glow.position.z = 1.2;
    hull.add(glow);

    var thrust = 1, flicker = 0;
    ship.userData = {
      hull: hull,
      setLegs: setLegs,
      // Distance from the ship's origin down to the ground when it stands on its legs.
      standHeight: 0.12 + Math.cos(0.64) * 0.85 + 0.07,   // pivot z + strut + half a foot
      setThrust: function (v) { thrust = Math.max(0, Math.min(1.2, v)); },
      update: function (t, opts) {
        flicker = 0.85 + 0.15 * Math.sin(t * 40) * Math.sin(t * 23.7);
        var len = (0.25 + thrust) * flicker;
        flame.scale.set(0.6 + 0.4 * thrust, 0.6 + 0.4 * thrust, len);
        flame.visible = thrust > 0.02;
        glow.intensity = 0.5 + 2.5 * thrust * flicker;
        var blinking = opts && opts.warning && Math.sin(t * 12) > 0;
        warnMat.color.setHex(blinking ? 0xff3040 : 0x552222);
        head.rotation.y = Math.sin(t * 0.6) * 0.3;
      }
    };
    return ship;
  };
})(globalThis.QQ = globalThis.QQ || {});
