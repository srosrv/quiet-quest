// Waits for a promise, but not forever. Resolves once: { done: true, value } when it resolves,
// { done: true, error } when it fails, or { done: false } when `ms` pass first.
// setTimer (defaults to setTimeout) lets tests run the clock themselves.
(function (QQ) {
  QQ.deadline = function (promise, ms, setTimer) {
    return new Promise(function (resolve) {
      var settled = false;
      function finish(r) { if (!settled) { settled = true; resolve(r); } }
      (setTimer || setTimeout)(function () { finish({ done: false }); }, ms);
      promise.then(function (value) { finish({ done: true, value: value }); },
        function (error) { finish({ done: true, error: error }); });
    });
  };
})(globalThis.QQ = globalThis.QQ || {});
