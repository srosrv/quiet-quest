// Each species gets one signature behavior.
var B = QQ.space;
function seedsFor(v, stop) { var out = []; for (var i = 0; i < B.speciesCount(stop); i++) out.push(QQ.rng.hash(v + ':' + stop + ':' + i)); return out; }
function isAir(seed, stop) { var m = B.creatures.genome(seed, B.STOPS[stop].theme).move; return m === 'fly' || m === 'float'; }

test('behaviors_deterministic', function () {
  var s = seedsFor(1, 2);
  eq(B.behaviorsFor(s, 2), B.behaviorsFor(s, 2));
});
test('behaviors_compatible_with_movement', function () {
  for (var v = 0; v < 60; v++) for (var stop = 0; stop < 8; stop++) {
    var seeds = seedsFor(v, stop), bs = B.behaviorsFor(seeds, stop);
    seeds.forEach(function (sd, i) {
      ok(B.BEHAVIORS[bs[i]], 'known behavior ' + bs[i]);
      if (isAir(sd, stop)) ok(B.BEHAVIORS[bs[i]].air, bs[i] + ' given to a flier on stop ' + stop);
      else ok(B.BEHAVIORS[bs[i]].ground, bs[i] + ' given to a walker on stop ' + stop);
    });
  }
});
test('behaviors_distinct_on_a_planet', function () {
  var dupes = 0, total = 0;
  for (var v = 0; v < 60; v++) for (var stop = 0; stop < 8; stop++) {
    var bs = B.behaviorsFor(seedsFor(v, stop), stop);
    total++;
    if (bs.filter(function (b, i) { return bs.indexOf(b) === i; }).length < bs.length) dupes++;
  }
  ok(dupes / total < 0.1, 'planets with a repeated behavior: ' + dupes + ' of ' + total);
});
test('behaviors_extras_only_on_their_planet', function () {
  var seen = {};
  for (var v = 0; v < 60; v++) for (var stop = 0; stop < 8; stop++) {
    B.behaviorsFor(seedsFor(v, stop), stop).forEach(function (b) {
      var only = B.BEHAVIORS[b].planet;
      if (only) { eq(B.STOPS[stop].id, only, b + ' outside its planet'); seen[b] = true; }
    });
  }
  eq(Object.keys(seen).sort(), ['bubbles', 'fireflies', 'sparks']);
});
test('behaviors_keep_creature_count_small', function () {
  for (var v = 0; v < 60; v++) for (var stop = 0; stop < 8; stop++) {
    var seeds = seedsFor(v, stop), bs = B.behaviorsFor(seeds, stop);
    var n = bs.reduce(function (sum, b) { return sum + B.groupSize(b, seeds.length); }, 0);
    ok(n <= (seeds.length > 5 ? 16 : 18), n + ' creatures on stop ' + stop);   // school laptops: keep draw calls down
  }
});
test('behavior_facts_exist', function () {
  Object.keys(B.BEHAVIORS).forEach(function (b) {
    ok(/^Known for: /.test(B.behaviorFact(b, 'walk')), b);
    ok(/^Known for: /.test(B.behaviorFact(b, 'fly')), b);
  });
  ok(B.behaviorFact('herd', 'fly') !== B.behaviorFact('herd', 'walk'), 'fliers flock, walkers herd');
});
test('species_behavior_matches_its_planet', function () {
  var d = QQ.store.defaults();
  var sp = QQ.guide.discover(d, 1, 4242, 1, QQ.space.speciesCount(1));
  var list = QQ.space.behaviorsFor(sp.map(function (s) { return s.seed; }), 1);
  sp.forEach(function (s, i) { eq(QQ.space.speciesBehavior(d, s), list[i]); });
  d.species.reverse();
  sp.forEach(function (s, i) { eq(QQ.space.speciesBehavior(d, s), list[i], 'order in saved data must not matter'); });
});
test('groups_are_smaller_on_crowded_planets', function () {
  eq(B.groupSize('dance', 5), 4); eq(B.groupSize('dance', 6), 3);
  eq(B.groupSize('herd', 6), 3); eq(B.groupSize('babies', 6), 3);
  eq(B.groupSize('tag', 6), 3); eq(B.groupSize('greeter', 6), 2); eq(B.groupSize('greeter', 5), 3);
});
