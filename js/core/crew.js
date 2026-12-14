// The class crew: names, stars and ranks.
(function (QQ) {
  var MAX_NAME = 24;
  var RANKS = [
    { name: 'Cadet', min: 0 },
    { name: 'Navigator', min: 5 },
    { name: 'Pilot', min: 12 },
    { name: 'Commander', min: 20 },
    { name: 'Captain', min: 30 }
  ];
  var REASONS = ['Helping', 'Great focus', 'Kindness', 'Effort'];

  // Trim, collapse spaces, cap length (counting emoji as one character).
  function cleanName(name) {
    var s = String(name == null ? '' : name).replace(/\s+/g, ' ').trim();
    return Array.from(s).slice(0, MAX_NAME).join('').trim();
  }

  function newId() {
    return 's' + Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36);
  }

  function find(data, id) {
    for (var i = 0; i < data.crew.length; i++) if (data.crew[i].id === id) return data.crew[i];
    return null;
  }

  function taken(data, name, exceptId) {
    var lower = name.toLowerCase();
    return data.crew.some(function (s) { return s.id !== exceptId && s.name.toLowerCase() === lower; });
  }

  function add(data, name) {
    var n = cleanName(name);
    if (!n || taken(data, n, null)) return null;
    var s = { id: newId(), name: n, stars: [] };
    data.crew.push(s);
    return s;
  }

  function rename(data, id, name) {
    var s = find(data, id), n = cleanName(name);
    if (!s || !n || taken(data, n, id)) return false;
    s.name = n;
    return true;
  }

  function remove(data, id) {
    data.crew = data.crew.filter(function (s) { return s.id !== id; });
  }

  // names (optional): the current world's five rank names, at the same star counts.
  function rankFor(count, names) {
    var idx = 0;
    for (var i = 0; i < RANKS.length; i++) if (count >= RANKS[i].min) idx = i;
    var next = RANKS[idx + 1] || null;
    function nm(j) { return (names && names[j]) || RANKS[j].name; }
    return { index: idx, name: nm(idx), min: RANKS[idx].min,
      next: next ? { name: nm(idx + 1), min: next.min } : null };
  }

  function award(data, id, reason, nowMs) {
    var s = find(data, id);
    if (!s) return null;
    var before = rankFor(s.stars.length).index;
    s.stars.push({ t: nowMs, reason: reason || null });
    var rank = rankFor(s.stars.length);
    return { student: s, stars: s.stars.length, rank: rank, rankedUp: rank.index > before };
  }

  function undoLast(data) {
    var best = null, bestIdx = -1;
    data.crew.forEach(function (s) {
      s.stars.forEach(function (star, i) {
        if (!best || star.t >= best.star.t) { best = { student: s, star: star }; bestIdx = i; }
      });
    });
    if (!best) return null;
    best.student.stars.splice(bestIdx, 1);
    return { student: best.student, stars: best.student.stars.length, rank: rankFor(best.student.stars.length) };
  }

  function sorted(data) {
    return data.crew.slice().sort(function (a, b) {
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });
  }

  QQ.crew = { MAX_NAME: MAX_NAME, RANKS: RANKS, REASONS: REASONS, cleanName: cleanName, find: find,
    add: add, rename: rename, remove: remove, rankFor: rankFor, award: award, undoLast: undoLast, sorted: sorted };
})(globalThis.QQ = globalThis.QQ || {});
