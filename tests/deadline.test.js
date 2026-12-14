// Waiting for something (the knight's models), but not forever.

function controlled() {
  var c = {};
  c.promise = new Promise(function (resolve, reject) { c.resolve = resolve; c.reject = reject; });
  return c;
}
function fakeTimer() {
  var t = { fns: [], set: function (fn, ms) { t.fns.push({ fn: fn, ms: ms }); }, fire: function () { t.fns.forEach(function (f) { f.fn(); }); } };
  return t;
}

test('deadline_passes_the_result_through_when_in_time', function () {
  var c = controlled(), timer = fakeTimer(), got = null;
  QQ.deadline(c.promise, 30000, timer.set).then(function (r) { got = r; });
  eq(timer.fns[0].ms, 30000, 'waits as long as asked');
  c.resolve('models');
  drainMicrotasks();
  eq(got, { done: true, value: 'models' });
  timer.fire();
  drainMicrotasks();
  eq(got, { done: true, value: 'models' }, 'the timer going off later changes nothing');
});

test('deadline_gives_up_when_the_wait_is_too_long', function () {
  var c = controlled(), timer = fakeTimer(), got = null, calls = 0;
  QQ.deadline(c.promise, 30000, timer.set).then(function (r) { got = r; calls++; });
  drainMicrotasks();
  eq(got, null, 'still waiting');
  timer.fire();
  drainMicrotasks();
  eq(got, { done: false }, 'gave up');
  c.resolve('models, too late');
  drainMicrotasks();
  eq(got, { done: false }, 'a late arrival changes nothing');
  eq(calls, 1, 'answers once');
});

test('deadline_reports_a_failure_as_done', function () {
  var c = controlled(), timer = fakeTimer(), got = null;
  QQ.deadline(c.promise, 30000, timer.set).then(function (r) { got = r; });
  c.reject('no network');
  drainMicrotasks();
  eq(got, { done: true, error: 'no network' });
});
