test('defaults_shape', function () {
  var d = QQ.store.defaults();
  eq(d.version, 1);
  eq(d.settings.level, 'whisper');
  eq(d.settings.legMinutes, 10);
  eq(d.settings.fineTune, 0);
  eq(d.settings.baselineDb, null);
  eq(d.voyage.leg, 0);
  eq(d.voyage.progress, 0);
  eq(d.voyage.number, 1);
  ok(typeof d.voyage.seed === 'number');
  eq(d.crew, []); eq(d.species, []); eq(d.stats.daily, {});
});
test('normalize_fills_missing', function () {
  var d = QQ.store.normalize({ settings: { level: 'silent' } });
  eq(d.settings.level, 'silent');
  eq(d.settings.legMinutes, 10);
  eq(d.voyage.leg, 0);
});
test('normalize_rejects_bad_values', function () {
  var d = QQ.store.normalize({
    settings: { level: 'loud', legMinutes: -3, fineTune: 99, muted: 'yes', baselineDb: 'x' },
    voyage: { progress: 5, leg: 99, seed: 12, number: 2, arrived: true },
    crew: [{ id: 'a', name: 'Maya', stars: [{ t: 1, reason: null }, { bad: true }] }, { id: 'b' }, 'junk'],
    species: [{ id: 's', voyage: 1, stop: 0, seed: 5, name: null, namedBy: null }, { id: 'z' }]
  });
  eq(d.settings.level, 'whisper');
  eq(d.settings.legMinutes, 10);
  eq(d.settings.fineTune, 10);
  eq(d.settings.muted, false);
  eq(d.settings.baselineDb, null);
  eq(d.voyage.progress, 1);
  eq(d.voyage.leg, 7, 'leg clamped to last stop index');
  eq(d.voyage.seed, 12);
  eq(d.voyage.arrived, true);
  eq(d.crew.length, 1);
  eq(d.crew[0].stars.length, 1);
  eq(d.species.length, 1);
});
test('load_corrupt', function () {
  var d = QQ.store.load(memoryStorage({ 'quietquest.v1': '{oops' }));
  eq(d.settings.level, 'whisper');
  var e = QQ.store.load(memoryStorage({}));
  eq(e.voyage.leg, 0);
});
test('save_load_roundtrip', function () {
  var s = memoryStorage();
  var d = QQ.store.defaults();
  d.settings.level = 'quiet';
  d.crew.push({ id: 'x', name: 'Sam', stars: [] });
  eq(QQ.store.save(s, d), true);
  var back = QQ.store.load(s);
  eq(back.settings.level, 'quiet');
  eq(back.crew[0].name, 'Sam');
});
test('save_handles_throw', function () {
  var s = { getItem: function () { return null; }, setItem: function () { throw new Error('QuotaExceeded'); } };
  eq(QQ.store.save(s, QQ.store.defaults()), false);
});
test('backup_roundtrip', function () {
  var d = QQ.store.defaults();
  d.crew.push({ id: 'x', name: 'Ana', stars: [{ t: 5, reason: 'Kindness' }] });
  var text = QQ.store.toBackup(d);
  eq(JSON.parse(text).app, 'quiet-quest');
  var back = QQ.store.fromBackup(text);
  eq(back.crew[0].stars[0].reason, 'Kindness');
});
test('fromBackup_rejects_foreign', function () {
  eq(QQ.store.fromBackup('{"foo":1}'), null);
  eq(QQ.store.fromBackup('not json'), null);
  eq(QQ.store.fromBackup('null'), null);
  eq(QQ.store.fromBackup('[1,2]'), null);
});
test('quiet_seconds_by_day', function () {
  var d = QQ.store.defaults();
  var day = new Date(2026, 11, 14, 10, 0, 0);
  QQ.store.addQuietSeconds(d, day, 30);
  QQ.store.addQuietSeconds(d, day, 12.5);
  eq(d.stats.daily['2026-12-14'], 42.5);
});
test('quiet_seconds_keeps_365_days', function () {
  var d = QQ.store.defaults();
  for (var i = 0; i < 370; i++) QQ.store.addQuietSeconds(d, new Date(2025, 0, 1 + i), 1);
  eq(Object.keys(d.stats.daily).length, 365);
  ok(!('2025-01-01' in d.stats.daily), 'oldest dropped');
});

