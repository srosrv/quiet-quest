// The setup screens, driven with a fake microphone.
function fakeMic(label, opts) {
  opts = opts || {};
  var m = { deviceId: 'id-' + label, label: label, reads: 0, stopped: false,
    readDb: function () { m.reads++; return opts.db !== undefined ? opts.db : -50 + (m.reads % 7); },
    isLive: function () { return !opts.dead && !m.stopped; },
    stop: function () { m.stopped = true; }, onEnded: function () {} };
  return m;
}
function fakeApp(over) {
  var app = { mic: null, data: QQ.store.defaults(), simulate: { on: false }, used: null, saved: 0,
    useSimulator: function (on) { app.simulate.on = !!on; },
    useMic: function (m) { app.used = m; app.mic = m; },
    save: function () { app.saved++; } };
  return Object.assign(app, over || {});
}
function fakeMicApi(next, calibrated) {
  var api = { opens: 0,
    supported: function () { return true; },
    open: function () { api.opens++; return Promise.resolve(next); },
    listDevices: function () { return Promise.resolve([{ deviceId: next.deviceId, label: next.label }]); },
    calibrate: function () { return Promise.resolve(calibrated === undefined ? -52 : calibrated); } };
  return api;
}

uitest('setup_meter_bar_keeps_moving', function () {
  var mic = fakeMic('USB mic');
  QQ.mic = fakeMicApi(mic);
  QQ.ui.setup.run(fakeApp(), 'mic');
  return settle().then(function () {
    var before = mic.reads;
    runFrames(30);
    ok(mic.reads - before >= 25, 'the level bar should read the mic every frame, read ' + (mic.reads - before) + ' times');
  });
});

uitest('setup_reopens_a_dead_microphone', function () {
  var fresh = fakeMic('USB mic');
  QQ.mic = fakeMicApi(fresh);
  QQ.ui.setup.run(fakeApp({ mic: fakeMic('USB mic', { dead: true }) }), 'mic');
  return settle().then(function () { eq(QQ.mic.opens, 1, 'a fresh microphone is opened'); });
});

uitest('silence_check_with_dead_mic_reopens_it', function () {
  var fresh = fakeMic('USB mic');
  QQ.mic = fakeMicApi(fresh);
  QQ.ui.setup.run(fakeApp({ mic: fakeMic('USB mic', { dead: true }) }), 'silence');
  return settle().then(function () { eq(QQ.mic.opens, 1, 'goes back to choosing a working mic'); });
});

uitest('simulator_leaves_calibration_alone', function () {
  QQ.mic = fakeMicApi(fakeMic('USB mic'));
  var app = fakeApp();
  QQ.ui.setup.run(app, 'welcome');
  button('Try it without a microphone').click();
  eq(app.data.settings.baselineDb, null, 'the simulator must not invent a baseline');
  ok(app.simulate.on, 'simulator on');
});

uitest('silence_check_records_which_mic', function () {
  var mic = fakeMic('USB mic');
  QQ.mic = fakeMicApi(mic, -52);
  var app = fakeApp();
  QQ.ui.setup.run(app, 'mic');
  return settle().then(function () {
    button('Next').click();
    button('Start the silence check').click();
    return settle();
  }).then(function () {
    eq([app.data.settings.baselineDb, app.data.settings.baselineMic], [-52, 'USB mic']);
  });
});

uitest('dead_silence_check_keeps_nothing', function () {
  var mic = fakeMic('USB mic', { db: -100 });
  QQ.mic = fakeMicApi(mic, -100);
  var app = fakeApp();
  app.data.settings.baselineDb = -48; app.data.settings.baselineMic = 'Old mic';
  QQ.ui.setup.run(app, 'mic');
  return settle().then(function () {
    button('Next').click();
    button('Start the silence check').click();
    return settle();
  }).then(function () {
    eq([app.data.settings.baselineDb, app.data.settings.baselineMic], [-48, 'Old mic'], 'old calibration kept');
    ok(!button('Next'), 'no way to carry on with a mic that hears nothing');
    ok(button('Do it again'), 'can try again');
  });
});

uitest('resume_with_a_different_mic_asks_for_silence_check', function () {
  var builtIn = fakeMic('Built-in mic');
  QQ.mic = fakeMicApi(builtIn);
  var app = fakeApp();
  app.data.settings.baselineDb = -50; app.data.settings.baselineMic = 'USB mic';
  QQ.ui.setup.resume(app);
  button('Start listening').click();
  return settle().then(function () {
    ok(heading().indexOf('Silence check') >= 0, 'expected the silence check, saw: ' + heading());
    ok(button('Start the silence check'), 'silence check offered');
  });
});

uitest('resume_with_same_mic_starts_listening', function () {
  var usb = fakeMic('USB mic');
  QQ.mic = fakeMicApi(usb);
  var app = fakeApp();
  app.data.settings.baselineDb = -50; app.data.settings.baselineMic = 'USB mic';
  var done = false;
  QQ.ui.setup.resume(app).then(function () { done = true; });
  button('Start listening').click();
  return settle().then(function () { ok(done && app.used === usb, 'listening with the USB mic'); });
});

