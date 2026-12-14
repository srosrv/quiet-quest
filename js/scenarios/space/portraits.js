// Small pictures of creatures for the Field Guide, rendered once and cached.
(function (QQ) {
  var S = QQ.space = QQ.space || {};
  var SIZE = 256;
  var cache = {}, kit = null;

  function setup() {
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(SIZE, SIZE, false);
    renderer.setClearColor(0x000000, 0);
    var scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8888aa, 1.7));
    var sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(2, 4, 5);
    scene.add(sun);
    var camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
    return { renderer: renderer, scene: scene, camera: camera };
  }

  // Returns a PNG data URL for the creature, or null if WebGL isn't available.
  S.portrait = function (genome, opts) {
    var glow = !!(opts && opts.glow);
    var key = JSON.stringify(genome) + glow;
    if (cache[key]) return cache[key];
    try {
      if (!kit) kit = setup();
    } catch (e) {
      return null;
    }
    var model = S.creatures.build(genome, { glow: glow });
    model.rotation.y = -0.5;
    model.userData.animate(0.5, { speed: 0, airborne: false });
    kit.scene.add(model);
    var box = new THREE.Box3().setFromObject(model);
    var size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    var span = Math.max(size.x, size.y, size.z * 0.8);
    var dist = span * 0.62 / Math.tan(kit.camera.fov * Math.PI / 360);
    kit.camera.position.set(center.x + dist * 0.25, center.y + span * 0.15, center.z + dist);
    kit.camera.lookAt(center);
    kit.renderer.render(kit.scene, kit.camera);
    var url = kit.renderer.domElement.toDataURL('image/png');
    kit.scene.remove(model);
    model.traverse(function (o) {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
      if (o.material && !o.material.userData.shared) o.material.dispose();
    });
    cache[key] = url;
    return url;
  };
})(globalThis.QQ = globalThis.QQ || {});
