// The trip between planets: planet growth, sights on the way, landing timelines.
var J = QQ.space;

test('planet_distance_endpoints_and_even_growth', function () {
  close(J.planetDistance(0), 900, 1e-9);
  close(J.planetDistance(1), 140, 1e-9);
  // on-screen size is 1/distance: it should grow evenly with progress
  close(1 / J.planetDistance(0.5), (1 / 900 + 1 / 140) / 2, 1e-12);
  close(J.planetDistance(-1), 900, 1e-9, 'clamped below');
  close(J.planetDistance(2), 140, 1e-9, 'clamped above');
});

test('sights_three_distinct_per_leg', function () {
  for (var leg = 0; leg < 8; leg++) {
    var s = J.sightsForLeg(12345, leg);
    eq(s.length, 3);
    var ids = s.map(function (x) { return x.id; });
    eq(ids.filter(function (id, i) { return ids.indexOf(id) === i; }).length, 3, 'distinct on leg ' + leg);
    ids.forEach(function (id) { ok(J.SIGHTS[id], 'known sight ' + id); });
    ok(s[0].at > 0.2 && s[0].at < 0.3 && s[1].at > 0.45 && s[1].at < 0.55 && s[2].at > 0.7 && s[2].at < 0.8, 'marks near quarters: ' + JSON.stringify(s));
  }
});

test('sights_deterministic', function () {
  eq(J.sightsForLeg(777, 3), J.sightsForLeg(777, 3));
});

test('sights_vary_between_legs', function () {
  for (var v = 0; v < 50; v++) {
    for (var leg = 1; leg < 8; leg++) {
      var a = J.sightsForLeg(v * 31 + 7, leg - 1).map(function (x) { return x.id; });
      var b = J.sightsForLeg(v * 31 + 7, leg).map(function (x) { return x.id; });
      ok(b.every(function (id) { return a.indexOf(id) < 0; }), 'leg ' + leg + ' repeats a sight from the leg before');
    }
  }
});

function tracker() {
  var tr = J.createSightTracker();
  tr.setLeg([{ id: 'comet', at: 0.25 }, { id: 'whales', at: 0.5 }, { id: 'robot', at: 0.75 }]);
  return tr;
}
test('sight_tracker_forward_crossing_once', function () {
  var tr = tracker(), got = [];
  for (var f = 0; f <= 1.0001; f += 0.002) { var id = tr.update(f); if (id) got.push(id); }
  eq(got, ['comet', 'whales', 'robot']);
});
test('sight_tracker_no_replay_after_drift', function () {
  var tr = tracker(), got = [];
  var path = [];
  for (var f = 0.2; f <= 0.3; f += 0.002) path.push(f);
  for (var b = 0.3; b >= 0.2; b -= 0.002) path.push(b);
  for (var c = 0.2; c <= 0.3; c += 0.002) path.push(c);
  path.forEach(function (x) { var id = tr.update(x); if (id) got.push(id); });
  eq(got, ['comet']);
});
test('sight_tracker_ignores_load_and_jumps', function () {
  var tr = tracker();
  eq(tr.update(0.6), null, 'first reading (page load) never triggers');
  eq(tr.update(0.9), null, 'a big jump does not trigger the 75% sight');
  var tr2 = tracker();
  tr2.update(0.1);
  eq(tr2.update(0.52), null, 'a jump of more than 10% of a leg is ignored');
  tr2.setLeg([{ id: 'comet', at: 0.25 }]);
  tr2.update(0.2);
  eq(tr2.update(0.26), 'comet', 'a new leg starts fresh');
});

