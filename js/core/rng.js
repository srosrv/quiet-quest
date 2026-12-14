// Seeded random numbers, so a planet always grows the same creatures.
(function (QQ) {
  function hash(str) {
    // FNV-1a, 32-bit.
    var h = 2166136261;
    str = String(str);
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // murmur3's finaliser: scrambles seeds that differ in regular ways
  // (like hashes of "…:0", "…:1") so their first numbers aren't alike.
  function mix(h) {
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  }

  function create(seed) {
    var s = mix((Number(seed) >>> 0) || 0x9e3779b9);
    function next() {
      // mulberry32
      s = (s + 0x6d2b79f5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      range: function (a, b) { return a + (b - a) * next(); },
      int: function (a, b) { return a + Math.floor(next() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      chance: function (p) { return next() < p; }
    };
  }

  function randomSeed() { return (Math.random() * 4294967296) >>> 0; }

  QQ.rng = { hash: hash, create: create, randomSeed: randomSeed };
})(globalThis.QQ = globalThis.QQ || {});
