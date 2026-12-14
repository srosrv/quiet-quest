function crewData() { return QQ.store.defaults(); }
test('add_rejects_blank_and_duplicate', function () {
  var d = crewData();
  ok(QQ.crew.add(d, 'Maya'), 'adds Maya');
  eq(QQ.crew.add(d, '   '), null);
  eq(QQ.crew.add(d, ''), null);
  eq(QQ.crew.add(d, ' maya '), null, 'case-insensitive duplicate');
  eq(d.crew.length, 1);
  eq(d.crew[0].name, 'Maya');
  eq(d.crew[0].stars, []);
  ok(typeof d.crew[0].id === 'string' && d.crew[0].id.length > 0);
});
test('add_caps_length', function () {
  var d = crewData();
  var s = QQ.crew.add(d, 'A'.repeat(40));
  eq(s.name.length, 24);
  eq(QQ.crew.add(d, '<b>Sam</b>').name, '<b>Sam</b>');
  eq(QQ.crew.add(d, '  Jo    Ann  ').name, 'Jo Ann');
});
test('rename_and_remove', function () {
  var d = crewData();
  var a = QQ.crew.add(d, 'Ana'), b = QQ.crew.add(d, 'Ben');
  eq(QQ.crew.rename(d, a.id, 'Anya'), true);
  eq(d.crew[0].name, 'Anya');
  eq(QQ.crew.rename(d, a.id, 'ben'), false, 'duplicate of another');
  eq(QQ.crew.rename(d, a.id, ' '), false);
  QQ.crew.remove(d, b.id);
  eq(d.crew.length, 1);
});
test('award_counts_and_ranks', function () {
  var d = crewData();
  var s = QQ.crew.add(d, 'Maya');
  var r;
  for (var i = 1; i <= 4; i++) { r = QQ.crew.award(d, s.id, null, i); eq(r.rankedUp, false); }
  r = QQ.crew.award(d, s.id, 'Kindness', 5);
  eq(r.stars, 5); eq(r.rank.name, 'Navigator'); eq(r.rankedUp, true);
  eq(s.stars[4], { t: 5, reason: 'Kindness' });
  r = QQ.crew.award(d, s.id, null, 6);
  eq(r.rankedUp, false);
});
test('rankFor_boundaries', function () {
  eq(QQ.crew.rankFor(0).name, 'Cadet');
  eq(QQ.crew.rankFor(0).next, { name: 'Navigator', min: 5 });
  eq(QQ.crew.rankFor(11).name, 'Navigator');
  eq(QQ.crew.rankFor(12).name, 'Pilot');
  eq(QQ.crew.rankFor(20).name, 'Commander');
  eq(QQ.crew.rankFor(30).name, 'Captain');
  eq(QQ.crew.rankFor(30).next, null);
  eq(QQ.crew.rankFor(99).index, 4);
});
test('undo_removes_newest_across_students', function () {
  var d = crewData();
  var a = QQ.crew.add(d, 'Ana'), b = QQ.crew.add(d, 'Ben');
  QQ.crew.award(d, a.id, null, 10);
  QQ.crew.award(d, b.id, null, 30);
  QQ.crew.award(d, a.id, null, 20);
  var r = QQ.crew.undoLast(d);
  eq(r.student.name, 'Ben'); eq(r.stars, 0);
  eq(a.stars.length, 2); eq(b.stars.length, 0);
});
test('undo_empty_returns_null', function () {
  var d = crewData(); QQ.crew.add(d, 'Ana');
  eq(QQ.crew.undoLast(d), null);
});
test('award_unknown_id_null', function () {
  eq(QQ.crew.award(crewData(), 'nope', null, 1), null);
});
test('sorted_alpha_case_insensitive', function () {
  var d = crewData();
  ['zoe', 'Adam', 'beth', 'Carl'].forEach(function (n) { QQ.crew.add(d, n); });
  eq(QQ.crew.sorted(d).map(function (s) { return s.name; }), ['Adam', 'beth', 'Carl', 'zoe']);
  eq(d.crew[0].name, 'zoe', 'original order untouched');
});
