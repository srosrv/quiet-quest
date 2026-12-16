// What to sculpt next: everyone the knight is about to meet, in the order he'll meet them.
// (K.sculptSome, called every frame by the ride and the courtyard, does the work bit by bit.)
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};
  var readyFor = null;

  function forFoe(kindId) {
    var D = K.foeDesigns, withThem = { goblin: K.spottySheepDesign, ghost: D.sockPile, ogre: D.pies }[kindId];
    return withThem ? [D[kindId], withThem] : [D[kindId]];
  }

  // Cheap to call every frame: it only makes a new list when the quest moves on to another leg.
  K.getReady = function (quest) {
    var key = quest.seed + ':' + quest.leg;
    if (key === readyFor) return;
    readyFor = key;
    var list = [], last = K.STOPS.length - 1, clues = K.clues(quest.seed);
    function foes(leg) { for (var slot = 0; slot < K.ZONES.length; slot++) list = list.concat(forFoe(K.foeKind(K.foe(quest.seed, leg, slot)).id)); }
    function castle(leg) { list = list.concat(leg === last ? [K.princessDesign] : K.clueDesigns[clues[leg]] || []); }
    foes(quest.leg);
    castle(quest.leg);
    list = list.concat(K.folkDesigns());
    for (var leg = quest.leg + 1; leg <= last; leg++) { foes(leg); castle(leg); }
    K.sculptAhead(list);
  };
})(globalThis.QQ = globalThis.QQ || {});
