// The card shown after landing: planet name, fun fact, newly found species.
(function (QQ) {
  var ui = QQ.ui = QQ.ui || {};
  var el = function () { return ui.el.apply(null, arguments); };

  ui.speciesName = function (sp) { return sp.name || QQ.space.creatures.name(sp.seed); };
  ui.speciesGenome = function (sp) { return QQ.space.creatures.genome(sp.seed, QQ.space.STOPS[sp.stop].theme); };
  // "Known for: …" for a species, given its behavior (see behaviors.js).
  ui.speciesFact = function (sp, behavior) { return behavior ? QQ.space.behaviorFact(behavior, ui.speciesGenome(sp).move) : ''; };

  // opts: { stopIndex, species, isFinal } → { done: Promise<'continue'|'newVoyage'>, close() }
  ui.arrival = {
    show: function (opts) {
      var stop = QQ.space.STOPS[opts.stopIndex];
      var resolveFn;
      var done = new Promise(function (r) { resolveFn = r; });
      var grid = el('div', { class: 'species' });
      var imgs = [];
      var behaviors = QQ.space.behaviorsFor(opts.species.map(function (sp) { return sp.seed; }), opts.stopIndex);
      opts.species.forEach(function (sp, i) {
        var img = el('img', { alt: '' });
        imgs.push({ img: img, sp: sp });
        grid.appendChild(el('div', null, img, ui.speciesName(sp), el('small', { text: ui.speciesFact(sp, behaviors[i]) })));
      });

      var full = el('div', null,
        el('div', { class: 'kicker', text: opts.isFinal ? 'Final destination!' : 'Planet ' + (opts.stopIndex + 1) + ' of ' + QQ.space.STOPS.length }),
        el('h2', { text: (opts.isFinal ? '🌈 ' : '🪐 ') + 'Welcome to ' + stop.name + '!' }),
        el('p', { class: 'fact', text: stop.fact }),
        el('b', { text: '🔭 New species discovered: ' + opts.species.length }),
        grid,
        opts.isFinal ? el('p', { class: 'fact', text: '🎉 Mission complete! Your quiet crew flew all the way to Lumora!' }) : null,
        el('div', { class: 'row' },
          opts.isFinal
            ? el('button', { class: 'btn go', text: 'Start a new voyage 🚀', onclick: function () { finish('newVoyage'); } })
            : el('button', { class: 'btn go', text: 'Continue the voyage 🚀', onclick: function () { finish('continue'); } }),
          el('button', { class: 'btn ghost small', text: 'Hide', onclick: function () { setMini(true); } })));
      var mini = el('button', { class: 'btn ghost', text: '🪐 ' + stop.name + ' — show card', onclick: function () { setMini(false); } });
      var card = el('div', { class: 'arrival' }, full);
      ui.root().appendChild(card);

      function setMini(on) {
        ui.clear(card);
        card.classList.toggle('mini', on);
        card.appendChild(on ? mini : full);
      }
      function finish(choice) { card.remove(); resolveFn(choice); }

      // Render portraits a little after the card appears, one per frame.
      var i = 0;
      (function next() {
        if (i >= imgs.length) return;
        var item = imgs[i++];
        var url = QQ.space.portrait(ui.speciesGenome(item.sp), { glow: stop.night });
        if (url) item.img.src = url;
        setTimeout(next, 30);
      })();

      return { done: done, close: function () { card.remove(); } };
    }
  };
})(globalThis.QQ = globalThis.QQ || {});
