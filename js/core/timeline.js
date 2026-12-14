// Sequences (a landing, a castle arrival…) as named phases with durations in seconds.
// Reduced motion halves every phase.
(function (QQ) {
  // table: { name: [[phaseName, seconds], …] } → { name, phases: [{name, start, end}], total }
  function build(table, name, reduced) {
    var k = reduced ? 0.5 : 1, at = 0;
    var phases = table[name].map(function (p) {
      var ph = { name: p[0], start: at, end: at + p[1] * k };
      at = ph.end;
      return ph;
    });
    return { name: name, phases: phases, total: at };
  }
  // Where a sequence is at time t: { name, p (0..1 through that phase), t, done }.
  function phaseAt(tl, t) {
    var ps = tl.phases;
    if (t >= tl.total) return { name: ps[ps.length - 1].name, p: 1, t: tl.total, done: true };
    t = Math.max(0, t);
    for (var i = 0; i < ps.length; i++) {
      if (t < ps[i].end) return { name: ps[i].name, p: (t - ps[i].start) / (ps[i].end - ps[i].start), t: t, done: false };
    }
    return { name: ps[ps.length - 1].name, p: 1, t: t, done: true };
  }
  QQ.timeline = { build: build, phaseAt: phaseAt };
})(globalThis.QQ = globalThis.QQ || {});