// --- calibration belongs to one real microphone ---
test('calibration_missing_without_mic_label', function () {
  var s = QQ.store.defaults().settings;
  eq(QQ.store.calibrationFor(s, 'USB mic'), 'missing', 'fresh settings');
  s.baselineDb = -60;                       // e.g. written by an old simulator session
  eq(QQ.store.calibrationFor(s, 'USB mic'), 'missing', 'baseline with no mic label');
});
test('calibration_ok_for_same_mic_other_for_different', function () {
  var s = QQ.store.defaults().settings;
  s.baselineDb = -52; s.baselineMic = 'USB mic';
  eq(QQ.store.calibrationFor(s, 'USB mic'), 'ok');
  eq(QQ.store.calibrationFor(s, 'MacBook Pro Microphone'), 'otherMic');
});
test('normalize_keeps_baseline_mic', function () {
  var d = QQ.store.normalize({ settings: { baselineDb: -50, baselineMic: 'USB mic' } });
  eq(d.settings.baselineMic, 'USB mic');
  eq(QQ.store.normalize({ settings: { baselineMic: 42 } }).settings.baselineMic, null);
  eq(QQ.store.normalize({ settings: { baselineMic: new Array(400).join('x') } }).settings.baselineMic.length, 200);
});
test('backup_keeps_this_computers_microphone', function () {
  var here = QQ.store.defaults();
  here.settings.micId = 'here-id'; here.settings.baselineDb = -55; here.settings.baselineMic = 'Room mic';
  var other = QQ.store.defaults();
  other.settings.micId = 'other-id'; other.settings.baselineDb = -70; other.settings.baselineMic = 'Home mic';
  other.settings.level = 'silent';
  other.crew = [{ id: 'a', name: 'Ada', stars: [] }];
  var merged = QQ.store.mergeBackup(here, other);
  eq([merged.settings.micId, merged.settings.baselineDb, merged.settings.baselineMic], ['here-id', -55, 'Room mic']);
  eq(merged.settings.level, 'silent', 'other settings come from the backup');
  eq(merged.crew.length, 1);
});

test('backup_keeps_this_computers_graphics_choice', function () {
  var here = QQ.store.defaults();          // the classroom computer: automatic, so it can step down
  var other = QQ.store.defaults();
  other.settings.graphics = 'high';        // chosen on a fast computer at home
  eq(QQ.store.mergeBackup(here, other).settings.graphics, 'auto', 'how much detail a computer can draw belongs to that computer');
});

// --- names from a saved file get the same cleaning as names typed in the crew panel ---
test('normalize_cleans_student_names', function () {
  var d = QQ.store.normalize({ crew: [
    { id: 'a', name: '  Maya    Lee  ', stars: [] },
    { id: 'b', name: new Array(40).join('x'), stars: [] },
    { id: 'c', name: '   ', stars: [] }
  ] });
  eq(d.crew.map(function (s) { return s.name; }), ['Maya Lee', new Array(25).join('x')]);
});
test('normalize_drops_duplicate_student_names', function () {
  var d = QQ.store.normalize({ crew: [
    { id: 'a', name: 'Sam', stars: [{ t: 1, reason: null }] },
    { id: 'b', name: ' sam ', stars: [] },
    { id: 'c', name: 'Ana', stars: [] }
  ] });
  eq(d.crew.map(function (s) { return s.id; }), ['a', 'c'], 'the first Sam is kept');
  eq(d.crew[0].stars.length, 1);
});
test('normalize_drops_duplicate_student_ids', function () {
  var d = QQ.store.normalize({ crew: [
    { id: 'a', name: 'Sam', stars: [] },
    { id: 'a', name: 'Ana', stars: [] },
    { id: '', name: 'Lee', stars: [] }
  ] });
  eq(d.crew.map(function (s) { return s.name; }), ['Sam']);
});

