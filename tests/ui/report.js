(function () {
  var passed = 0, failed = 0;
  var chain = Promise.resolve();
  __uitests.forEach(function (t) {
    chain = chain.then(function () {
      uiRoot.children = []; rafQueue = []; timers = [];
      return Promise.resolve().then(t.fn);
    }).then(function () { passed++; print('ok   ' + t.name); },
      function (e) { failed++; print('FAIL ' + t.name + ' — ' + (e && e.message)); });
  });
  chain.then(function () { print(passed + ' passed, ' + failed + ' failed'); });
})();
