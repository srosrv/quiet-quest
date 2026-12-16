// Sculpted characters: lumps of clay in, one smooth jointed mesh out.
(function () {
  var K = QQ.knight;
  function ball(r) {
    return K.sculpt({ bones: [['root', null, [0, 0, 0]]], layers: [{ h: 0.08, lumps: [{ ball: [0, 0, 0], r: r, c: 'skin', b: 'root' }] }] });
  }
  function arm(extra) {
    return K.sculpt(Object.assign({
      bones: [['upper', null, [0, 0, 0]], ['lower', 'upper', [1, 0, 0]]],
      layers: [{ h: 0.07, k: 0.1, lumps: [
        { limb: [0, 0, 0], to: [1, 0, 0], r: 0.2, c: 'sleeve', b: 'upper' },
        { limb: [1, 0, 0], to: [2, 0, 0], r: 0.2, c: 'skin', b: 'lower' }].concat(extra || []) }]
    }));
  }
  function corner(sc, i) { return [sc.position[i * 3], sc.position[i * 3 + 1], sc.position[i * 3 + 2]]; }

  test('a_sculpted_ball_is_round', function () {
    var sc = ball(0.5), n = sc.position.length / 3;
    ok(n > 200, 'too few corners: ' + n);
    for (var i = 0; i < n; i++) {
      var p = corner(sc, i), r = Math.hypot(p[0], p[1], p[2]);
      ok(Math.abs(r - 0.5) < 0.004, 'a corner sits at ' + r);
      var out = (p[0] * sc.normal[i * 3] + p[1] * sc.normal[i * 3 + 1] + p[2] * sc.normal[i * 3 + 2]) / r;
      ok(out > 0.99, 'the surface faces the wrong way: ' + out);
    }
  });

  // Sculpting a character takes a while, so it can be done a little at a time between frames.
  test('a_sculpt_done_in_small_steps_is_the_same_sculpt', function () {
    var design = { bones: [['upper', null, [0, 0, 0]], ['lower', 'upper', [1, 0, 0]]],
      layers: [{ h: 0.07, k: 0.1, lumps: [{ limb: [0, 0, 0], to: [1, 0, 0], r: 0.2, c: 'sleeve', b: 'upper' }, { limb: [1, 0, 0], to: [2, 0, 0], r: 0.2, c: 'skin', b: 'lower' },
        { ball: [0.5, 0.2, 0], r: 0.08, c: 'skin', b: 'upper', cut: true }, { ball: [1.5, 0.2, 0], r: 0.1, c: 'spot', b: 'lower', paint: true }] },
        { h: 0.05, lumps: [{ ball: [2, 0, 0], r: 0.3, c: 'glove', b: 'lower' }] }] };
    var job = K.sculpting(design), steps = 0, r;
    do { r = job.next(); steps++; } while (!r.done);
    ok(steps > 40, 'only ' + steps + ' steps: each one is too long to hide');
    ok(JSON.stringify(r.value) === JSON.stringify(K.sculpt(design)), 'a different sculpt came out');
  });

  test('a_sculpt_has_no_holes_and_faces_outward', function () {
    var sc = arm(), seen = {}, volume = 0;
    for (var t = 0; t < sc.index.length; t += 3) {
      var a = sc.index[t], b = sc.index[t + 1], c = sc.index[t + 2], A = corner(sc, a), B = corner(sc, b), C = corner(sc, c);
      [[a, b], [b, c], [c, a]].forEach(function (e) { seen[e[0] + '>' + e[1]] = (seen[e[0] + '>' + e[1]] || 0) + 1; });
      volume += (A[0] * (B[1] * C[2] - B[2] * C[1]) + A[1] * (B[2] * C[0] - B[0] * C[2]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6;
    }
    Object.keys(seen).forEach(function (e) {
      var back = e.split('>').reverse().join('>');
      ok(seen[e] === seen[back], 'an open edge at ' + e);
    });
    var want = Math.PI * 0.04 * 2 + 4 / 3 * Math.PI * 0.008;
    ok(Math.abs(volume - want) < want * 0.04, 'volume ' + volume + ', expected about ' + want);
  });

  test('skin_follows_the_nearest_bones_and_bends_at_the_joint', function () {
    var sc = arm(), n = sc.position.length / 3, mixed = 0;
    for (var i = 0; i < n; i++) {
      var w = [0, 0], sum = 0;
      for (var k = 0; k < 4; k++) { w[sc.skinIndex[i * 4 + k]] += sc.skinWeight[i * 4 + k]; sum += sc.skinWeight[i * 4 + k]; }
      ok(Math.abs(sum - 1) < 1e-5, 'pulls add up to ' + sum);
      var x = sc.position[i * 3];
      if (x < 0.6) ok(w[0] > 0.97, 'the upper arm at ' + x + ' follows the wrong bone');
      if (x > 1.4) ok(w[1] > 0.97, 'the lower arm at ' + x + ' follows the wrong bone');
      if (Math.abs(x - 1) < 0.05 && w[0] > 0.3 && w[1] > 0.3) mixed++;
    }
    ok(mixed > 4, 'the elbow should be shared by both bones');
  });

  test('colours_come_from_the_lumps_and_paint_goes_on_top', function () {
    var sc = arm([{ ball: [0.2, 0.2, 0], r: 0.12, c: 'spot', paint: true }]);
    var col = K.paintSculpt(sc, { sleeve: '#ff0000', skin: '#00ff00', spot: '#0000ff' }), n = sc.position.length / 3;
    var red = 0, green = 0, blue = 0;
    for (var i = 0; i < n; i++) {
      var p = corner(sc, i), c = [col[i * 3], col[i * 3 + 1], col[i * 3 + 2]];
      if (p[0] > 1.3) { ok(c[1] > 0.5 && c[0] < 0.05, 'skin at ' + p); green++; }
      else if (Math.hypot(p[0] - 0.2, p[1] - 0.2, p[2]) < 0.08) { ok(c[2] > 0.5 && c[0] < 0.05, 'the spot is ' + c); blue++; }
      else if (p[0] > 0.4 && p[0] < 0.8) { ok(c[0] > 0.5 && c[1] < 0.05, 'sleeve at ' + p); red++; }
    }
    ok(red && green && blue, 'all three colours are used');
  });

  test('creases_are_shaded_and_open_skin_is_not', function () {
    var sc = K.sculpt({ bones: [['root', null, [0, 0, 0]]], layers: [{ h: 0.07, k: 0.02, lumps: [
      { ball: [-0.5, 0, 0], r: 0.5, c: 'a', b: 'root' }, { ball: [0.5, 0, 0], r: 0.5, c: 'a', b: 'root' }] }] });
    var crease = 1, open = 0;
    for (var i = 0; i < sc.shade.length; i++) {
      var x = Math.abs(sc.position[i * 3]);
      if (x < 0.08) crease = Math.min(crease, sc.shade[i]);
      if (x > 0.95) open = Math.max(open, sc.shade[i]);
    }
    ok(crease < 0.75, 'the crease is ' + crease);
    ok(open > 0.97, 'the open side is ' + open);
  });

  test('cutting_scoops_a_hollow', function () {
    var sc = K.sculpt({ bones: [['root', null, [0, 0, 0]]], layers: [{ h: 0.06, k: 0.02, lumps: [
      { ball: [0, 0, 0], r: 0.5, c: 'a', b: 'root' }, { ball: [0, 0.5, 0], r: 0.25, cut: true }] }] });
    var deep = 1;
    for (var i = 0; i < sc.shade.length; i++) {
      if (Math.hypot(sc.position[i * 3], sc.position[i * 3 + 2]) < 0.06 && sc.position[i * 3 + 1] > 0) deep = Math.min(deep, sc.position[i * 3 + 1]);
    }
    ok(Math.abs(deep - 0.25) < 0.02, 'the hollow reaches down to ' + deep);
  });

  test('the_front_of_a_face_can_be_found', function () {
    var front = K.frontOf([{ ball: [0, 1, 0], r: 0.5 }]);
    ok(Math.abs(front(0, 1) - 0.5) < 0.003, 'middle: ' + front(0, 1));
    ok(Math.abs(front(0.3, 1) - 0.4) < 0.003, 'side: ' + front(0.3, 1));
    ok(front(0.8, 1) === null, 'nothing there');
  });
})();