// --- picking microphones quickly, and cancelling setup from the teacher panel ---
function pickOption(select, value) {
  select.value = value;
  (select.listeners.change || []).forEach(function (f) { f.call(select, {}); });
}
function micSelect() { return findNode(uiRoot, function (n) { return n.tagName === 'SELECT'; }); }
// The first open answers at once; later opens wait until the test resolves them.
function slowMicApi(first, devices) {
  var api = { opens: 0, pending: [],
    supported: function () { return true; },
    open: function (id) {
      api.opens++;
      if (api.opens === 1) return Promise.resolve(first);
      return new Promise(function (res) { api.pending.push({ id: id, resolve: res }); });
    },
    listDevices: function () { return Promise.resolve(devices.map(function (m) { return { deviceId: m.deviceId, label: m.label }; })); },
    calibrate: function () { return new Promise(function (res) { api.finishCalibration = res; }); } };
  return api;
}

function twoQuickPicks(resolveOrder) {
  var builtIn = fakeMic('Built-in'), usb = fakeMic('USB'), headset = fakeMic('Headset');
  QQ.mic = slowMicApi(builtIn, [builtIn, usb, headset]);
  QQ.ui.setup.run(fakeApp(), 'mic');
  return settle().then(function () {
    pickOption(micSelect(), usb.deviceId);
    pickOption(micSelect(), headset.deviceId);
    var mics = { 'id-USB': usb, 'id-Headset': headset };
    resolveOrder.forEach(function (i) { var p = QQ.mic.pending[i]; p.resolve(mics[p.id]); });
    return settle();
  }).then(function () {
    runFrames(3);
    ok(usb.stopped, 'the older pick is stopped');
    ok(!headset.stopped, 'the latest pick stays open');
    ok(builtIn.stopped, 'the first microphone is stopped');
    ok(headset.reads >= 3 && usb.reads === 0, 'the level bar follows the latest pick');
  });
}
uitest('two_quick_mic_picks_keep_only_the_latest_in_order', function () { return twoQuickPicks([0, 1]); });
uitest('two_quick_mic_picks_keep_only_the_latest_out_of_order', function () { return twoQuickPicks([1, 0]); });

uitest('first_run_setup_has_no_cancel', function () {
  QQ.mic = fakeMicApi(fakeMic('USB mic'));
  QQ.ui.setup.run(fakeApp(), 'mic');
  return settle().then(function () { ok(!button('Cancel'), 'nothing to go back to on first run'); });
});

uitest('cancel_keeps_the_old_calibration_and_microphone', function () {
  var usb = fakeMic('USB mic');
  QQ.mic = fakeMicApi(fakeMic('Headset'), -61);
  var app = fakeApp({ mic: usb });
  app.data.settings.baselineDb = -48; app.data.settings.baselineMic = 'USB mic'; app.data.settings.micId = usb.deviceId;
  var done = false;
  QQ.ui.setup.run(app, 'silence', { cancelable: true }).then(function () { done = true; });
  button('Start the silence check').click();
  return settle().then(function () {
    ok(heading().indexOf('Got it') >= 0, 'silence check finished, saw: ' + heading());
    button('Cancel').click();
    return settle();
  }).then(function () {
    var s = app.data.settings;
    eq([s.baselineDb, s.baselineMic, s.micId], [-48, 'USB mic', usb.deviceId], 'calibration unchanged');
    ok(done, 'setup returned');
    ok(!usb.stopped && app.used === null, 'still listening with the same microphone');
    eq(uiRoot.children.length, 0, 'setup card closed');
  });
});

uitest('cancel_brings_back_the_simulator_and_stops_the_new_mic', function () {
  var headset = fakeMic('Headset');
  QQ.mic = fakeMicApi(headset);
  var app = fakeApp();
  app.simulate.on = true;
  QQ.ui.setup.run(app, 'mic', { cancelable: true });
  return settle().then(function () {
    ok(!app.simulate.on, 'opening a mic turned the simulator off');
    button('Cancel').click();
    ok(app.simulate.on, 'simulator back on');
    ok(headset.stopped, 'the microphone opened by setup is stopped');
  });
});

uitest('cancel_during_silence_check_ignores_the_late_result', function () {
  var usb = fakeMic('USB mic');
  QQ.mic = slowMicApi(usb, [usb]);
  var app = fakeApp({ mic: usb });
  app.data.settings.baselineDb = -48; app.data.settings.baselineMic = 'USB mic';
  QQ.ui.setup.run(app, 'silence', { cancelable: true });
  button('Start the silence check').click();
  button('Cancel').click();
  QQ.mic.finishCalibration(-70);
  return settle().then(function () {
    eq([app.data.settings.baselineDb, app.data.settings.baselineMic], [-48, 'USB mic']);
    eq(uiRoot.children.length, 0, 'no screen comes back');
  });
});

uitest('setup_offers_both_worlds', function () {
  QQ.mic = fakeMicApi(fakeMic('USB mic'));
  var switched = null;
  var app = fakeApp({ switchWorld: function (id) { switched = id; } });
  QQ.ui.setup.run(app, 'welcome');
  ok(button('Space voyage'), 'offers the space voyage');
  ok(button('Knight’s Quest'), 'offers the knight’s quest');
  button('Knight’s Quest').click();
  eq(app.data.world, 'knight', 'picking the knight saves the choice');
  eq(switched, 'knight', 'and switches the app over');
  ok(app.saved > 0, 'saved before switching');
});
