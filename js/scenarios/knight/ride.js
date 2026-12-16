// Riding the road to the next castle. The knight stays near the origin facing -z; the
// countryside scrolls as the horse moves, and the castle stands still on it: how much road is
// left follows the class's progress (see "the ride" in road.js).
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;

  var WANT = { quiet: 'ride', drifting: 'back' };       // anything else: hold
  var FOE_Z = -6.5, FOE_SCALE = 1.3;         // an enemy blocks the road this far ahead

  K.createRide = function (renderer) {
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 3200);
    scene.fog = new THREE.Fog(0xcfe9f7, 140, 1250);
    K.look.setupRenderer(renderer);
    var hemi = new THREE.HemisphereLight(0xdff1ff, 0x857c68, 0.6);
    var sun = K.look.sun(0xfff2dd, 2.4, 64);
    var SUN_DIR = new THREE.Vector3(-60, 90, 40).normalize(), sunAt = new THREE.Vector3();
    var envTex = null;
    scene.add(hemi, sun, sun.target);

    var rider = K.buildRider();
    scene.add(rider.group);

    var stopIndex = -1, country = null, castle = null, leaving = null;
    var speed = 0, gateT = 0, departScroll = 0, scrolled = 0, lastD = null;
    var road = null, roadFor = 0, rideUpFrom = null;       // where we are on the road (K.newRoad), and the leg length it's for
    var foe = null;            // { slot, obj, state: 'enter'|'block'|'react', t, z }
    var lastEnc = null, notes = [], noteTimer = 0, wide = 0;

    function clearFoe() {
      if (foe && foe.obj) { scene.remove(foe.obj.group); foe.obj.dispose(); }
      foe = null;
    }
    function clearLeaving() {
      if (!leaving) return;
      scene.remove(leaving.group);
      leaving.dispose();
      leaving = null;
    }

    function setStop(i) {
      if (i === stopIndex && country) return;
      stopIndex = i;
      var stop = K.STOPS[i];
      if (country) { scene.remove(country.group); country.dispose(); }
      if (castle) { scene.remove(castle.group); castle.dispose(); }
      country = K.buildCountry(stop);
      scene.add(country.group);
      castle = K.buildCastle(stop);
      scene.add(castle.group);
      scene.fog.color.set(stop.land.fog);
      K.look.free(envTex);
      envTex = K.look.environment(renderer, stop.land.sky[0], stop.land.sky[1], stop.land.ground);
      scene.environment = envTex;
      scene.environmentIntensity = stop.night ? 0.35 : 0.75;
      hemi.intensity = stop.night ? 0.35 : 0.6;
      hemi.color.set(stop.night ? 0x8a9aff : 0xdff1ff);
      sun.intensity = stop.night ? 0.8 : 2.4;
      sun.color.set(stop.night ? 0xbfc8ff : 0xfff2dd);
      if (country.setQuality) country.setQuality(K.look.level);
      clearFoe();
      lastEnc = null;
      lastD = null;
      road = null;
      wide = 0;
    }

    // Riding out of the castle we were just at (prevIndex), or nothing (null).
    function depart(prevIndex) {
      clearLeaving();
      gateT = 0;
      road = null;
      if (prevIndex === null || prevIndex === undefined) return;
      leaving = K.buildCastle(K.STOPS[prevIndex]);
      scene.add(leaving.group);                  // we come out of its back gate, which faces the way we're riding
      departScroll = scrolled;
    }

    // ---------- music notes from the lute ----------
    function spawnNote(target) {
      var cols = ['#ffe066', '#ff8ad8', '#8ae6ff', '#b9ff8a'];
      var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: kit.glyph(Math.random() < 0.5 ? '♪' : '♫', cols[notes.length % cols.length]),
        transparent: true, depthWrite: false }));
      spr.scale.set(0.7, 0.7, 1);
      scene.add(spr);
      notes.push({ spr: spr, t: 0, from: new THREE.Vector3(0.4, 3.0, -0.6), to: target.clone(), wob: Math.random() * 6 });
    }
    function updateNotes(dt) {
      for (var i = notes.length - 1; i >= 0; i--) {
        var n = notes[i];
        n.t += dt / 1.6;
        if (n.t >= 1) { scene.remove(n.spr); n.spr.material.dispose(); notes.splice(i, 1); continue; }
        n.spr.position.lerpVectors(n.from, n.to, n.t);
        n.spr.position.y += Math.sin(n.t * Math.PI) * 1.4;
        n.spr.position.x += Math.sin(n.t * 9 + n.wob) * 0.25;
        n.spr.material.opacity = Math.min(1, (1 - n.t) * 3, n.t * 6);
      }
    }

    // ---------- the naughty enemy on the road ----------
    function updateFoe(dt, t, info, dz) {
      var enc = info.encounter;
      if (enc && (!foe || foe.slot !== enc.slot || foe.state === 'react')) {
        clearFoe();
        var rec = { seed: enc.foe.seed, name: enc.foe.name };
        foe = { slot: enc.slot, state: 'enter', t: 0, z: FOE_Z, obj: K.buildFoe ? K.buildFoe(rec) : null, side: Math.random() < 0.5 ? -1 : 1 };
        if (foe.obj) { foe.obj.group.scale.setScalar(FOE_SCALE); scene.add(foe.obj.group); }
      }
      if (!enc && foe && foe.state !== 'react' && lastEnc && info.fraction >= K.ZONES[lastEnc.slot].end) {
        foe.state = 'react'; foe.t = 0;          // won over!
      }
      if (!enc && foe && foe.state !== 'react') clearFoe();     // drifted out some other way (e.g. a new quest)
      lastEnc = enc;
      if (!foe) return;
      foe.t += dt;
      if (foe.state === 'enter' && foe.t > 1.2) foe.state = 'block';
      if (foe.state === 'react') foe.z += dz;      // stays where it was on the road as we ride on
      if (foe.z > 25 || (foe.state === 'react' && foe.t > 12)) { clearFoe(); return; }
      if (!foe.obj) return;
      var g = foe.obj.group;
      var enterK = foe.state === 'enter' ? kit.ease(foe.t / 1.2) : 1;
      g.position.set(foe.side * 7 * (1 - enterK), Math.sin(enterK * Math.PI) * 1.2, foe.z);
      var mode = foe.state === 'react' ? 'react' : info.status === 'quiet' ? 'charmed' : info.status === 'drifting' ? 'cheeky' : 'mischief';
      foe.obj.update(dt, t, { mode: mode, meter: enc ? enc.meter : 0, reactT: foe.state === 'react' ? foe.t : 0, side: foe.side });
      if (mode === 'charmed') {
        noteTimer -= dt;
        if (noteTimer <= 0) { noteTimer = 0.4; spawnNote(g.localToWorld(foe.obj.focus.clone())); }
      }
    }

    var camPos = new THREE.Vector3(), look = new THREE.Vector3(), tmpV = new THREE.Vector3();
    var orbitPos = new THREE.Vector3(), orbitLook = new THREE.Vector3();
    var END_ANGLE = Math.atan2(2.8, 7.8);       // where the riding camera sits, seen from above
    function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

    // info: { status, fraction, legSeconds, approach (0..1 riding up to the gate), depart (0..1 riding away), gentle, encounter }
    function update(dt, t, info) {
      if (!country) return;
      var status = info.status, approach = info.approach || 0, dep = info.depart;
      K.build.clock.value = t;
      if (leaving && (dep === undefined || dep === null || dep >= 1)) clearLeaving();

      // How much road is left, and how far the knight moves along it this frame. The ground and
      // the castle move together: the castle never slides over the fields.
      var legSeconds = info.legSeconds || 600, trueLeft = K.roadLeft(info.fraction, legSeconds), D, dz;
      if (!road) { road = K.newRoad(trueLeft); roadFor = legSeconds; }
      if (approach > 0) {
        if (rideUpFrom === null) rideUpFrom = road.left;       // any road still left (a few metres at most) is ridden too
        var a0 = info.gentle ? kit.ease(approach) : approach;
        D = K.castleAhead(0) - K.APPROACH + (K.APPROACH + rideUpFrom) / K.APPROACH * (info.gentle ? K.APPROACH * (1 - a0) : K.approachLeft(a0));
        if (approach >= 1) gateT += dt;
        dz = lastD === null ? 0 : Math.max(0, lastD - D);
        speed = dt > 0 ? dz / dt : 0;
        if (approach >= 1) { speed = 3; dz = 0; }
      } else {
        rideUpFrom = null;
        var want = info.encounter ? 'hold' : WANT[status] || 'hold';
        if (foe && foe.state === 'react' && foe.t < 2.1) want = 'hold';     // a moment to see them won over
        if (leaving) {                             // out of the gate at a canter (the leg hasn't started yet)
          road.speed += (7 - road.speed) * Math.min(1, dt * 2.5);
          dz = road.speed * dt;
        } else {
          dz = K.stepRoad(road, trueLeft, want, dt, roadFor !== legSeconds);
          roadFor = legSeconds;
        }
        speed = dt > 0 ? dz / dt : road.speed;
        D = K.castleAhead(road.left);
      }
      lastD = D;
      scrolled += dz;

      castle.group.position.set(0, 0, -D);
      // The castle we've left stays where it was on the road and falls behind us. (With reduced
      // motion the camera doesn't circle, so start with the gate just behind it.)
      if (leaving) leaving.group.position.set(-leaving.back.x, 0, leaving.back.front + 1.2 + (info.gentle ? 9 : 0) + (scrolled - departScroll));
      castle.setBridge(approach > 0 ? Math.min(1, approach / 0.55) : 0);
      castle.update(t);
      var keepClear = [{ z: -D, clear: castle.radius, roadEnd: -D + (castle.radius > 60 ? castle.radius : castle.bridgeEnd) }];
      if (leaving) keepClear.push({ x: leaving.group.position.x, z: leaving.group.position.z, clear: leaving.radius });
      country.update(dt, t, dz, keepClear);

      updateFoe(dt, t, info, dz);
      K.sculptSome(4);                 // make whoever's next, a few milliseconds at a time
      var playing = !!(info.encounter && status === 'quiet');
      updateNotes(dt);

      // The knight rides into the dark gateway at the end of an arrival.
      var kz = -gateT * 3.2;
      rider.group.position.set(0, Math.max(castle.deck(D + kz), leaving ? leaving.back.deck(leaving.group.position.z) : 0), kz);   // up onto a causeway or bridge
      rider.update(dt, t, { speed: approach >= 1 ? 3 : speed, lute: playing, nervous: status === 'turbulence' || (info.encounter && status === 'drifting') ? 1 : 0 });

      // Camera: behind and above the knight, gently swaying.
      camPos.set(2.8 + Math.sin(t * 0.21) * 0.35, 3.4 + Math.sin(t * 0.17) * 0.2, 7.8);
      look.set(-0.8, 1.7, -12);
      // Frame the knight and the enemy together while facing one, and for a moment after.
      var wantWide = info.encounter || (foe && (foe.state !== 'react' || foe.t < 3.0)) ? 1 : 0;
      wide += (wantWide - wide) * Math.min(1, dt * 1.6);
      if (wide > 0.001) {
        var w = kit.ease(wide);
        camPos.lerp(tmpV.set(4.6, 3.0, 6.4), w);
        look.lerp(tmpV.set(-0.4, 1.6, FOE_Z), w);
      }
      if (approach > 0) {
        var a = info.gentle ? kit.ease(approach) * 0.5 : kit.ease(approach);
        camPos.lerp(tmpV.set(0.9, 2.7, 5.6), a);
        look.lerp(tmpV.set(0, 2.4, -9), a);
        camPos.z += kz; look.z += kz;
      }
      if (leaving) {
        // (With reduced motion the camera doesn't circle, so it starts with the gate just behind it.)
        leaving.update(t);
        if (!info.gentle) {
          // Start in front of the knight looking back at the gate, then circle round behind,
          // keeping the knight in view, and settle into the usual riding camera.
          var swing = kit.ease(clamp01((dep - 0.2) / 0.6));
          var th = kit.lerp(Math.PI * 0.96, END_ANGLE, swing);
          orbitPos.set(Math.sin(th) * 8.3, 3.2, Math.cos(th) * 8.3);
          orbitLook.set(0, 1.8, 0);
          camPos.copy(orbitPos.lerp(camPos, kit.ease(clamp01((swing - 0.75) / 0.25))));
          look.copy(orbitLook.lerp(look, kit.ease(clamp01((swing - 0.5) / 0.5))));
        }
      }
      camera.position.copy(camPos);
      camera.lookAt(look);
      K.look.aim(sun, SUN_DIR, sunAt.set(0, 0, kz - 14), 120);   // shadows framed on the knight and the road ahead
    }

    function setQuality(level) {
      K.look.applyToSun(sun, level);
      if (country && country.setQuality) country.setQuality(level);
    }

    function resize(w, h) {
      camera.aspect = w / h;
      camera.fov = w / h < 1.2 ? 70 : 55;
      camera.updateProjectionMatrix();
    }

    return { scene: scene, camera: camera, setStop: setStop, depart: depart, update: update, resize: resize, setQuality: setQuality,
      startSight: function () {}, clearSight: function () {} };
  };
})(globalThis.QQ = globalThis.QQ || {});
