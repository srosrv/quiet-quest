// First-run setup (welcome → mic → silence check → quiet level → leg length)
// and the "welcome back" card on later visits.
(function (QQ) {
  var ui = QQ.ui = QQ.ui || {};
  var el = function () { return ui.el.apply(null, arguments); };

  var LEVEL_INFO = [
    { id: 'silent', ic: '🤫', name: 'Silent', desc: 'Not a sound' },
    { id: 'whisper', ic: '💬', name: 'Whisper', desc: 'Soft whispers are OK' },
    { id: 'quiet', ic: '✏️', name: 'Quiet work', desc: 'Quiet partner talk is OK' }
  ];
  ui.LEVEL_INFO = LEVEL_INFO;

  function dots(n, on) {
    var d = el('div', { class: 'step-dots' });
    for (var i = 0; i < n; i++) d.appendChild(el('span', { class: i <= on ? 'on' : '' }));
    return d;
  }

  function micErrorText(e) {
    var n = e && e.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') return 'The microphone is blocked. Click the microphone or lock icon in the address bar, choose Allow, then try again.';
    if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'No microphone was found. Plug one in, then try again.';
    if (n === 'NotReadableError') return 'Another app is using the microphone. Close it, then try again.';
    return 'The microphone could not start (' + (n || 'unknown problem') + ').';
  }

  // A live level bar for a mic, until stop() is called.
  function liveMeter(getMic) {
    var bar = el('i');
    var node = el('div', { class: 'meter' }, bar);
    var running = true;
    (function tick() {
      if (!running) return;
      var mic = getMic();
      if (mic) bar.style.width = Math.max(0, Math.min(100, (mic.readDb() + 85) / 65 * 100)) + '%';
      requestAnimationFrame(tick);
    })();
    return { node: node, stop: function () { running = false; } };
  }

  var SETUP_KEYS = ['micId', 'baselineDb', 'baselineMic', 'level', 'legMinutes'];

  // Full setup. Resolves when the teacher presses Launch (or Cancel).
  // opts.note: a line shown on the silence check (e.g. why it's needed).
  // opts.cancelable: offer Cancel, which leaves the microphone and settings as they were.
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function worldOf(app) { return app.world || QQ.worlds.get(app.data.world); }

  // The choice of world (first-run setup and teacher settings). Picking the other world saves
  // and switches the app over (main.js reloads into it); both worlds keep their progress.
  // confirmFirst: ask before switching (teacher settings, where a class may be mid-journey).
  ui.worldChoice = function (app, confirmFirst) {
    var current = worldOf(app).id;
    var box = el('div', { class: 'options two' });
    QQ.worlds.ids().forEach(function (id) {
      var wd = QQ.worlds.get(id);
      box.appendChild(el('button', { class: 'option' + (id === current ? ' on' : ''), onclick: function () {
        if (id === current) return;
        function go() {
          app.data.world = id;
          app.save(true);
          if (app.switchWorld) app.switchWorld(id);
        }
        if (confirmFirst) ui.confirm('Switch to ' + wd.title + '? Both worlds keep their progress: you can switch back any time.', 'Switch ' + wd.icon).then(function (yes) { if (yes) go(); });
        else go();
      } }, el('span', { class: 'ic', text: wd.icon }), el('b', { text: wd.title }), el('small', { text: wd.blurb })));
    });
    return box;
  };

  function run(app, startAt, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var m = ui.modal({});
      var card = m.card;
      var mic = app.mic && app.mic.isLive() ? app.mic : null;  // a dead mic is reopened
      var meter = null;
      var settings = app.data.settings;
      var w = worldOf(app).words, listener = w.listener;
      var STEPS = 5;
      var finished = false;
      var before = { simulate: app.simulate.on, settings: {} };
      SETUP_KEYS.forEach(function (k) { before.settings[k] = settings[k]; });

      // Replace the card's contents; a level bar on the old screen stops, one on the new screen runs.
      function show(nodes, newMeter) {
        if (finished) return;
        if (meter) meter.stop();
        meter = newMeter || null;
        ui.clear(card);
        nodes.forEach(function (n) { if (n) card.appendChild(n); });
        if (opts.cancelable) card.appendChild(el('div', { class: 'row end' }, el('button', { class: 'link', text: 'Cancel', onclick: cancel })));
      }

      // A microphone this setup opened and won't keep.
      function drop(m2) { if (m2 && m2 !== app.mic) m2.stop(); }

      function finish() {
        finished = true;
        micStep.token = null;    // a microphone still opening is stopped when it arrives
        if (meter) meter.stop();
        m.close();
        resolve();
      }

      // The simulator never touches the real microphone's calibration.
      function useSim() { app.useSimulator(true); levelStep(); }

      function welcome() {
        micStep.token = null;
        show([
          el('h1', { class: 'title-glow', text: 'Quiet Quest' }),
          el('h2', { text: w.setupTitle }),
          el('p', { text: w.setupIntro }),
          el('p', { class: 'fine', text: 'Choose your adventure (you can switch later in the teacher settings):' }),
          ui.worldChoice(app, false),
          el('p', { class: 'fine', text: '🔒 Everything stays on this computer. The microphone only measures how loud the room is. Nothing is recorded or sent anywhere.' }),
          el('div', { class: 'row' },
            el('button', { class: 'btn big go', text: 'Set up the microphone 🎤', onclick: micStep }),
            el('button', { class: 'link', text: 'Try it without a microphone', onclick: useSim }))
        ]);
      }

      function micStep() {
        if (!QQ.mic.supported()) {
          show([dots(STEPS, 1), el('h2', { text: 'Microphone' }),
            el('p', { text: 'This browser can’t use a microphone on this page. Chrome or Edge work best.' }),
            el('div', { class: 'row' }, el('button', { class: 'btn', text: 'Use the noise simulator instead', onclick: useSim }))]);
          return;
        }
        show([dots(STEPS, 1), el('h2', { text: 'Microphone' }), el('p', { text: 'Your browser will ask to use the microphone. Click “Allow”.' }),
          el('p', { class: 'fine', text: 'No question popped up? Look for a microphone icon in the address bar.' }),
          el('div', { class: 'row' },
            el('button', { class: 'btn ghost small', text: '← Back', onclick: welcome }),
            el('button', { class: 'link', text: 'Use the noise simulator instead', onclick: useSim }))]);
        var token = {};
        micStep.token = token;
        var open = mic ? Promise.resolve(mic) : QQ.mic.open(settings.micId);
        open.then(function (opened) {
          if (micStep.token !== token) { drop(opened); return null; }
          mic = opened;
          app.useSimulator(false);
          return QQ.mic.listDevices();
        }).then(function (devices) {
          if (!devices) return;
          // Only the latest pick survives: one that arrives after a newer pick is stopped.
          var select = el('select', { onchange: function () {
            var id = select.value, pick = {};
            micStep.token = pick;
            drop(mic);
            mic = null;
            QQ.mic.open(id).then(function (m2) {
              if (micStep.token !== pick) { drop(m2); return; }
              mic = m2;
            }, function (e) { if (micStep.token === pick) ui.toast(micErrorText(e), 5000); });
          } });
          devices.forEach(function (d) { select.appendChild(el('option', { value: d.deviceId, text: d.label, selected: d.deviceId === mic.deviceId })); });
          var bar = liveMeter(function () { return mic; });
          show([dots(STEPS, 1), el('h2', { text: 'Microphone' }),
            el('label', { class: 'field', text: 'Which microphone should ' + listener + ' listen to?' }), select,
            el('p', { class: 'fine', text: 'Say something: the bar should move.' }), bar.node,
            el('div', { class: 'row end' }, el('button', { class: 'btn go', text: 'Next →', onclick: silenceStep }))], bar);
        }).catch(function (e) {
          if (micStep.token !== token) return;
          show([dots(STEPS, 1), el('h2', { text: 'Microphone' }), el('p', { text: micErrorText(e) }),
            el('div', { class: 'row' },
              el('button', { class: 'btn', text: 'Try again', onclick: micStep }),
              el('button', { class: 'btn ghost', text: 'Use the noise simulator instead', onclick: useSim }))]);
        });
      }

      function silenceStep() {
        if (!mic || !mic.isLive()) { mic = null; micStep(); return; }
        var startBtn = el('button', { class: 'btn big go', text: 'Start the silence check', onclick: go });
        show([dots(STEPS, 2), el('h2', { text: 'Silence check' }),
          opts.note ? el('p', { class: 'note', text: opts.note }) : null,
          el('p', { text: 'Ask everyone to be completely silent for 10 seconds. This teaches ' + listener + ' what “quiet” sounds like in your room (fans and projectors included).' }),
          el('div', { class: 'row' }, startBtn)]);
        function go() {
          var count = el('div', { class: 'countdown', text: '10' });
          var bar = liveMeter(function () { return mic; });
          show([dots(STEPS, 2), el('h2', { text: 'Shhh… listening' }), count, bar.node,
            el('p', { class: 'fine', text: 'Stay silent until the countdown ends.' })], bar);
          QQ.mic.calibrate(mic, 10, function (left) { count.textContent = String(left); }).then(function (base) {
            if (finished) return;
            if (base <= -95) {
              // Pure silence means the mic isn't delivering sound: keep the old calibration.
              show([dots(STEPS, 2), el('h2', { text: 'Hmm, we heard nothing at all' }),
                el('p', { text: 'The microphone may be muted or switched off. Check it (or pick another one), then try again.' }),
                el('div', { class: 'row end' },
                  el('button', { class: 'btn ghost', text: 'Choose another microphone', onclick: micStep }),
                  el('button', { class: 'btn go', text: 'Do it again', onclick: silenceStep }))]);
              return;
            }
            settings.baselineDb = base;
            settings.baselineMic = mic.label;
            show([dots(STEPS, 2), el('h2', { text: 'Got it! ✓' }),
              el('p', { text: cap(listener) + ' now knows what quiet sounds like in this room.' }),
              el('div', { class: 'row end' },
                el('button', { class: 'btn ghost', text: 'Do it again', onclick: silenceStep }),
                el('button', { class: 'btn go', text: 'Next →', onclick: levelStep }))]);
          });
        }
      }

      function levelStep() {
        micStep.token = null;
        var opts = el('div', { class: 'options' });
        LEVEL_INFO.forEach(function (l) {
          opts.appendChild(el('button', { class: 'option' + (settings.level === l.id ? ' on' : ''), onclick: function () {
            settings.level = l.id;
            Array.prototype.forEach.call(opts.children, function (c) { c.classList.remove('on'); });
            this.classList.add('on');
          } }, el('span', { class: 'ic', text: l.ic }), el('b', { text: l.name }), el('small', { text: l.desc })));
        });
        show([dots(STEPS, 3), el('h2', { text: 'How quiet should the class be?' }), opts,
          el('p', { class: 'fine', text: 'You can fine-tune this later in the teacher settings (press T).' }),
          el('div', { class: 'row end' }, el('button', { class: 'btn go', text: 'Next →', onclick: legStep }))]);
      }

      function legStep() {
        var chips = el('div', { class: 'chips' });
        QQ.store.LEG_MINUTES.forEach(function (min) {
          chips.appendChild(el('button', { class: 'chip' + (settings.legMinutes === min ? ' on' : ''), text: min + ' min', onclick: function () {
            settings.legMinutes = min;
            Array.prototype.forEach.call(chips.children, function (c) { c.classList.remove('on'); });
            this.classList.add('on');
          } }));
        });
        show([dots(STEPS, 4), el('h2', { text: w.howLong }),
          el('p', { text: w.howLongSub }), chips,
          el('p', { class: 'fine', text: w.stopsNote }),
          el('div', { class: 'row end' }, el('button', { class: 'btn big go', text: w.launch, onclick: launch }))]);
      }

      function launch() {
        if (mic && !app.simulate.on) { settings.micId = mic.deviceId; app.useMic(mic); }
        else drop(mic);
        app.save(true);
        finish();
      }

      function cancel() {
        drop(mic);
        SETUP_KEYS.forEach(function (k) { settings[k] = before.settings[k]; });
        if (app.simulate.on !== before.simulate) app.useSimulator(before.simulate);
        finish();
      }

      ({ welcome: welcome, mic: micStep, silence: silenceStep })[startAt || 'welcome']();
    });
  }

  // Later visits: one click to start (browsers need a click before using the mic).
  function resume(app) {
    return new Promise(function (resolve) {
      var m = ui.modal({});
      var W = worldOf(app), w = W.words, stops = W.STOPS, v = QQ.worlds.journey(app.data);
      var where = v.complete ? w.done
        : v.arrived ? w.exploring(stops[v.leg].name)
          : w.nextStop + ': ' + stops[v.leg].name + ' (' + Math.floor(v.progress * 100) + '% of the way)';
      var msg = el('p', { class: 'fine' });
      var simBtn = el('button', { class: 'btn ghost small', text: 'Use the noise simulator instead', onclick: function () {
        app.useSimulator(true); m.close(); resolve();
      } });

      function start() {
        if (app.simulate.on) { m.close(); resolve(); return; }
        msg.textContent = 'Starting the microphone…';
        QQ.mic.open(app.data.settings.micId).then(function (mic) {
          var s = app.data.settings, cal = QQ.store.calibrationFor(s, mic.label);
          app.useMic(mic);
          m.close();
          if (cal === 'ok') { resolve(); return; }
          // A different (or never-checked) microphone needs its own silence check to judge fairly.
          var note = cal === 'otherMic'
            ? cap(w.listener) + ' is listening with “' + mic.label + '”, but it was tuned with “' + s.baselineMic + '”. A 10-second silence check keeps it fair.'
            : cap(w.listener) + ' hasn’t heard this room through a microphone yet. A 10-second silence check keeps it fair.';
          run(app, 'silence', { note: note }).then(resolve);
        }, function (e) {
          msg.textContent = micErrorText(e);
          if (!simBtn.isConnected) msg.after(simBtn);
        });
      }

      m.card.appendChild(el('h1', { class: 'title-glow', text: w.welcome }));
      m.card.appendChild(el('p', { text: where, style: { fontSize: '1.25em' } }));
      m.card.appendChild(el('div', { class: 'row' },
        el('button', { class: 'btn big go', text: app.simulate.on ? 'Continue (simulator) ' + w.goIcon : w.startListening, onclick: start })));
      m.card.appendChild(msg);
      m.card.appendChild(el('div', { class: 'row' },
        el('button', { class: 'link', text: 'Run the silence check again', onclick: function () { m.close(); run(app, 'mic').then(resolve); } }),
        el('button', { class: 'link', text: 'Full setup', onclick: function () { m.close(); run(app, 'welcome').then(resolve); } }),
        app.simulate.on ? null : el('button', { class: 'link', text: 'Use the noise simulator', onclick: function () { app.useSimulator(true); m.close(); resolve(); } })));
    });
  }

  ui.setup = { run: run, resume: resume, micErrorText: micErrorText, liveMeter: liveMeter };
})(globalThis.QQ = globalThis.QQ || {});
