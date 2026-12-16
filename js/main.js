// Quiet Quest — wires the microphone, noise rules, voyage, 3D scenes and UI together.
(function (QQ) {
  var W = null, STOPS = null;   // the current world and its stops (set when the save is loaded)
  var ui = QQ.ui;
  var SAVE_EVERY = 5;          // seconds between progress saves
  var CHEER_PAUSE = 3;         // seconds of extra listening pause after a celebration
  var SIM_BASE = -60;           // the simulator's pretend room; never stored as a real calibration

  var flags = {};
  location.hash.slice(1).split('&').forEach(function (f) { if (f) flags[f] = true; });

  var app = QQ.app = {
    data: null, mic: null, world: null,
    simulate: { on: false, relDb: 4 },
    // boot | travel | arriving (diving at the planet) | covered (inside the clouds) | surface
    // | leaving (taking off) | departing (climbing away into space). Only 'travel' listens.
    mode: 'boot',
    paused: false,
    suspendedUntil: 0,
    status: 'orbit',
    relDb: null
  };

  var storage = (function () {
    try { window.localStorage.setItem('quietquest.test', '1'); window.localStorage.removeItem('quietquest.test'); return window.localStorage; }
    catch (e) {
      var mem = {};
      setTimeout(function () { ui.toast('This browser won’t let Quiet Quest save. Use “Save backup file” in teacher settings before closing.', 6000); }, 1500);
      return { getItem: function (k) { return mem[k] || null; }, setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; } };
    }
  })();

  var renderer = null, travel = null, surface = null, hud = null, arrivalCard = null;
  var quality = null;      // the graphics safety net (QQ.quality), for worlds that support levels
  var meter = QQ.noise.createMeter(2), judge = QQ.noise.createJudge(4), deadMic = QQ.noise.createDeadDetector(3);
  var lastFrame = performance.now(), sinceSave = 0, dirty = false, quietAccum = 0, saveWarned = false;
  var erasing = false, celebrating = 0;
  var sights = null, sightBanner = { text: '', until: 0 };   // sights along the way (worlds that have them)
  var lastEnc = null, encBanner = { text: '', until: 0 };   // enemies on the road (worlds that have them)
  var approach = 0;
  var view = 'travel';         // which 3D scene is on screen: 'travel' or 'surface'
  var seq = null;              // the space side of a landing or take-off: { kind, tl, t }
  var reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(flags.reduced || (reducedMotion && reducedMotion.matches)); }   // #reduced: dev switch
  // Bumped when a new voyage starts or a backup is loaded. Timers and fades started
  // for the old place compare their number and do nothing once it has moved on.
  var place = 0;
  var fades = 0, otherTabWarnedAt = -Infinity;

  // ---------- saving ----------
  app.save = function (force) {
    dirty = true;
    if (force) flush();
  };
  function flush() {
    if (erasing) return;          // "Erase everything" must not be undone by the save on reload
    dirty = false;
    sinceSave = 0;
    if (!QQ.store.save(storage, app.data) && !saveWarned) {
      saveWarned = true;
      ui.toast('Couldn’t save: browser storage is full or blocked. Save a backup file from teacher settings.', 6000);
    }
  }

  // ---------- microphone / simulator ----------
  app.useMic = function (mic) {
    if (app.mic && app.mic !== mic) app.mic.stop();
    app.mic = mic;
    meter.reset();
    deadMic.reset();
    mic.onEnded(function () { if (app.mic === mic) ui.toast('🎤 The microphone was disconnected. Press T to choose another one.', 6000); });
  };
  app.useSimulator = function (on) {
    app.simulate.on = !!on;
    meter.reset();
    deadMic.reset();
    judge.reset();
  };
  app.currentRelDb = function () { return app.relDb; };
  app.journey = function () { return QQ.worlds.journey(app.data, W.id); };
  // Into the other world: save (both worlds keep their progress) and start afresh in it.
  app.switchWorld = function (id) {
    if (QQ.worlds.IDS.indexOf(id) < 0) return;
    place++;                      // nothing from this world finishes after the switch
    seq = null;
    app.mode = 'covered';         // and nothing steps in the frames before the page unloads
    app.data.world = id;
    flush();
    location.reload();
  };
  app.rankNames = function () { return W.ranks.map(function (r) { return r.name; }); };
  // What the ship can hear right now: 'ok', or why not ('none', 'lost', 'silent', 'uncalibrated').
  // Only 'ok' moves the ship; every other state holds it where it is.
  function listen(t) {
    if (app.simulate.on) return { state: 'ok', db: SIM_BASE + app.simulate.relDb, base: SIM_BASE };
    var mic = app.mic;
    if (!mic) return { state: 'none' };
    if (!mic.isLive()) return { state: 'lost' };
    var db = mic.readDb();
    if (deadMic.push(db, t) || mic.isMuted()) return { state: 'silent' };
    var s = app.data.settings;
    if (QQ.store.calibrationFor(s, mic.label) !== 'ok') return { state: 'uncalibrated' };
    return { state: 'ok', db: db, base: s.baselineDb };
  }
  var MIC_BANNERS = {
    none: '🎤 No microphone: press T to set one up',
    lost: '🎤 Microphone disconnected: press T to fix',
    silent: '🎤 The microphone hears nothing. Is it muted? Press T to check',
    uncalibrated: '🎤 New microphone: press T and run the silence check'
  };
  function legSeconds() { return flags.fast ? 15 : app.data.settings.legMinutes * 60; }
  function relThreshold() { var s = app.data.settings; return QQ.noise.LEVELS[s.level] + s.fineTune; }

  // ---------- actions ----------
  app.togglePause = function () {
    if (app.mode !== 'travel') return;
    app.paused = !app.paused;
    meter.reset();   // the teacher's talking while paused shouldn't count after resuming
    judge.reset();
  };
  app.runSetup = function (step) {
    var wasPaused = app.paused;
    app.paused = true;
    return ui.setup.run(app, step, { cancelable: true }).then(function () {
      app.paused = wasPaused;
      meter.reset();
      judge.reset();
    });
  };
  app.celebrateAward = function (result) {
    celebrating++;
    app.suspendedUntil = Infinity;
    var s = result.student, n = result.stars;
    var rank = QQ.crew.rankFor(n, app.rankNames()), next = rank.next;
    var opts = result.rankedUp
      ? { icon: W.ranks[rank.index].icon || '🌟', title: s.name + ' is now a ' + rank.name + '!', subtitle: '⭐ ' + n + ' stars', big: true }
      : { icon: '⭐', title: s.name + ' earned a star!',
        subtitle: (result.student.stars[n - 1].reason ? result.student.stars[n - 1].reason + ' · ' : '') + n + (n === 1 ? ' star' : ' stars') +
          (next ? ' · ' + (next.min - n) + ' more to ' + next.name : '') };
    ui.celebrate(opts).then(function () {
      celebrating--;
      if (celebrating === 0) cheerPause();  // overlapping celebrations: listen again only after the last one
    });
  };
  app.downloadBackup = function () {
    var blob = new Blob([QQ.store.toBackup(app.data)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = ui.el('a', { href: url, download: 'quiet-quest-backup-' + QQ.store.dayKey(new Date()) + '.json' });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  };
  app.replaceData = function (data) {
    app.data = QQ.store.mergeBackup(app.data, data);
    QQ.sfx.setMuted(data.settings.muted);
    flush();
    enterCurrentPlace();
  };
  app.newVoyage = function () {
    place++;
    seq = null;
    if (app.mode !== 'travel') app.mode = 'covered';   // any landing or take-off is off; hold still under the fade
    app.data[W.journeyKey] = QQ.voyage.newVoyage(app.journey().number + 1, QQ.rng.randomSeed());
    flush();
    if (arrivalCard) { arrivalCard.close(); arrivalCard = null; }
    fadeTo(function () { if (surface) surface.clear(); goTravel(); });
  };
  app.eraseAll = function () {
    erasing = true;
    storage.removeItem(QQ.store.KEY);
    location.hash = '';
    location.reload();
  };
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
  }

  function cheerPause() {
    if (celebrating) return;
    app.suspendedUntil = performance.now() / 1000 + CHEER_PAUSE;
    meter.reset();
    judge.reset();
  }

  // ---------- cloud cover ----------
  // A full-screen layer of planet-tinted clouds. A scene is swapped only while it is fully opaque.
  var coverEl = null, coverShown = -1;
  function cover(opacity, tint, dark) {
    if (!coverEl) coverEl = document.getElementById('clouds');
    if (!coverEl) return;
    if (tint) coverEl.style.setProperty('--tint', tint);
    if (dark !== undefined) coverEl.classList.toggle('dark', !!dark);   // a dark gateway instead of clouds
    opacity = Math.round(Math.max(0, Math.min(1, opacity)) * 100) / 100;
    if (opacity === coverShown) return;
    coverShown = opacity;
    coverEl.style.opacity = opacity;
    coverEl.style.visibility = opacity > 0 ? 'visible' : 'hidden';
    coverEl.style.setProperty('--zoom', reduced() ? '1' : (1 + opacity * 0.5).toFixed(3));   // no fly-through zoom with reduced motion
  }
  // Runs fn after the browser has painted at least one frame (so the cover is really up).
  function afterPaint(fn) {
    var at = place;
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (at === place) fn(); }); });
  }

  // ---------- places ----------
  function fadeTo(fn) {
    var f = document.getElementById('fade'), at = place, mine = ++fades;
    f.classList.add('on');
    setTimeout(function () {
      if (at === place) fn();
      setTimeout(function () { if (mine === fades) f.classList.remove('on'); }, 80);
    }, 650);
  }

  // Into space for the current leg. departFrom (a stop index) plays the climb away from that planet first.
  function goTravel(departFrom) {
    var v = app.journey();
    view = 'travel';
    approach = 0;
    meter.reset();
    judge.reset();
    if (travel) travel.setStop(v.leg);
    if (sights) {
      sights.setLeg(W.sights.forLeg(v.seed, v.leg));
      if (travel) travel.clearSight();
    }
    sightBanner.until = 0;
    encBanner.until = 0;
    lastEnc = null;
    hud.showTravel(true);
    if (travel && departFrom !== undefined) {
      travel.depart(departFrom);
      app.mode = 'departing';
      seq = { kind: 'departure', tl: W.timeline('departure', reduced()), t: 0 };
    } else {
      if (travel) travel.depart(null);
      app.mode = 'travel';
      seq = null;
      cover(0);
    }
  }

  // Take off from this planet, climb into the clouds, and come out in space on the way to the next stop.
  function leave(fromLeg) {
    var at = place;
    if (!renderer) {
      fadeTo(function () { if (surface) surface.clear(); goTravel(); cheerPause(); });
      return;
    }
    app.mode = 'leaving';
    var c0 = W.cover('takeoff', { name: '', p: 0, done: false }, STOPS[fromLeg]);
    cover(0, c0.tint, c0.dark);
    surface.takeOff(reduced(), function () {
      if (at !== place) return;
      app.mode = 'covered';
      cover(1);
      afterPaint(function () {
        surface.clear();
        goTravel(fromLeg);
      });
    });
  }

  // landing: play the descent through the clouds (the cover is up when this is called).
  function land(isNew, landing) {
    var v = app.journey(), leg = v.leg, at = place;
    var items = W.discover(app.data, v, leg);
    flush();
    app.mode = 'surface';
    seq = null;
    hud.showTravel(false);
    var isFinal = leg === STOPS.length - 1;
    var args = W.surfaceArgs(items, leg, v);
    var landed;
    if (surface && landing) {
      view = 'surface';
      landed = new Promise(function (resolve) {
        surface.enter(leg, args, { landing: true, reduced: reduced(), on: function (ev) {
          if (at !== place) return;
          if (ev === 'touchdown' && isNew && !isFinal) QQ.sfx.play('arrive');
          if (ev === 'landed') resolve();
        } });
      });
    } else {
      if (surface) { view = 'surface'; surface.enter(leg, args); }
      cover(0);
      if (isNew && !isFinal) QQ.sfx.play('arrive');
      landed = Promise.resolve();
    }
    landed.then(function () {
      if (at !== place) return;
      var big = isNew && isFinal
        ? ui.celebrate({ icon: '🏆', title: W.words.finaleTitle, subtitle: W.words.finaleSub(STOPS[leg].name), big: true, sound: 'finale' })
        : Promise.resolve();
      big.then(function () { setTimeout(showCard, landing ? 900 : isNew && !isFinal ? 2200 : 600); });
    });
    function showCard() {
      if (at !== place) return;   // a new voyage or a backup took over meanwhile
      if (arrivalCard) arrivalCard.close();
      var card = arrivalCard = ui.arrival.show(W.card(leg, items, isFinal, v));
      card.done.then(function (choice) {
        if (at !== place) return;
        if (arrivalCard === card) arrivalCard = null;
        if (choice === 'newVoyage') {     // after the finale: a fresh voyage, taking off from here
          app.data[W.journeyKey] = QQ.voyage.newVoyage(app.journey().number + 1, QQ.rng.randomSeed());
        } else {
          QQ.voyage.continueVoyage(app.journey(), STOPS.length);
        }
        flush();
        leave(leg);
      });
    }
  }

  function beginArrival() {
    flush();
    app.mode = 'arriving';
    if (travel && sights) travel.clearSight();
    sightBanner.until = 0;
    encBanner.until = 0;
    if (!renderer) { land(true); return; }
    seq = { kind: 'entry', tl: W.timeline('entry', reduced()), t: 0 };
    approach = 0;
  }

  // Steps the space side of a landing (the dive) or a take-off (the climb away).
  function stepSequence(dt) {
    if (!seq) return;
    seq.t += dt;
    var ph = QQ.timeline.phaseAt(seq.tl, seq.t), stop = STOPS[app.journey().leg];
    if (seq.kind === 'entry') {
      approach = ph.name === seq.tl.phases[0].name && !ph.done ? ph.p : 1;   // the first phase is the approach
      var c = W.cover('entry', ph, stop);
      cover(c.opacity, c.tint, c.dark);
      if (ph.done) {
        seq = null;
        app.mode = 'covered';
        afterPaint(function () { land(true, true); });
      }
    } else if (seq.kind === 'departure') {
      cover(W.cover('departure', ph).opacity);
      if (ph.done) {
        seq = null;
        app.mode = 'travel';
        cover(0);
        cheerPause();    // let the class cheer before listening again
      }
    }
  }

  function enterCurrentPlace() {
    var v = app.journey();
    place++;
    seq = null;
    hud.setVisible(true);
    if (arrivalCard) { arrivalCard.close(); arrivalCard = null; }
    if (v.complete) { v.complete = false; v.arrived = true; v.leg = STOPS.length - 1; }
    if (v.arrived) land(false);
    else { if (surface) surface.clear(); goTravel(); }
  }

  // ---------- main loop ----------
  function frame(now) {
    requestAnimationFrame(frame);
    var rawDt = (now - lastFrame) / 1000;
    var dt = Math.min(QQ.voyage.MAX_DT, Math.max(0, rawDt));
    lastFrame = now;
    if (quality && renderer) {
      var lowered = quality.sample(rawDt);
      if (lowered) applyQuality();
    }
    var t = now / 1000;
    var v = app.journey(), s = app.data.settings;

    var heard = listen(t);
    var ok = heard.state === 'ok';
    if (ok) {
      meter.push(heard.db, t);
      var level = meter.level();
      app.relDb = level === null ? null : level - heard.base;
    } else {
      app.relDb = null;
    }

    var status;
    if (app.mode === 'boot') status = 'orbit';
    else if (app.mode !== 'travel') status = 'landed';
    else if (!ok) status = 'nomic';
    else if (t < app.suspendedUntil) { status = 'cheer'; judge.reset(); }
    else status = judge.update(dt, app.relDb !== null && app.relDb > relThreshold(), app.paused);
    app.status = status;

    var enc = null;
    if (app.mode === 'travel') {
      var res = QQ.voyage.step(v, status === 'quiet' || status === 'drifting' ? status : 'orbit', dt, legSeconds(),
        W.floor ? W.floor(v) : 0);
      dirty = dirty || status === 'quiet' || status === 'drifting';
      if (status === 'quiet' && !app.simulate.on) {   // pretend quiet doesn't count in the stats
        quietAccum += dt;
        if (quietAccum >= 10) { QQ.store.addQuietSeconds(app.data, new Date(), quietAccum); quietAccum = 0; }
      }
      var seen = sights ? sights.update(v.progress) : null;       // a wonder earned by reaching its mark
      if (seen && travel) {
        travel.startSight(seen);
        var sd = W.sights.SIGHTS[seen];
        sightBanner = { text: sd.icon + ' ' + sd.text, until: t + 7 };
      }
      // Someone naughty on the road: say who when they appear, and cheer each one won over.
      if (W.won) {
        var wins = W.won(app.data, v);
        if (wins.length) { encBanner = { text: wins[wins.length - 1], until: t + 6 }; dirty = true; }
      }
      enc = W.encounter ? W.encounter(v) : null;
      if (enc && (!lastEnc || lastEnc.slot !== enc.slot)) encBanner = { text: W.meetText(enc), until: t + 7 };
      lastEnc = enc;
      if (res.arrivedAt !== null) beginArrival();
    }

    var shown = app.mode === 'departing' ? 'launch' : status;
    if (enc && status === 'quiet') shown = 'charm';
    else if (enc && status === 'drifting') shown = 'mischief';
    hud.update({ status: shown, relDb: app.relDb, relThreshold: relThreshold(), fraction: v.progress, leg: v.leg,
      complete: v.complete, paused: app.paused, simulated: app.simulate.on });
    hud.foe(enc && W.foePanel ? W.foePanel(enc) : null);
    if (app.mode === 'travel' && app.paused) hud.banner(W.words.pausedBanner);
    else if (app.mode === 'travel' && status === 'nomic') hud.banner(MIC_BANNERS[heard.state], true);
    else if (app.mode === 'travel' && t < encBanner.until) hud.banner(encBanner.text);
    else if (app.mode === 'travel' && t < sightBanner.until) hud.banner(sightBanner.text);
    else hud.banner('');

    var departing = seq && seq.kind === 'departure' ? Math.min(1, (seq.t + dt) / seq.tl.total) : null;
    stepSequence(dt);
    if (renderer) {
      if (view === 'surface') {
        surface.update(dt, t);
        var sp = surface.phase();     // the clouds part as we land, and close in as we climb away
        if (sp && (sp.kind === 'intro' || sp.kind === 'takeoff')) cover(W.cover(sp.kind, sp).opacity);
        renderer.render(surface.scene, surface.camera);
      } else {
        travel.update(dt, t, { status: status, fraction: v.progress, legSeconds: legSeconds(), approach: app.mode === 'travel' ? 0 : approach,
          depart: departing, gentle: reduced(), encounter: enc });
        renderer.render(travel.scene, travel.camera);
      }
    }

    sinceSave += dt;
    if (dirty && sinceSave >= SAVE_EVERY) flush();
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    if (!renderer) return;
    renderer.setSize(w, h, false);
    travel.resize(w, h);
    surface.resize(w, h);
  }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.isComposing) return;
    if (e.key === 'Escape') { ui.closeTopModal(); return; }   // works from a text box too
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (ui.anyModalOpen() || app.mode === 'boot') return;
    var k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); app.togglePause(); }
    else if (k === 'c') ui.crew.open(app);
    else if (k === 'g') W.openCollection(app);
    else if (k === 't') ui.teacher.open(app);
    else if (k === 'f') toggleFullscreen();
  }

  // Two open copies of Quiet Quest save over each other: tell the teacher (at most once a minute).
  function onStorage(e) {
    if (e.key !== null && e.key !== QQ.store.KEY) return;
    var now = performance.now();
    if (now - otherTabWarnedAt < 60000) return;
    otherTabWarnedAt = now;
    ui.toast('Quiet Quest is open in another tab or window. Close the others: each one saves over the other’s progress.', 8000);
  }

  function init() {
    var unreadable = false;
    app.data = QQ.store.load(storage, function () { unreadable = true; });
    if (unreadable) {
      setTimeout(function () { ui.toast('Quiet Quest couldn’t read its saved data, so it started fresh. Have a backup? Press T, then “Load backup file”.', 10000); }, 1500);
    }
    QQ.sfx.setMuted(app.data.settings.muted);
    W = app.world = QQ.worlds.get(app.data.world);
    STOPS = W.STOPS;
    if (W.sights) sights = W.sights.createTracker();
    document.body.setAttribute('data-world', W.id);
    hud = ui.hud.create(ui.root(), W, {
      togglePause: app.togglePause,
      crew: function () { if (!ui.anyModalOpen()) ui.crew.open(app); },
      guide: function () { if (!ui.anyModalOpen()) W.openCollection(app); },
      teacher: function () { if (!ui.anyModalOpen()) ui.teacher.open(app); },
      fullscreen: toggleFullscreen
    });
    hud.setVisible(false);
    var prepared = null;
    if (W.prepare) prepared = prepareWorld();     // the knight world loads its models first
    else {
      try {
        renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        travel = W.createTravel(renderer);
        surface = W.createSurface(renderer);
        travel.setStop(app.journey().leg);
      } catch (e) {
        renderer = null;
        ui.toast('3D graphics aren’t available in this browser. Try Chrome or Edge with hardware acceleration on.', 8000);
      }
    }
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
    window.addEventListener('pagehide', flush);
    window.addEventListener('storage', onStorage);
    requestAnimationFrame(frame);

    var ready;
    if (flags.demo) {
      app.useSimulator(true);
      ready = Promise.resolve();
    } else if (QQ.store.calibrationFor(app.data.settings) === 'missing') {
      ready = ui.setup.run(app);          // never set up with a real microphone yet
    } else {
      ready = ui.setup.resume(app);
    }
    ready.then(function () { QQ.sfx.unlock(); });    // straight after the Start click (Safari needs the click)
    (prepared ? Promise.all([ready, prepared]) : ready).then(function () {
      enterCurrentPlace();
    });
  }

  function applyQuality() {
    W.applyQuality(quality.level, renderer, [travel, surface]);
    resize();                      // a new pixel ratio takes effect on the next setSize
  }

  // Teacher settings: 'auto' | 'high' | 'standard'.
  app.setGraphics = function (choice) {
    app.data.settings.graphics = choice;
    app.save(true);
    if (quality && renderer) { quality.force(choice); applyQuality(); }
  };
  app.graphicsLevel = function () { return quality ? quality.level : null; };

  // For a world with models to load: the 3D views are made (and `renderer` set) only once they're in.
  // A note stays up while they load; after 30 s (a slow or broken network) the world goes ahead
  // with its simpler, code-built scenery. #nomodels tries that straight away.
  var MODEL_WAIT = 30000;
  function prepareWorld() {
    var note = null, timers = [];
    function say(text) {
      if (!note) { note = ui.el('div', { class: 'toast', role: 'status' }); ui.root().appendChild(note); }
      note.textContent = text;
    }
    timers.push(setTimeout(function () { say(W.icon + ' Getting everything ready…'); }, 800));
    timers.push(setTimeout(function () { say(W.icon + ' Still getting everything ready… (a slow network can take a little while)'); }, 8000));
    return QQ.deadline(W.prepare(), flags.nomodels ? 0 : MODEL_WAIT).then(function (r) {
      timers.forEach(clearTimeout);
      if (note) note.remove();
      if (!r.done) {
        if (W.abandonPrepare) W.abandonPrepare();
        ui.toast(W.icon + ' The detailed scenery didn’t arrive in time, so today it’s a simpler version. Reloading the page tries again.', 8000);
      }
      try {
        var r = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true, powerPreference: 'high-performance' });
        r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        travel = W.createTravel(r);
        surface = W.createSurface(r);
        travel.setStop(app.journey().leg);
        renderer = r;
        if (W.applyQuality) {
          var g = app.data.settings.graphics;
          quality = QQ.quality.create({ forced: g === 'auto' ? null : g });
          applyQuality();
        }
      } catch (e) {
        renderer = null;
        ui.toast('3D graphics aren’t available in this browser. Try Chrome or Edge with hardware acceleration on.', 8000);
      }
      resize();
    });
  }

  init();
})(globalThis.QQ = globalThis.QQ || {});
