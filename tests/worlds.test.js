// Worlds: the app holds more than one world; each keeps its own journey and collection.
var WORLD_WORDS = ['mover', 'listener', 'setupTitle', 'setupIntro', 'welcome', 'exploring', 'perStop', 'howLong',
  'howLongSub', 'stopsNote', 'launch', 'pausedBanner', 'journeyName', 'newJourney', 'collection', 'collectionIcon',
  'crewWord', 'finaleTitle', 'finaleSub', 'nextStop', 'done', 'startListening', 'where', 'collectionShort', 'goIcon'];
var STATUS_KEYS = ['quiet', 'turbulence', 'drifting', 'orbit', 'cheer', 'nomic', 'landed', 'launch'];

function v1Save() {
  return {
    version: 1,
    settings: { micId: 'abc', baselineDb: -55, baselineMic: 'USB mic', level: 'quiet', fineTune: 2, legMinutes: 15, muted: false },
    crew: [{ id: 'c1', name: 'Ava', stars: [{ t: 1, reason: 'Kindness' }] }],
    voyage: { number: 3, seed: 777, leg: 5, progress: 0.4, arrived: false, complete: false },
    species: [{ id: 'v3-s0-0', voyage: 3, stop: 0, seed: 12, name: 'Blip', namedBy: 'c1' }],
    stats: { daily: { '2026-12-01': 600 } }
  };
}

test('old_save_loads_into_space_unchanged', function () {
  var d = QQ.store.normalize(v1Save());
  eq(d.world, 'space');
  eq(JSON.stringify(d.voyage), JSON.stringify({ number: 3, seed: 777, leg: 5, progress: 0.4, arrived: false, complete: false }));
  eq(d.species.length, 1);
  eq(d.species[0].name, 'Blip');
  eq(d.crew[0].stars.length, 1);
  eq(d.settings.legMinutes, 15);
  eq(d.quest.number, 1); eq(d.quest.leg, 0); eq(d.quest.progress, 0); eq(d.quest.arrived, false); eq(d.quest.complete, false);
  eq(d.foes.length, 0);
  // and an old backup file the same way
  var b = QQ.store.fromBackup(JSON.stringify({ app: 'quiet-quest', data: v1Save() }));
  eq(b.world, 'space'); eq(b.voyage.leg, 5); eq(b.species.length, 1); eq(b.foes.length, 0);
});

test('backup_round_trip_keeps_both_worlds', function () {
  var d = QQ.store.normalize(v1Save());
  d.world = 'knight';
  d.quest = { number: 2, seed: 99, leg: 3, progress: 0.5, arrived: false, complete: false };
  d.foes = [{ id: 'q2-c1-0', voyage: 2, stop: 1, seed: 5, name: null, namedBy: null },
            { id: 'q2-c1-1', voyage: 2, stop: 1, seed: 6, name: 'Gus', namedBy: 'c1' }];
  var back = QQ.store.fromBackup(QQ.store.toBackup(d));
  eq(back.world, 'knight');
  eq(JSON.stringify(back.quest), JSON.stringify(d.quest));
  eq(JSON.stringify(back.foes), JSON.stringify(d.foes));
  eq(JSON.stringify(back.voyage), JSON.stringify(d.voyage), 'space progress kept too');
  eq(back.species.length, 1);
});

test('unknown_world_falls_back_to_space', function () {
  var s = v1Save(); s.world = 'moon';
  eq(QQ.store.normalize(s).world, 'space');
  eq(QQ.worlds.get('moon').id, 'space');
  eq(QQ.worlds.get('space').id, 'space');
});

test('drifting_never_goes_below_floor', function () {
  var v = { number: 1, seed: 1, leg: 0, progress: 0.40, arrived: false, complete: false };
  for (var i = 0; i < 100; i++) QQ.voyage.step(v, 'drifting', 0.2, 60, 0.35);
  close(v.progress, 0.35, 1e-9);
  for (i = 0; i < 300; i++) QQ.voyage.step(v, 'drifting', 0.2, 60);
  close(v.progress, 0, 1e-9, 'no floor given: back to 0 as before');
  QQ.voyage.step(v, 'quiet', 0.2, 60, 0.35);
  ok(v.progress > 0 && v.progress < 0.35, 'a floor never pushes progress forward');
});

