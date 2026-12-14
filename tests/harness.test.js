test('harness_sanity', function () {
  eq(1 + 1, 2);
  close(0.1 + 0.2, 0.3, 1e-9);
  ok(typeof QQ === 'object', 'QQ namespace exists');
});
