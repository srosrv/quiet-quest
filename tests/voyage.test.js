function steps(v, status, n, dt, leg) { var r, arrivals = []; for (var i = 0; i < n; i++) { r = QQ.voyage.step(v, status, dt, leg); if (r.arrivedAt !== null) arrivals.push(r.arrivedAt); } return arrivals; }
test('newVoyage_shape', function () {
  eq(QQ.voyage.newVoyage(2, 99), { number: 2, seed: 99, leg: 0, progress: 0, arrived: false, complete: false });
});
test('step_quiet_moves_forward', function () {
  var v = QQ.voyage.newVoyage(1, 1);
  steps(v, 'quiet', 240, 0.25, 600);
  close(v.progress, 0.1, 1e-9);
});
test('step_turbulence_and_orbit_hold', function () {
  var v = QQ.voyage.newVoyage(1, 1); v.progress = 0.5;
  steps(v, 'turbulence', 10, 1, 600); steps(v, 'orbit', 10, 1, 600);
  eq(v.progress, 0.5);
});
test('step_drifting_floors_at_zero', function () {
  var v = QQ.voyage.newVoyage(1, 1); v.progress = 0.01;
  steps(v, 'drifting', 30, 1, 600);
  eq(v.progress, 0);
});
test('step_clamps_dt', function () {
  var v = QQ.voyage.newVoyage(1, 1);
  QQ.voyage.step(v, 'quiet', 3600, 600);
  close(v.progress, 0.25 / 600, 1e-12);
});
test('step_arrival_once', function () {
  var v = QQ.voyage.newVoyage(1, 1); v.progress = 0.999;
  var arrivals = steps(v, 'quiet', 20, 0.25, 60);
  eq(arrivals, [0]);
  eq(v.arrived, true);
  eq(v.progress, 1);
  steps(v, 'drifting', 20, 0.25, 60);
  eq(v.progress, 1, 'no change while on the surface');
});
test('progress_is_fraction', function () {
  var v = QQ.voyage.newVoyage(1, 1); v.progress = 0.5;
  QQ.voyage.step(v, 'orbit', 1, 300);
  eq(v.progress, 0.5);
  QQ.voyage.step(v, 'quiet', 0.25, 1200);
  close(v.progress, 0.5 + 0.25 / 1200, 1e-12);
});
test('continue_and_complete', function () {
  var v = QQ.voyage.newVoyage(1, 1); v.progress = 1; v.arrived = true;
  QQ.voyage.continueVoyage(v, 8);
  eq([v.leg, v.progress, v.arrived, v.complete], [1, 0, false, false]);
  v.leg = 7; v.progress = 1; v.arrived = true;
  QQ.voyage.continueVoyage(v, 8);
  eq(v.complete, true);
  eq(v.leg, 7);
  eq(QQ.voyage.step(v, 'quiet', 1, 60).arrivedAt, null);
});
