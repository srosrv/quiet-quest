test('stops_eight_named', function () {
  eq(QQ.space.STOPS.map(function (s) { return s.name; }),
    ['Verdalia', 'Coralis', 'Bloomhaven', 'Glimmerdeep', 'Frostfern', 'Emberglow', 'Mistvale', 'Lumora']);
  QQ.space.STOPS.forEach(function (s) {
    ok(s.fact && s.fact.length > 20, s.name + ' has a fact');
    ok(s.theme.bodies.length && s.theme.moves.length && s.theme.palette.length >= 3, s.name + ' theme');
    ok(/^#[0-9a-f]{6}$/i.test(s.planet.base), s.name + ' planet colour');
  });
});
test('species_per_stop', function () {
  eq(QQ.space.speciesCount(0), 5);
  eq(QQ.space.speciesCount(7), 6);
});
test('genome_deterministic', function () {
  var th = QQ.space.STOPS[0].theme;
  eq(QQ.space.creatures.genome(12345, th), QQ.space.creatures.genome(12345, th));
  ok(JSON.stringify(QQ.space.creatures.genome(1, th)) !== JSON.stringify(QQ.space.creatures.genome(2, th)));
});
test('genome_respects_theme', function () {
  QQ.space.STOPS.forEach(function (stop) {
    for (var seed = 1; seed <= 50; seed++) {
      var g = QQ.space.creatures.genome(seed * 7919, stop.theme);
      ok(stop.theme.bodies.indexOf(g.body) >= 0, stop.name + ' body ' + g.body);
      ok(stop.theme.moves.indexOf(g.move) >= 0, stop.name + ' move ' + g.move);
      ok(stop.theme.palette.indexOf(g.colors[0]) >= 0, stop.name + ' main colour from palette');
    }
  });
});
test('genome_eyes_range', function () {
  var th = QQ.space.STOPS[3].theme;
  for (var seed = 1; seed <= 200; seed++) {
    var g = QQ.space.creatures.genome(seed, th);
    ok(g.eyes >= 1 && g.eyes <= 5, 'eyes ' + g.eyes);
    ok(g.size >= 0.6 && g.size <= 1.6, 'size ' + g.size);
    ok(['legs', 'tentacles', 'none'].indexOf(g.limbs) >= 0);
    if (g.move === 'walk') ok(g.limbs === 'legs', 'walkers have legs');
    if (g.move === 'fly') ok(g.wings, 'flyers have wings');
  }
});
test('name_deterministic_and_short', function () {
  var seen = {};
  for (var seed = 1; seed <= 300; seed++) {
    var n = QQ.space.creatures.name(seed);
    eq(n, QQ.space.creatures.name(seed));
    ok(n.length >= 4 && n.length <= 14, 'length ' + n);
    ok(/^[A-Z][a-z]+$/.test(n), 'capitalised word ' + n);
    seen[n] = true;
  }
  ok(Object.keys(seen).length > 250, 'names are varied');
});
