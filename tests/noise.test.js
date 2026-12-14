test('rmsToDb_values', function () {
  close(QQ.noise.rmsToDb(1), 0, 1e-9);
  close(QQ.noise.rmsToDb(0.1), -20, 1e-9);
  eq(QQ.noise.rmsToDb(0), -100);
  eq(QQ.noise.rmsToDb(1e-9), -100);
});
test('median_odd_even_empty', function () {
  eq(QQ.noise.median([3, 1, 2]), 2);
  eq(QQ.noise.median([4, 1, 3, 2]), 2.5);
  eq(QQ.noise.median([]), null);
});
test('meter_median_ignores_spike', function () {
  var m = QQ.noise.createMeter(2);
  for (var i = 0; i < 20; i++) m.push(-60, i * 0.05);
  m.push(-10, 1.0);
  eq(m.level(), -60);
});
test('meter_window_drops_old', function () {
  var m = QQ.noise.createMeter(2);
  for (var i = 0; i < 10; i++) m.push(-20, i * 0.1);      // t 0.0 .. 0.9
  for (var j = 0; j < 5; j++) m.push(-60, 3 + j * 0.1);   // t 3.0 .. 3.4
  eq(m.level(), -60);
  m.reset();
  eq(m.level(), null);
});
test('threshold_sum', function () {
  eq(QQ.noise.thresholdDb({ baselineDb: -60, level: 'whisper', fineTune: 2 }), -46);
  eq(QQ.noise.thresholdDb({ baselineDb: -60, level: 'silent', fineTune: 0 }), -54);
  eq(QQ.noise.thresholdDb({ baselineDb: -60, level: 'quiet', fineTune: -3 }), -45);
});
test('threshold_null_without_baseline', function () {
  eq(QQ.noise.thresholdDb({ baselineDb: null, level: 'whisper', fineTune: 0 }), null);
});
function run(judge, seconds, loud, paused) {
  var s; for (var t = 0; t < seconds - 1e-9; t += 0.1) s = judge.update(0.1, loud, !!paused); return s;
}
test('judge_grace', function () {
  var j = QQ.noise.createJudge(4);
  eq(run(j, 3.9, true), 'turbulence');
  eq(run(j, 0.3, true), 'drifting');
  eq(j.update(0.1, false, false), 'quiet');
  eq(j.update(0.1, true, false), 'turbulence', 'grace restarts after quiet');
});
test('judge_pause_is_orbit_and_resets', function () {
  var j = QQ.noise.createJudge(4);
  run(j, 5, true);
  eq(j.update(0.1, true, true), 'orbit');
  eq(run(j, 1, true), 'turbulence');
});

// --- a mic that delivers nothing, or the same reading over and over, is not "quiet" ---
test('dead_detector_flags_digital_silence', function () {
  var d = QQ.noise.createDeadDetector(3);
  var dead = false;
  for (var t = 0; t <= 3.2; t += 0.1) dead = d.push(-100, t);
  ok(dead, 'three seconds of floor readings');
});
test('dead_detector_flags_frozen_readings', function () {
  var d = QQ.noise.createDeadDetector(3);
  var dead = false;
  for (var t = 0; t <= 3.2; t += 0.1) dead = d.push(-37.25, t);
  ok(dead, 'identical readings for three seconds');
});
test('dead_detector_passes_real_room', function () {
  var d = QQ.noise.createDeadDetector(3), r = QQ.rng.create(7), dead = false;
  for (var t = 0; t <= 10; t += 0.016) dead = dead || d.push(-55 + r.range(-2, 2), t);
  ok(!dead, 'a normal, slightly noisy room');
  d.reset();
  for (var t2 = 0; t2 < 2.5; t2 += 0.1) dead = d.push(-100, t2);
  ok(!dead, 'under three seconds is not yet dead');
  ok(!d.push(-60, 2.6), 'any real reading clears it');
});