test('timeline_phases_contiguous', function () {
  ['entry', 'landing', 'takeoff', 'departure'].forEach(function (name) {
    var tl = J.timeline(name, false);
    eq(tl.phases[0].start, 0, name + ' starts at 0');
    for (var i = 1; i < tl.phases.length; i++) eq(tl.phases[i].start, tl.phases[i - 1].end, name + ' phase ' + i);
    eq(tl.total, tl.phases[tl.phases.length - 1].end);
  });
  var whole = J.timeline('entry', false).total + J.timeline('landing', false).total;
  ok(whole >= 10 && whole <= 14, 'space-to-card takes about 12 s, got ' + whole);
});
test('timeline_phase_lookup', function () {
  var tl = J.timeline('landing', false);
  var first = J.phaseAt(tl, 0);
  eq([first.name, first.p, first.done], [tl.phases[0].name, 0, false]);
  var mid = tl.phases[1];
  var at = J.phaseAt(tl, (mid.start + mid.end) / 2);
  eq(at.name, mid.name); close(at.p, 0.5, 1e-9);
  var end = J.phaseAt(tl, tl.total + 5);
  eq([end.name, end.p, end.done], [tl.phases[tl.phases.length - 1].name, 1, true]);
});
test('timeline_reduced_is_shorter', function () {
  ['entry', 'landing', 'takeoff', 'departure'].forEach(function (name) {
    ok(J.timeline(name, true).total < J.timeline(name, false).total * 0.75, name);
  });
});

// Crystal rocks must never fly through the camera or the ship, or fill the screen.
test('crystal_layout_clears_camera_and_ship', function () {
  var avoid = [{ x: 5.2, y: 2.5, clear: 6 }, { x: 0, y: 0, clear: 3 }];
  for (var seed = 1; seed <= 300; seed++) {
    var rocks = J.crystalLayout(QQ.rng.create(seed), 16, avoid);
    eq(rocks.length, 16);
    rocks.forEach(function (k) {
      var reach = k.s * 2.6;                     // a rock's longest half-extent
      avoid.forEach(function (a) {
        var d = Math.sqrt((k.x - a.x) * (k.x - a.x) + (k.y - a.y) * (k.y - a.y));
        ok(d >= reach + a.clear - 1e-9, 'rock at ' + k.x.toFixed(1) + ',' + k.y.toFixed(1) + ' size ' + k.s.toFixed(2) + ' too close (' + d.toFixed(2) + ')');
      });
    });
  }
});

// Lifting off, the camera swings round to beside the pad; it must never pass through the parked ship.
test('takeoff_camera_keeps_clear_of_ship', function () {
  var shipAngle = 0.7, target = shipAngle + Math.atan2(12, 9);
  var px = Math.sin(shipAngle) * J.PAD, pz = Math.cos(shipAngle) * J.PAD;
  for (var a = 0; a < 360; a += 2) for (var r0 = 8; r0 <= 15; r0 += 3.5) {
    var from = { ang: a * Math.PI / 180, r: r0 };
    for (var k = 0; k <= 1.0001; k += 0.02) {
      var c = J.takeoffCam(from, target, k, shipAngle);
      var cx = Math.sin(c.ang) * c.r, cz = Math.cos(c.ang) * c.r;
      var d = Math.sqrt((cx - px) * (cx - px) + (cz - pz) * (cz - pz));
      ok(d >= 3.5, 'from ' + a + '° r' + r0 + ' at k=' + k.toFixed(2) + ' the camera is ' + d.toFixed(2) + ' from the ship');
    }
    var end = J.takeoffCam(from, target, 1, shipAngle);
    close(Math.atan2(Math.sin(end.ang - target), Math.cos(end.ang - target)), 0, 1e-9, 'ends beside the pad');
  }
});

// Reduced motion must be gentler in space too, never a faster zoom than normal.
test('reduced_motion_never_faster_in_space', function () {
  [['entry', 'dive'], ['departure', 'away']].forEach(function (pair) {
    function speed(reduced) {
      var ph = J.timeline(pair[0], reduced).phases.filter(function (p) { return p.name === pair[1]; })[0];
      return J.spaceReach(reduced) / (ph.end - ph.start);
    }
    ok(speed(true) <= speed(false) * 0.8, pair[0] + ': reduced ' + speed(true).toFixed(3) + ' vs normal ' + speed(false).toFixed(3));
  });
});
