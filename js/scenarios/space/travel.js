// Flying through space toward the next planet.
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  var STAR_COUNT = 2600, DUST_COUNT = 260;
  var FIELD = { x: 160, y: 110, near: 30, far: -700 };
  var DUST = { x: 26, y: 16, near: 12, far: -160 };
  var SPEED = { quiet: 1, turbulence: 0.25, drifting: -0.55, orbit: 0.04, approach: 2.2 };

  function dotTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.25, 'rgba(255,255,255,0.8)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // A painted planet surface: wavy bands, blotches and clouds.
  function planetTexture(stop) {
    var r = QQ.rng.create(QQ.rng.hash('planet:' + stop.id));
    var c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    var g = c.getContext('2d');
    g.fillStyle = stop.planet.base;
    g.fillRect(0, 0, 512, 256);
    var bands = r.int(4, 7);
    for (var b = 0; b < bands; b++) {
      var y0 = r.range(20, 236), h = r.range(8, 30), amp = r.range(3, 12), freq = r.int(2, 5);
      g.fillStyle = b % 2 ? stop.planet.band : S.creatures.mix(stop.planet.base, stop.planet.band, 0.5);
      g.globalAlpha = r.range(0.45, 0.9);
      g.beginPath();
      for (var x = 0; x <= 512; x += 8) g.lineTo(x, y0 + Math.sin(x / 512 * Math.PI * 2 * freq + b) * amp);
      for (var x2 = 512; x2 >= 0; x2 -= 8) g.lineTo(x2, y0 + h + Math.sin(x2 / 512 * Math.PI * 2 * freq + b + 1) * amp);
      g.closePath();
      g.fill();
    }
    for (var s = 0; s < 26; s++) {
      g.globalAlpha = r.range(0.15, 0.45);
      g.fillStyle = r.chance(0.5) ? '#ffffff' : stop.ground[1];
      g.beginPath();
      g.ellipse(r.range(0, 512), r.range(30, 226), r.range(10, 50), r.range(4, 14), 0, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    return t;
  }

  function ringTexture(stop) {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 4;
    var g = c.getContext('2d');
    var r = QQ.rng.create(QQ.rng.hash('ring:' + stop.id));
    for (var x = 0; x < 256; x++) {
      var a = 0.25 + 0.6 * r.next();
      if (x < 10 || x > 246) a *= x < 10 ? x / 10 : (256 - x) / 10;
      g.fillStyle = x % 40 < 20 ? stop.planet.band : '#ffffff';
      g.globalAlpha = a;
      g.fillRect(x, 0, 1, 4);
    }
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // Soft white cloud bands on a transparent canvas, for a shell around the planet.
  function cloudTexture(stop) {
    var r = QQ.rng.create(QQ.rng.hash('clouds:' + stop.id));
    var c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    var g = c.getContext('2d');
    for (var i = 0; i < 70; i++) {
      var x = r.range(0, 512), y = r.range(28, 228), w = r.range(18, 70), h = r.range(4, 12);
      g.globalAlpha = r.range(0.25, 0.6);
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
      g.fill();
      if (x + w > 512) { g.beginPath(); g.ellipse(x - 512, y, w, h, 0, 0, Math.PI * 2); g.fill(); }  // wrap around
    }
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    return t;
  }

  function buildPlanet(stop, glowTex) {
    var group = new THREE.Group();
    var R = 30;
    var r = QQ.rng.create(QQ.rng.hash('moons:' + stop.id));
    var mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32),
      new THREE.MeshStandardMaterial({ map: planetTexture(stop), roughness: 0.9, metalness: 0 }));
    mesh.rotation.z = 0.25;
    group.add(mesh);
    var clouds = new THREE.Mesh(new THREE.SphereGeometry(R * 1.03, 48, 32),
      new THREE.MeshStandardMaterial({ map: cloudTexture(stop), transparent: true, depthWrite: false, roughness: 1 }));
    clouds.rotation.z = 0.25;
    group.add(clouds);
    // A moon or two, circling on tilted paths.
    var moons = [];
    var moonCount = stop.planet.ring ? 1 : r.int(1, 2);
    for (var mi = 0; mi < moonCount; mi++) {
      var mr = R * r.range(0.1, 0.18);
      var moon = new THREE.Mesh(new THREE.SphereGeometry(mr, 24, 16),
        new THREE.MeshStandardMaterial({ color: S.creatures.mix(r.chance(0.5) ? stop.planet.band : '#cfcfe6', '#ffffff', 0.35), roughness: 1 }));
      group.add(moon);
      moons.push({ mesh: moon, dist: R * r.range(1.9, 2.7), speed: r.range(0.08, 0.16) * (r.chance(0.5) ? 1 : -1),
        angle: r.range(0, Math.PI * 2), tilt: r.range(-0.45, 0.45) });
    }
    var atmo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: S.creatures.mix(stop.planet.base, '#ffffff', 0.4),
      transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    atmo.scale.set(R * 2.9, R * 2.9, 1);
    group.add(atmo);
    if (stop.planet.ring) {
      var inner = R * 1.4, outer = R * 2.2;
      var rg = new THREE.RingGeometry(inner, outer, 96, 1);
      var pos = rg.attributes.position, uv = rg.attributes.uv, v = new THREE.Vector3();
      for (var i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5);
      }
      var ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: ringTexture(stop), transparent: true,
        side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2 + 0.35;
      ring.rotation.y = 0.2;
      group.add(ring);
    }
    group.userData = { spin: mesh, clouds: clouds, moons: moons, radius: R };
    return group;
  }

  S.buildTravelPlanet = buildPlanet;

  function skyMaterial() {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { c1: { value: new THREE.Color('#070a1f') }, c2: { value: new THREE.Color('#3a1f6e') },
        c3: { value: new THREE.Color('#1f6e6a') }, time: { value: 0 } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform float time; varying vec3 vDir;',
        'float hash(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }',
        'float noise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);',
        ' return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),',
        '  mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y), f.z); }',
        'float fbm(vec3 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++){ v += a*noise(p); p *= 2.03; a *= 0.5; } return v; }',
        'void main(){ vec3 d = normalize(vDir);',
        ' float n = fbm(d*2.2 + vec3(0.0, 0.0, time*0.004));',
        ' float m = fbm(d*4.1 + vec3(7.3, 1.1, -time*0.003));',
        ' vec3 col = c1;',
        ' col = mix(col, c2, smoothstep(0.35, 0.8, n) * 0.85);',
        ' col = mix(col, c3, smoothstep(0.45, 0.85, m) * 0.6);',
        ' gl_FragColor = vec4(col, 1.0); }'
      ].join('\n')
    });
  }

  function makeAsteroid(r) {
    var g = new THREE.IcosahedronGeometry(1, 1);
    var p = g.attributes.position, v = new THREE.Vector3();
    for (var i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).multiplyScalar(0.75 + 0.5 * r.next());
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x8a7f9a, roughness: 1, flatShading: true }));
    return m;
  }

  S.createTravel = function (renderer) {
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 3000);
    var r = QQ.rng.create(2024);
    var glowTex = dotTexture();

    var sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), skyMaterial());
    scene.add(sky);

    scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x302040, 1.1));
    var sun = new THREE.DirectionalLight(0xfff2dd, 2.4);
    sun.position.set(-60, 40, 30);
    scene.add(sun);

    // Stars.
    var starPos = new Float32Array(STAR_COUNT * 3), starCol = new Float32Array(STAR_COUNT * 3);
    var tints = [new THREE.Color('#ffffff'), new THREE.Color('#ffe9c4'), new THREE.Color('#c4dcff'), new THREE.Color('#ffd1f0')];
    for (var i = 0; i < STAR_COUNT; i++) {
      starPos[i * 3] = r.range(-FIELD.x, FIELD.x);
      starPos[i * 3 + 1] = r.range(-FIELD.y, FIELD.y);
      starPos[i * 3 + 2] = r.range(FIELD.far, FIELD.near);
      var c = r.pick(tints);
      starCol[i * 3] = c.r; starCol[i * 3 + 1] = c.g; starCol[i * 3 + 2] = c.b;
    }
    var starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 2.2, map: glowTex, vertexColors: true,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    scene.add(stars);

    // Speed streaks close to the ship.
    var dust = [];
    for (var d = 0; d < DUST_COUNT; d++) {
      dust.push([r.range(-DUST.x, DUST.x), r.range(-DUST.y, DUST.y), r.range(DUST.far, DUST.near)]);
    }
    var dustPos = new Float32Array(DUST_COUNT * 6);
    var dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    var dustMat = new THREE.LineBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.6,
      blending: THREE.AdditiveBlending, depthWrite: false });
    var streaks = new THREE.LineSegments(dustGeo, dustMat);
    scene.add(streaks);

    // Asteroids drifting by.
    var rocks = [];
    for (var a = 0; a < 7; a++) {
      var rock = makeAsteroid(r);
      var s = r.range(0.6, 2.4);
      rock.scale.set(s, s * r.range(0.7, 1), s);
      rock.position.set(r.pick([-1, 1]) * r.range(8, 40), r.range(-14, 14), r.range(-400, -20));
      rock.userData.spin = new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).multiplyScalar(0.6);
      scene.add(rock);
      rocks.push(rock);
    }

    var ship = S.buildShip();
    scene.add(ship);

    var planet = null, stopIndex = -1;
    var sight = null;   // the wonder drifting past right now, if any

    // Frees what an object owns, keeping textures and geometry shared with others.
    function disposeObj(obj) {
      obj.traverse(function (o) {
        if (o.geometry && !o.isSprite && !o.geometry.userData.shared) o.geometry.dispose();
        if (o.material && !o.material.userData.shared) {
          var map = o.material.map;
          if (map && map !== glowTex && !map.userData.shared) map.dispose();
          o.material.dispose();
        }
      });
    }
    function clearSight() {
      if (!sight) return;
      scene.remove(sight.object);
      disposeObj(sight.object);
      sight = null;
    }
    function startSight(id) {
      clearSight();
      var s = S.buildSight(id, { glowTex: glowTex, camera: camera, rng: QQ.rng.create(QQ.rng.hash('sight:' + id + ':' + Date.now())) });
      if (!s) return;
      sight = { object: s.object, duration: s.duration, update: s.update, t: 0 };
      scene.add(s.object);
      s.update(0, 0, 0);
    }
    // The planet we just took off from, sinking away below us for a few seconds.
    var leaving = null;
    function clearLeaving() { if (leaving) { scene.remove(leaving); disposeObj(leaving); leaving = null; } }
    function depart(prevIndex) {
      clearLeaving();
      if (prevIndex === null || prevIndex === undefined || !S.STOPS[prevIndex]) return;
      leaving = buildPlanet(S.STOPS[prevIndex], glowTex);
      leaving.scale.setScalar(1.6);
      scene.add(leaving);
    }
    var skyTarget = { c2: new THREE.Color(), c3: new THREE.Color() };
    var speed = 0, shake = 0, tilt = 0;

    function setStop(i) {
      if (i === stopIndex) return;
      stopIndex = i;
      var stop = S.STOPS[i];
      if (planet) {
        scene.remove(planet);
        // The glow texture is shared with the stars, and every sprite shares one geometry inside three.
        disposeObj(planet);
      }
      planet = buildPlanet(stop, glowTex);
      scene.add(planet);
      skyTarget.c2.set(stop.planet.base).multiplyScalar(0.55);
      skyTarget.c3.set(stop.planet.band).multiplyScalar(0.45);
    }

    function ease(x) { return x * x * (3 - 2 * x); }

    function update(dt, t, info) {
      var status = info.status;
      var approach = info.approach || 0;
      var target = approach > 0 ? SPEED.approach : info.depart !== undefined && info.depart !== null ? SPEED.quiet
        : (SPEED[status] !== undefined ? SPEED[status] : 0);
      speed += (target - speed) * Math.min(1, dt * 1.6);

      var mat = sky.material;
      mat.uniforms.time.value = t;
      mat.uniforms.c2.value.lerp(skyTarget.c2, Math.min(1, dt * 0.8));
      mat.uniforms.c3.value.lerp(skyTarget.c3, Math.min(1, dt * 0.8));

      // Stars stream past (backwards when drifting).
      var p = starGeo.attributes.position.array;
      var move = speed * dt * 60;
      var span = FIELD.near - FIELD.far;
      for (var i = 0; i < STAR_COUNT; i++) {
        var z = p[i * 3 + 2] + move;
        if (z > FIELD.near) z -= span; else if (z < FIELD.far) z += span;
        p[i * 3 + 2] = z;
      }
      starGeo.attributes.position.needsUpdate = true;

      var dmove = speed * dt * 90, dspan = DUST.near - DUST.far;
      var len = speed * 6;
      for (var k = 0; k < DUST_COUNT; k++) {
        var q = dust[k];
        q[2] += dmove;
        if (q[2] > DUST.near) q[2] -= dspan; else if (q[2] < DUST.far) q[2] += dspan;
        dustPos.set([q[0], q[1], q[2], q[0], q[1], q[2] - len], k * 6);
      }
      dustGeo.attributes.position.needsUpdate = true;
      dustMat.opacity = Math.min(0.7, Math.abs(speed) * 0.6);

      rocks.forEach(function (rock) {
        rock.position.z += speed * dt * 25;
        if (rock.position.z > 30) rock.position.z -= 430;
        if (rock.position.z < -400) rock.position.z += 430;
        rock.rotation.x += rock.userData.spin.x * dt;
        rock.rotation.y += rock.userData.spin.y * dt;
      });

      // The target planet comes closer as the leg progresses.
      if (planet) {
        var f = ease(Math.max(0, Math.min(1, info.fraction)));
        planet.position.set(-30 + 6 * f, 60 - 30 * f, -S.planetDistance(info.fraction));
        var pu = planet.userData;
        pu.spin.rotation.y += dt * 0.05;
        pu.clouds.rotation.y += dt * 0.075;
        pu.moons.forEach(function (m) {
          m.angle += dt * m.speed;
          m.mesh.position.set(Math.cos(m.angle) * m.dist, Math.sin(m.angle) * m.dist * m.tilt, Math.sin(m.angle) * m.dist);
        });
      }

      if (sight) {
        sight.t += dt;
        var sp = sight.t / sight.duration;
        if (sp >= 1) clearSight(); else sight.update(sp, t, dt);
      }

      // Leaving a planet: it slides away beneath and behind us while the ship climbs out.
      var dep = info.depart;
      if (leaving && (dep === undefined || dep === null || dep >= 1)) clearLeaving();
      var climb = 0;
      if (leaving) {
        var reach = S.spaceReach(info.gentle);           // reduced motion: start further along, move less
        var du = 1 - reach + reach * dep, dk = du * du;
        leaving.position.set(-6, -52 - 70 * dk, -40 + 120 * dk);
        leaving.userData.spin.rotation.y += dt * 0.05;
        leaving.userData.clouds.rotation.y += dt * 0.075;
        climb = (1 - ease(Math.min(1, dep * 1.4))) * reach;
      }

      // Ship reactions.
      var hull = ship.userData.hull;
      var wantShake = status === 'turbulence' ? 1 : status === 'drifting' ? 0.35 : 0;
      shake += (wantShake - shake) * Math.min(1, dt * 4);
      var wantTilt = status === 'drifting' ? 0.18 : status === 'quiet' ? -0.04 : 0;
      tilt += (wantTilt - tilt) * Math.min(1, dt * 2);
      hull.position.set(Math.sin(t * 31) * 0.07 * shake, Math.sin(t * 1.3) * 0.12 + Math.sin(t * 37) * 0.06 * shake, 0);
      hull.rotation.set(tilt + Math.sin(t * 0.9) * 0.03, 0, Math.sin(t * 0.7) * 0.06 + Math.sin(t * 29) * 0.05 * shake);
      var thrust = status === 'quiet' ? 1 : status === 'turbulence' ? 0.45 : status === 'drifting' ? 0.12 : 0.3;
      if (approach > 0 || leaving) thrust = 1.2;
      ship.userData.setThrust(thrust);
      ship.userData.update(t, { warning: status === 'turbulence' || status === 'drifting' });

      // Camera: behind and above, gently swaying. On arrival the ship and camera dive at the planet
      // together, ending just above its clouds with the planet filling the view.
      camera.position.set(5.2 + Math.sin(t * 0.21) * 0.4, 2.5 + Math.sin(t * 0.17) * 0.25, 8.2);
      ship.position.set(0, -6 * climb, 0);
      ship.quaternion.identity();
      ship.rotateX(0.45 * climb);
      var look = tmpLook.set(-2.2, 1.2 - 8 * climb, -14);
      if (planet && approach > 0) {
        var a = info.gentle ? ease(approach) : approach * approach * approach;   // speeds up as it dives
        var toward = tmpA.copy(camStart).sub(planet.position).normalize();
        var camEnd = tmpB.copy(planet.position).addScaledVector(toward, planet.userData.radius * 1.12);
        var travelBy = tmpC.copy(camEnd).sub(camStart).multiplyScalar(a * S.spaceReach(info.gentle));   // reduced motion: a shorter, slower dive
        camera.position.add(travelBy);
        ship.position.add(travelBy).addScaledVector(toward, -4 * a);
        look.add(travelBy).lerp(planet.position, ease(Math.min(1, approach * 1.6)));
        tmpD.copy(ship.position).multiplyScalar(2).sub(planet.position);   // nose (-z) toward the planet
        tmpQ.copy(ship.quaternion);
        ship.lookAt(tmpD);
        ship.quaternion.slerpQuaternions(tmpQ, ship.quaternion, ease(Math.min(1, approach * 2)));
      }
      camera.lookAt(look);
    }
    var camStart = new THREE.Vector3(5.2, 2.5, 8.2), tmpLook = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(),
      tmpC = new THREE.Vector3(), tmpD = new THREE.Vector3(), tmpQ = new THREE.Quaternion();

    function resize(w, h) {
      camera.aspect = w / h;
      camera.fov = w / h < 1.2 ? 70 : 55;
      camera.updateProjectionMatrix();
    }

    return { scene: scene, camera: camera, setStop: setStop, update: update, resize: resize,
      depart: depart, startSight: startSight, clearSight: clearSight, sightPlaying: function () { return !!sight; },
      seekSight: function (p) { if (sight) sight.t = p * sight.duration; } };   // dev preview only
  };
})(globalThis.QQ = globalThis.QQ || {});
