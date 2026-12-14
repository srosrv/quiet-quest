// Everything Quiet Quest remembers lives in one localStorage record on this
// computer. Nothing is ever sent anywhere; the backup is a file the teacher keeps.
(function (QQ) {
  var KEY = 'quietquest.v1';
  var LEVELS = ['silent', 'whisper', 'quiet'];
  var LEG_MINUTES = [5, 10, 15, 20, 30];
  var DEFAULT_STOPS = 8;

  function defaults() {
    return {
      version: 1,
      settings: { micId: null, baselineDb: null, baselineMic: null, level: 'whisper', fineTune: 0, legMinutes: 10, muted: false, graphics: 'auto' },
      crew: [],
      world: 'space',
      voyage: { number: 1, seed: QQ.rng.randomSeed(), leg: 0, progress: 0, arrived: false, complete: false },
      species: [],
      quest: { number: 1, seed: QQ.rng.randomSeed(), leg: 0, progress: 0, arrived: false, complete: false },
      foes: [],
      stats: { daily: {} }
    };
  }

  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function isStrOrNull(v) { return v === null || typeof v === 'string'; }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function normStar(s) {
    if (!isObj(s) || !isNum(s.t)) return null;
    return { t: s.t, reason: typeof s.reason === 'string' ? s.reason : null };
  }

  function normStudent(s) {
    if (!isObj(s) || typeof s.id !== 'string' || !s.id || typeof s.name !== 'string') return null;
    var name = QQ.crew.cleanName(s.name);
    if (!name) return null;
    var stars = Array.isArray(s.stars) ? s.stars.map(normStar).filter(Boolean) : [];
    return { id: s.id, name: name, stars: stars };
  }

  // Names follow the crew panel's rules; a repeated id or name (any case) keeps only the first.
  function normCrew(list) {
    var ids = {}, names = {};
    return list.map(normStudent).filter(function (s) {
      if (!s) return false;
      var lower = s.name.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(ids, s.id) || Object.prototype.hasOwnProperty.call(names, lower)) return false;
      ids[s.id] = names[lower] = true;
      return true;
    });
  }

  function normSpecies(s) {
    if (!isObj(s) || typeof s.id !== 'string' || !isNum(s.voyage) || !isNum(s.stop) || !isNum(s.seed)) return null;
    if (!isStrOrNull(s.name === undefined ? null : s.name) || !isStrOrNull(s.namedBy === undefined ? null : s.namedBy)) return null;
    return { id: s.id, voyage: Math.floor(s.voyage), stop: Math.floor(s.stop), seed: s.seed >>> 0,
      name: s.name || null, namedBy: s.namedBy || null };
  }

  function normalize(obj, stopCount) {
    var stops = stopCount || DEFAULT_STOPS;
    var d = defaults();
    if (!isObj(obj)) return d;

    var s = isObj(obj.settings) ? obj.settings : {};
    if (typeof s.micId === 'string') d.settings.micId = s.micId;
    if (isNum(s.baselineDb)) d.settings.baselineDb = s.baselineDb;
    if (typeof s.baselineMic === 'string' && s.baselineMic) d.settings.baselineMic = s.baselineMic.slice(0, 200);
    if (LEVELS.indexOf(s.level) >= 0) d.settings.level = s.level;
    if (isNum(s.fineTune)) d.settings.fineTune = clamp(s.fineTune, -10, 10);
    if (LEG_MINUTES.indexOf(s.legMinutes) >= 0) d.settings.legMinutes = s.legMinutes;
    d.settings.muted = s.muted === true;
    if (['auto', 'high', 'standard'].indexOf(s.graphics) >= 0) d.settings.graphics = s.graphics;

    function normJourney(v, into) {
      v = isObj(v) ? v : {};
      if (isNum(v.number) && v.number >= 1) into.number = Math.floor(v.number);
      if (isNum(v.seed)) into.seed = v.seed >>> 0;
      if (isNum(v.leg)) into.leg = clamp(Math.floor(v.leg), 0, stops - 1);
      if (isNum(v.progress)) into.progress = clamp(v.progress, 0, 1);
      into.arrived = v.arrived === true;
      into.complete = v.complete === true;
    }
    // Saves from before there were worlds have no `world`, `quest` or `foes`: they're the space voyage.
    if (QQ.worlds.IDS.indexOf(obj.world) >= 0) d.world = obj.world;
    normJourney(obj.voyage, d.voyage);
    normJourney(obj.quest, d.quest);

    if (Array.isArray(obj.crew)) d.crew = normCrew(obj.crew);
    if (Array.isArray(obj.species)) d.species = obj.species.map(normSpecies).filter(Boolean);
    if (Array.isArray(obj.foes)) d.foes = obj.foes.map(normSpecies).filter(Boolean);   // same shape as species

    if (isObj(obj.stats) && isObj(obj.stats.daily)) {
      Object.keys(obj.stats.daily).forEach(function (k) {
        var n = obj.stats.daily[k];
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && isNum(n) && n >= 0) d.stats.daily[k] = n;
      });
    }
    return d;
  }

  // onUnreadable() is called when something is saved but can't be read back,
  // so the app can point the teacher to their backup file.
  function load(storage, onUnreadable) {
    var text;
    try { text = storage.getItem(KEY); } catch (e) { return defaults(); }
    if (!text) return defaults();
    var obj;
    try { obj = JSON.parse(text); } catch (e) { obj = null; }
    if (!isObj(obj)) {
      if (onUnreadable) onUnreadable();
      return defaults();
    }
    return normalize(obj);
  }

  function save(storage, data) {
    try {
      storage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function toBackup(data) {
    return JSON.stringify({ app: 'quiet-quest', exportedAt: new Date().toISOString(), data: data }, null, 2);
  }

  function fromBackup(text) {
    try {
      var obj = JSON.parse(text);
      if (!isObj(obj) || obj.app !== 'quiet-quest' || !isObj(obj.data)) return null;
      return normalize(obj.data);
    } catch (e) {
      return null;
    }
  }

  // The silence check only counts for the microphone it was measured on.
  // 'missing': never measured on a real mic; 'otherMic': measured on a different one.
  function calibrationFor(settings, micLabel) {
    if (!isNum(settings.baselineDb) || !settings.baselineMic) return 'missing';
    if (micLabel && micLabel !== settings.baselineMic) return 'otherMic';
    return 'ok';
  }

  // A backup brings the class's data, but this computer keeps its own microphone setup.
  function mergeBackup(current, incoming) {
    // The microphone and how much 3D detail it can draw belong to this computer.
    ['micId', 'baselineDb', 'baselineMic', 'graphics'].forEach(function (k) { incoming.settings[k] = current.settings[k]; });
    incoming.world = current.world;     // both worlds' progress comes from the backup; the world in use stays
    return incoming;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(date) { return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()); }

  function addQuietSeconds(data, date, seconds) {
    var daily = data.stats.daily;
    var k = dayKey(date);
    daily[k] = (daily[k] || 0) + seconds;
    var keys = Object.keys(daily);
    if (keys.length > 365) {
      keys.sort().slice(0, keys.length - 365).forEach(function (old) { delete daily[old]; });
    }
  }

  // Quiet minutes per school day over the `days` calendar days ending on endDate,
  // oldest first: [{ key: '2026-12-14', weekday: 1, minutes: 10 }, …]. Weekdays always
  // appear (0 if nothing was recorded); a weekend day only if the class used the app.
  // Class totals only, never per student. Reads the store without changing it.
  function quietSeries(data, endDate, days) {
    var daily = data.stats.daily, out = [];
    var span = Math.min(Math.floor(days) || 0, 365);
    for (var i = span - 1; i >= 0; i--) {
      var date = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - i);
      var k = dayKey(date), wd = date.getDay(), sec = daily[k] || 0;
      if ((wd === 0 || wd === 6) && !sec) continue;
      out.push({ key: k, weekday: wd, minutes: sec / 60 });
    }
    return out;
  }

  QQ.store = {
    KEY: KEY, LEG_MINUTES: LEG_MINUTES,
    defaults: defaults, normalize: normalize, load: load, save: save,
    toBackup: toBackup, fromBackup: fromBackup, calibrationFor: calibrationFor, mergeBackup: mergeBackup, addQuietSeconds: addQuietSeconds, quietSeries: quietSeries, dayKey: dayKey
  };
})(globalThis.QQ = globalThis.QQ || {});
