// The countryside along the road to a castle: sky, hills, ground, the road itself, and the
// scenery beside it (trees, fences, sheep, windmills…), chosen by the stop's `land`.
// The knight stays at the origin facing -z; scenery scrolls toward +z as the horse moves.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;

  var SPAN = 440, Z_BACK = 30;       // scenery lives in z from Z_BACK - SPAN to Z_BACK
  var ROAD_W = 4.2;
  var UP = new THREE.Vector3(0, 1, 0), tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
  var tmpM = new THREE.Matrix4(), tmpM2 = new THREE.Matrix4(), tmpM3 = new THREE.Matrix4();
  var HILL = new THREE.SphereGeometry(0.5, 20, 10);       // far hills: smooth outline, few triangles
  HILL.userData.shared = true;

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

  // ---------- rolling ground ----------
  // Flat beside the road, gently rolling further out. tz is the ground's own z: the ground scrolls
  // with the scenery, so tz = world z - offset. Near a castle it flattens, so hills never poke
  // into a moat or lake. The same sums run here (for placing things) and on the graphics card.
  var TK = 2 * Math.PI / 110;
  function smooth(e0, e1, v) { var t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
  function rawHeight(x, tz) {
    var ramp = smooth(15, 48, Math.abs(x));
    if (ramp === 0) return 0;
    var base = 2.6 * (1 + Math.sin(0.041 * x + 0.7)) * (0.75 + 0.25 * Math.cos(TK * tz + 0.013 * x));
    var ripple = 0.8 * Math.sin(0.12 * x + 2 * TK * tz) + 0.45 * Math.cos(0.19 * x - 3 * TK * tz + 1.1);
    return ramp * (base + ripple * ramp);
  }
  // castles: [{ z (world), clear }] or null
  function groundHeight(x, tz, wz, castles) {
    var h = rawHeight(x, tz);
    if (h === 0 || !castles) return h;
    for (var i = 0; i < castles.length; i++) h *= smooth(castles[i].clear + 5, castles[i].clear + 45, Math.hypot(x, wz - castles[i].z));
    return h;
  }
  var TERRAIN_GLSL = [
    'uniform float uOffset;',
    'uniform vec4 uCastles;',       // (z, clear) of up to two castles, world z; clear < 0: none
    'float terrainRaw( float x, float tz ) {',
    '  float ramp = smoothstep( 15.0, 48.0, abs( x ) );',
    '  float base = 2.6 * ( 1.0 + sin( 0.041 * x + 0.7 ) ) * ( 0.75 + 0.25 * cos( ' + TK.toFixed(7) + ' * tz + 0.013 * x ) );',
    '  float ripple = 0.8 * sin( 0.12 * x + ' + (2 * TK).toFixed(7) + ' * tz ) + 0.45 * cos( 0.19 * x - ' + (3 * TK).toFixed(7) + ' * tz + 1.1 );',
    '  return ramp * ( base + ripple * ramp );',
    '}',
    'float terrainH( float x, float wz ) {',
    '  float h = terrainRaw( x, wz - uOffset );',
    '  if ( uCastles.y > 0.0 ) h *= smoothstep( uCastles.y + 5.0, uCastles.y + 45.0, length( vec2( x, wz - uCastles.x ) ) );',
    '  if ( uCastles.w > 0.0 ) h *= smoothstep( uCastles.w + 5.0, uCastles.w + 45.0, length( vec2( x, wz - uCastles.z ) ) );',
    '  return h;',
    '}',
    'vec3 terrainNormal( float x, float wz ) {',
    '  float dx = terrainH( x + 0.75, wz ) - terrainH( x - 0.75, wz );',
    '  float dz = terrainH( x, wz + 0.75 ) - terrainH( x, wz - 0.75 );',
    '  return normalize( vec3( -dx, 1.5, -dz ) );',
    '}',
    'varying vec2 vTerr;', ''].join('\n');

  // The ground mesh, in world coordinates: fine near the road and the camera, coarse far away.
  function terrainGeometry() {
    var half = [0], x, z, step;
    for (x = 2; x <= 64; x += 2) half.push(x);
    for (x = 76; x <= 300; x += 12) half.push(x);
    var xs = half.slice(1).reverse().map(function (v) { return -v; }).concat(half);
    var zs = [];
    for (z = 100, step = 2.5; z > -1700; z -= step) { zs.push(z); if (z < -200) step = Math.min(40, step * 1.06); }
    zs.push(-1700);
    var pos = [], nor = [], uv = [], idx = [], W = xs.length;
    zs.forEach(function (zz) { xs.forEach(function (xx) { pos.push(xx, 0, zz); nor.push(0, 1, 0); uv.push(xx / 10, -zz / 10); }); });
    for (var j = 0; j < zs.length - 1; j++) for (var i = 0; i < W - 1; i++) {
      var a = j * W + i, b = a + 1, c = a + W, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }
  function terrainMaterial(map, u) {
    var m = new THREE.MeshStandardMaterial({ map: map, roughness: 0.95 });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uOffset = u.uOffset;
      sh.uniforms.uCastles = u.uCastles;
      sh.vertexShader = TERRAIN_GLSL + sh.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = terrainNormal( position.x, position.z );')
        .replace('#include <begin_vertex>', 'vec3 transformed = vec3( position.x, terrainH( position.x, position.z ), position.z );\nvTerr = vec2( position.x, position.z - uOffset );');
      sh.fragmentShader = 'varying vec2 vTerr;\n' + sh.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n  diffuseColor.rgb *= 0.88 + 0.24 * ( 0.5 + 0.5 * sin( vTerr.x * 0.045 + 1.8 * sin( vTerr.y * 0.019 ) ) );');
    };
    m.customProgramCacheKey = function () { return 'qq-terrain'; };
    return m;
  }

  // ---------- premade scenery (Quaternius's CC0 nature and village kits, see assets.js) ----------
  var COMMON = ['CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'CommonTree_5'];
  var PINES = ['Pine_1', 'Pine_2', 'Pine_3', 'Pine_4', 'Pine_5'];
  var ROCKS = ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'];
  var PEBBLES = ['Pebble_Round_1', 'Pebble_Round_2', 'Pebble_Round_3', 'Pebble_Round_4', 'Pebble_Round_5', 'Pebble_Square_1', 'Pebble_Square_2', 'Pebble_Square_3'];
  // v: variants; s: size against the code-built model; leaves: leaf colour per variant (null: as made);
  // run: copies side by side (a fence of several panels), turned to run along the road.
  function premade(name, snow) {
    switch (name) {
      case 'oak': return { v: COMMON, s: 0.85 };
      case 'autumn': return { v: COMMON, s: 0.85, leaves: ['#f08a2a', '#d9452f', '#f2c24c', '#e86a2a', '#e8b03a'] };
      case 'willow': return { v: ['TwistedTree_1', 'TwistedTree_2', 'TwistedTree_3'], s: 0.42, leaves: ['#8cc65a', '#9ccf6a', '#7db850'] };
      case 'pine': return { v: PINES, s: 0.8, leaves: snow ? ['#dfeae6', null, '#d4e2dd', null, '#e6efec'] : null };
      case 'bramble': return { v: ['Bush_Common', 'Bush_Common_Flowers'], s: 1.5, leaves: ['#4a8a3e', null] };
      case 'bush': return { v: ['Bush_Common', 'Bush_Common_Flowers'], s: 1, leaves: ['#55963f', null] };
      case 'rock': return { v: ROCKS, s: 0.6 };
      case 'flowers': return { v: ['Flower_3_Group', 'Flower_4_Group', 'Flower_3_Single', 'Flower_4_Single'], s: 0.45 };
      case 'fence': return { v: ['Prop_WoodenFence_Single'], s: 1.3, run: 3 };
    }
    return null;
  }
  function havePremade(spec) { return !!(spec && K.assets && spec.v.every(K.assets.has)); }

  // The strip beside the road (|x| up to 15, where the ground is flat): grass, clover, pebbles.
  // One TILE of it repeats COPIES times and the whole strip slides with the horse.
  var TILE = 40, COPIES = 3, FADE = [38, 56];      // the strip ends 60+ m ahead; it fades out before that
  var DETAIL_SHARE = { high: 1, standard: 0.5, low: 0.25 };
  function detailPlan(land, snow) {
    var grassTint = new THREE.Color(land.ground).lerp(new THREE.Color(land.ground2), 0.35).getStyle();
    var leafTint = new THREE.Color(land.ground2).multiplyScalar(0.92).getStyle();
    if (snow) return [
      { v: PEBBLES, n: 50, x: [2.15, 15], s: [0.4, 0.9] },
      { v: ROCKS, n: 4, x: [4, 15], s: [0.12, 0.3] }];
    var d = [
      { v: ['Grass_Common_Short'], n: 240, x: [2.3, 15], s: [0.3, 0.55], tint: grassTint, near: 1.6 },
      { v: ['Grass_Common_Tall'], n: 26, x: [2.8, 15], s: [0.25, 0.42], tint: grassTint, near: 1.3 },
      { v: ['Grass_Wispy_Short'], n: 18, x: [3.2, 15], s: [0.3, 0.5], tint: grassTint },
      { v: ['Clover_1', 'Clover_2'], n: 14, x: [2.4, 14], s: [0.25, 0.4], tint: leafTint },
      { v: ['Plant_7', 'Plant_7_Big'], n: 14, x: [2.6, 15], s: [0.6, 1.0], tint: leafTint },
      { v: ['Fern_1'], n: 5, x: [6, 15], s: [0.4, 0.7], tint: leafTint },
      { v: PEBBLES, n: 36, x: [2.15, 3.2], s: [0.35, 0.7] }];
    if (land.props.indexOf('flowers') >= 0 || land.props.indexOf('balloons') >= 0)
      d.push({ v: ['Flower_3_Single', 'Flower_4_Single'], n: 14, x: [2.8, 15], s: [0.3, 0.5] });
    return d;
  }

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
    p.push([trees, trees === 'willow' ? 28 : 46, 8, 75, 0.8, 1.5]);      // willows are twice the triangles of an oak
    if (land.trees === 'bramble') p.push(['oak', 14, 14, 75, 0.9, 1.4]);
    if (land.trees === 'willow') p.push(['oak', 26, 14, 75, 0.9, 1.3]);
    land.props.forEach(function (name) {
      if (name === 'sheep') p.push(['sheep', 16, 6, 45, 0.9, 1.15]);
      else if (name === 'cows') p.push(['cows', 9, 7, 45, 0.9, 1.1]);
      else if (name === 'flowers') p.push(['flowers', 50, 3.4, 30, 0.8, 1.3]);
      else if (name === 'hay') p.push(['hay', 18, 7, 50, 0.9, 1.2]);
      else if (name === 'fence') p.push(['fence', 60, 3.6, 3.6, 1, 1]);
      else if (name === 'hedge') p.push(['hedge', 60, 3.7, 3.7, 1, 1]);
      else if (name === 'pond' || name === 'ducks') p.push(['pond', 5, 12, 13.5, 0.9, 1.3]);      // on the flat beside the road
      else if (name === 'reeds') p.push(['reeds', 30, 4, 30, 0.9, 1.4]);
      else if (name === 'snowman') p.push(['snowman', 8, 6, 30, 0.9, 1.2]);
      else if (name === 'pinecluster') p.push(['pine', 30, 10, 70, 0.6, 1.0]);
      else if (name === 'lanterns') p.push(['lamppost', 26, 3.8, 3.8, 1, 1]);
      else if (name === 'pumpkins') p.push(['pumpkins', 20, 4.5, 28, 0.8, 1.3]);
      else if (name === 'mushrooms') p.push(['mushrooms', 30, 4, 35, 0.8, 1.6]);
      else if (name === 'balloons') p.push(['balloon', 14, 8, 50, 1, 1.4]);
      else if (name === 'windmill') p.push(['windmill', 2, 18, 40, 1, 1]);
    });
    // Only with the premade kits (code-built versions don't exist).
    if (!snow && land.trees !== 'candy') p.push(['bush', 26, 5, 60, 0.8, 1.4]);
    p.push(['rock', 10, 9, 70, 0.5, 1.1]);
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
      hills.push({ g: HILL, c: hc.getStyle(), p: [Math.sin(a) * dist, -hh * 0.35, -Math.cos(a) * dist], s: [r.range(220, 380), hh, r.range(160, 260)] });
      if (snow && r.chance(0.7)) hills.push({ g: HILL, c: '#ffffff', p: [Math.sin(a) * dist, hh * 0.38, -Math.cos(a) * dist], s: [r.range(70, 120), hh * 0.25, 70] });
    }
    var hillMesh = kit.mesh(hills, 'smooth');
    hillMesh.castShadow = hillMesh.receiveShadow = false;      // far beyond where shadows are drawn
    group.add(hillMesh);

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

    // Ground and road: the ground's hills and texture scroll with the horse.
    var grass = grassTex(land, r);
    grass.repeat.set(1, 1);               // the ground's own texture coordinates are in 10 m tiles
    var terrainU = { uOffset: { value: 0 }, uCastles: { value: new THREE.Vector4(0, -1, 0, -1) } };
    var ground = new THREE.Mesh(terrainGeometry(), terrainMaterial(grass, terrainU));
    ground.receiveShadow = true;
    ground.frustumCulled = false;
    group.add(ground);
    var rtex = roadTex(land, r);
    var road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 1), new THREE.MeshStandardMaterial({ map: rtex, roughness: 0.95 }));
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.02;
    road.receiveShadow = true;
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
    // Shadows are only drawn near the knight, but copies of a model can't be left out one by one,
    // so only scenery within SHADOW_X of the road casts them: each kind is split into a near and a far band.
    var SHADOW_X = 30, banded = [], NO_SHADOW = { flowers: 1, reeds: 1 };      // too small for shadows to show
    plan(land, snow).forEach(function (pl) {
      if (NO_SHADOW[pl[0]]) { banded.push(pl.concat([false])); return; }
      if (pl[2] >= SHADOW_X || pl[3] <= SHADOW_X || pl[0] === 'windmill') { banded.push(pl.concat([pl[2] < SHADOW_X])); return; }
      var near = Math.round(pl[1] * (SHADOW_X - pl[2]) / (pl[3] - pl[2]));
      if (near > 0) banded.push([pl[0], near, pl[2], SHADOW_X, pl[4], pl[5], true]);
      if (pl[1] - near > 0) banded.push([pl[0], pl[1] - near, SHADOW_X, pl[3], pl[4], pl[5], false]);
    });
    banded.forEach(function (pl) {
      var name = pl[0], count = pl[1], shadow = pl[6];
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
      var spec = premade(name, snow);
      if (havePremade(spec)) {
        var V = spec.v.length, run = spec.run || 1;
        var set = spec.v.map(function (vname, vi) {
          var tint = spec.leaves && spec.leaves[vi];
          var per = Math.ceil((count - vi) / V) * run;          // exactly the copies this variant gets
          var inst = K.instancedModel(vname, per, { shadow: shadow, material: function (m) { return tint && /^Leaves/.test(m.name) ? K.recolored(m, { color: tint }) : m; } });
          inst.setCount(per);
          scatter.add(inst.group);
          inst.parts.forEach(function (pm) { meshes.push(pm); });
          return inst;
        });
        for (var pi = 0; pi < count; pi++) {
          var pit = { set: set, vi: pi % V, idx: Math.floor(pi / V), run: run, base: spec.s, i: pi,
            x0: pl[2], x1: pl[3], s0: pl[4], s1: pl[5], edge: edge };
          placeItem(pit, edge ? Z_BACK - (pi / count) * SPAN : r.range(Z_BACK - SPAN, Z_BACK));
          if (edge) pit.x = (pi % 2 ? 1 : -1) * pl[2];
          items.push(pit);
        }
        return;
      }
      var parts = model(name, land, night, snow);
      if (!parts) return;                 // premade-only scenery (bushes, rocks) when the kits aren't loaded
      var im = kit.instanced(parts, count);
      im.castShadow = shadow;
      var lamp = name === 'lamppost' ? kit.instanced(model('lamp', land, night, snow), count, 'glow') : null;
      if (name === 'balloon' || name === 'candy') {
        var cols = name === 'balloon' ? balloonCols : candyCols, cc = new THREE.Color();
        for (var ci = 0; ci < count; ci++) im.setColorAt(ci, cc.set(cols[ci % cols.length]));
      }
      scatter.add(im); meshes.push(im);
      if (lamp) { scatter.add(lamp); meshes.push(lamp); }
      for (var i = 0; i < count; i++) {
        var it2 = { im: im, lamp: lamp, i: i, x0: pl[2], x1: pl[3], s0: pl[4], s1: pl[5], edge: edge, float: name === 'balloon', bob: r.range(0, 6),
          rim: name === 'pond' ? 3.5 : 0 };        // ponds are 7 m across: they settle into the lowest ground under them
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

    // The strip of grass, clover and pebbles beside the road. Instance index = spot * COPIES + copy,
    // with spots in random order, so showing fewer (setQuality) thins every copy evenly.
    var detail = new THREE.Group(), detailSets = [], detailItems = [], di0 = {};
    group.add(detail);
    detailPlan(land, snow).forEach(function (dp) {
      if (!havePremade(dp)) return;
      var V = dp.v.length, spots = dp.v.map(function () { return []; });
      for (var i = 0; i < dp.n; i++) {
        var ax = dp.x[0] + (dp.x[1] - dp.x[0]) * Math.pow(r.next(), dp.near || 1);      // near > 1: thicker by the road
        spots[i % V].push({ x: (r.chance(0.5) ? 1 : -1) * ax, z: -r.range(0, TILE), rot: r.range(0, Math.PI * 2), s: r.range(dp.s[0], dp.s[1]) });
      }
      dp.v.forEach(function (vname, vi) {
        var list = spots[vi];
        if (!list.length) return;
        var inst = K.instancedModel(vname, list.length * COPIES, { shadow: false,
          material: function (m) { return K.recolored(m, { color: dp.tint && (m.name === 'Grass' || m.name === 'Leaves') ? dp.tint : null, contrast: 0.7, fade: FADE }); } });
        list.forEach(function (sp, k) {
          for (var c = 0; c < COPIES; c++) {
            var di = { inst: inst, i: k * COPIES + c, x: sp.x, z: sp.z - c * TILE, rot: sp.rot, s: sp.s, hidden: false };
            writeDetail(di);
            detailItems.push(di);
          }
        });
        inst.setCount(list.length * COPIES);
        detailSets.push({ inst: inst, spots: list.length, dirty: false });
        di0[inst.group.uuid] = detailSets[detailSets.length - 1];
        detail.add(inst.group);
      });
    });
    function writeDetail(di) {
      tmpP.set(di.x, 0, di.z);
      tmpQ.setFromAxisAngle(UP, di.rot);
      tmpS.setScalar(di.hidden ? 0.0001 : di.s);
      di.inst.setMatrixAt(di.i, tmpM.compose(tmpP, tmpQ, tmpS));
    }
    function setQuality(level) {
      var share = DETAIL_SHARE[level] === undefined ? 1 : DETAIL_SHARE[level];
      detailSets.forEach(function (ds) { ds.inst.setCount(Math.round(ds.spots * share) * COPIES); });
    }

    var offset = 0;        // how far the scenery has scrolled (road units)
    var hidden = {}, detailHidden = 0;

    // Nothing grows inside a castle's moat or lake.
    function inCastle(x, wz, castles) {
      if (!castles) return false;
      for (var i = 0; i < castles.length; i++) if (Math.hypot(x, wz - castles[i].z) < castles[i].clear + 3) return true;
      return false;
    }
    function writeItem(it, castles) {
      var wz = it.lz + offset, hide = inCastle(it.x, wz, castles);
      var y = groundHeight(it.x, it.lz, wz, castles) - (it.edge ? 0 : 0.2);     // a little into slopes
      if (it.rim) {             // water sits on the lowest ground under its rim, not sunk into it
        var rr = it.rim * it.s;
        y = groundHeight(it.x, it.lz, wz, castles);
        for (var a = 0; a < 8; a++) {
          var dx = Math.cos(a * Math.PI / 4) * rr, dz = Math.sin(a * Math.PI / 4) * rr;
          y = Math.min(y, groundHeight(it.x + dx, it.lz + dz, wz + dz, castles));
        }
      }
      if (it.obj) {
        it.obj.visible = !hide;
        it.obj.position.set(it.x, y, it.lz);
        it.obj.rotation.y = it.x > 0 ? -Math.PI / 2 : Math.PI / 2;
        return;
      }
      if (it.set) {
        var inst = it.set[it.vi];
        tmpP.set(it.x, y, it.lz);
        tmpQ.setFromAxisAngle(UP, it.run > 1 ? Math.PI / 2 : it.rot);
        tmpS.setScalar(hide ? 0.0001 : it.s * it.base);
        tmpM.compose(tmpP, tmpQ, tmpS);
        if (it.run > 1) for (var k = 0; k < it.run; k++)
          inst.setMatrixAt(it.idx * it.run + k, tmpM2.multiplyMatrices(tmpM, tmpM3.makeTranslation((k - (it.run - 1) / 2) * 2.05, 0, 0)));
        else inst.setMatrixAt(it.idx, tmpM);
        return;
      }
      var sc = hide ? 0.0001 : it.s;
      kit.setInstance(it.im, it.i, it.x, y + it.y, it.lz, it.rot, sc);
      if (it.lamp) kit.setInstance(it.lamp, it.i, it.x, y + it.y, it.lz, it.rot, sc);
    }

    // dz: how far the horse moved this frame (+ forward). castles: [{ z, clear, roadEnd }] (the
    // castle ahead first), or null.
    function update(dt, t, dz, castles) {
      var castle = castles && castles[0];
      offset += dz;
      scatter.position.z = offset;
      grass.offset.y = (offset / 10) % 1;
      terrainU.uOffset.value = offset;
      var cv = terrainU.uCastles.value.set(0, -1, 0, -1);
      if (castles && castles[0]) { cv.x = castles[0].z; cv.y = castles[0].clear; }
      if (castles && castles[1]) { cv.z = castles[1].z; cv.w = castles[1].clear; }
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
        var nearCastle = castles && castles.some(function (c) { return Math.abs(wz - c.z) < c.clear + 48; });   // hidden, or on flattening ground
        if (moved || nearCastle || hidden[k] !== undefined || it.float) {
          var wasHidden = !!hidden[k];
          writeItem(it, castles);
          var isHidden = inCastle(it.x, it.lz + offset, castles);
          if (isHidden) hidden[k] = true; else if (wasHidden) delete hidden[k];
          if (it.float) kit.setInstance(it.im, it.i, it.x, groundHeight(it.x, it.lz, wz, castles) + it.y + Math.sin(t * 0.9 + it.bob) * 0.6, it.lz, it.rot, isHidden ? 0.0001 : it.s);
          dirty = true;
        }
      }
      if (dirty || dz !== 0) meshes.forEach(function (m) { m.instanceMatrix.needsUpdate = true; });
      // The roadside strip slides along, and stays out of castle moats and lakes.
      detail.position.z = Z_BACK + (((offset % TILE) + TILE) % TILE);
      if (castles || detailHidden) {
        detailHidden = 0;
        for (var d = 0; d < detailItems.length; d++) {
          var di = detailItems[d], hideD = inCastle(di.x, di.z + detail.position.z, castles);
          if (hideD) detailHidden++;
          if (hideD !== di.hidden) { di.hidden = hideD; writeDetail(di); di0[di.inst.group.uuid].dirty = true; }
        }
        detailSets.forEach(function (ds) { if (ds.dirty) { ds.dirty = false; ds.inst.parts.forEach(function (pm) { pm.instanceMatrix.needsUpdate = true; }); } });
      }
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
    setQuality(K.look ? K.look.level : 'high');

    return {
      group: group, update: update, setQuality: setQuality,
      fog: new THREE.Color(land.fog),
      dispose: function () { kit.dispose(group); grass.dispose(); rtex.dispose(); }
    };
  };
})(globalThis.QQ = globalThis.QQ || {});
