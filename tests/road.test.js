// The Knight's Quest, how the ride moves: the castle stands still on its ground, so it comes
// closer exactly as fast as the road goes by (it must never look as if it's running away).
var Kr = QQ.knight;

test('road_left_shrinks_at_gallop_speed', function () {
  [60, 300, 600, 900].forEach(function (secs) {
    var a = Kr.roadLeft(0.8, secs), b = Kr.roadLeft(0.8 + 1 / secs, secs);      // one quiet second later
    close(a - b, Kr.GALLOP, 1e-6, secs + ' s leg');
    close(Kr.roadLeft(1, secs), 0, 1e-9);
    close(Kr.roadLeft(Kr.ZONES[0].start, secs), Kr.roadLeft(Kr.ZONES[0].end, secs), 1e-6, 'no road goes by while facing an enemy');
  });
});

test('castle_is_fixed_to_the_ground_when_near', function () {
  for (var left = 0; left < Kr.NEAR_ROAD; left += 7) {
    close(Kr.castleAhead(left + 1) - Kr.castleAhead(left), 1, 1e-9, 'at ' + left + ' m a metre of road is a metre closer');
  }
  ok(Kr.NEAR_ROAD >= 200, 'that holds for at least the last 200 m');
});

test('castle_always_comes_closer_and_is_in_sight', function () {
  [300, 600, 900, 1800].forEach(function (secs) {
    var prev = Infinity;
    for (var p = 0; p <= 1.0001; p += 0.01) {
      var d = Kr.castleAhead(Kr.roadLeft(p, secs));
      ok(d <= prev + 1e-9, 'closer at ' + p.toFixed(2));
      prev = d;
    }
    var start = Kr.castleAhead(Kr.roadLeft(0, secs));
    ok(start > 400 && start < 1150, 'a ' + secs / 60 + ' minute ride starts ' + start.toFixed(0) + ' m away');
  });
});

// Rides a whole leg with the class's noise given by status(second); checks the ground and the
// castle agree all the way, and says where it ended.
function rideLeg(secs, status) {
  var p = 0, road = Kr.newRoad(Kr.roadLeft(0, secs)), dt = 1 / 30, t = 0, fastest = 0, slowestBack = 0;
  while (p < 1 && t < secs * 6) {
    var s = status(t), enc = Kr.encounterAt(p);
    if (s === 'quiet') p = Math.min(1, p + dt / secs);
    else if (s === 'drifting') p = Math.max(Math.min(Kr.floorFor(p), p), p - dt / secs);
    var before = road.left;
    var moved = Kr.stepRoad(road, Kr.roadLeft(p, secs), enc ? 'hold' : s === 'quiet' ? 'ride' : s === 'drifting' ? 'back' : 'hold', dt);
    close(before - road.left, moved, 1e-9, 'the ground moves exactly as far as the knight does');
    ok(road.left >= 0, 'never past the castle');
    fastest = Math.max(fastest, moved / dt); slowestBack = Math.min(slowestBack, moved / dt);
    t += dt;
  }
  return { left: road.left, t: t, fastest: fastest, back: slowestBack };
}

test('a_quiet_ride_ends_at_the_castle', function () {
  [15, 60, 300, 900].forEach(function (secs) {
    var r = rideLeg(secs, function () { return 'quiet'; });
    ok(r.left < 12, secs + ' s leg: ' + r.left.toFixed(1) + ' m short');
    ok(r.fastest < Kr.GALLOP * 1.5, 'never rushes: ' + r.fastest.toFixed(1));
  });
});

test('a_noisy_ride_still_ends_at_the_castle', function () {
  // Loud for 12 seconds in every 40, and a shaky bit before each.
  var r = rideLeg(300, function (t) { var k = t % 40; return k < 26 ? 'quiet' : k < 28 ? 'turbulence' : 'drifting'; });
  ok(r.left < 12, r.left.toFixed(1) + ' m short');
  ok(r.back < -1 && r.back >= -3, 'backs away at a walk: ' + r.back.toFixed(1));
});

test('changing_the_minutes_moves_the_knight_straight_there', function () {
  var road = Kr.newRoad(Kr.roadLeft(0.5, 900));
  Kr.stepRoad(road, Kr.roadLeft(0.5, 300), 'ride', 1 / 30, true);
  close(road.left, Kr.roadLeft(0.5, 300), 1);
});

test('riding_up_to_the_gate_carries_on_at_the_same_speed', function () {
  // The last stretch slows down smoothly from the gallop: no sudden rush at the castle.
  var T = Kr.timeline('entry', false).phases[0].end;
  var first = (Kr.approachLeft(0) - Kr.approachLeft(0.01)) / (0.01 * T);
  ok(first > Kr.GALLOP * 0.75 && first < Kr.GALLOP * 1.3, 'starts at ' + first.toFixed(1) + ' m/s');
  close(Kr.approachLeft(1), 0, 1e-9, 'stops at the gate');
});

// Every castle has a second gate at the back, and the knight leaves by that one.
test('knight_rides_out_of_the_other_gate', function () {
  var path = Kr.exitPath(), a = path(0), b = path(1);
  ok(a.z > 5 && b.z < -18, 'from where the knight parks, on past the keep, not back to the front gate');
  var prev = a, turned = 0;
  for (var k = 0.02; k <= 1.0001; k += 0.02) {
    var p = path(Math.min(1, k)), step = Math.hypot(p.x - prev.x, p.z - prev.z);
    ok(step < 2.2, 'moves smoothly at ' + k.toFixed(2));
    ok(p.z <= prev.z + 1e-9, 'never turns back toward the front gate at ' + k.toFixed(2));
    ok(Math.hypot(p.x, p.z + 3) > 3.1, 'keeps clear of the fountain at ' + k.toFixed(2) + ': ' + Math.hypot(p.x, p.z + 3).toFixed(2));
    ok(!(Math.abs(p.x) < 7.8 && p.z < -11.2), 'keeps clear of the keep at ' + k.toFixed(2));
    turned = Math.max(turned, Math.abs(p.heading));
    prev = p;
  }
  close(b.x, Kr.BACK_GATE_X, 0.01, 'out through the middle of the back gate');
  close(b.heading, 0, 0.08, 'straight through it');
  ok(turned < Math.PI / 2, 'the horse never turns round');
});