// --- saved data that can't be read must not vanish silently ---
test('load_reports_unreadable_data', function () {
  var told = 0;
  var d = QQ.store.load(memoryStorage({ 'quietquest.v1': '{oops' }), function () { told++; });
  eq(told, 1, 'caller told once');
  eq(d.settings.level, 'whisper', 'still starts with fresh data');
  told = 0;
  QQ.store.load(memoryStorage({ 'quietquest.v1': '[1,2]' }), function () { told++; });
  eq(told, 1, 'JSON that is not a Quiet Quest record counts as unreadable');
});
test('load_does_not_report_missing_or_good_data', function () {
  var told = 0, cb = function () { told++; };
  QQ.store.load(memoryStorage({}), cb);
  var s = memoryStorage();
  QQ.store.save(s, QQ.store.defaults());
  QQ.store.load(s, cb);
  eq(told, 0);
});

// --- quiet minutes per school day, for the teacher's chart ---
// 2026-12-14 is a Monday; 14 calendar days back to it starts on Tuesday 2026-12-01.
function seriesKeys(s) { return s.map(function (p) { return p.key; }); }
test('quiet_series_lists_school_days_oldest_first', function () {
  var d = QQ.store.defaults();
  var s = QQ.store.quietSeries(d, new Date(2026, 11, 14, 15, 30), 14);
  eq(seriesKeys(s), ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04',
    '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14']);
  eq(s.map(function (p) { return p.weekday; }), [2, 3, 4, 5, 1, 2, 3, 4, 5, 1]);
});
test('quiet_series_empty_days_are_zero_and_not_stored', function () {
  var d = QQ.store.defaults();
  d.stats.daily = { '2026-12-14': 600, '2026-12-10': 90 };
  var s = QQ.store.quietSeries(d, new Date(2026, 11, 14), 14);
  eq(s.map(function (p) { return p.minutes; }), [0, 0, 0, 0, 0, 0, 0, 1.5, 0, 10]);
  eq(Object.keys(d.stats.daily).sort(), ['2026-12-10', '2026-12-14'], 'reading never writes empty days into the 365-day store');
});
test('quiet_series_keeps_a_weekend_day_only_if_it_had_quiet', function () {
  var d = QQ.store.defaults();
  d.stats.daily = { '2026-12-12': 300 };      // Saturday session; Sunday 13th unused
  var s = QQ.store.quietSeries(d, new Date(2026, 11, 14), 7);
  eq(seriesKeys(s), ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-14']);
  eq(s[4], { key: '2026-12-12', weekday: 6, minutes: 5 });
});
test('quiet_series_crosses_month_end', function () {
  var s = QQ.store.quietSeries(QQ.store.defaults(), new Date(2026, 11, 4), 7);
  eq(seriesKeys(s), ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
});
test('quiet_series_after_365_day_trim', function () {
  var d = QQ.store.defaults();
  // One minute every day from 2025-01-01 (a Wednesday) to 2026-01-05: the store drops Jan 1–5, 2025.
  for (var i = 0; i < 370; i++) QQ.store.addQuietSeconds(d, new Date(2025, 0, 1 + i), 60);
  var s = QQ.store.quietSeries(d, new Date(2025, 0, 10), 10);
  eq(seriesKeys(s), ['2025-01-01', '2025-01-02', '2025-01-03', '2025-01-06', '2025-01-07', '2025-01-08', '2025-01-09', '2025-01-10'],
    'trimmed weekend gone, trimmed school days kept as empty');
  eq(s.map(function (p) { return p.minutes; }), [0, 0, 0, 1, 1, 1, 1, 1]);
  var all = QQ.store.quietSeries(d, new Date(2026, 0, 5), 1000);
  eq([all.length, all[0].key, all[all.length - 1].key], [365, '2025-01-06', '2026-01-05'], 'never reaches back past 365 days');
});
test('quiet_series_empty_for_no_days', function () {
  eq(QQ.store.quietSeries(QQ.store.defaults(), new Date(2026, 11, 14), 0), []);
  eq(QQ.store.quietSeries(QQ.store.defaults(), new Date(2026, 11, 14), -3), []);
});
