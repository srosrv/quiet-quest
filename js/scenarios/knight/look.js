// Light for the Knight's Quest: soft sun shadows, sky light from all around (so textured and shiny
// models look right), and how much of it to use at each graphics level (QQ.quality).
// One world runs per page load, so the knight world may set up the shared renderer for itself.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};

  var SHADOW_MAP = { high: 2048, standard: 1024, low: 0 };
  var PIXEL_RATIO = { high: 1.5, standard: 1, low: 0.75 };

  K.look = {
    level: 'high',

    setupRenderer: function (renderer) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
    },

    pixelRatio: function (level) {
      return Math.min(window.devicePixelRatio || 1, PIXEL_RATIO[level] || 1);
    },

    // A soft environment light made from the sky's colours. Free it with K.look.free(texture):
    // it lives in a render target, which disposing the texture alone would leave behind.
    environment: function (renderer, top, bottom, ground) {
      ground = new THREE.Color(ground).lerp(new THREE.Color(0x8a8378), 0.6);    // a softer bounce off the fields
      var scene = new THREE.Scene();
      var geo = new THREE.SphereGeometry(10, 32, 16);
      var mat = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) }, ground: { value: new THREE.Color(ground) } },
        vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform vec3 ground; varying vec3 vDir;' +
          'void main() { float h = vDir.y; vec3 c = h > 0.0 ? mix(bottom, top, pow(h, 0.6)) : mix(bottom, ground * 0.8, min(1.0, -h * 3.0)); gl_FragColor = vec4(c, 1.0); }'
      });
      scene.add(new THREE.Mesh(geo, mat));
      var pmrem = new THREE.PMREMGenerator(renderer);
      var target = pmrem.fromScene(scene, 0.02);
      pmrem.dispose(); geo.dispose(); mat.dispose();
      target.texture.userData.renderTarget = target;
      return target.texture;
    },
    free: function (tex) {
      if (!tex) return;
      if (tex.userData.renderTarget) tex.userData.renderTarget.dispose(); else tex.dispose();
    },

    // A sun whose shadows cover a square `span` metres wide around its target.
    sun: function (color, intensity, span) {
      var sun = new THREE.DirectionalLight(color, intensity);
      sun.castShadow = true;
      var cam = sun.shadow.camera;
      cam.left = cam.bottom = -span / 2; cam.right = cam.top = span / 2;
      cam.near = 1; cam.far = 260;
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.03;
      sun.shadow.radius = 3;
      K.look.applyToSun(sun, K.look.level);
      return sun;
    },

    applyToSun: function (sun, level) {
      var size = SHADOW_MAP[level] || 0;
      sun.castShadow = size > 0;
      if (size && sun.shadow.mapSize.x !== size) {
        sun.shadow.mapSize.set(size, size);
        if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      }
    },

    // Places the sun `dist` away from `target` along a fixed direction (shadows stay framed on the action).
    aim: function (sun, dir, target, dist) {
      sun.target.position.copy(target);
      sun.position.copy(target).addScaledVector(dir, dist);
      sun.target.updateMatrixWorld();
    }
  };
})(globalThis.QQ = globalThis.QQ || {});
