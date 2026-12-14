test('discover_idempotent_and_deterministic', function () {
  var d = QQ.store.defaults();
  var first = QQ.guide.discover(d, 1, 1234, 2, 5);
  eq(first.length, 5);
  eq(d.species.length, 5);
  var again = QQ.guide.discover(d, 1, 1234, 2, 5);
  eq(again.map(function (s) { return s.id; }), first.map(function (s) { return s.id; }));
  eq(d.species.length, 5, 'no duplicates');
  var other = QQ.store.defaults();
  eq(QQ.guide.discover(other, 1, 1234, 2, 5).map(function (s) { return s.seed; }), first.map(function (s) { return s.seed; }));
  eq(first[0].seed, QQ.rng.hash('1234:2:0'));
  eq(first[0].stop, 2); eq(first[0].voyage, 1); eq(first[0].name, null); eq(first[0].namedBy, null);
  ok(first[0].seed !== first[1].seed);
});
test('speciesFor_filters', function () {
  var d = QQ.store.defaults();
  QQ.guide.discover(d, 1, 1, 0, 5);
  QQ.guide.discover(d, 1, 1, 1, 5);
  QQ.guide.discover(d, 2, 9, 0, 6);
  eq(QQ.guide.speciesFor(d, 1, 1).length, 5);
  eq(QQ.guide.speciesFor(d, 2, 0).length, 6);
});
test('rename_species_sets_credit', function () {
  var d = QQ.store.defaults();
  var sp = QQ.guide.discover(d, 1, 1, 0, 5);
  eq(QQ.guide.rename(d, sp[0].id, '  Fluffy   McFluff ', 'stu1'), true);
  eq(sp[0].name, 'Fluffy McFluff'); eq(sp[0].namedBy, 'stu1');
  eq(QQ.guide.rename(d, sp[0].id, '   ', 'stu1'), false);
  eq(QQ.guide.rename(d, 'nope', 'X', null), false);
  QQ.guide.rename(d, sp[1].id, 'B'.repeat(50), null);
  eq(sp[1].name.length, 24);
});
test('speciesFor_sorted_by_discovery_index', function () {
  var d = QQ.store.defaults();
  var found = QQ.guide.discover(d, 1, 77, 3, 5);
  d.species.reverse();                       // e.g. a backup written in another order
  eq(QQ.guide.speciesFor(d, 1, 3).map(function (s) { return s.id; }), found.map(function (s) { return s.id; }));
  eq(QQ.guide.discover(d, 1, 77, 3, 5).map(function (s) { return s.id; }), found.map(function (s) { return s.id; }));
});
