test('rng_deterministic', function () {
  var a = QQ.rng.create(42), b = QQ.rng.create(42), c = QQ.rng.create(43);
  var sa = [], sb = [], sc = [];
  for (var i = 0; i < 5; i++) { sa.push(a.next()); sb.push(b.next()); sc.push(c.next()); }
  eq(sa, sb, 'same seed same numbers');
  ok(JSON.stringify(sa) !== JSON.stringify(sc), 'different seeds differ');
  sa.forEach(function (x) { ok(x >= 0 && x < 1, 'in [0,1): ' + x); });
});
test('rng_int_inclusive', function () {
  var r = QQ.rng.create(7), seen = {};
  for (var i = 0; i < 500; i++) { var n = r.int(1, 3); ok(n === 1 || n === 2 || n === 3, 'got ' + n); seen[n] = true; }
  eq(Object.keys(seen).sort(), ['1', '2', '3']);
});
test('rng_hash_stable', function () {
  eq(QQ.rng.hash('abc'), QQ.rng.hash('abc'));
  ok(QQ.rng.hash('abc') !== QQ.rng.hash('abd'));
  ok(QQ.rng.hash('x') >= 0 && QQ.rng.hash('x') <= 4294967295, 'uint32');
});
test('rng_pick_range_chance', function () {
  var r = QQ.rng.create(1);
  for (var i = 0; i < 50; i++) {
    ok(['a', 'b'].indexOf(r.pick(['a', 'b'])) >= 0);
    var x = r.range(2, 4); ok(x >= 2 && x < 4);
  }
  eq(r.chance(0), false); eq(r.chance(1), true);
});
test('rng_structured_seeds_vary', function () {
  // Real species seeds from one voyage (they differ by multiples of the FNV prime);
  // all six once produced the same body type.
  var seeds = [2141856742, 2158634361, 2108301504, 2125079123, 2208967218, 2225744837];
  var picks = {};
  seeds.forEach(function (s) { picks[Math.floor(QQ.rng.create(s).next() * 4)] = true; });
  ok(Object.keys(picks).length > 1, 'first picks should differ: ' + JSON.stringify(picks));
});
test('rng_species_seeds_well_mixed', function () {
  var allSame = 0;
  for (var v = 0; v < 500; v++) {
    var voyageSeed = QQ.rng.hash('voyage' + v);
    var b = {};
    for (var i = 0; i < 6; i++) b[Math.floor(QQ.rng.create(QQ.rng.hash(voyageSeed + ':7:' + i)).next() * 4)] = true;
    if (Object.keys(b).length === 1) allSame++;
  }
  ok(allSame <= 3, 'voyages with six identical first picks: ' + allSame);
});
