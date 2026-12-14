// The Field Guide: every species the class has discovered, and who named it.
(function (QQ) {
  // In discovery order (the number at the end of each id), whatever order the saved list is in.
  function indexOf(sp) { var m = /-(\d+)$/.exec(sp.id); return m ? +m[1] : 0; }
  function speciesFor(data, voyageNumber, stop) {
    return data.species.filter(function (s) { return s.voyage === voyageNumber && s.stop === stop; })
      .sort(function (a, b) { return indexOf(a) - indexOf(b); });
  }

  function discover(data, voyageNumber, voyageSeed, stop, count) {
    var existing = speciesFor(data, voyageNumber, stop);
    if (existing.length) return existing;
    var found = [];
    for (var i = 0; i < count; i++) {
      var sp = { id: 'v' + voyageNumber + '-s' + stop + '-' + i, voyage: voyageNumber, stop: stop,
        seed: QQ.rng.hash(voyageSeed + ':' + stop + ':' + i), name: null, namedBy: null };
      data.species.push(sp);
      found.push(sp);
    }
    return found;
  }

  function rename(data, speciesId, name, studentId) {
    var n = QQ.crew.cleanName(name);
    var sp = data.species.filter(function (s) { return s.id === speciesId; })[0];
    if (!sp || !n) return false;
    sp.name = n;
    sp.namedBy = studentId || null;
    return true;
  }

  QQ.guide = { discover: discover, speciesFor: speciesFor, rename: rename };
})(globalThis.QQ = globalThis.QQ || {});