test('rank_names_follow_world', function () {
  eq(QQ.crew.rankFor(12, ['Page', 'Squire', 'Knight', 'Champion', 'Legend']).name, 'Knight');
  eq(QQ.crew.rankFor(12).name, 'Pilot');
  eq(QQ.crew.rankFor(12, ['Page', 'Squire', 'Knight', 'Champion', 'Legend']).next.name, 'Champion');
});

test('space_card_words_unchanged', function () {
  var W = QQ.worlds.get('space'), d = QQ.store.defaults();
  var items = W.discover(d, d.voyage, 2);
  var c = W.card(2, items, false);
  eq(c.kicker, 'Planet 3 of 8');
  eq(c.title, '🪐 Welcome to Bloomhaven!');
  eq(c.fact, QQ.space.STOPS[2].fact);
  eq(c.heading, '🔭 New species discovered: ' + items.length);
  eq(c.tiles.length, items.length);
  ok(c.tiles[0].small.indexOf('Known for: ') === 0, 'known-for line: ' + c.tiles[0].small);
  eq(c.finale, null);
  eq(c.continueLabel, 'Continue the voyage 🚀');
  eq(c.miniLabel, '🪐 Bloomhaven — show card');
  var f = W.card(7, W.discover(d, d.voyage, 7), true);
  eq(f.kicker, 'Final destination!');
  eq(f.title, '🌈 Welcome to Lumora!');
  eq(f.finale, '🎉 Mission complete! Your quiet crew flew all the way to Lumora!');
  eq(f.newLabel, 'Start a new voyage 🚀');
});

test('every_world_has_every_word', function () {
  ok(QQ.worlds.ids().length >= 1);
  QQ.worlds.ids().forEach(function (id) {
    var W = QQ.worlds.get(id);
    STATUS_KEYS.forEach(function (k) {
      var s = W.words.status[k];
      ok(s && s.ic && s.label && s.sub, id + ' status ' + k);
    });
    WORLD_WORDS.forEach(function (k) {
      var w = W.words[k];
      var arg = k === 'where' ? { leg: 2, progress: 0.5, arrived: false, complete: false } : 'X';
      ok(typeof w === 'function' ? !!w(arg) : typeof w === 'string' && w.length > 0, id + ' word ' + k);
    });
    eq(W.ranks.length, 5, id + ' ranks');
    eq(W.STOPS.length, 8, id + ' stops');
    W.STOPS.forEach(function (s) { ok(s.name && s.dot, id + ' stop ' + s.name); });
  });
});

test('space_teacher_words_unchanged', function () {
  var w = QQ.worlds.get('space').words;
  eq(w.where({ leg: 2, progress: 0.5, arrived: false, complete: false }), 'Flying to Bloomhaven — 50%');
  eq(w.where({ leg: 2, progress: 1, arrived: true, complete: false }), 'Landed on Bloomhaven');
  eq(w.where({ leg: 7, progress: 1, arrived: true, complete: true }), 'Reached Lumora! 🎉');
});

test('journey_follows_world', function () {
  var d = QQ.store.normalize(v1Save());
  eq(QQ.worlds.journey(d), d.voyage);
  d.world = 'knight';
  if (QQ.worlds.ids().indexOf('knight') >= 0) eq(QQ.worlds.journey(d), d.quest);
});

test('loading_a_backup_keeps_the_current_world', function () {
  var here = QQ.store.defaults();
  here.world = 'knight';
  var old = QQ.store.fromBackup(JSON.stringify({ app: 'quiet-quest', version: 1, data: { crew: [], voyage: { number: 3, seed: 5, leg: 2, progress: 0.4, arrived: false, complete: false } } }));
  ok(old, 'an old backup still loads');
  var merged = QQ.store.mergeBackup(here, old);
  eq(merged.world, 'knight', 'the world in use on this computer stays');
  eq(merged.voyage.number, 3, 'the space voyage comes from the backup');
  here.world = 'space';
  var fromKnight = QQ.store.defaults(); fromKnight.world = 'knight';
  eq(QQ.store.mergeBackup(here, fromKnight).world, 'space');
});

test('a_running_world_reads_its_own_journey_while_switching', function () {
  // switchWorld sets data.world before the page reloads; frames still running in the old
  // world must keep stepping the old world's journey, never the other one.
  var d = QQ.store.defaults();
  d.world = 'space';
  eq(QQ.worlds.journey(d, 'knight'), d.quest, 'the knight world keeps reading the quest');
  eq(QQ.worlds.journey(d, 'space'), d.voyage);
  eq(QQ.worlds.journey(d), d.voyage, 'with no world given, the saved world');
});
