// Small pictures of the enemies won over, for the castle card and the Rogues' Gallery.
// Rendered once each and cached.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var SIZE = 256;
  var cache = {}, stage = null;

  function setup() {
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(SIZE, SIZE, false);
    renderer.setClearColor(0x000000, 0);
    var scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 1.6));
    var sun = new THREE.DirectionalLight(0xfff2dd, 1.8);
    sun.position.set(2, 4, 5);
    scene.add(sun);
    var camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
    // The same soft sky light the game has (the characters' materials expect it).
    if (K.look) { scene.environment = K.look.environment(renderer, '#bfe3ff', '#fff6e6', '#c9bda6'); scene.environmentIntensity = 0.8; }
    return { renderer: renderer, scene: scene, camera: camera };
  }

  // What to frame: the characters and their props, not the rain or puddles around them.
  function frameOf(root) {
    var box = new THREE.Box3(), part = new THREE.Box3();
    root.updateWorldMatrix(true, true);
    root.traverseVisible(function (o) {
      if (!o.isMesh || o.isInstancedMesh) return;
      var from = o.isSkinnedMesh ? o : o.geometry;
      if (o.isSkinnedMesh || !from.boundingBox) from.computeBoundingBox();
      box.union(part.copy(from.boundingBox).applyMatrix4(o.matrixWorld));
    });
    return box;
  }

  // f: a saved or road enemy ({ seed, name? }). Returns a PNG data URL, or null without WebGL.
  K.portrait = function (f) {
    var key = String(f.seed >>> 0);
    if (cache[key]) return cache[key];
    try {
      if (!stage) stage = setup();
    } catch (e) {
      return null;
    }
    var foe = K.buildFoe({ seed: f.seed, name: f.name });
    foe.update(0.5, 0.5, { mode: 'still', meter: 1 });
    foe.group.rotation.y = -0.45;
    stage.scene.add(foe.group);
    var box = frameOf(foe.group);
    var size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    var span = Math.max(size.x, size.y, size.z * 0.8);
    var dist = span * 0.57 / Math.tan(stage.camera.fov * Math.PI / 360);
    stage.camera.position.set(center.x + dist * 0.18, center.y + span * 0.12, center.z + dist);
    stage.camera.lookAt(center);
    stage.renderer.render(stage.scene, stage.camera);
    var url = stage.renderer.domElement.toDataURL('image/png');
    stage.scene.remove(foe.group);
    foe.dispose();
    return (cache[key] = url);
  };
})(globalThis.QQ = globalThis.QQ || {});
