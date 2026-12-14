// The Knight's Quest: the road, the naughty enemies on it, castles and clues.
var K = QQ.knight;
function quest(over) {
  var q = { number: 4, seed: 4242, leg: 2, progress: 0, arrived: false, complete: false };
  for (var k in over) q[k] = over[k];
  return q;
}

test('road_holds_still_in_zones', function () {
  close(K.roadPosition(0), 0, 1e-12);
  close(K.roadPosition(1), 1, 1e-12);
  K.ZONES.forEach(function (z) {
    close(K.roadPosition(z.start), K.roadPosition(z.end), 1e-12, 'the knight stands still facing an enemy');
    close(K.roadPosition((z.start + z.end) / 2), K.roadPosition(z.start), 1e-12);
  });
  var prev = -1;
  for (var p = 0; p <= 1.00001; p += 0.01) {
    var inZone = K.ZONES.some(function (z) { return p > z.start + 1e-9 && p < z.end - 1e-9; });
    var r = K.roadPosition(p);
    if (!inZone) ok(r > prev - 1e-12, 'rises outside zones at ' + p.toFixed(2));
    prev = r;
  }
});

test('floor_keeps_knight_at_enemy', function () {
  close(K.floorFor(0.2), 0, 1e-12);
  close(K.floorFor(0.33), 0.30, 1e-12);
  close(K.floorFor(0.45), 0.38, 1e-12);
  close(K.floorFor(0.65), 0.62, 1e-12);
  close(K.floorFor(0.75), 0.70, 1e-12);
});

test('drift_in_zone_refills_meter_not_retreat', function () {
  var q = quest({ progress: 0.34 });
  var e = K.encounterAt(q.progress);
  eq(e.slot, 0);
  close(e.meter, 0.5, 1e-9);
  for (var i = 0; i < 400; i++) QQ.voyage.step(q, 'drifting', 0.2, 60, K.floorFor(q.progress));
  close(q.progress, 0.30, 1e-9, 'stops at the enemy, never retreats');
  close(K.encounterAt(q.progress).meter, 1, 1e-9, 'meter full again');
  q.progress = 0.40;     // already won the first enemy
  for (i = 0; i < 400; i++) QQ.voyage.step(q, 'drifting', 0.2, 60, K.floorFor(q.progress));
  close(q.progress, 0.38, 1e-9, 'a won enemy stays won');
  eq(K.encounterAt(0.38), null);
  eq(K.encounterAt(0.1), null);
});

test('world_floor_and_encounter_hooks', function () {
  var W = QQ.worlds.get('knight');
  close(W.floor(quest({ progress: 0.66 })), 0.62, 1e-12);
  var e = W.encounter(quest({ progress: 0.66 }));
  eq(e.slot, 1);
  ok(e.foe.name && K.foeKind(e.foe).noun, 'encounter names its foe');
  eq(W.encounter(quest({ progress: 0.5 })), null);
  eq(W.encounter(quest({ progress: 1, arrived: true })), null);
});

test('lineup_each_kind_twice_never_adjacent', function () {
  for (var seed = 1; seed <= 200; seed++) {
    var l = K.lineup(seed);
    eq(l.length, 16);
    var count = {};
    l.forEach(function (k, i) {
      count[k] = (count[k] || 0) + 1;
      if (i) ok(k !== l[i - 1], 'seed ' + seed + ': ' + k + ' twice in a row');
    });
    K.FOE_KINDS.forEach(function (k) { eq(count[k.id], 2, 'seed ' + seed + ' kind ' + k.id); });
  }
});

test('foe_is_deterministic_and_kind_survives_saving', function () {
  var a = K.foe(4242, 3, 1), b = K.foe(4242, 3, 1);
  eq(JSON.stringify(a), JSON.stringify(b));
  eq(K.foeKind(a).id, K.lineup(4242)[7]);
  // a saved record keeps only id/voyage/stop/seed/name/namedBy: the kind must come back from the seed
  var d = QQ.store.defaults();
  d.quest = quest({ progress: 1, arrived: true, leg: 3 });
  K.recordWins(d, d.quest, 3);
  var back = QQ.store.fromBackup(QQ.store.toBackup(d));
  eq(K.foeKind(back.foes[1]).id, K.lineup(4242)[7]);
  eq(K.foeName(back.foes[1]), a.name);
});

test('record_wins_idempotent', function () {
  var d = QQ.store.defaults(), q = quest({ progress: 0.5 });
  eq(K.recordWins(d, q, 2).length, 1);
  eq(K.recordWins(d, q, 2).length, 0);
  q.progress = 0.71;
  eq(K.recordWins(d, q, 2).length, 1);
  eq(d.foes.length, 2);
  eq(K.foesFor(d, 4, 2).map(function (f) { return f.id; }).join(','), 'q4-c2-0,q4-c2-1');
  eq(K.foesFor(d, 4, 1).length, 0);
  eq(d.foes[0].voyage, 4); eq(d.foes[0].stop, 2);
});

