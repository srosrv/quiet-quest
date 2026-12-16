// The HUD hides its travel panels at a stop, and they stay hidden whatever the status does.
QQ.worlds.ids().forEach(function (id) {
  uitest('hud: the travel panels stay hidden at a stop (' + id + ')', async function () {
    var hud = QQ.ui.hud.create(uiRoot, QQ.worlds.get(id), {});
    function shown(cls) {
      for (var e = findNode(uiRoot, function (n) { return n.classList.contains(cls); }); e; e = e.parentNode) if (e.classList.contains('hidden')) return false;
      return true;
    }
    var info = { status: 'quiet', relDb: 3, relThreshold: 12, fraction: 0.5, leg: 0, complete: false };
    hud.update(info);
    ok(shown('engine') && shown('nextstop'), 'shown on the way');
    hud.showTravel(false);
    info.status = 'landed'; info.fraction = 1;
    hud.update(info);
    ok(!shown('engine'), 'noise gauge hidden once landed');
    ok(!shown('nextstop'), 'next stop hidden once landed');
    hud.showTravel(true);
    info.status = 'launch';
    hud.update(info);
    ok(shown('engine') && shown('nextstop'), 'and back on the way out');
  });
});
