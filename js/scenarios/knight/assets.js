// Premade models for the Knight's Quest (Quaternius's CC0 kits, packed by tools/build-knight-assets.py).
// They live in js/assets/knight-*.js as base64 GLB and are only loaded when the knight world starts:
// each file is added as a <script> (which works from a plain file, unlike fetch), then parsed here.
// Scenes ask for clones with K.model(name) or for instanced copies with K.instancedModel(name, n).
// Everything here is shared between clones and is never disposed.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var PACKS = ['nature', 'village', 'props', 'horse'];
  var pending = {};
  QQ.knightAssets = { add: function (pack, b64) { pending[pack] = b64; } };

  var templates = {}, horse = null, loading = null, abandoned = false;

  function inject(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('could not load ' + src)); };
      document.head.appendChild(s);
    });
  }
  function toBuffer(b64) {
    var bin = atob(b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }
  function parse(b64) {
    return new Promise(function (resolve, reject) {
      new THREE_ADDONS.GLTFLoader().parse(toBuffer(b64), '', resolve, reject);
    });
  }
  // How many materials the pack says are textured but came out without their picture (a browser
  // that refuses the images: the loader carries on without them). Any at all counts as not loaded.
  function texturesMissing(g) {
    var want = {}, missing = 0;
    ((g.parser && g.parser.json.materials) || []).forEach(function (m) {
      var pbr = m.pbrMetallicRoughness;
      if (pbr && pbr.baseColorTexture) want[m.name] = true;
    });
    g.scene.traverse(function (o) {
      if (o.isMesh) [].concat(o.material).forEach(function (m) { if (want[m.name] && !m.map) missing++; });
    });
    return missing;
  }
  function markShared(obj) {
    obj.traverse(function (o) {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      o.geometry.userData.shared = true;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        m.userData.shared = true;
        ['map', 'normalMap'].forEach(function (k) { if (m[k]) m[k].userData.shared = true; });
        if (m.map) m.map.anisotropy = 4;
      });
    });
  }
  function take(pack, gltf) {
    markShared(gltf.scene);
    if (pack === 'horse') { horse = gltf; return; }
    gltf.scene.children.slice().forEach(function (node) { templates[node.name] = node; });
  }

  K.assets = {
    root: '',                    // the scene lab, one folder down, sets '../'
    ready: false,
    load: function () {
      if (loading) return loading;
      var root = K.assets.root;
      loading = (globalThis.THREE_ADDONS ? Promise.resolve() : inject(root + 'vendor/three-addons.js'))
        .then(function () {
          return Promise.all(PACKS.map(function (p) { return pending[p] ? null : inject(root + 'js/assets/knight-' + p + '.js'); }));
        })
        .then(function () {
          return Promise.all(PACKS.map(function (p) {
            var b64 = pending[p];
            delete pending[p];
            return abandoned ? null : parse(b64).then(function (g) {
              if (texturesMissing(g)) throw new Error('the ' + p + ' pictures did not load');
              if (!abandoned) take(p, g);
            });
          }));
        })
        .then(function () { if (!abandoned) K.assets.ready = true; },
          function (e) { templates = {}; horse = null; throw e; });    // all or nothing: code-built scenery instead
      return loading;
    },
    // Stop waiting: whatever arrives later is ignored, so the scenery never changes mid-lesson.
    abandon: function () { abandoned = true; },
    has: function (name) { return !!templates[name]; },
    names: function () { return Object.keys(templates); }
  };

  // A copy of a premade model (null if it isn't loaded, so callers can fall back to code-built ones).
  K.model = function (name) {
    var t = templates[name];
    return t ? t.clone(true) : null;
  };

  // The meshes of a model, each with its placement inside the model.
  var flat = {};
  function parts(name) {
    if (flat[name]) return flat[name];
    var t = templates[name];
    if (!t) return null;
    var root = t.clone(true);
    root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);
    var out = [];
    root.traverse(function (o) { if (o.isMesh) out.push({ geometry: o.geometry, material: o.material, local: o.matrixWorld.clone() }); });
    return (flat[name] = out);
  }
  K.modelParts = parts;

  // Up to `count` copies of a premade model as instanced meshes (one per material).
  // opts: { shadow: cast shadows (default true), material: function (m) → replacement material }.
  var tmpM = new THREE.Matrix4();
  K.instancedModel = function (name, count, opts) {
    var ps = parts(name);
    if (!ps) return null;
    opts = opts || {};
    var group = new THREE.Group();
    var ims = ps.map(function (p) {
      var im = new THREE.InstancedMesh(p.geometry, opts.material ? opts.material(p.material) : p.material, count);
      im.castShadow = opts.shadow !== false;
      im.receiveShadow = true;
      im.frustumCulled = false;
      im.count = 0;
      group.add(im);
      return im;
    });
    return {
      group: group,
      parts: ims,
      setMatrixAt: function (i, m) {
        for (var k = 0; k < ims.length; k++) ims[k].setMatrixAt(i, tmpM.multiplyMatrices(m, ps[k].local));
      },
      setCount: function (n) {
        for (var k = 0; k < ims.length; k++) { ims[k].count = n; ims[k].instanceMatrix.needsUpdate = true; }
      },
      dispose: function () { ims.forEach(function (im) { im.dispose(); }); }
    };
  };

  // A recoloured version of a shared material (cached, also shared).
  var tints = {};
  K.tinted = function (material, color) {
    var c = new THREE.Color(color), key = material.uuid + c.getHexString();
    if (tints[key]) return tints[key];
    var m = material.clone();
    m.color.multiply(c);
    m.userData.shared = true;
    return (tints[key] = m);
  };

  // A material recoloured, keeping its texture's light and shade (and leaf cut-outs). opts:
  //   color: the new colour (null or absent: as made); contrast: how much of the texture's shading
  //   shows (0 = flat colour, 1 = all of it); vertexColors: also multiply by the mesh's colours;
  //   fade: [near, far] metres from the camera over which instanced copies shrink away to nothing.
  // LUM: each texture's average brightness, so on average the result is `color` itself.
  var LUM = { Leaves_NormalTree: 0.147, Leaves_Pine: 0.065, Leaves_TwistedTree: 0.121, Grass: 0.77, Leaves: 0.191,
    MI_UnevenBrick: 0.209, MI_Brick: 0.26, MI_RoundTiles: 0.191, MI_Banner: 0.369, MI_RockTrim: 0.258, MI_Plaster: 0.36, MI_WoodTrim: 0.201 };
  var recolors = {};
  K.recolored = function (material, opts) {
    opts = opts || {};
    var k = opts.contrast === undefined ? 0.55 : opts.contrast, fade = opts.fade, vc = !!opts.vertexColors;
    var c = opts.color ? new THREE.Color(opts.color) : null;
    var key = [material.uuid, c ? c.getHexString() : '-', k, fade ? fade.join(',') : '', vc].join(' ');
    if (recolors[key]) return recolors[key];
    var gain = 1 / (LUM[material.name] || 0.18);
    var m = material.clone();
    m.userData.shared = true;
    m.vertexColors = vc;
    var shade = (1 - k).toFixed(3) + ' + ' + k.toFixed(3) + ' * qqLum * ' + gain.toFixed(3);
    if (c) m.color.copy(c);
    m.onBeforeCompile = function (sh) {
      if (c) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>',
        '#ifdef USE_MAP\n  vec4 qqTex = texture2D( map, vMapUv );\n  float qqLum = dot( qqTex.rgb, vec3( 0.299, 0.587, 0.114 ) );\n' +
        '  diffuseColor *= vec4( vec3( ' + shade + ' ), qqTex.a );\n#endif');
      if (fade) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\n  vec3 qqAt = ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;\n' +
        '  transformed *= 1.0 - smoothstep( ' + fade[0].toFixed(1) + ', ' + fade[1].toFixed(1) + ', distance( qqAt, cameraPosition ) );\n#endif');
    };
    var progKey = 'qq-recolor ' + (c ? shade : 'as made') + (fade ? ' fade ' + fade.join(',') : '');
    m.customProgramCacheKey = function () { return progKey; };
    return (recolors[key] = m);
  };

  // A premade material by name, from any loaded model (null if none).
  var byName = null;
  K.assetMaterial = function (name) {
    if (!K.assets.ready) return null;
    if (!byName) {
      byName = {};
      Object.keys(templates).forEach(function (t) {
        templates[t].traverse(function (o) {
          if (o.isMesh) [].concat(o.material).forEach(function (mm) { if (!byName[mm.name]) byName[mm.name] = mm; });
        });
      });
    }
    return byName[name] || null;
  };

  // A copy of a premade model with some of its materials swapped: swap(material) → material.
  K.modelWith = function (name, swap) {
    var m = K.model(name);
    if (m) m.traverse(function (o) { if (o.isMesh) o.material = swap(o.material); });
    return m;
  };

  // The animated horse: its own skeleton per copy.
  K.horseAsset = function () {
    if (!horse) return null;
    return { scene: THREE_ADDONS.SkeletonUtils.clone(horse.scene), animations: horse.animations };
  };
})(globalThis.QQ = globalThis.QQ || {});
