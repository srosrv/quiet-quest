// Each species has one signature behavior, the same every time you meet it.
// Plain logic (no 3D), so it can be tested; critters.js acts it out.
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  // ground/air: which movers can do it. size: creatures in the group. planet: only there.
  S.BEHAVIORS = {
    tag: { ground: true, air: true, size: 3, fact: 'playing tag' },
    herd: { ground: true, air: true, size: 4, fact: 'travelling in herds', airFact: 'flying in flocks' },
    babies: { ground: true, air: false, size: 4, fact: 'its line of babies' },
    greeter: { ground: true, air: true, size: 3, fact: 'saying hello to visitors' },
    shy: { ground: true, air: false, size: 3, fact: 'being very, very shy' },
    grazer: { ground: true, air: false, size: 3, fact: 'nibbling plants all day' },
    dance: { ground: true, air: true, size: 4, fact: 'dancing in circles' },
    nap: { ground: true, air: false, size: 3, fact: 'napping anywhere' },
    bubbles: { ground: true, air: true, size: 3, planet: 'coralis', fact: 'blowing bubbles' },
    fireflies: { ground: true, air: true, size: 3, planet: 'mistvale', fact: 'its firefly friends' },
    sparks: { ground: true, air: false, size: 3, planet: 'emberglow', fact: 'sparkly hops' }
  };
  var BASE = ['tag', 'herd', 'babies', 'greeter', 'shy', 'grazer', 'dance', 'nap'];
  var GROUPS = { tag: true, herd: true, babies: true, dance: true };
  var MAX_CREATURES = 18;   // per planet, to keep school laptops smooth (16 when six species share it)

  function isAir(move) { return move === 'fly' || move === 'float'; }
  function fits(b, move) { return isAir(move) ? S.BEHAVIORS[b].air : S.BEHAVIORS[b].ground; }

  // How many of a species appear. Everyone uses fewer when a planet has many species.
  S.groupSize = function (b, speciesOnPlanet) {
    var crowded = speciesOnPlanet > 5;
    if (GROUPS[b]) return crowded ? Math.min(3, S.BEHAVIORS[b].size) : S.BEHAVIORS[b].size;
    return crowded ? 2 : S.BEHAVIORS[b].size;
  };

  // Behaviors for the species found at one stop (seeds in discovery order).
  // Different species get different behaviors where possible; a planet's own
  // extra goes to one species that can do it.
  S.behaviorsFor = function (seeds, stopIndex) {
    var stop = S.STOPS[stopIndex];
    var moves = seeds.map(function (sd) { return S.creatures.genome(sd, stop.theme).move; });
    var r = QQ.rng.create(QQ.rng.hash('behaviors:' + seeds.join(',')));
    var out = seeds.map(function () { return null; }), used = {};
    var extra = Object.keys(S.BEHAVIORS).filter(function (b) { return S.BEHAVIORS[b].planet === stop.id; })[0];
    if (extra) {
      var able = moves.map(function (m, i) { return fits(extra, m) ? i : -1; }).filter(function (i) { return i >= 0; });
      if (able.length) { out[r.pick(able)] = extra; used[extra] = true; }
    }
    var n = seeds.length, total = 0, max = n > 5 ? MAX_CREATURES - 2 : MAX_CREATURES;
    out.forEach(function (b) { if (b) total += S.groupSize(b, n); });
    moves.forEach(function (m, i) {
      if (out[i]) return;
      var left = out.slice(i + 1).filter(function (x) { return !x; }).length;   // still to choose after this one
      var room = max - total - left * S.groupSize('greeter', n);      // keep space for solo acts
      var options = BASE.filter(function (b) { return fits(b, m) && S.groupSize(b, n) <= room; });
      if (!options.length) options = BASE.filter(function (b) { return fits(b, m) && !GROUPS[b]; });
      var fresh = options.filter(function (b) { return !used[b]; });
      var b = r.pick(fresh.length ? fresh : options);
      out[i] = b;
      used[b] = true;
      total += S.groupSize(b, n);
    });
    return out;
  };

  // The behavior of one discovered species, worked out from all the species found with it.
  S.speciesBehavior = function (data, sp) {
    var mates = QQ.guide.speciesFor(data, sp.voyage, sp.stop);
    var i = mates.indexOf(sp);
    if (i < 0) return null;
    return S.behaviorsFor(mates.map(function (m) { return m.seed; }), sp.stop)[i];
  };

  S.behaviorFact = function (b, move) {
    var d = S.BEHAVIORS[b];
    return 'Known for: ' + (isAir(move) && d.airFact ? d.airFact : d.fact);
  };
})(globalThis.QQ = globalThis.QQ || {});
