// The Knight's Quest as a world: everything the app and the screens need from it.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  var LAST = K.STOPS[K.STOPS.length - 1];
  var PRINCESS = K.PRINCESS, Princess = cap(K.PRINCESS);
  // Words get a stop's display name; mid-sentence it may need its "the".
  function said(name) {
    var s = K.STOPS.filter(function (x) { return x.name === name; })[0];
    return s ? K.called(s) : name;
  }

  QQ.worlds.register({
    id: 'knight',
    title: 'Knight’s Quest',
    icon: '🏰',
    blurb: 'Ride from castle to castle in search of ' + PRINCESS + ', winning over naughty troublemakers.',
    STOPS: K.STOPS,
    journeyKey: 'quest',
    collectionKey: 'foes',
    ranks: [{ name: 'Page', icon: '📜' }, { name: 'Squire', icon: '🛡️' }, { name: 'Knight', icon: '🐴' },
      { name: 'Champion', icon: '🏅' }, { name: 'Legend', icon: '👑' }],
    words: {
      status: {
        quiet: { ic: '🐎', label: 'Galloping!', sub: 'Quiet knights = fast horse' },
        turbulence: { ic: '⚠️', label: 'Whoa there!', sub: 'A little too loud…' },
        drifting: { ic: '↩️', label: 'The horse is spooked!', sub: 'Quiet down to ride on' },
        orbit: { ic: '⛺', label: 'Resting', sub: 'Paused by your teacher' },
        cheer: { ic: '🎉', label: 'Cheer break!', sub: 'The horse is catching its breath' },
        nomic: { ic: '🎤', label: 'Microphone lost', sub: 'Teacher: press T to fix it' },
        landed: { ic: '🏰', label: 'At the castle!', sub: 'Exploring the castle' },
        launch: { ic: '🐎', label: 'Riding out!', sub: 'Back on the road' },
        charm: { ic: '🎶', label: 'Winning them over…', sub: 'Keep it quiet!' },
        mischief: { ic: '😜', label: 'More mischief!', sub: 'Too loud: they’re getting cheekier' }
      },
      mover: '🐎',
      flipMover: true,             // the horse emoji faces left; the route runs left to right
      goIcon: '🐎',
      listener: 'the knight',
      setupTitle: 'The Quest for ' + PRINCESS + ' 👑',
      setupIntro: 'Our brave knight rides on quiet! While the class works quietly, the knight gallops from castle to castle in search of ' + PRINCESS + ', winning over naughty troublemakers on the way. If it gets too noisy, the horse gets spooked and trots back.',
      welcome: 'Welcome back, brave knights!',
      exploring: function (name) { return 'You’re visiting ' + said(name) + '.'; },
      done: 'Your class found ' + PRINCESS + '! 🎉',
      nextStop: 'Next castle',
      startListening: 'Start listening 🐎',
      perStop: 'Minutes of quiet per castle',
      howLong: 'How long to each castle?',
      howLongSub: 'Minutes of quiet time the knight needs to ride from one castle to the next:',
      stopsNote: 'There are 8 castles on the way to ' + K.called(LAST) + '.',
      launch: 'Ride out! 🐎',
      pausedBanner: '⛺ Resting: press Space to ride on',
      journeyName: 'quest',
      newJourney: 'New quest',
      collection: 'Rogues’ Gallery',
      collectionShort: 'gallery',
      collectionIcon: '🖼️',
      crewWord: 'knights',
      finaleTitle: 'Quest complete!',
      finaleSub: function (name) { return 'Your quiet knights found ' + PRINCESS + ' at ' + said(name) + '!'; },
      where: function (v) {
        var s = K.STOPS[v.leg] || LAST;
        return v.complete ? 'Found ' + PRINCESS + '! 🎉' : v.arrived ? 'At ' + K.called(s)
          : 'Riding to ' + K.called(s) + ' — ' + Math.floor(v.progress * 100) + '%';
      }
    },
    timeline: K.timeline,
    // A dark gateway (riding into or out of a castle) instead of clouds.
    cover: function (kind, ph) {
      var o = 0;
      if (kind === 'entry') o = ph.done ? 1 : ph.name === 'gate' ? ph.p : 0;
      else if (kind === 'departure') o = ph.name === 'clearing' && !ph.done ? 1 - ph.p : 0;
      else if (kind === 'intro') o = ph.name === 'clearing' ? 1 - ph.p : 0;
      else if (kind === 'takeoff') o = ph.name === 'gate' ? ph.p : 0;
      return { opacity: o, tint: undefined, dark: true };
    },
    // Loads the premade models first (a missing pack falls back to code-built scenery).
    prepare: function () {
      return K.assets.load().catch(function (e) { console.warn('Knight models not loaded:', e && e.message); });
    },
    abandonPrepare: function () { K.assets.abandon(); },
    // Graphics level (QQ.quality): sharpness, shadows and how much grass.
    applyQuality: function (level, renderer, views) {
      K.look.level = level;
      renderer.setPixelRatio(K.look.pixelRatio(level));
      views.forEach(function (v) { if (v && v.setQuality) v.setQuality(level); });
    },
    createTravel: function (renderer) { return K.createRide(renderer); },
    createSurface: function (renderer) { return K.createCourtyard(renderer); },
    // Never drift back past the enemy being faced, or one already won over.
    floor: function (quest) { return K.floorFor(quest.progress); },
    encounter: function (quest) {
      if (K.getReady) K.getReady(quest);          // whoever's coming up next gets made ahead of time
      if (quest.arrived || quest.complete) return null;
      var e = K.encounterAt(quest.progress);
      if (!e) return null;
      return { slot: e.slot, meter: e.meter, foe: K.foe(quest.seed, quest.leg, e.slot) };
    },
    // The banner when an enemy jumps onto the road, and the HUD panel while facing it.
    meetText: function (enc) {
      var kind = K.foeKind(enc.foe);
      return kind.icon + ' Oh no! ' + enc.foe.name + ' the ' + kind.noun + ' ' + kind.now + '!';
    },
    foePanel: function (enc) {
      var kind = K.foeKind(enc.foe);
      return { icon: kind.icon, name: enc.foe.name + ' the ' + kind.noun, text: cap(kind.now), meter: enc.meter,
        hint: 'Quiet music wins them over' };
    },
    // Records the enemies this leg has got past; returns a banner for each one just won over.
    won: function (data, quest) {
      if (quest.complete) return [];
      return K.recordWins(data, quest, quest.leg).map(function (f) {
        return '🤝 ' + K.foeKind(f).winText(K.foeName(f));
      });
    },
    // On arrival: the enemies won over on the way here.
    discover: function (data, quest, leg) {
      K.recordWins(data, quest, leg);
      return K.foesFor(data, quest.number, leg);
    },
    surfaceArgs: function (items, leg, quest) {
      var final = leg === K.STOPS.length - 1;
      return { foes: items, clue: final ? null : K.clues(quest.seed)[leg], final: final };
    },
    card: function (stopIndex, items, isFinal, quest) {
      var stop = K.STOPS[stopIndex], name = K.called(stop);
      var clue = isFinal ? null : K.CLUES[K.clues(quest.seed)[stopIndex]];
      return {
        kicker: isFinal ? 'The last castle!' : 'Castle ' + (stopIndex + 1) + ' of ' + K.STOPS.length,
        title: (isFinal ? '👑 ' : '🏰 ') + 'Welcome to ' + name + '!',
        fact: stop.fact,
        heading: items.length ? '🤝 Won over on the way: ' + items.length : null,
        tiles: items.map(function (f) {
          var kind = K.foeKind(f);
          return { name: K.foeName(f), small: 'The ' + kind.noun + ' who ' + kind.then,
            portrait: function () { return K.portrait ? K.portrait(f) : null; } };
        }),
        extra: isFinal ? '👑 You found ' + PRINCESS + '! She’s been on her very own zany adventure all along.'
          : '👑 ' + Princess + ' was here! ' + clue.text + ' She must be close…',
        finale: isFinal ? '🎉 Quest complete! Your quiet knights rode all the way to ' + name + ' and found ' + PRINCESS + '!' : null,
        newLabel: 'Start a new quest 🐎',
        continueLabel: 'Ride on 🐎',
        miniLabel: '🏰 ' + cap(name) + ' — show card',
        isFinal: isFinal
      };
    },
    openCollection: function (app) { QQ.ui.gallery.open(app); }
  });
})(globalThis.QQ = globalThis.QQ || {});
