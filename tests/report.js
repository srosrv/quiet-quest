(function () {
  var passed = 0, failed = 0;
  __tests.forEach(function (t) {
    try { t.fn(); passed++; print('ok   ' + t.name); }
    catch (e) { failed++; print('FAIL ' + t.name + ' — ' + e.message); }
  });
  print(passed + ' passed, ' + failed + ' failed');
})();