test('clues_distinct', function () {
  for (var seed = 1; seed <= 50; seed++) {
    var c = K.clues(seed);
    eq(c.length, 7);
    eq(c.filter(function (x, i) { return c.indexOf(x) === i; }).length, 7);
    c.forEach(function (id) { ok(K.CLUES[id], 'known clue ' + id); });
  }
});

test('knight_card_words', function () {
  var W = QQ.worlds.get('knight'), d = QQ.store.defaults();
  d.quest = quest({ progress: 1, arrived: true });
  var items = W.discover(d, d.quest, 2);
  eq(items.length, 2);
  var c = W.card(2, items, false, d.quest);
  eq(c.kicker, 'Castle 3 of 8');
  ok(c.title.indexOf(K.STOPS[2].name) >= 0, c.title);
  eq(c.tiles.length, 2);
  ok(c.tiles[0].small.length > 0);
  ok(c.extra.indexOf('Princess was here') >= 0, c.extra);
  ok(/quest|ride/i.test(c.continueLabel), c.continueLabel);
  d.quest = quest({ leg: 7, progress: 1, arrived: true });
  var f = W.card(7, W.discover(d, d.quest, 7), true, d.quest);
  ok(f.finale.indexOf(K.PRINCESS) >= 0, f.finale);
  ok(/quest/i.test(f.newLabel), f.newLabel);
  var args = W.surfaceArgs(items, 2, quest({ leg: 2 }));
  eq(args.foes.length, 2); ok(K.CLUES[args.clue], 'clue for the courtyard'); eq(args.final, false);
  eq(W.surfaceArgs([], 7, quest({ leg: 7 })).final, true);
});

test('meeting_and_winning_words', function () {
  var W = QQ.worlds.get('knight'), d = QQ.store.defaults();
  d.world = 'knight';
  d.quest = quest({ progress: 0.31 });
  var enc = W.encounter(d.quest), kind = K.FOE_KINDS.filter(function (k) { return k.id === enc.foe.kind; })[0];
  var meet = W.meetText(enc);
  ok(meet.indexOf(enc.foe.name) >= 0 && meet.indexOf(kind.now) >= 0, 'the banner names the enemy and their mischief: ' + meet);
  var panel = W.foePanel(enc);
  eq(panel.name, enc.foe.name + ' the ' + kind.noun);
  eq(panel.text, cap(kind.now));
  close(panel.meter, enc.meter, 1e-12);
  eq(panel.icon, kind.icon);
  eq(W.won(d, d.quest).length, 0, 'nothing won yet');
  d.quest.progress = 0.39;
  var wins = W.won(d, d.quest);
  eq(wins.length, 1, 'one enemy won over');
  eq(wins[0], '🤝 ' + enc.foe.name + kind.win, 'win banner: ' + wins[0]);
  eq(d.foes.length, 1, 'and recorded');
  eq(W.won(d, d.quest).length, 0, 'announced once');
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
});

// Every text the knight world shows, for the word checks below.
function knightTexts() {
  var W = QQ.worlds.get('knight'), out = [], d = QQ.store.defaults();
  function add(v) {
    if (typeof v === 'string') out.push(v);
    else if (typeof v === 'function') out.push(String(v({ leg: 1, progress: 0.5, arrived: false, complete: false })));
    else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { add(v[k]); });
  }
  add(W.words);
  W.STOPS.forEach(function (s) { out.push(s.name, s.fact); });
  [0.31, 0.65].forEach(function (p) {
    var e = W.encounter(quest({ progress: p }));
    out.push(W.meetText(e), W.foePanel(e).name, W.foePanel(e).text, W.foePanel(e).hint);
  });
  K.FOE_KINDS.forEach(function (k) { out.push(k.noun, k.now, k.then, k.winText('Pip')); });
  Object.keys(K.CLUES).forEach(function (id) { out.push(K.CLUES[id].text); });
  W.ranks.forEach(function (r) { out.push(r.name); });
  for (var leg = 0; leg < 8; leg++) {
    d.quest = quest({ leg: leg, progress: 1, arrived: true });
    var c = W.card(leg, W.discover(d, d.quest, leg), leg === 7, d.quest);
    [c.kicker, c.title, c.fact, c.heading, c.extra, c.finale, c.newLabel, c.continueLabel, c.miniLabel].forEach(function (t) { if (t) out.push(t); });
    c.tiles.forEach(function (t) { out.push(t.name, t.small); });
  }
  return out;
}

