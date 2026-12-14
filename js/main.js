// Quiet Quest — wires the microphone, noise rules, voyage, 3D scenes and UI together.
(function (QQ) {
  var STOPS = QQ.space.STOPS;
  var ui = QQ.ui;
  var SAVE_EVERY = 5;          // seconds between progress saves
  var CHEER_PAUSE = 3;         // seconds of extra listening pause after a celebration
  var RANK_ICONS = ['🧑‍🚀', '🧭', '🛩️', '🎖️', '👑'];
  var SIM_BASE = -60;           // the simulator's pretend room; never stored as a real calibration

  var flags = {};
  location.hash.slice(1).split('&').forEach(function (f) { if (f) flags[f] = true; });

  var app = QQ.app = {
    data: null, mic: null,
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
  var meter = QQ.noise.createMeter(2), judge = QQ.noise.createJudge(4), deadMic = QQ.noise.createDeadDetector(3);
  var lastFrame = performance.now(), sinceSave = 0, dirty = false, quietAccum = 0, saveWarned = false;
  var erasing = false, celebrating = 0;
  var sights = QQ.space.createSightTracker(), sightBanner = { text: '', until: 0 };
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
    var next = result.rank.next;
    var opts = result.rankedUp
      ? { icon: RANK_ICONS[result.rank.index] || '🌟', title: s.name + ' is now a ' + result.rank.name + '!', subtitle: '⭐ ' + n + ' stars', big: true }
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
    var v = QQ.voyage.newVoyage(app.data.voyage.number + 1, QQ.rng.randomSeed());
    app.data.voyage = v;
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
  function cover(opacity, tint) {
    if (!coverEl) coverEl = document.getElementById('clouds');
    if (!coverEl) return;
    if (tint) coverEl.style.setProperty('--tint', tint);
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
    view = 'travel';
    approach = 0;
    meter.reset();
    judge.reset();
    if (travel) travel.setStop(app.data.voyage.leg);
    sights.setLeg(QQ.space.sightsForLeg(app.data.voyage.seed, app.data.voyage.leg));
    if (travel) travel.clearSight();
    sightBanner.until = 0;
    hud.showTravel(true);
    if (travel && departFrom !== undefined) {
      travel.depart(departFrom);
      app.mode = 'departing';
      seq = { kind: 'departure', tl: QQ.space.timeline('departure', reduced()), t: 0 };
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
    cover(0, STOPS[fromLeg].fog);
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
    var v = app.data.voyage, leg = v.leg, at = place;
    var species = QQ.guide.discover(app.data, v.number, v.seed, leg, QQ.space.speciesCount(leg));
    flush();
    app.mode = 'surface';
    seq = null;
    hud.showTravel(false);
    var isFinal = leg === STOPS.length - 1;
    var seeds = species.map(function (s) { return s.seed; });
    var landed;
    if (surface && landing) {
      view = 'surface';
      landed = new Promise(function (resolve) {
        surface.enter(leg, seeds, { landing: true, reduced: reduced(), on: function (ev) {
          if (at !== place) return;
          if (ev === 'touchdown' && isNew && !isFinal) QQ.sfx.play('arrive');
          if (ev === 'landed') resolve();
        } });
      });
    } else {
      if (surface) { view = 'surface'; surface.enter(leg, seeds); }
      cover(0);
      if (isNew && !isFinal) QQ.sfx.play('arrive');
      landed = Promise.resolve();
    }
    landed.then(function () {
      if (at !== place) return;
      var big = isNew && isFinal
        ? ui.celebrate({ icon: '🏆', title: 'Mission complete!', subtitle: 'Your quiet crew flew all the way to ' + STOPS[leg].name + '!', big: true, sound: 'finale' })
        : Promise.resolve();
      big.then(function () { setTimeout(showCard, landing ? 900 : isNew && !isFinal ? 2200 : 600); });
    });
    function showCard() {
      if (at !== place) return;   // a new voyage or a backup took over meanwhile
      if (arrivalCard) arrivalCard.close();
      var card = arrivalCard = ui.arrival.show({ stopIndex: leg, species: species, isFinal: isFinal });
      card.done.then(function (choice) {
        if (at !== place) return;
        if (arrivalCard === card) arrivalCard = null;
        if (choice === 'newVoyage') {     // after the finale: a fresh voyage, taking off from here
          app.data.voyage = QQ.voyage.newVoyage(app.data.voyage.number + 1, QQ.rng.randomSeed());
        } else {
          QQ.voyage.continueVoyage(app.data.voyage, STOPS.length);
        }
        flush();
        leave(leg);
      });
    }
  }

  function beginArrival() {
    flush();
    app.mode = 'arriving';
    if (travel) travel.clearSight();
    sightBanner.until = 0;
    if (!renderer) { land(true); return; }
    seq = { kind: 'entry', tl: QQ.space.timeline('entry', reduced()), t: 0 };
    approach = 0;
  }

  // Steps the space side of a landing (the dive) or a take-off (the climb away).
  function stepSequence(dt) {
    if (!seq) return;
    seq.t += dt;
    var ph = QQ.space.phaseAt(seq.tl, seq.t), stop = STOPS[app.data.voyage.leg];
    if (seq.kind === 'entry') {
      approach = ph.name === 'dive' ? ph.p : 1;
      if (ph.name === 'atmosphere') cover(0.55 * ph.p, stop.fog);
      else if (ph.name === 'clouds' || ph.done) cover(ph.done ? 1 : 0.55 + 0.45 * ph.p, stop.fog);
      if (ph.done) {
        seq = null;
        app.mode = 'covered';
        afterPaint(function () { land(true, true); });
      }
    } else if (seq.kind === 'departure') {
      cover(ph.name === 'clearing' ? 1 - ph.p : 0);
      if (ph.done) {
        seq = null;
        app.mode = 'travel';
        cover(0);
        cheerPause();    // let the class cheer before listening again
      }
    }
  }

  function enterCurrentPlace() {
    var v = app.data.voyage;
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
    var dt = Math.min(QQ.voyage.MAX_DT, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    var t = now / 1000;
    var v = app.data.voyage, s = app.data.settings;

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

    if (app.mode === 'travel') {
      var res = QQ.voyage.step(v, status === 'quiet' || status === 'drifting' ? status : 'orbit', dt, legSeconds());
      dirty = dirty || status === 'quiet' || status === 'drifting';
      if (status === 'quiet' && !app.simulate.on) {   // pretend quiet doesn't count in the stats
        quietAccum += dt;
        if (quietAccum >= 10) { QQ.store.addQuietSeconds(app.data, new Date(), quietAccum); quietAccum = 0; }
      }
      var seen = sights.update(v.progress);       // a wonder earned by reaching its mark
      if (seen && travel) {
        travel.startSight(seen);
        var sd = QQ.space.SIGHTS[seen];
        sightBanner = { text: sd.icon + ' ' + sd.text, until: t + 7 };
      }
      if (res.arrivedAt !== null) beginArrival();
    }

    hud.update({ status: app.mode === 'departing' ? 'launch' : status, relDb: app.relDb, relThreshold: relThreshold(), fraction: v.progress, leg: v.leg,
      complete: v.complete, paused: app.paused, simulated: app.simulate.on });
    if (app.mode === 'travel' && app.paused) hud.banner('🛰️ In orbit: press Space to fly on');
    else if (app.mode === 'travel' && status === 'nomic') hud.banner(MIC_BANNERS[heard.state], true);
    else if (app.mode === 'travel' && t < sightBanner.until) hud.banner(sightBanner.text);
    else hud.banner('');

    var departing = seq && seq.kind === 'departure' ? Math.min(1, (seq.t + dt) / seq.tl.total) : null;
    stepSequence(dt);
    if (renderer) {
      if (view === 'surface') {
        surface.update(dt, t);
        var sp = surface.phase();     // the clouds part as we land, and close in as we climb away
        if (sp && sp.kind === 'intro') cover(sp.name === 'clearing' ? 1 - sp.p : 0);
        else if (sp && sp.kind === 'takeoff') cover(sp.name === 'climb' ? sp.p : 0);
        renderer.render(surface.scene, surface.camera);
      } else {
        travel.update(dt, t, { status: status, fraction: v.progress, approach: app.mode === 'travel' ? 0 : approach,
          depart: departing, gentle: reduced() });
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
    else if (k === 'g') ui.guide.open(app);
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
    hud = ui.hud.create(ui.root(), STOPS, {
      togglePause: app.togglePause,
      crew: function () { if (!ui.anyModalOpen()) ui.crew.open(app); },
      guide: function () { if (!ui.anyModalOpen()) ui.guide.open(app); },
      teacher: function () { if (!ui.anyModalOpen()) ui.teacher.open(app); },
      fullscreen: toggleFullscreen
    });
    hud.setVisible(false);
    try {
      renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      travel = QQ.space.createTravel(renderer);
      surface = QQ.space.createSurface(renderer);
      travel.setStop(app.data.voyage.leg);
    } catch (e) {
      renderer = null;
      ui.toast('3D graphics aren’t available in this browser. Try Chrome or Edge with hardware acceleration on.', 8000);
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
    ready.then(function () {
      QQ.sfx.unlock();
      enterCurrentPlace();
    });
  }

  init();
})(globalThis.QQ = globalThis.QQ || {});
