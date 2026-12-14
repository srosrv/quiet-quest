// Worlds: the space voyage, the knight's quest… Each world registers everything the app
// needs from it (stops, words, ranks, scenes, cards). The class's crew, stars, settings and
// quiet-time stats are shared; each world keeps its own journey and collection in the save.
(function (QQ) {
  var defs = {}, order = [];
  // Every world the saved data knows about, whether or not its scripts are loaded.
  var IDS = ['space', 'knight'];

  function register(def) {
    if (!defs[def.id]) order.push(def.id);
    defs[def.id] = def;
    return def;
  }
  function get(id) { return defs[id] || defs.space; }
  function ids() { return order.slice(); }
  // A world's journey (progress along its route) in the saved data: the given world's, or by
  // default the saved world's. A running page passes its own world, because while it switches
  // (data.world already changed, the reload not yet done) it must not step the other journey.
  function journey(data, worldId) { return data[get(worldId || data.world).journeyKey]; }

  QQ.worlds = { IDS: IDS, register: register, get: get, ids: ids, journey: journey };
})(globalThis.QQ = globalThis.QQ || {});