test('no_violent_words', function () {
  var bad = /\b(sword|swords|lance|fight|fights|fighting|kill|killed|attack|defeat|defeated|battle|hit|hurt|weapon|blood|die|dies|dead|stab|slay)\b/i;
  knightTexts().forEach(function (t) { ok(!bad.test(t), 'violent word in: ' + t); });
});

test('words_stay_in_their_world', function () {
  knightTexts().forEach(function (t) {
    t = t.replace(/press Space/g, 'press the key');   // the Space bar is a key, not outer space
    ok(!/\b(ship|planet|planets|space|spaceship|alien|rocket|orbit)\b/i.test(t), 'space word in knight world: ' + t);
  });
  var s = [];
  (function add(v) {
    if (typeof v === 'string') s.push(v);
    else if (typeof v === 'function') s.push(String(v({ leg: 1, progress: 0.5, arrived: false, complete: false })));
    else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { add(v[k]); });
  })(QQ.worlds.get('space').words);
  s.forEach(function (t) { ok(!/\b(knight|knights|castle|castles|quest|princess|horse)\b/i.test(t), 'knight word in space world: ' + t); });
});

test('gallery_rename_credits_student', function () {
  var d = QQ.store.defaults();
  var q = quest({ progress: 0.75 });
  var won = K.recordWins(d, q, q.leg);
  eq(won.length, 2);
  eq(K.renameFoe(d, won[0].id, '  Sir   Giggles ', 'stu7'), true);
  eq(won[0].name, 'Sir Giggles'); eq(won[0].namedBy, 'stu7');
  eq(K.foeName(won[0]), 'Sir Giggles', 'the new name is used everywhere');
  eq(K.foeKind(won[0]).id, K.foe(q.seed, q.leg, 0).kind, 'renaming keeps what they are');
  eq(K.renameFoe(d, won[1].id, '   ', 'stu7'), false);
  eq(K.renameFoe(d, 'nope', 'X', null), false);
  K.renameFoe(d, won[1].id, 'B'.repeat(50), null);
  eq(won[1].name.length, QQ.crew.MAX_NAME); eq(won[1].namedBy, null);
});

test('princess_name_capitalised_only_at_sentence_start', function () {
  var w = QQ.worlds.get('knight').words;
  ok(w.setupTitle.indexOf('for the Crazy Princess') >= 0, 'title reads "for the Crazy Princess": ' + w.setupTitle);
});

test('same_kind_foes_in_a_quest_look_different', function () {
  // "Every enemy has a generated name and colours": each kind appears twice per quest, and
  // the two must not be twins. The colour variant lives in the seed, so saved records keep it.
  for (var s = 1; s <= 60; s++) {
    var seed = QQ.rng.hash('tint-test:' + s), byKind = {};
    for (var leg = 0; leg < 8; leg++) for (var slot = 0; slot < 2; slot++) {
      var f = K.foe(seed, leg, slot);
      eq(K.foeKind(f).id, f.kind, 'the kind still reads from the seed');
      (byKind[f.kind] = byKind[f.kind] || []).push(K.foeTint(f));
    }
    Object.keys(byKind).forEach(function (k) {
      var a = byKind[k][0], b = byKind[k][1];
      ok(Math.abs(a.hue - b.hue) + Math.abs(a.light - b.light) >= 0.06, k + ' twins in quest ' + seed + ': ' + JSON.stringify([a, b]));
    });
  }
  eq(K.foeTint({ seed: 12345 }), K.foeTint({ seed: 12345 }), 'deterministic');
});

test('foe_colour_variants_are_spread', function () {
  var counts = [0, 0, 0, 0, 0, 0, 0, 0], n = 0;
  for (var s = 1; s <= 80; s++) for (var leg = 0; leg < 8; leg++) for (var slot = 0; slot < 2; slot++) {
    counts[K.foeTint(K.foe(QQ.rng.hash('spread:' + s), leg, slot)).variant]++; n++;
  }
  counts.forEach(function (c, v) { ok(c >= n * 0.07, 'variant ' + v + ' used ' + c + ' of ' + n + ' times: ' + counts.join(',')); });
  // …and within one quest, the different kinds don't all share the same couple of variants.
  var poor = 0;
  for (var q = 1; q <= 80; q++) {
    var seen = {};
    for (var l = 0; l < 8; l++) for (var sl = 0; sl < 2; sl++) seen[K.foeTint(K.foe(QQ.rng.hash('quest:' + q), l, sl)).variant] = 1;
    if (Object.keys(seen).length < 4) poor++;
  }
  ok(poor <= 4, poor + ' of 80 quests use fewer than 4 colour variants');
});
