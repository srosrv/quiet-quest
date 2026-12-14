// Inside a castle: the courtyard the knight rides into. Castle folk going about their day,
// the enemies won over on the way (friends now), and whatever the Crazy Princess left behind;
// at the last castle, the Princess herself. Same contract as the space surface:
// enter(leg, args, opts{ landing, reduced, on('touchdown'|'landed') }), takeOff(reduced, done('gone')),
// clear(), phase() → { kind: 'intro'|'takeoff', name, p }, update(dt, t), resize(w, h).
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var kit = K.kit;

  var HALF = 20, WALL_H = 6.5, GATE_W = 3.8, GATE_H = 4.6;
  var PARK = new THREE.Vector3(0, 0, 9.5);           // where the knight stops
  var IN_Z = 22.5, OUT_Z = 25.5;                     // inside the gate passage
  var LOOK = new THREE.Vector3(0, 2.4, -3);          // the middle of things
  var C0 = new THREE.Vector3(5.5, 3.2, 5.5);         // watching the gate as the knight rides in

  function shade(hex, k) { return new THREE.Color(hex).multiplyScalar(k).getStyle(); }
  function smooth01(x) { return kit.ease(x); }
  function parkAng(T) { return 0.5 + 0.28 * Math.sin(T * 0.07); }
  function parkPos(ang, out) { return out.set(Math.sin(ang) * 20, 8, 1 + Math.cos(ang) * 20); }

  function cobbles(stop, r) {
    var c = document.createElement('canvas');
    c.width = c.height = 256;
    var g = c.getContext('2d');
    var base = new THREE.Color(stop.land.road), light = base.clone().lerp(new THREE.Color('#ffffff'), 0.25), dark = base.clone().multiplyScalar(0.72);
    g.fillStyle = dark.getStyle();
    g.fillRect(0, 0, 256, 256);
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      var ox = (y % 2) * 16;
      g.fillStyle = (r.chance(0.5) ? base : light).getStyle();
      g.beginPath();
      g.ellipse(x * 32 + ox + 16 + r.range(-2, 2), y * 32 + 16 + r.range(-2, 2), r.range(11, 14), r.range(11, 14), r.range(0, 3), 0, Math.PI * 2);
      g.fill();
    }
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(10, 10);
    t.anisotropy = 4;
    return t;
  }

  K.createCourtyard = function (renderer) {
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 2000);
    K.look.setupRenderer(renderer);
    var sun = null;
    var world = null, rider = null, folk = [], friends = [], clue = null, princess = null, confetti = null, flagGroups = [];
    var seq = null, doneCb = null, parkT = 0, final = false, stop = null, ownTex = [];
    var v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), look = new THREE.Vector3(), from = new THREE.Vector3(), lookFrom = new THREE.Vector3();
    var riderZ = PARK.z, facing = 0;      // facing: 0 = toward the keep (-z), 1 = toward the gate

    function clear() {
      if (world) { scene.remove(world); kit.dispose(world); }
      ownTex.forEach(function (t) { K.look.free(t); });
      ownTex = [];
      if (sun && sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      sun = null;
      world = null; folk = []; friends = []; clue = null; princess = null; confetti = null; flagGroups = [];
      seq = null;
      if (rider) rider.group.visible = false;
    }

    function buildWalls(c, r) {
      var stone = [], roofs = [], lit = [], wood = [], caps = [];
      var dark = shade(c.stone, 0.75), glow = c.windows || stop.night, topsy = c.shape === 'topsy';
      var CP = K.castleParts, fancy = CP && CP.ready(), wins = [], troofs = [];
      function merlons(x0, z0, x1, z1, y) {
        var len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(len / 1.6)), ang = Math.atan2(x1 - x0, z1 - z0);
        for (var i = 0; i <= n; i++) {
          var k = i / n;
          stone.push({ g: 'box', c: c.stone, p: [x0 + (x1 - x0) * k, y + 0.45, z0 + (z1 - z0) * k], s: [0.9, 0.9, 0.9], r: [0, ang, 0] });
        }
      }
      function wall(x0, z0, x1, z1) {
        var len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0);
        stone.push({ g: 'box', c: c.stone, p: [(x0 + x1) / 2, WALL_H / 2, (z0 + z1) / 2], s: [1.6, WALL_H, len], r: [0, ang, 0] });
        stone.push({ g: 'box', c: dark, p: [(x0 + x1) / 2, 0.4, (z0 + z1) / 2], s: [2.0, 0.8, len], r: [0, ang, 0] });      // plinth
        merlons(x0, z0, x1, z1, WALL_H);
      }
      var gx = GATE_W / 2;                 // the wall meets the gate passage exactly
      wall(-HALF, HALF, -gx - 0.8, HALF); wall(gx + 0.8, HALF, HALF, HALF);
      [-1, 1].forEach(function (sx) {      // gateposts, flush with the tunnel
        stone.push({ g: 'box', c: dark, p: [sx * (gx + 0.4), (WALL_H + 1.5) / 2, HALF + 0.1], s: [0.8, WALL_H + 1.5, 1.8] });
      });
      wall(-HALF, -HALF, HALF, -HALF); wall(-HALF, -HALF, -HALF, HALF); wall(HALF, -HALF, HALF, HALF);
      stone.push({ g: 'box', c: c.stone, p: [0, (GATE_H + WALL_H + 1.5) / 2, HALF], s: [gx * 2, WALL_H + 1.5 - GATE_H, 1.6] });
      // A walkway along the top, and steps up to it.
      stone.push({ g: 'box', c: dark, p: [-HALF + 1.4, WALL_H - 0.25, 0], s: [1.4, 0.5, HALF * 2 - 2] });
      for (var st = 0; st < 8; st++) stone.push({ g: 'box', c: dark, p: [-HALF + 1.4, 0.4 + st * 0.78, -6 + st * 1.1], s: [1.4, 0.8, 1.1] });
      var towers = [];
      [[-HALF, -HALF], [HALF, -HALF], [-HALF, HALF], [HALF, HALF]].forEach(function (p, i) {
        var h = (c.shape === 'tall' ? 14 : 10) + r.range(-0.5, 1);
        var col = topsy ? ['#ffd1f0', '#c9f2ff', '#fff2c9', '#d4ffc9'][i] : c.stone;
        stone.push({ g: 'cyl', c: col, p: [p[0], h / 2, p[1]], s: [5, h, 5] });
        stone.push({ g: 'cyl', c: dark, p: [p[0], h + 0.25, p[1]], s: [5.6, 0.5, 5.6] });
        var rh = c.shape === 'tall' ? 6 : 4.5;
        if (fancy) troofs.push({ x: p[0], y: h + 0.5, z: p[1], rad: 2.5, h: rh, tilt: topsy ? (i % 2 ? 0.25 : -0.25) : 0 });
        else {
          roofs.push({ g: 'cone', c: c.roof, p: [p[0], h + 0.5 + rh / 2, p[1]], s: [6.2, rh, 6.2], r: topsy ? [0, 0, (i % 2 ? 0.25 : -0.25)] : [0, 0, 0] });
          if (c.snow) caps.push({ g: 'cone', c: '#ffffff', p: [p[0], h + 0.5 + rh * 0.82, p[1]], s: [2.6, rh * 0.38, 2.6] });
        }
        towers.push([p[0], p[1], h + rh]);
        flagGroups.push([p[0], h + 0.5 + rh, p[1]]);
        for (var w = 0; w < 2; w++) {
          var a = Math.atan2(-p[0], -p[1]) + (w - 0.5) * 0.7;
          if (fancy) wins.push({ x: p[0] + Math.sin(a) * 2.56, y: h * (0.5 + 0.2 * w), z: p[1] + Math.cos(a) * 2.56, rot: a, s: 0.8 });
          else (glow ? lit : stone).push({ g: 'box', c: glow ? '#ffd76a' : '#2a2430', p: [p[0] + Math.sin(a) * 2.52, h * (0.5 + 0.2 * w), p[1] + Math.cos(a) * 2.52], s: [0.55, 1.0, 0.12], r: [0, a, 0] });
        }
      });
      // The keep at the back.
      var kh = c.shape === 'tall' ? 18 : 14;
      var keepCol = topsy ? '#ffe0f4' : c.stone;
      stone.push({ g: 'box', c: keepCol, p: [0, kh / 2, -16], s: [14, kh, 8] });
      merlons(-7, -12, 7, -12, kh);
      roofs.push({ g: 'cone4', c: shade(c.roof, 0.85), p: [0, kh + 3.4, -16], s: [17.5, 6.8, 11.5], r: [0, Math.PI / 4, 0] });
      if (c.snow) caps.push({ g: 'cone4', c: '#ffffff', p: [0, kh + 5.2, -16], s: [7, 2.6, 4.6], r: [0, Math.PI / 4, 0] });
      stone.push({ g: 'box', c: dark, p: [0, 0.5, -16], s: [14.6, 1.0, 8.6] });
      flagGroups.push([0, kh + 6.8, -16]);
      // Big doors and windows on the keep.
      wood.push({ g: 'box', c: '#6e4a2a', p: [0, 1.8, -11.95], s: [3, 3.6, 0.15] }, { g: 'cyl', c: '#6e4a2a', p: [0, 3.6, -11.95], s: [3, 0.15, 3], r: [Math.PI / 2, 0, 0] });
      for (var wy = 0; wy < 2; wy++) for (var wx = -1; wx <= 1; wx += 2) {
        if (fancy) wins.push({ x: wx * 4.2, y: kh * (0.45 + wy * 0.25), z: -11.9, rot: 0, s: 1.05 });
        else (glow ? lit : stone).push({ g: 'box', c: glow ? '#ffd76a' : '#2a2430', p: [wx * 4.2, kh * (0.45 + wy * 0.25), -11.95], s: [0.9, 1.5, 0.12] });
      }
      var g = new THREE.Group();
      g.add(fancy ? CP.texturedMesh(stone, CP.surface(topsy ? 'MI_Plaster' : 'MI_UnevenBrick'), topsy ? 3 : 2) : kit.mesh(stone));
      g.add(fancy ? CP.texturedMesh(roofs, CP.surface('MI_RoundTiles'), 1.8) : kit.mesh(roofs));
      g.add(kit.mesh(wood));
      if (caps.length) g.add(kit.mesh(caps));
      if (lit.length) g.add(kit.mesh(lit, 'glow'));
      if (fancy) {
        troofs.forEach(function (tr) { CP.addTowerRoof(g, tr, CP.roofTint(c)); });
        wins.forEach(function (w) { CP.addWindow(g, w, glow, w.s); });
      }
      // The gate passage: a dark tunnel through the front wall.
      var passage = new THREE.Mesh(new THREE.BoxGeometry(GATE_W - 0.1, GATE_H - 0.1, 8), new THREE.MeshBasicMaterial({ color: 0x120e0b, side: THREE.BackSide }));
      passage.position.set(0, (GATE_H - 0.1) / 2, HALF + 4);
      g.add(passage);
      return { group: g, towers: towers, keep: { z: -12, y: kh * 0.62, w: 14, top: kh } };
    }

    // A timber house against the east wall: its front (door and window) faces the middle at x0,
    // centred on zc, 4 m wide and as deep as the space to the wall.
    function house(g, x0, zc, glow) {
      var CP = K.castleParts, back = HALF - 0.8, d = back - x0;
      function mod(name, x, z, rot) { var m = CP.piece(name, null, 'base'); m.position.set(x, 0, z); m.rotation.y = rot; g.add(m); return m; }
      mod('Wall_Plaster_Door_Round', x0, zc - 1, -Math.PI / 2);
      mod('Wall_Plaster_Window_Wide_Round', x0, zc + 1, -Math.PI / 2);
      for (var k = 0; k < Math.round(d / 2); k++) {
        mod(k % 2 ? 'Wall_Plaster_WoodGrid' : 'Wall_Plaster_Straight_Base', x0 + 1 + k * 2, zc - 2, 0);
        mod(k % 2 ? 'Wall_Plaster_Straight_Base' : 'Wall_Plaster_WoodGrid', x0 + 1 + k * 2, zc + 2, Math.PI);
      }
      [-2, 2].forEach(function (dz) { mod('Corner_Exterior_Wood', x0, zc + dz, 0); });
      var door = CP.piece('Door_1_Round', glow ? function (m) { return m.name === 'MI_WindowGlass' ? CP.glass() : m; } : null, 'base');
      door.position.set(x0 - 0.06, 0, zc - 1); door.rotation.y = -Math.PI / 2; g.add(door);
      var win = CP.piece('Window_Wide_Round1', glow ? function (m) { return m.name === 'MI_WindowGlass' ? CP.glass() : m; } : null);
      win.position.set(x0 - 0.04, 1.75, zc + 1); win.rotation.y = -Math.PI / 2; g.add(win);
      var roof = CP.piece('Roof_RoundTiles_4x4', null, 'base');
      roof.position.set(x0 + d / 2, 2.95, zc);
      roof.scale.set(d / 4, 1, 1);
      g.add(roof);
      // Fill the roof's ends (they're open in the kit).
      var tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, 3.0)]);
      var gable = new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false });
      g.add(CP.texturedMesh([-2, 2].map(function (dz) { return { g: gable, c: '#efe6d6', p: [x0 + d / 2, 3.0, zc + dz - 0.1], uv: 'flat' }; }), CP.surface('MI_Plaster'), 3));
      gable.dispose();
      var ch = CP.piece('Prop_Chimney', null, 'base');
      ch.position.set(x0 + d * 0.72, 4.0, zc + 1.1); g.add(ch);
    }

    // Courtyard life made of premade pieces: houses, a market, barrels and crates, a wagon,
    // benches, lanterns, banners in the castle's colours and little gardens.
    function dressPremade(r) {
      var g = new THREE.Group(), CP = K.castleParts, c = stop.castle, glow = c.windows || stop.night;
      function put(name, x, z, rot, s, y) {
        var p = CP.piece(name, null, 'base');
        p.position.set(x, y || 0, z); p.rotation.y = rot || 0;
        if (s) p.scale.setScalar(s);
        g.add(p);
        return p;
      }
      house(g, 15.2, -7, glow);
      house(g, 15.2, 5.5, glow);
      // A market cart with apples and carrots, and a stall.
      put('Stall_Cart_Empty', -9.2, -15.6, 0, 1.15);
      put('FarmCrate_Apple', -9.9, -15.4, 0.1, 1.3, 1.05);
      put('FarmCrate_Carrot', -8.5, -15.5, -0.1, 1.3, 1.05);
      put('Stall_Empty', 9.6, -15.6, 0, 1.2);
      put('Barrel_Apples', 11.2, -14.6, 0.4, 1.2);
      // Barrels, crates and buckets by the gate.
      put('Barrel', -16.6, 15.2, 0, 1.3); put('Barrel_Apples', -15.3, 16.1, 0.5, 1.3);
      put('Crate_Wooden', -17.2, 13.6, 0.3, 1.3); put('Crate_Wooden', -17.2, 13.6, 0.9, 1.0, 1.15);
      put('Bucket_Wooden_1', -14.7, 14.5, 0, 1.4);
      put('Barrel', 16.6, 15.6, 0, 1.3); put('Crate_Wooden', 15.2, 16.4, 0.2, 1.3); put('Bag', 16.9, 14.0, 0.6, 1.3);
      // A wagon, and benches either side of the keep door.
      put('Prop_Wagon', -14.6, 8.0, 0.12, 1.0);
      put('Bench', -5.4, -10.7, 0, 1.0); put('Bench', 5.4, -10.7, 0, 1.0);
      // Lanterns on the keep and inside the gate, lit at night.
      CP.addLantern(g, -2.6, 4.4, -11.9, 0, glow); CP.addLantern(g, 2.6, 4.4, -11.9, 0, glow);
      CP.addLantern(g, -3.7, 4.6, HALF - 0.8, Math.PI, glow); CP.addLantern(g, 3.7, 4.6, HALF - 0.8, Math.PI, glow);
      // Banners in the castle's colour on the keep and the side walls.
      var wallTop = WALL_H - 0.4;
      CP.addBanner(g, -5.9, 11, -11.88, 0, c.flag, 1.7); CP.addBanner(g, 5.9, 11, -11.88, 0, c.flag, 1.7, true);
      [[-1, -12], [-1, 11], [1, -1.2], [1, 12]].forEach(function (b, i) {
        CP.addBanner(g, b[0] * (HALF - 0.78), wallTop, b[1], b[0] < 0 ? Math.PI / 2 : -Math.PI / 2, c.flag, 1.3, i % 2);
      });
      // Little gardens in the corners (snow at Frostspire).
      [[-13.8, -13.8], [13.8, -13.8], [-13.8, 13.8], [13.8, 13.8]].forEach(function (pt, i) {
        if (c.snow) return;
        put('Bush_Common_Flowers', pt[0] + r.range(-1, 1), pt[1] + r.range(-1, 1), r.range(0, 6), 1.1);
        for (var f = 0; f < 3; f++) put(r.pick(['Flower_3_Group', 'Flower_4_Group']), pt[0] + r.range(-2.6, 2.6), pt[1] + r.range(-2.6, 2.6), r.range(0, 6), 0.5);
      });
      return g;
    }

    // plainProps: false when premade barrels and crates stand in (the dice still roll the same,
    // so the castle folk look as they always did).
    function dressing(r, plainProps) {
      var p = [], props = [];
      // Barrels, crates, flower tubs and a well-worn bench along the walls.
      for (var i = 0; i < 9; i++) {
        var side = i % 3, along = r.range(-14, 12), x, z;
        if (side === 0) { x = -HALF + 2.2; z = along; } else if (side === 1) { x = HALF - 2.2; z = along; } else { x = r.range(-14, 14); z = -HALF + 2.2; }
        if (Math.abs(x) < 8 && z < -9) continue;          // not in front of the keep
        var kind = r.int(0, 2);
        if (kind === 0) props.push({ g: 'cyl', c: '#9a6b40', p: [x, 0.6, z], s: [1.0, 1.2, 1.0] }, { g: 'torus', c: '#5a4632', p: [x, 0.85, z], s: [0.5, 0.5, 0.5], r: [Math.PI / 2, 0, 0] });
        else if (kind === 1) props.push({ g: 'box', c: '#b08a5a', p: [x, 0.5, z], s: [1.1, 1.0, 1.1], r: [0, r.range(0, 1), 0] });
        else props.push({ g: 'cyl', c: '#a8432f', p: [x, 0.4, z], s: [1.1, 0.8, 1.1] },
          { g: 'ball0', c: r.pick(['#ff6fa8', '#ffd34d', '#8a7aff', '#ffffff']), p: [x, 1.0, z], s: [1.0, 0.6, 1.0] });
      }
      // Grass and flowers in the corners.
      [[-15, -15], [15, -15], [-15, 15], [15, 15]].forEach(function (c) {
        p.push({ g: 'cyl', c: stop.land.ground, p: [c[0] * 0.92, 0.04, c[1] * 0.92], s: [7, 0.08, 7] });
        for (var f = 0; f < 6; f++) p.push({ g: 'ball0', c: r.pick(['#ff6fa8', '#ffd34d', '#ffffff', '#8a7aff']), p: [c[0] * 0.92 + r.range(-2.5, 2.5), 0.25, c[1] * 0.92 + r.range(-2.5, 2.5)], s: 0.3 });
      });
      if (stop.castle.snow) for (var s = 0; s < 10; s++) p.push({ g: 'ball', c: '#ffffff', p: [r.range(-17, 17), 0, r.range(-17, 17)], s: [r.range(1.5, 3), 0.5, r.range(1.5, 3)] });
      return kit.mesh(plainProps === false ? p : p.concat(props));
    }

    // args: { foes: saved won-over enemies, clue: K.CLUES key or null, final }
    function enter(stopIndex, args, opts) {
      clear();
      opts = opts || {};
      args = args || { foes: [], clue: null, final: false };
      stop = K.STOPS[stopIndex];
      final = !!args.final;
      var r = QQ.rng.create(QQ.rng.hash('courtyard:' + stop.id));
      world = new THREE.Group();
      scene.add(world);
      var land = stop.land;
      scene.fog = new THREE.Fog(land.fog, 60, 400);
      world.add(new THREE.Mesh(new THREE.SphereGeometry(900, 24, 12), K.skyMaterial(land.sky[0], land.sky[1])));
      if (stop.night) {
        var sp = [];
        for (var s = 0; s < 400; s++) {
          var th = r.range(0, Math.PI * 2), ph = r.range(0.2, 1.4);
          sp.push(Math.cos(ph) * Math.sin(th) * 800, Math.sin(ph) * 800, -Math.cos(ph) * Math.cos(th) * 800);
        }
        var sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
        world.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 5, map: kit.dot(), color: 0xfff6d8, transparent: true, depthWrite: false, fog: false })));
        world.add(kit.mesh([{ g: 'smooth', c: '#fff8dc', p: [-160, 260, -700], s: 60 }], 'glow'));
      }
      var env = K.look.environment(renderer, land.sky[0], land.sky[1], land.ground);
      ownTex.push(env);
      scene.environment = env;
      scene.environmentIntensity = stop.night ? 0.35 : 0.75;
      world.add(new THREE.HemisphereLight(stop.night ? 0x8a9aff : 0xdff1ff, 0x857c68, stop.night ? 0.4 : 0.6));
      sun = K.look.sun(stop.night ? 0xbfc8ff : 0xfff2dd, stop.night ? 0.9 : 2.4, HALF * 2 + 14);
      K.look.aim(sun, new THREE.Vector3(-30, 60, 25).normalize(), new THREE.Vector3(0, 0, 0), 90);
      world.add(sun, sun.target);
      if (stop.night || stop.castle.windows) {
        var warm = new THREE.PointLight(0xffc870, 1.6, 40, 1.2);
        warm.position.set(0, 6, 4);
        world.add(warm);
      }
      var fancy = K.castleParts && K.castleParts.ready(), ground;
      if (fancy) {               // flagstones from the village kit, in the road's colour
        var fg = new THREE.PlaneGeometry(HALF * 2, HALF * 2), fuv = fg.attributes.uv;
        for (var q = 0; q < fuv.count; q++) fuv.setXY(q, fuv.getX(q) * HALF, fuv.getY(q) * HALF);   // one repeat per 2 m
        ground = new THREE.Mesh(fg, K.recolored(K.assetMaterial('MI_UnevenBrick'), { color: K.castleParts.mix(land.road, '#a39b8e', 0.45), contrast: 0.85 }));
      } else {
        var tex = cobbles(stop, r);
        ownTex.push(tex);
        ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
      }
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      world.add(ground);
      // Outside the walls: fields to the horizon.
      var outside = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshLambertMaterial({ color: land.ground }));
      outside.rotation.x = -Math.PI / 2; outside.position.y = -0.05;
      world.add(outside);
      var walls = buildWalls(stop.castle, r);
      world.add(walls.group);
      world.add(dressing(r, !fancy));
      if (fancy) world.add(dressPremade(QQ.rng.create(QQ.rng.hash('dress:' + stop.id))));
      var flags = flagGroups.map(function (f, i) {
        var g = new THREE.Group();
        g.position.set(f[0], f[1], f[2]);
        if (args.clue !== 'socks') g.add(kit.mesh([{ g: 'cyl6', c: '#5a4632', p: [0, 0.9, 0], s: [0.12, 1.8, 0.12] }, { g: 'box', c: stop.castle.flag, p: [0.75, 1.45, 0], s: [1.4, 0.8, 0.06] }]));
        g.userData.phase = i;
        world.add(g);
        return g;
      });
      world.userData.flags = flags;

      // What the Princess left behind (or the Princess herself).
      var extraFolk = [];
      if (final) {
        princess = K.buildPrincess();
        princess.group.position.set(-1.6, 0.12, 1.5);
        princess.group.scale.setScalar(1.5);
        world.add(princess.group);
        world.add(kit.mesh([{ g: 'cyl', c: '#c43a5a', p: [-1.6, 0.06, 1.5], s: [4.2, 0.12, 4.2] },
          { g: 'torus', c: '#ffd23f', p: [-1.6, 0.12, 1.5], s: [2.05, 2.05, 0.6], r: [Math.PI / 2, 0, 0] }]));
        var N = 260, cp = [], cc = [], col = new THREE.Color();
        for (var i = 0; i < N; i++) {
          cp.push(r.range(-16, 16), r.range(0, 16), r.range(-16, 14));
          col.set(r.pick(['#ff5d8f', '#ffd23f', '#48dbfb', '#5ee69a', '#9b7fff', '#ffffff'])); cc.push(col.r, col.g, col.b);
        }
        var cg = new THREE.BufferGeometry();
        cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
        cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
        confetti = new THREE.Points(cg, new THREE.PointsMaterial({ size: 0.35, vertexColors: true }));
        confetti.frustumCulled = false;
        world.add(confetti);
      } else if (args.clue) {
        clue = K.buildClue(args.clue, { r: r, stone: stop.castle.stone, keep: walls.keep, towers: walls.towers, flags: flagGroups });
        if (args.clue !== 'smiley' && args.clue !== 'kite' && args.clue !== 'socks') clue.group.position.set(0, 0, -3);
        world.add(clue.group);
        extraFolk = clue.folk;
      }
      // Castle folk, gathered round the middle.
      var jobs = ['wave', 'juggle', 'dance', 'sweep', 'wave', 'guard'];
      var spots = [[-8, -6], [8.5, -5], [-10.5, 2.5], [11, 3], [-5.5, 6.5], [6.5, -10.5]];
      jobs.forEach(function (job, i) {
        var f = K.buildFolk(r, { job: job });
        placeFolk(f, spots[i][0], spots[i][1]);
      });
      extraFolk.forEach(function (o, i) {
        var f = K.buildFolk(r, o);
        placeFolk(f, [-3.5, 3.5, 0][i % 3], 15.5 - (i === 2 ? 1.5 : 0));
        f.group.rotation.y = Math.PI * 0.95 + (i - 1) * 0.15;     // guards by the gate, facing in
      });
      // The enemies won over on the way here, friends now.
      (args.foes || []).forEach(function (rec, i) {
        var foe = K.buildFoe(rec);
        var x = i % 2 ? 5.8 : -5.8, z = 3.2 + Math.floor(i / 2) * 3;
        foe.group.position.set(x, 0, z);
        foe.group.rotation.y = Math.atan2(PARK.x - x, PARK.z + 4 - z);
        foe.group.scale.setScalar(1.15);
        world.add(foe.group);
        friends.push(foe);
      });

      if (!rider) { rider = K.buildRider(); scene.add(rider.group); }
      rider.group.visible = true;
      parkT = 0;
      if (opts.landing) {
        seq = { kind: 'intro', tl: K.timeline('intro', !!opts.reduced), t: 0, reduced: !!opts.reduced, on: opts.on, fired: {} };
        riderZ = IN_Z; facing = 0;
      } else {
        riderZ = PARK.z; facing = 0;
      }
      placeRider(0);
    }

    function placeFolk(f, x, z) {
      f.group.position.set(x, 0, z);
      f.group.rotation.y = Math.atan2(PARK.x - x, PARK.z - z) * 0.6 + Math.atan2(-x, 18 - z) * 0.4;   // toward the knight and the camera
      world.add(f.group);
      folk.push(f);
    }

    function placeRider(speed) {
      rider.group.position.set(PARK.x, 0, riderZ);
      rider.group.rotation.y = Math.PI * smooth01(facing);
      return speed;
    }

    function fire(name) { if (seq && !seq.fired[name]) { seq.fired[name] = true; if (seq.on) seq.on(name); } }

    function updateIntro(dt, t) {
      var ph = K.phaseAt(seq.tl, seq.t), P = seq.tl.phases, red = seq.reduced;
      var rideIn = P[1], k = smooth01((seq.t - P[0].start) / (rideIn.end - P[0].start));
      var prevZ = riderZ;
      riderZ = kit.lerp(IN_Z, PARK.z, k);
      placeRider();
      var speed = dt > 0 ? (prevZ - riderZ) / dt : 0;
      rider.update(dt, t, { speed: Math.max(0, speed) * 1.4, lute: false, nervous: 0 });
      if (seq.t >= rideIn.start) fire('touchdown');
      if (red) {
        parkPos(parkAng(0), camera.position);
        camera.lookAt(LOOK);
      } else {
        v2.set(0, 2.2, riderZ);
        if (ph.name === 'hello' || ph.done) {
          var h = smooth01(ph.done ? 1 : ph.p);
          parkPos(parkAng(0), v1);
          camera.position.lerpVectors(C0, v1, h);
          look.lerpVectors(v2, LOOK, h);
        } else {
          camera.position.copy(C0);
          look.copy(v2);
        }
        camera.lookAt(look);
      }
      if (ph.done) { var on = seq.on; seq = null; if (on) on('landed'); }
    }

    function updateTakeoff(dt, t) {
      var ph = K.phaseAt(seq.tl, seq.t), P = seq.tl.phases, red = seq.reduced;
      var total = P[P.length - 1].end;
      facing = smooth01(seq.t / (red ? 0.4 : 0.7));
      var go = smooth01((seq.t - (red ? 0.2 : 0.5)) / (total - (red ? 0.2 : 0.5)));
      var prevZ = riderZ;
      riderZ = kit.lerp(PARK.z, OUT_Z, go);
      placeRider();
      var speed = dt > 0 ? (riderZ - prevZ) / dt : 0;
      rider.update(dt, t, { speed: Math.max(0, speed) * 1.4, lute: false, nervous: 0 });
      if (!red) {
        // From wherever the camera was to the spot that watches the gate, following the
        // knight as he rides away into the tunnel (the ride-in, in reverse).
        var k = smooth01(seq.t / (P[0].end * 0.7));
        camera.position.lerpVectors(from, C0, k);
        v2.set(0, 2.2, riderZ + 1);
        look.lerpVectors(lookFrom, v2, k);
        camera.lookAt(look);
      }
      if (ph.done) { seq = null; if (doneCb) { var cb = doneCb; doneCb = null; cb('gone'); } }
    }

    // Ride back out through the gate; done('gone') once inside the dark passage.
    function takeOff(reduced, done) {
      if (!world) { done('gone'); return; }
      from.copy(camera.position);
      lookFrom.copy(LOOK);
      riderZ = PARK.z; facing = 0;
      seq = { kind: 'takeoff', tl: K.timeline('takeoff', !!reduced), t: 0, reduced: !!reduced, on: null, fired: {} };
      doneCb = done;
    }

    function update(dt, t) {
      if (!world) return;
      var mood = final ? 'party' : null;
      folk.forEach(function (f) { f.update(dt, t, mood); });
      friends.forEach(function (f) { f.update(dt, t, { mode: 'friendly', meter: 0 }); });
      if (clue) clue.update(dt, t);
      if (princess) princess.update(dt, t);
      world.userData.flags.forEach(function (g) { g.rotation.y = Math.sin(t * 2.2 + g.userData.phase) * 0.35; });
      if (confetti) {
        var P = confetti.geometry.attributes.position;
        for (var i = 0; i < P.count; i++) {
          var y = P.getY(i) - dt * (1.2 + (i % 5) * 0.25);
          if (y < 0) y += 16;
          P.setY(i, y);
          P.setX(i, P.getX(i) + Math.sin(t * 2 + i) * dt * 0.4);
        }
        P.needsUpdate = true;
      }
      if (seq) {
        seq.t += dt;
        if (seq.kind === 'intro') updateIntro(dt, t); else updateTakeoff(dt, t);
        return;
      }
      // Parked: the knight serenades the courtyard (silently!) while the camera drifts.
      rider.update(dt, t, { speed: 0, lute: true, nervous: 0 });
      parkT += dt;
      parkPos(parkAng(parkT), camera.position);
      camera.lookAt(LOOK);
    }

    function phase() {
      if (!seq) return null;
      var ph = K.phaseAt(seq.tl, seq.t);
      return { kind: seq.kind, name: ph.name, p: ph.p };
    }

    function resize(w, h) {
      camera.aspect = w / h;
      camera.fov = w / h < 1.2 ? 66 : 50;
      camera.updateProjectionMatrix();
    }

    function setQuality(level) { if (sun) K.look.applyToSun(sun, level); }

    return { scene: scene, camera: camera, enter: enter, takeOff: takeOff, clear: clear, phase: phase, update: update, resize: resize, setQuality: setQuality };
  };
})(globalThis.QQ = globalThis.QQ || {});
