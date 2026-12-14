// Tiny test harness for Apple's built-in `jsc` engine (no Node needed).
var __tests = [];
function test(name, fn) { __tests.push({ name: name, fn: fn }); }
function __fmt(v) { try { return JSON.stringify(v); } catch (e) { return String(v); } }
function eq(actual, expected, msg) {
  var a = __fmt(actual), e = __fmt(expected);
  if (a !== e) throw new Error((msg ? msg + ': ' : '') + 'expected ' + e + ', got ' + a);
}
function close(actual, expected, tol, msg) {
  if (!(Math.abs(actual - expected) <= tol)) throw new Error((msg ? msg + ': ' : '') + 'expected ' + expected + ' ±' + tol + ', got ' + actual);
}
function ok(cond, msg) { if (!cond) throw new Error(msg || 'expected truthy'); }
// A localStorage stand-in for tests.
function memoryStorage(initial) {
  var map = Object.assign({}, initial || {});
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem: function (k, v) { map[k] = String(v); },
    removeItem: function (k) { delete map[k]; },
    _map: map
  };
}
