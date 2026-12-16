// The horse's hooves: planted while they're down, lifted while they swing.
(function () {
  var K = QQ.knight;
  [1.2, 3, 9, 12].forEach(function (speed) {
    test('gait: at ' + speed + ' m/s a hoof on the ground moves back exactly as fast as the ground does', function () {
      var g = K.gaitAt(speed), dt = 0.01, p0 = g.duty * 0.3, p1 = p0 + g.turns * dt;
      var back = (K.hoofAt(p0, g.duty)[0] - K.hoofAt(p1, g.duty)[0]) * g.stride;
      close(back / dt, speed, 0.01, 'hoof speed');
      close(K.hoofAt(p0, g.duty)[1], 0, 1e-9, 'on the ground');
    });
  });
  test('gait: a hoof never jumps from one moment to the next', function () {
    [0.32, 0.45, 0.62].forEach(function (duty) {
      for (var i = 0; i < 400; i++) {
        var a = K.hoofAt(i / 400, duty), b = K.hoofAt((i + 1) / 400, duty);
        ok(Math.abs(a[0] - b[0]) < 0.02 && Math.abs(a[1] - b[1]) < 0.03 && Math.abs(a[2] - b[2]) < 0.04, 'duty ' + duty + ' at ' + i / 400);
      }
    });
  });
  test('gait: standing still, nothing moves; backing up takes the same strides', function () {
    var s = K.gaitAt(0);
    close(s.turns, 0, 1e-9); close(s.stride, 0, 1e-9); close(s.lift, 0, 1e-9);
    close(K.gaitAt(-2).turns, K.gaitAt(2).turns, 1e-9);
  });
  test('gait: never faster than a real horse can manage its legs', function () {
    for (var v = 0; v <= 12.2; v += 0.2) ok(K.gaitAt(v).turns < 3.5, v + ' m/s: ' + K.gaitAt(v).turns);
  });
})();
