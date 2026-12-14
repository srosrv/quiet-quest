// The card shown on arrival at a stop: its name, a fun fact, and what was found there.
(function (QQ) {
  var ui = QQ.ui = QQ.ui || {};
  var el = function () { return ui.el.apply(null, arguments); };

  // Species helpers (kept here for the Field Guide; they live with the space world).
  ui.speciesName = function (sp) { return QQ.space.speciesName(sp); };
  ui.speciesGenome = function (sp) { return QQ.space.speciesGenome(sp); };
  ui.speciesFact = function (sp, behavior) { return QQ.space.speciesFact(sp, behavior); };

  // c: a world's card content (see a world's card()):
  //   { kicker, title, fact, heading, tiles: [{ name, small, portrait() }], extra, finale,
  //     newLabel, continueLabel, miniLabel, isFinal }
  // → { done: Promise<'continue'|'newVoyage'>, close() }
  ui.arrival = {
    show: function (c) {
      var resolveFn;
      var done = new Promise(function (r) { resolveFn = r; });
      var grid = el('div', { class: 'species' });
      var imgs = [];
      c.tiles.forEach(function (tile) {
        var img = el('img', { alt: '' });
        imgs.push({ img: img, tile: tile });
        grid.appendChild(el('div', null, img, tile.name, el('small', { text: tile.small || '' })));
      });

      var full = el('div', null,
        el('div', { class: 'kicker', text: c.kicker }),
        el('h2', { text: c.title }),
        el('p', { class: 'fact', text: c.fact }),
        c.heading ? el('b', { text: c.heading }) : null,
        c.tiles.length ? grid : null,
        c.extra ? el('p', { class: 'fact clue', text: c.extra }) : null,
        c.finale ? el('p', { class: 'fact', text: c.finale }) : null,
        el('div', { class: 'row' },
          c.isFinal
            ? el('button', { class: 'btn go', text: c.newLabel, onclick: function () { finish('newVoyage'); } })
            : el('button', { class: 'btn go', text: c.continueLabel, onclick: function () { finish('continue'); } }),
          el('button', { class: 'btn ghost small', text: 'Hide', onclick: function () { setMini(true); } })));
      var mini = el('button', { class: 'btn ghost', text: c.miniLabel, onclick: function () { setMini(false); } });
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
        var url = item.tile.portrait ? item.tile.portrait() : null;
        if (url) item.img.src = url;
        setTimeout(next, 30);
      })();

      return { done: done, close: function () { card.remove(); } };
    }
  };
})(globalThis.QQ = globalThis.QQ || {});
