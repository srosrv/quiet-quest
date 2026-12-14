// The graphics safety net: steps detail down when a computer can't keep up, never back up by itself.

function feed(q, seconds, fps) {
  var changes = [], dt = 1 / fps, n = Math.round(seconds * fps);
  for (var i = 0; i < n; i++) { var c = q.sample(dt); if (c) changes.push(c); }
  return changes;
}

test('quality_steps_down_after_sustained_slow_frames', function () {
  var q = QQ.quality.create();
  eq(q.level, 'high', 'starts at the top');
  eq(feed(q, 3, 60), [], 'warm-up');
  eq(feed(q, 4.2, 25), ['standard'], 'a slow 4 s window steps down once');
  eq(feed(q, 5.2, 25), ['low'], 'still slow: down again (after a second to settle)');
  eq(feed(q, 10, 20), [], 'already at the bottom');
  eq(q.level, 'low');
});

test('quality_never_steps_up_on_its_own', function () {
  var q = QQ.quality.create();
  feed(q, 3, 60);
  feed(q, 4.2, 25);
  eq(q.level, 'standard');
  eq(feed(q, 30, 60), [], 'fast again, but no flip-flopping');
  eq(q.level, 'standard');
});

test('quality_ignores_warmup_and_long_pauses', function () {
  var q = QQ.quality.create();
  eq(feed(q, 3, 10), [], 'slow first seconds (shaders compiling) don’t count');
  for (var i = 0; i < 10; i++) {
    eq(q.sample(2.0), null, 'coming back to a hidden tab, or a pause, is one long frame: not slowness');
    eq(feed(q, 0.5, 60), [], 'then normal frames');
  }
  eq(feed(q, 4.2, 60), [], 'fast');
  eq(q.level, 'high');
});

test('quality_steps_down_on_very_slow_computers', function () {
  var q = QQ.quality.create();
  feed(q, 3, 60);
  eq(feed(q, 20, 3), ['standard', 'low'], 'three frames a second, frame after frame, is slowness, not a pause');
});

test('quality_leaves_a_30hz_screen_alone', function () {
  var q = QQ.quality.create();
  feed(q, 3, 60);
  eq(feed(q, 30, 30), [], 'a screen or power saver that draws 30 times a second is smooth enough');
  eq(q.level, 'high');
});

test('quality_forced_level_wins', function () {
  var q = QQ.quality.create({ forced: 'standard' });
  eq(q.level, 'standard');
  eq(feed(q, 12, 15), [], 'no automatic change while the teacher has chosen');
  q.force('high');
  eq(q.level, 'high');
  eq(feed(q, 12, 15), [], 'still the teacher’s choice');
  q.force('auto');
  eq(q.level, 'high', 'automatic starts from the top again');
  feed(q, 3, 60);
  eq(feed(q, 4.2, 25), ['standard'], 'and watches the speed again');
});

test('graphics_setting_defaults_to_auto_and_rejects_junk', function () {
  eq(QQ.store.defaults().settings.graphics, 'auto');
  function loadWith(g) {
    var d = QQ.store.defaults(); d.settings.graphics = g;
    return QQ.store.load(memoryStorage({ 'quietquest.v1': JSON.stringify(d) })).settings.graphics;
  }
  eq(loadWith('standard'), 'standard');
  eq(loadWith('high'), 'high');
  eq(loadWith('banana'), 'auto');
  eq(loadWith(7), 'auto');
});
