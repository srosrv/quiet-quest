// The countryside along the road to a castle: sky, hills, ground, the road itself, and the
// scenery beside it (trees, fences, sheep, windmills…), chosen by the stop's `land`.
// The knight stays at the origin facing -z; scenery scrolls toward +z as the horse moves.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;

  var SPAN = 440, Z_BACK = 30;       // scenery lives in z from Z_BACK - SPAN to Z_BACK
  var ROAD_W = 4.2;

  function canvasTex(w, h, draw, rx, ry) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx || 1, ry || 1);
    t.anisotropy = 4;
    return t;
  }
  function grassTex(land, r) {
    var light = new THREE.Color(land.ground).lerp(new THREE.Color('#ffffff'), 0.35).getStyle();
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = land.ground; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 160; i++) {
        g.globalAlpha = r.range(0.12, 0.35);
        g.fillStyle = r.chance(0.6) ? land.ground2 : light;
        g.beginPath();
        g.ellipse(r.range(0, w), r.range(0, h), r.range(6, 26), r.range(3, 12), r.range(0, 3), 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }, 60, 180);
  }
  function roadTex(land, r) {
    return canvasTex(128, 256, function (g, w, h) {
      g.fillStyle = land.road; g.fillRect(0, 0, w, h);
      var dark = new THREE.Color(land.road).multiplyScalar(0.82).getStyle();
      g.fillStyle = dark;
      g.fillRect(24, 0, 10, h); g.fillRect(w - 34, 0, 10, h);           // wheel ruts
      for (var i = 0; i < 70; i++) {
        g.globalAlpha = r.range(0.3, 0.7);
        g.fillStyle = r.chance(0.5) ? dark : '#ffffff';
        g.beginPath(); g.arc(r.range(0, w), r.range(0, h), r.range(1.5, 4), 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      var edge = new THREE.Color(land.ground2).getStyle();
      g.fillStyle = edge; g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h);
    }, 1, 1);
  }
  function cloudTex() {
    var t = canvasTex(128, 64, function (g, w, h) {
      for (var i = 0; i < 7; i++) {
        var x = 20 + i * 14, y = 34 + Math.sin(i * 1.7) * 6, rad = 14 + (i % 3) * 5;
        var grd = g.createRadialGradient(x, y, 0, x, y, rad);
        grd.addColorStop(0, 'rgba(255,255,255,0.95)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
      }
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  }

  function skyMat(top, bottom) {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = smoothstep(-0.05, 0.55, vP.y); gl_FragColor = vec4(mix(bottom, top, h), 1.0); }'
    });
  }

  K.skyMaterial = skyMat;     // the courtyard uses it too

  // ---------- scenery models ----------
  // A friendly cow facing +z, origin on the ground (the courtyard's dancing cows use it too,
  // with their own swinging legs and a party hat).
  K.cowParts = function (hat, withLegs) {
    var W = '#f8f6f2', B = '#2a2626', P = '#f4b4b4';
    var parts = [
      { g: 'ball', c: W, p: [0, 1.05, 0], s: [1.05, 0.9, 1.75] },
      { g: 'ball0', c: B, p: [0.36, 1.12, 0.25], s: [0.42, 0.5, 0.62], r: [0.3, 0.4, 0] },
      { g: 'ball0', c: B, p: [-0.34, 1.0, -0.35], s: [0.4, 0.5, 0.55], r: [0.2, 1.1, 0] },
      { g: 'ball0', c: B, p: [0.08, 1.44, -0.42], s: [0.5, 0.2, 0.55] },
      { g: 'ball0', c: P, p: [0, 0.62, -0.42], s: [0.34, 0.22, 0.34] },
      { g: 'ball', c: W, p: [0, 1.36, 0.98], s: [0.6, 0.6, 0.62] },
      { g: 'ball', c: P, p: [0, 1.2, 1.25], s: [0.5, 0.36, 0.36] },
      { g: 'ball0', c: B, p: [0.09, 1.22, 1.42], s: 0.06 }, { g: 'ball0', c: B, p: [-0.09, 1.22, 1.42], s: 0.06 },
      { g: 'ball0', c: '#1e1a26', p: [0.17, 1.47, 1.22], s: 0.1 }, { g: 'ball0', c: '#1e1a26', p: [-0.17, 1.47, 1.22], s: 0.1 },
      { g: 'ball0', c: P, p: [0.36, 1.46, 0.95], s: [0.3, 0.1, 0.17], r: [0, 0, -0.3] },
      { g: 'ball0', c: P, p: [-0.36, 1.46, 0.95], s: [0.3, 0.1, 0.17], r: [0, 0, 0.3] },
      { g: 'cone', c: '#e8e2cf', p: [0.17, 1.7, 0.92], s: [0.09, 0.22, 0.09], r: [0, 0, -0.3] },
      { g: 'cone', c: '#e8e2cf', p: [-0.17, 1.7, 0.92], s: [0.09, 0.22, 0.09], r: [0, 0, 0.3] },
      { g: 'cyl6', c: W, p: [0, 1.0, -0.92], s: [0.06, 0.6, 0.06], r: [-0.3, 0, 0] },
      { g: 'ball0', c: B, p: [0, 0.7, -1.0], s: 0.14 }
    ];
    if (withLegs) [[0.3, 0.55], [-0.3, 0.55], [0.3, -0.55], [-0.3, -0.55]].forEach(function (xz) {
      parts.push({ g: 'cyl6', c: '#ece6dc', p: [xz[0], 0.33, xz[1]], s: [0.2, 0.62, 0.2] },
        { g: 'cyl6', c: '#3a3030', p: [xz[0], 0.05, xz[1]], s: [0.22, 0.1, 0.22] });
    });
    if (hat) parts.push({ g: 'cone', c: hat, p: [0, 1.88, 1.0], s: [0.3, 0.4, 0.3] }, { g: 'ball0', c: '#ffffff', p: [0, 2.1, 1.0], s: 0.1 });
    return parts;
  };

  function model(name, land, night, snow) {
    var g = land.ground2;
    switch (name) {
      case 'oak': return [
        { g: 'cyl6', c: '#7a5232', p: [0, 1.1, 0], s: [0.55, 2.2, 0.55] },
        { g: 'ball', c: '#4f9a3f', p: [0, 3.1, 0], s: [3.2, 2.8, 3.2] },
        { g: 'ball', c: '#5fb04c', p: [0.9, 3.6, 0.4], s: [2.2, 2, 2.2] },
        { g: 'ball', c: '#3f8a36', p: [-0.8, 2.8, -0.5], s: [2, 1.8, 2] }];
      case 'autumn': return [
        { g: 'cyl6', c: '#6e4a2c', p: [0, 1.1, 0], s: [0.55, 2.2, 0.55] },
        { g: 'ball', c: '#e8862f', p: [0, 3.1, 0], s: [3.2, 2.8, 3.2] },
        { g: 'ball', c: '#d9452f', p: [0.9, 3.6, 0.4], s: [2.2, 2, 2.2] },
        { g: 'ball', c: '#f2c24c', p: [-0.8, 2.8, -0.5], s: [2, 1.8, 2] }];
      case 'willow': return [
        { g: 'cyl6', c: '#7a5a3a', p: [0, 1.3, 0], s: [0.5, 2.6, 0.5] },
        { g: 'ball', c: '#9ccf6a', p: [0, 3.4, 0], s: [2.8, 1.6, 2.8] },
        { g: 'cone', c: '#86bf58', p: [0, 2.3, 0], s: [3.6, 2.6, 3.6], r: [Math.PI, 0, 0] }];
      case 'pine': return snow ? [
        { g: 'cyl6', c: '#6e4a2c', p: [0, 0.6, 0], s: [0.45, 1.2, 0.45] },
        { g: 'cone6', c: '#2f6b4a', p: [0, 2.0, 0], s: [2.8, 2.4, 2.8] },
        { g: 'cone6', c: '#ffffff', p: [0, 2.9, 0], s: [1.8, 1.0, 1.8] },
        { g: 'cone6', c: '#3a7a55', p: [0, 3.4, 0], s: [2.0, 2.0, 2.0] },
        { g: 'cone6', c: '#ffffff', p: [0, 4.3, 0], s: [1.1, 0.9, 1.1] }] : [
        { g: 'cyl6', c: '#5a3e26', p: [0, 0.6, 0], s: [0.45, 1.2, 0.45] },
        { g: 'cone6', c: night ? '#24503e' : '#2f6b4a', p: [0, 2.0, 0], s: [2.8, 2.4, 2.8] },
        { g: 'cone6', c: night ? '#2c5c48' : '#3a7a55', p: [0, 3.3, 0], s: [2.1, 2.1, 2.1] },
        { g: 'cone6', c: night ? '#336650' : '#468a62', p: [0, 4.4, 0], s: [1.3, 1.6, 1.3] }];
      case 'bramble': return [
        { g: 'ball', c: '#3f7a3a', p: [0, 0.8, 0], s: [2.4, 1.7, 2.2] },
        { g: 'ball', c: '#4c8a43', p: [0.9, 1.1, 0.3], s: [1.5, 1.3, 1.5] },
        { g: 'ball0', c: '#5a2a7a', p: [0.8, 1.4, -0.9], s: 0.3 }, { g: 'ball0', c: '#3a1a5a', p: [-0.7, 1.2, -0.8], s: 0.3 },
        { g: 'ball0', c: '#5a2a7a', p: [0.2, 1.6, 0.9], s: 0.3 }, { g: 'ball0', c: '#c43a5a', p: [-1, 0.9, 0.4], s: 0.3 }];
      case 'candy': return [
        { g: 'cyl6', c: '#ffffff', p: [0, 1.4, 0], s: [0.25, 2.8, 0.25] },
        { g: 'smooth', c: '#ffffff', p: [0, 3.4, 0], s: [2.2, 2.2, 0.6] },
        { g: 'torus', c: '#ffffff', p: [0, 3.4, 0.25], s: [1.4, 1.4, 1] }];
      case 'sheep': return [
        { g: 'ball', c: '#f6f4ee', p: [0, 0.75, 0], s: [0.95, 0.75, 1.25] },
        { g: 'ball', c: '#ffffff', p: [0.25, 0.95, 0.2], s: 0.55 }, { g: 'ball', c: '#ffffff', p: [-0.25, 0.95, -0.2], s: 0.55 },
        { g: 'ball', c: '#2e2a2a', p: [0, 0.85, -0.7], s: [0.38, 0.42, 0.45] },
        { g: 'cyl6', c: '#2e2a2a', p: [0.25, 0.25, 0.35], s: [0.12, 0.5, 0.12] }, { g: 'cyl6', c: '#2e2a2a', p: [-0.25, 0.25, 0.35], s: [0.12, 0.5, 0.12] },
        { g: 'cyl6', c: '#2e2a2a', p: [0.25, 0.25, -0.35], s: [0.12, 0.5, 0.12] }, { g: 'cyl6', c: '#2e2a2a', p: [-0.25, 0.25, -0.35], s: [0.12, 0.5, 0.12] }];
      case 'cows': return K.cowParts(null, true);
      case 'flowers': return [
        { g: 'ball0', c: '#ff6fa8', p: [0, 0.25, 0], s: 0.28 }, { g: 'ball0', c: '#ffd34d', p: [0.5, 0.2, 0.3], s: 0.24 },
        { g: 'ball0', c: '#ffffff', p: [-0.4, 0.22, 0.4], s: 0.24 }, { g: 'ball0', c: '#8a7aff', p: [0.2, 0.2, -0.5], s: 0.24 },
        { g: 'ball0', c: g, p: [0, 0.05, 0], s: [1.4, 0.1, 1.4] }];
      case 'hay': return [
        { g: 'cyl', c: '#e6c35a', p: [0, 0.75, 0], s: [1.5, 1.6, 1.5], r: [0, 0, Math.PI / 2] },
        { g: 'disc', c: '#c9a443', p: [0.81, 0.75, 0], s: [1.3, 1, 1.3], r: [0, 0, Math.PI / 2] },
        { g: 'disc', c: '#c9a443', p: [-0.81, 0.75, 0], s: [1.3, 1, 1.3], r: [0, 0, Math.PI / 2] }];
      case 'fence': return [
        { g: 'box', c: '#8a6a48', p: [-1.5, 0.5, 0], s: [0.18, 1.0, 0.18] }, { g: 'box', c: '#8a6a48', p: [1.5, 0.5, 0], s: [0.18, 1.0, 0.18] },
        { g: 'box', c: '#a07c56', p: [0, 0.75, 0], s: [3.1, 0.12, 0.08] }, { g: 'box', c: '#a07c56', p: [0, 0.4, 0], s: [3.1, 0.12, 0.08] }];
      case 'hedge': return [                // a row of overlapping bushes, faceted like the trees
        { g: 'box', c: '#356b31', p: [0, 0.4, 0], s: [2.9, 0.8, 0.7] },
        { g: 'ball0', c: '#3f7a3a', p: [-1.15, 0.72, 0], s: [1.0, 1.15, 1.0], r: [0.3, 0.5, 0] },
        { g: 'ball0', c: '#4a8a42', p: [-0.55, 0.8, 0.05], s: [1.05, 1.3, 1.0], r: [0.1, 1.2, 0.2] },
        { g: 'ball0', c: '#3f7a3a', p: [0.05, 0.76, -0.04], s: [1.1, 1.2, 1.05], r: [0.4, 0.2, 0.1] },
        { g: 'ball0', c: '#4a8a42', p: [0.65, 0.82, 0.02], s: [1.0, 1.3, 1.0], r: [0.2, 0.9, 0.3] },
        { g: 'ball0', c: '#3f7a3a', p: [1.2, 0.7, 0], s: [0.95, 1.1, 0.95], r: [0.5, 0.4, 0] },
        { g: 'ball0', c: '#5c9c4e', p: [-0.8, 1.22, 0], s: [0.6, 0.5, 0.6] },
        { g: 'ball0', c: '#5c9c4e', p: [0.35, 1.28, 0], s: [0.62, 0.5, 0.62] },
        { g: 'ball0', c: '#5a2a7a', p: [0.6, 0.95, -0.5], s: 0.18 }, { g: 'ball0', c: '#5a2a7a', p: [-0.8, 0.7, -0.48], s: 0.18 },
        { g: 'ball0', c: '#c43a5a', p: [0.1, 1.15, -0.45], s: 0.18 }, { g: 'ball0', c: '#c43a5a', p: [-0.3, 0.55, 0.5], s: 0.18 }];
      case 'pond': return [
        { g: 'cyl', c: night ? '#3a4a8a' : '#5aaee0', p: [0, 0.03, 0], s: [7, 0.06, 4.5] },
        { g: 'cyl6', c: '#6a9a4a', p: [3.4, 0.6, 0.8], s: [0.1, 1.2, 0.1] }, { g: 'cyl6', c: '#6a9a4a', p: [3.1, 0.5, 1.3], s: [0.1, 1.0, 0.1] },
        { g: 'cyl6', c: '#6a9a4a', p: [-3.2, 0.6, -0.9], s: [0.1, 1.2, 0.1] }, { g: 'cyl6', c: '#8a6a3a', p: [-3.2, 1.2, -0.9], s: [0.18, 0.35, 0.18] },
        { g: 'ball0', c: '#ffd34d', p: [0.8, 0.25, 0.4], s: [0.45, 0.35, 0.6] }, { g: 'ball0', c: '#ffd34d', p: [0.8, 0.5, 0.1], s: 0.25 },
        { g: 'cone', c: '#ff8a3d', p: [0.8, 0.5, -0.12], s: [0.1, 0.18, 0.1], r: [-Math.PI / 2, 0, 0] },
        { g: 'disc', c: '#4f9a3f', p: [-1.2, 0.08, 1.0], s: [1.0, 1, 1.0] }];
      case 'reeds': return [
        { g: 'cyl6', c: '#6a9a4a', p: [0, 0.7, 0], s: [0.1, 1.4, 0.1] }, { g: 'cyl6', c: '#7aaa52', p: [0.3, 0.6, 0.2], s: [0.1, 1.2, 0.1] },
        { g: 'cyl6', c: '#6a9a4a', p: [-0.25, 0.65, 0.1], s: [0.1, 1.3, 0.1] }, { g: 'cyl6', c: '#8a6a3a', p: [0, 1.4, 0], s: [0.18, 0.4, 0.18] }];
      case 'snowman': return [
        { g: 'smooth', c: '#ffffff', p: [0, 0.6, 0], s: 1.3 }, { g: 'smooth', c: '#ffffff', p: [0, 1.5, 0], s: 0.95 },
        { g: 'smooth', c: '#ffffff', p: [0, 2.2, 0], s: 0.65 },
        { g: 'cone', c: '#ff8a3d', p: [0, 2.2, -0.42], s: [0.12, 0.4, 0.12], r: [-Math.PI / 2, 0, 0] },
        { g: 'ball0', c: '#2a2230', p: [0.12, 2.32, -0.28], s: 0.08 }, { g: 'ball0', c: '#2a2230', p: [-0.12, 2.32, -0.28], s: 0.08 },
        { g: 'cyl', c: '#2a2230', p: [0, 2.62, 0], s: [0.55, 0.12, 0.55] }, { g: 'cyl', c: '#2a2230', p: [0, 2.85, 0], s: [0.38, 0.45, 0.38] },
        { g: 'box', c: '#e8455a', p: [0, 1.88, 0], s: [0.75, 0.14, 0.75] }];
      case 'lamppost': return [
        { g: 'cyl6', c: '#4a3a2a', p: [0, 1.1, 0], s: [0.14, 2.2, 0.14] }, { g: 'box', c: '#4a3a2a', p: [0, 2.3, 0], s: [0.5, 0.12, 0.5] }];
      case 'lamp': return [{ g: 'ball', c: '#ffcf6a', p: [0, 2.6, 0], s: [0.4, 0.5, 0.4] }];
      case 'pumpkins': return [
        { g: 'ball', c: '#f28a2a', p: [0, 0.4, 0], s: [1.0, 0.75, 1.0] }, { g: 'cyl6', c: '#4f7a2a', p: [0, 0.85, 0], s: [0.1, 0.25, 0.1] },
        { g: 'ball', c: '#e87a1f', p: [0.9, 0.3, 0.5], s: [0.7, 0.55, 0.7] }];
      case 'mushrooms': return [
        { g: 'cyl6', c: '#f2ead8', p: [0, 0.35, 0], s: [0.25, 0.7, 0.25] }, { g: 'smooth', c: night ? '#b9a6ff' : '#e8455a', p: [0, 0.75, 0], s: [0.9, 0.45, 0.9] },
        { g: 'cyl6', c: '#f2ead8', p: [0.6, 0.25, 0.3], s: [0.18, 0.5, 0.18] }, { g: 'smooth', c: night ? '#8af2d4' : '#ffffff', p: [0.6, 0.52, 0.3], s: [0.6, 0.3, 0.6] }];
      case 'balloon': return [
        { g: 'smooth', c: '#ffffff', p: [0, 0, 0], s: [1.1, 1.3, 1.1] }, { g: 'cone', c: '#ffffff', p: [0, -0.72, 0], s: [0.2, 0.2, 0.2], r: [Math.PI, 0, 0] },
        { g: 'cyl6', c: '#e8e2d8', p: [0, -1.8, 0], s: [0.03, 2, 0.03] }];
      case 'windmill': return null;
    }
    return null;
  }

  // What grows or stands along each kind of land: [model, count, nearest x, furthest x, scale min, max].
  function plan(land, snow) {
    var p = [];
    var trees = { oak: 'oak', bramble: 'bramble', willow: 'willow', pine: 'pine', autumn: 'autumn', candy: 'candy' }[land.trees] || 'oak';
    p.push([trees, 46, 8, 75, 0.8, 1.5]);
    if (land.trees === 'bramble') p.push(['oak', 14, 14, 75, 0.9, 1.4]);
    if (land.trees === 'willow') p.push(['oak', 12, 14, 75, 0.9, 1.3]);
    land.props.forEach(function (name) {
      if (name === 'sheep') p.push(['sheep', 16, 6, 45, 0.9, 1.15]);
      else if (name === 'cows') p.push(['cows', 9, 7, 45, 0.9, 1.1]);
      else if (name === 'flowers') p.push(['flowers', 50, 3.4, 30, 0.8, 1.3]);
      else if (name === 'hay') p.push(['hay', 18, 7, 50, 0.9, 1.2]);
      else if (name === 'fence') p.push(['fence', 60, 3.6, 3.6, 1, 1]);
      else if (name === 'hedge') p.push(['hedge', 60, 3.7, 3.7, 1, 1]);
      else if (name === 'pond' || name === 'ducks') p.push(['pond', 5, 12, 50, 0.9, 1.3]);
      else if (name === 'reeds') p.push(['reeds', 30, 4, 30, 0.9, 1.4]);
      else if (name === 'snowman') p.push(['snowman', 8, 6, 30, 0.9, 1.2]);
      else if (name === 'pinecluster') p.push(['pine', 30, 10, 70, 0.6, 1.0]);
      else if (name === 'lanterns') p.push(['lamppost', 26, 3.8, 3.8, 1, 1]);
      else if (name === 'pumpkins') p.push(['pumpkins', 20, 4.5, 28, 0.8, 1.3]);
      else if (name === 'mushrooms') p.push(['mushrooms', 30, 4, 35, 0.8, 1.6]);
      else if (name === 'balloons') p.push(['balloon', 14, 8, 50, 1, 1.4]);
      else if (name === 'windmill') p.push(['windmill', 2, 18, 40, 1, 1]);
    });
    return p;
  }

  function buildWindmill(r) {
    var g = new THREE.Group();
    g.add(kit.mesh([
      { g: 'cyl6', c: '#efe4cf', p: [0, 3.5, 0], s: [3, 7, 3] },
      { g: 'cone6', c: '#a8432f', p: [0, 8.0, 0], s: [3.6, 2.2, 3.6] },
      { g: 'box', c: '#7a5232', p: [0, 1.0, -1.45], s: [0.9, 1.6, 0.1] }]));
    var blades = new THREE.Group();
    blades.position.set(0, 6.4, -1.7);
    blades.add(kit.mesh([0, 1, 2, 3].map(function (i) {
      var a = i * Math.PI / 2;
      return { g: 'box', c: '#f6f0e2', p: [Math.sin(a) * 2.2, Math.cos(a) * 2.2, 0], s: [0.8, 4.2, 0.08], r: [0, 0, -a] };
    }).concat([{ g: 'cyl', c: '#5a3e26', p: [0, 0, 0.1], s: [0.5, 0.3, 0.5], r: [Math.PI / 2, 0, 0] }])));
    g.add(blades);
    g.userData.blades = blades;
    g.userData.speed = r.range(0.4, 0.8);
    return g;
  }

  // stop: a K.STOPS entry. Returns { group, update(dt, t, dz, castle), dispose }.
  K.buildCountry = function (stop) {
    var land = stop.land, night = stop.night, snow = !!stop.castle.snow;
    var r = QQ.rng.create(QQ.rng.hash('country:' + stop.id));
    var group = new THREE.Group();

    var sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 12), skyMat(land.sky[0], land.sky[1]));
    group.add(sky);

    // Far hills all round (they never come closer).
    var hills = [];
    for (var h = 0; h < 46; h++) {
      var a = (h / 46) * Math.PI * 2 + r.range(-0.05, 0.05), dist = r.range(950, 1150), hh = r.range(60, 170);
      var hc = new THREE.Color(land.ground2).multiplyScalar(r.range(0.75, 1.0));
      if (night) hc.multiplyScalar(0.7);
      hills.push({ g: 'ball', c: hc.getStyle(), p: [Math.sin(a) * dist, -hh * 0.35, -Math.cos(a) * dist], s: [r.range(220, 380), hh, r.range(160, 260)] });
      if (snow && r.chance(0.7)) hills.push({ g: 'ball', c: '#ffffff', p: [Math.sin(a) * dist, hh * 0.38, -Math.cos(a) * dist], s: [r.range(70, 120), hh * 0.25, 70] });
    }
    group.add(kit.mesh(hills, 'smooth'));

    if (night) {
      var sp = [];
      for (var s = 0; s < 500; s++) {
        var th = r.range(0, Math.PI * 2), ph = r.range(0.12, 1.4);
        sp.push(Math.cos(ph) * Math.sin(th) * 1300, Math.sin(ph) * 1300, -Math.cos(ph) * Math.cos(th) * 1300);
      }
      var sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      group.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 6, map: kit.dot(), color: 0xfff6d8, transparent: true, depthWrite: false, fog: false })));
      group.add(kit.mesh([{ g: 'smooth', c: '#fff8dc', p: [-260, 420, -1200], s: 90 }], 'glow'));
    } else {
      var ctex = cloudTex();
      for (var cl = 0; cl < 9; cl++) {
        var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex, transparent: true, depthWrite: false, fog: false, opacity: 0.9 }));
        spr.position.set(r.range(-700, 700), r.range(140, 260), r.range(-1100, -400));
        spr.scale.set(r.range(220, 360), r.range(90, 140), 1);
        spr.userData.drift = r.range(2, 6);
        group.add(spr);
        spr.userData.cloud = true;
      }
      if (land.props.indexOf('rainbow') >= 0) {
        var bands = ['#ff6b6b', '#ffa94d', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc'];
        group.add(kit.mesh(bands.map(function (col, i) {
          return { g: new THREE.TorusGeometry(260 - i * 9, 4.5, 6, 40, Math.PI), c: col, p: [180, -20, -950] };
        }), 'glow'));
      }
    }

    // Ground and road: textures scroll with the horse.
    var grass = grassTex(land, r);
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 1800), new THREE.MeshLambertMaterial({ map: grass }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -800);
    group.add(ground);
    var rtex = roadTex(land, r);
    var road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 1), new THREE.MeshLambertMaterial({ map: rtex }));
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.02;
    group.add(road);

    // Scenery: instanced models recycled from back to front as they pass the camera.
    var scatter = new THREE.Group();
    group.add(scatter);
    var items = [], meshes = [], specials = [];
    var balloonCols = ['#ff7ac8', '#7affd4', '#ffd34d', '#8a7aff', '#ff8a6a'], candyCols = ['#ff9ad5', '#9ae6ff', '#fff09a', '#b9a6ff', '#a6ffcf'];
    function placeItem(it, z) {
      var side = r.chance(0.5) ? 1 : -1;
      it.x = side * r.range(it.x0, it.x1);
      it.lz = z;
      it.rot = it.edge ? 0 : r.range(0, Math.PI * 2);
      it.s = r.range(it.s0, it.s1);
      it.y = it.float ? r.range(5, 11) : 0;
    }
    plan(land, snow).forEach(function (pl) {
      var name = pl[0], count = pl[1];
      var edge = name === 'fence' || name === 'hedge' || name === 'lamppost';
      if (name === 'windmill') {
        for (var w = 0; w < count; w++) {
          var wm = buildWindmill(r);
          var it = { obj: wm, x0: pl[2], x1: pl[3], s0: 1, s1: 1 };
          placeItem(it, Z_BACK - (w + 0.5) * SPAN / count);
          scatter.add(wm);
          items.push(it); specials.push(it);
        }
        return;
      }
      var im = kit.instanced(model(name, land, night, snow), count);
      var lamp = name === 'lamppost' ? kit.instanced(model('lamp', land, night, snow), count, 'glow') : null;
      if (name === 'balloon' || name === 'candy') {
        var cols = name === 'balloon' ? balloonCols : candyCols, cc = new THREE.Color();
        for (var ci = 0; ci < count; ci++) im.setColorAt(ci, cc.set(cols[ci % cols.length]));
      }
      scatter.add(im); meshes.push(im);
      if (lamp) { scatter.add(lamp); meshes.push(lamp); }
      for (var i = 0; i < count; i++) {
        var it2 = { im: im, lamp: lamp, i: i, x0: pl[2], x1: pl[3], s0: pl[4], s1: pl[5], edge: edge, float: name === 'balloon', bob: r.range(0, 6) };
        placeItem(it2, edge ? Z_BACK - (i / count) * SPAN : r.range(Z_BACK - SPAN, Z_BACK));
        if (edge) it2.x = (i % 2 ? 1 : -1) * pl[2];
        items.push(it2);
      }
    });

    // Fireflies at night: a cloud of soft lights that scrolls with the scenery.
    var flies = null;
    if (land.props.indexOf('fireflies') >= 0) {
      var fp = [];
      for (var f = 0; f < 260; f++) fp.push((r.chance(0.5) ? 1 : -1) * r.range(3.5, 40), r.range(0.4, 3.5), r.range(Z_BACK - SPAN, Z_BACK));
      var fg = new THREE.BufferGeometry();
      fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
      flies = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.55, map: kit.dot(), color: 0xd8ff7a, transparent: true,
        depthWrite: false, blending: THREE.AdditiveBlending }));
      scatter.add(flies);
    }

    var offset = 0;        // how far the scenery has scrolled (road units)
    var hidden = {};

    // Nothing grows inside a castle's moat or lake.
    function inCastle(x, wz, castles) {
      if (!castles) return false;
      for (var i = 0; i < castles.length; i++) if (Math.hypot(x, wz - castles[i].z) < castles[i].clear + 3) return true;
      return false;
    }
    function writeItem(it, castles) {
      var hide = inCastle(it.x, it.lz + offset, castles);
      if (it.obj) {
        it.obj.visible = !hide;
        it.obj.position.set(it.x, 0, it.lz);
        it.obj.rotation.y = it.x > 0 ? -Math.PI / 2 : Math.PI / 2;
        return;
      }
      var sc = hide ? 0.0001 : it.s;
      kit.setInstance(it.im, it.i, it.x, it.y, it.lz, it.rot, sc);
      if (it.lamp) kit.setInstance(it.lamp, it.i, it.x, it.y, it.lz, it.rot, sc);
    }

    // dz: how far the horse moved this frame (+ forward). castles: [{ z, clear, roadEnd }] (the
    // castle ahead first), or null.
    function update(dt, t, dz, castles) {
      var castle = castles && castles[0];
      offset += dz;
      scatter.position.z = offset;
      grass.offset.y = (offset / 1800) * 180 % 1;
      rtex.offset.y = (offset / 4) % 1;
      // The road runs from behind the camera up to the castle.
      var far = castle ? castle.roadEnd : -1500, near = 40, len = near - far;
      road.scale.set(1, len, 1);
      road.position.z = (near + far) / 2;
      rtex.repeat.y = len / 4;
      rtex.offset.y = ((offset - near) / 4) % 1;

      var dirty = false;
      for (var k = 0; k < items.length; k++) {
        var it = items[k], wz = it.lz + offset, moved = false;
        if (wz > Z_BACK) { placeItem(it, it.lz - SPAN); if (it.edge) it.x = (it.i % 2 ? 1 : -1) * it.x0; moved = true; }
        else if (wz < Z_BACK - SPAN) { placeItem(it, it.lz + SPAN); if (it.edge) it.x = (it.i % 2 ? 1 : -1) * it.x0; moved = true; }
        var nearCastle = castles && castles.some(function (c) { return Math.abs(wz - c.z) < c.clear + 12; });
        if (moved || nearCastle || hidden[k] !== undefined || it.float) {
          var wasHidden = !!hidden[k];
          writeItem(it, castles);
          var isHidden = inCastle(it.x, it.lz + offset, castles);
          if (isHidden) hidden[k] = true; else if (wasHidden) delete hidden[k];
          if (it.float) kit.setInstance(it.im, it.i, it.x, it.y + Math.sin(t * 0.9 + it.bob) * 0.6, it.lz, it.rot, isHidden ? 0.0001 : it.s);
          dirty = true;
        }
      }
      if (dirty || dz !== 0) meshes.forEach(function (m) { m.instanceMatrix.needsUpdate = true; });
      // Fireflies wrap round too, and twinkle.
      if (flies) {
        var P = flies.geometry.attributes.position, fdirty = false;
        for (var q = 0; q < P.count; q++) {
          var z = P.getZ(q) + offset;
          if (z > Z_BACK) { P.setZ(q, P.getZ(q) - SPAN); fdirty = true; } else if (z < Z_BACK - SPAN) { P.setZ(q, P.getZ(q) + SPAN); fdirty = true; }
        }
        if (fdirty) P.needsUpdate = true;
        flies.material.size = 0.5 + Math.sin(t * 3.1) * 0.12;
      }
      specials.forEach(function (sp2) { sp2.obj.userData.blades.rotation.z += dt * sp2.obj.userData.speed; });
      group.children.forEach(function (o) { if (o.userData.cloud) { o.position.x += dt * o.userData.drift; if (o.position.x > 800) o.position.x -= 1600; } });
    }

    // Place everything once.
    items.forEach(function (it) { writeItem(it, null); });
    meshes.forEach(function (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });

    return {
      group: group, update: update,
      fog: new THREE.Color(land.fog),
      dispose: function () { kit.dispose(group); grass.dispose(); rtex.dispose(); }
    };
  };
})(globalThis.QQ = globalThis.QQ || {});
