// The space voyage as a world: everything the app and the screens need from it.
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  // Species helpers shared by the arrival card and the Field Guide.
  S.speciesName = function (sp) { return sp.name || S.creatures.name(sp.seed); };
  S.speciesGenome = function (sp) { return S.creatures.genome(sp.seed, S.STOPS[sp.stop].theme); };
  // "Known for: …" for a species, given its behavior (see behaviors.js).
  S.speciesFact = function (sp, behavior) { return behavior ? S.behaviorFact(behavior, S.speciesGenome(sp).move) : ''; };

  S.STOPS.forEach(function (s) { s.dot = 'radial-gradient(circle at 35% 35%, ' + s.planet.band + ', ' + s.planet.base + ')'; });
  var LAST = S.STOPS[S.STOPS.length - 1].name;

  QQ.worlds.register({
    id: 'space',
    title: 'Space voyage',
    icon: '🚀',
    blurb: 'Fly from planet to planet, discovering amazing creatures on the way.',
    STOPS: S.STOPS,
    journeyKey: 'voyage',
    collectionKey: 'species',
    ranks: [{ name: 'Cadet', icon: '🧑‍🚀' }, { name: 'Navigator', icon: '🧭' }, { name: 'Pilot', icon: '🛩️' },
      { name: 'Commander', icon: '🎖️' }, { name: 'Captain', icon: '👑' }],
    words: {
      status: {
        quiet: { ic: '🚀', label: 'Full power!', sub: 'Quiet crew = fast ship' },
        turbulence: { ic: '⚠️', label: 'Turbulence!', sub: 'A little too loud…' },
        drifting: { ic: '↩️', label: 'Drifting back…', sub: 'Quiet down to fire the engines' },
        orbit: { ic: '🛰️', label: 'In orbit', sub: 'Paused by your teacher' },
        cheer: { ic: '🎉', label: 'Cheer break!', sub: 'Engines resting for a moment' },
        nomic: { ic: '🎤', label: 'Microphone lost', sub: 'Teacher: press T to fix it' },
        landed: { ic: '🪐', label: 'Landed!', sub: 'Exploring the planet' },
        launch: { ic: '🚀', label: 'Blast off!', sub: 'Climbing back into space' }
      },
      mover: '🚀',
      goIcon: '🚀',
      listener: 'the ship',
      setupTitle: 'Voyage to ' + LAST + ' 🪐',
      setupIntro: 'Our spaceship runs on quiet! While the class works quietly, the ship flies on toward amazing planets full of alien life. If it gets too noisy, the ship drifts back.',
      welcome: 'Welcome back, crew!',
      exploring: function (name) { return 'You’re exploring ' + name + '.'; },
      done: 'Your class reached ' + LAST + '! 🎉',
      nextStop: 'Next stop',
      startListening: 'Start listening 🚀',
      perStop: 'Minutes of quiet per planet',
      howLong: 'How long to each planet?',
      howLongSub: 'Minutes of quiet time the ship needs to fly from one planet to the next:',
      stopsNote: 'There are 8 planets on the way to ' + LAST + '.',
      launch: 'Launch! 🚀',
      pausedBanner: '🛰️ In orbit: press Space to fly on',
      journeyName: 'voyage',
      newJourney: 'New voyage',
      collection: 'Field Guide',
      collectionShort: 'guide',
      // One line for teacher settings: where this voyage is.
      where: function (v) {
        return v.complete ? 'Reached ' + LAST + '! 🎉' : v.arrived ? 'Landed on ' + S.STOPS[v.leg].name
          : 'Flying to ' + S.STOPS[v.leg].name + ' — ' + Math.floor(v.progress * 100) + '%';
      },
      collectionIcon: '📖',
      crewWord: 'crew',
      finaleTitle: 'Mission complete!',
      finaleSub: function (name) { return 'Your quiet crew flew all the way to ' + name + '!'; }
    },
    timeline: S.timeline,
    // How opaque the cloud layer is during each part of a landing or take-off.
    cover: function (kind, ph, stop) {
      var tint = stop ? stop.fog : undefined, o = 0;
      if (kind === 'entry') o = ph.done ? 1 : ph.name === 'atmosphere' ? 0.55 * ph.p : ph.name === 'clouds' ? 0.55 + 0.45 * ph.p : 0;
      else if (kind === 'departure') o = ph.name === 'clearing' && !ph.done ? 1 - ph.p : 0;
      else if (kind === 'intro') o = ph.name === 'clearing' ? 1 - ph.p : 0;
      else if (kind === 'takeoff') o = ph.name === 'climb' ? ph.p : 0;
      return { opacity: o, tint: tint, dark: false };
    },
    createTravel: function (renderer) { return S.createTravel(renderer); },
    createSurface: function (renderer) { return S.createSurface(renderer); },
    discover: function (data, journey, leg) {
      return QQ.guide.discover(data, journey.number, journey.seed, leg, S.speciesCount(leg));
    },
    surfaceArgs: function (items) { return items.map(function (sp) { return sp.seed; }); },
    sights: { forLeg: S.sightsForLeg, SIGHTS: S.SIGHTS, createTracker: S.createSightTracker },
    card: function (stopIndex, items, isFinal) {
      var stop = S.STOPS[stopIndex];
      var behaviors = S.behaviorsFor(items.map(function (sp) { return sp.seed; }), stopIndex);
      return {
        kicker: isFinal ? 'Final destination!' : 'Planet ' + (stopIndex + 1) + ' of ' + S.STOPS.length,
        title: (isFinal ? '🌈 ' : '🪐 ') + 'Welcome to ' + stop.name + '!',
        fact: stop.fact,
        heading: '🔭 New species discovered: ' + items.length,
        tiles: items.map(function (sp, i) {
          return { name: S.speciesName(sp), small: S.speciesFact(sp, behaviors[i]),
            portrait: function () { return S.portrait(S.speciesGenome(sp), { glow: stop.night }); } };
        }),
        extra: null,
        finale: isFinal ? '🎉 Mission complete! Your quiet crew flew all the way to ' + LAST + '!' : null,
        newLabel: 'Start a new voyage 🚀',
        continueLabel: 'Continue the voyage 🚀',
        miniLabel: '🪐 ' + stop.name + ' — show card',
        isFinal: isFinal
      };
    },
    openCollection: function (app) { QQ.ui.guide.open(app); }
  });
})(globalThis.QQ = globalThis.QQ || {});
