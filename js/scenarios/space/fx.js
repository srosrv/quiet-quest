// Little particle effects on a planet: landing dust, snow, bubbles, sparks, fireflies and sleepy z's.
// One THREE.Points per kind, so each kind costs a single draw call however many are alive.
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  var texCache = {};
  function tex(key, draw) {
    if (!texCache[key]) {
      var c = document.createElement('canvas');
      c.width = c.height = 64;
      draw(c.getContext('2d'));
      var t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.userData.shared = true;
      texCache[key] = t;
    }
    return texCache[key];
  }
  function soft(g) {
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  }
  function puff(g) {
    var grd = g.createRadialGradient(32, 32, 4, 32, 32, 31);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(0.6, 'rgba(255,255,255,0.45)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  }
  function bubble(g) {
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    g.lineWidth = 4;
    g.beginPath(); g.arc(32, 32, 24, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath(); g.arc(23, 22, 5, 0, Math.PI * 2); g.fill();
  }
  function zed(g) {
    g.fillStyle = '#ffffff';
    g.font = 'bold 52px sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('z', 32, 34);
  }

  var KINDS = {
    dust:     { tex: function () { return tex('puff', puff); }, size: 2.6, additive: false, gravity: -0.6, drag: 1.4, max: 160 },
    snow:     { tex: function () { return tex('soft', soft); }, size: 0.7, additive: false, gravity: -1.2, drag: 1.0, max: 220 },
    bubbles:  { tex: function () { return tex('bubble', bubble); }, size: 0.75, additive: false, gravity: 0.9, drag: 0.6, max: 90 },
    sparks:   { tex: function () { return tex('soft', soft); }, size: 0.45, additive: true, gravity: 1.4, drag: 0.4, max: 120 },
    fireflies:{ tex: function () { return tex('soft', soft); }, size: 0.9, additive: true, gravity: 0, drag: 0.2, max: 90 },
    zzz:      { tex: function () { return tex('zed', zed); }, size: 0.8, additive: false, gravity: 0.45, drag: 0.8, max: 30 }
  };

  function Pool(kind) {
    var k = KINDS[kind], n = k.max;
    this.k = k; this.n = n; this.next = 0;
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3);
    this.life = new Float32Array(n); this.age = new Float32Array(n); this.wob = new Float32Array(n);
    this.rgb = new Float32Array(n * 3);
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.col = new THREE.BufferAttribute(new Float32Array(n * 4), 4);
    g.setAttribute('color', this.col);
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: k.size, map: k.tex(), vertexColors: true, transparent: true,
      depthWrite: false, blending: k.additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
    for (var i = 0; i < n; i++) this.pos[i * 3 + 1] = -9999;
  }
  Pool.prototype.spawn = function (x, y, z, vx, vy, vz, life, color) {
    var i = this.next; this.next = (i + 1) % this.n;
    this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3);
    this.life[i] = life; this.age[i] = 0; this.wob[i] = Math.random() * 6.28;
    this.rgb.set([color.r, color.g, color.b], i * 3);
  };
  Pool.prototype.update = function (dt, t) {
    var k = this.k, p = this.pos, v = this.vel, c = this.col, damp = Math.exp(-k.drag * dt);
    for (var i = 0; i < this.n; i++) {
      if (this.age[i] >= this.life[i]) { c.setXYZW(i, 0, 0, 0, 0); continue; }
      this.age[i] += dt;
      var a = this.age[i] / this.life[i];
      v[i * 3] *= damp; v[i * 3 + 1] = v[i * 3 + 1] * damp + k.gravity * dt; v[i * 3 + 2] *= damp;
      var wx = 0, wz = 0;
      if (k === KINDS.fireflies || k === KINDS.bubbles || k === KINDS.snow) {
        wx = Math.sin(t * 1.7 + this.wob[i]) * 0.4 * dt; wz = Math.cos(t * 1.3 + this.wob[i]) * 0.4 * dt;
      }
      p[i * 3] += v[i * 3] * dt + wx; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt + wz;
      var alpha = Math.min(1, a * 6) * (1 - a);
      if (k === KINDS.fireflies) alpha *= 0.5 + 0.5 * Math.sin(t * 3 + this.wob[i] * 3);
      c.setXYZW(i, this.rgb[i * 3], this.rgb[i * 3 + 1], this.rgb[i * 3 + 2], alpha);
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    c.needsUpdate = true;
  };

  // Particle effects living in `parent` (a group that is cleared with the planet).
  S.createFx = function (parent) {
    var pools = {}, tmp = new THREE.Color();
    function pool(kind) {
      if (!pools[kind]) { pools[kind] = new Pool(kind); parent.add(pools[kind].points); }
      return pools[kind];
    }
    return {
      // A ring of dust (or snow) kicked up around a point on the ground.
      burst: function (kind, x, y, z, color, count, power) {
        var pl = pool(kind); tmp.set(color);
        for (var i = 0; i < count; i++) {
          var a = Math.random() * Math.PI * 2, s = (0.6 + Math.random()) * (power || 1) * 5;
          pl.spawn(x + Math.sin(a) * 0.8, y + 0.2, z + Math.cos(a) * 0.8, Math.sin(a) * s, 0.4 + Math.random() * 1.6, Math.cos(a) * s,
            1.6 + Math.random() * 1.6, tmp);
        }
      },
      // A single particle with its own velocity: bubbles, sparks, fireflies, z's.
      emit: function (kind, x, y, z, vx, vy, vz, life, color) {
        tmp.set(color);
        pool(kind).spawn(x, y, z, vx, vy, vz, life, tmp);
      },
      update: function (dt, t) { for (var k in pools) pools[k].update(dt, t); }
    };
  };
})(globalThis.QQ = globalThis.QQ || {});
