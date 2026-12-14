// Field Guide: every species discovered, and naming rights for students.
(function (QQ) {
  var ui = QQ.ui = QQ.ui || {};
  var el = function () { return ui.el.apply(null, arguments); };

  function studentName(app, id) {
    var s = id && QQ.crew.find(app.data, id);
    return s ? s.name : null;
  }

  function nameDialog(app, sp, onSaved) {
    var m = ui.modal({ dismissable: true });
    var select = el('select', null, el('option', { value: '', text: '— nobody in particular —' }));
    QQ.crew.sorted(app.data).forEach(function (s) { select.appendChild(el('option', { value: s.id, text: s.name, selected: s.id === sp.namedBy })); });
    var input = el('input', { type: 'text', maxlength: String(QQ.crew.MAX_NAME), value: sp.name || '', placeholder: QQ.space.creatures.name(sp.seed) });
    var img = el('img', { alt: '', style: { width: '9em', height: '9em', display: 'block', margin: '0 auto', borderRadius: '16px', background: 'rgba(255,255,255,0.06)' } });
    var url = QQ.space.portrait(ui.speciesGenome(sp), { glow: QQ.space.STOPS[sp.stop].night });
    if (url) img.src = url;
    function save() {
      if (!QQ.guide.rename(app.data, sp.id, input.value, select.value || null)) { ui.toast('Type a name first'); return; }
      app.save(true);
      m.close();
      var who = studentName(app, sp.namedBy);
      ui.toast(who ? who + ' named it ' + sp.name + '!' : 'Named it ' + sp.name + '!');
      onSaved();
    }
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') save(); });
    m.card.appendChild(ui.header('✏️ Name this creature', m.close));
    m.card.appendChild(img);
    m.card.appendChild(el('label', { class: 'field', text: 'Who gets to name it?' }));
    m.card.appendChild(select);
    m.card.appendChild(el('label', { class: 'field', text: 'Its new name' }));
    m.card.appendChild(input);
    m.card.appendChild(el('div', { class: 'row end' },
      el('button', { class: 'btn ghost', text: 'Cancel', onclick: m.close }),
      el('button', { class: 'btn go', text: 'Save name', onclick: save })));
    setTimeout(function () { input.focus(); }, 50);
  }

  function open(app) {
    var m = ui.modal({ wide: true, dismissable: true });
    var body = el('div');
    var queue = [];

    function render() {
      ui.clear(body);
      queue = [];
      var stops = QQ.space.STOPS;
      var voyages = {};
      app.data.species.forEach(function (sp) { (voyages[sp.voyage] = voyages[sp.voyage] || []).push(sp); });
      var current = app.data.voyage.number;
      if (!voyages[current]) voyages[current] = [];
      Object.keys(voyages).map(Number).sort(function (a, b) { return b - a; }).forEach(function (vn) {
        var total = Object.keys(voyages).length;
        if (total > 1) body.appendChild(el('h3', { text: 'Voyage ' + vn + (vn === current ? ' (this one)' : '') }));
        stops.forEach(function (stop, si) {
          var list = voyages[vn].filter(function (sp) { return sp.stop === si; });
          if (!list.length && vn !== current) return;
          var section = el('div', { class: 'guide-planet' },
            el('h3', null, el('span', { class: 'dot', style: { background: stop.planet.base } }), stop.name));
          var grid = el('div', { class: 'grid-guide' });
          if (!list.length) {
            for (var k = 0; k < QQ.space.speciesCount(si); k++) {
              grid.appendChild(el('div', { class: 'creature-card locked' }, el('img', { alt: '' }), el('div', { class: 'nm', text: '???' })));
            }
          }
          list.forEach(function (sp) {
            var img = el('img', { alt: '' });
            queue.push({ img: img, sp: sp });
            var by = studentName(app, sp.namedBy);
            grid.appendChild(el('div', { class: 'creature-card' }, img,
              el('div', { class: 'nm', text: ui.speciesName(sp) }),
              el('div', { class: 'known', text: ui.speciesFact(sp, QQ.space.speciesBehavior(app.data, sp)) }),
              by ? el('div', { class: 'by', text: 'Named by ' + by }) : null,
              el('button', { class: 'btn small ghost', text: sp.name ? 'Rename' : 'Name it ✏️', onclick: function () { nameDialog(app, sp, render); } })));
          });
          section.appendChild(grid);
          body.appendChild(section);
        });
      });
      // Portraits one at a time so the panel opens instantly.
      var q = queue;
      (function next() {
        if (q !== queue || !q.length) return;
        var item = q.shift();
        var url = QQ.space.portrait(ui.speciesGenome(item.sp), { glow: stops[item.sp.stop].night });
        if (url) item.img.src = url;
        setTimeout(next, 16);
      })();
    }

    var count = app.data.species.length;
    m.card.appendChild(ui.header('📖 Field Guide', m.close));
    m.card.appendChild(el('p', { class: 'fine', text: count ? count + ' species discovered so far. Reward a student by letting them name one!' : 'No species discovered yet: reach the first planet to start the guide.' }));
    m.card.appendChild(body);
    render();
  }

  ui.guide = { open: open };
})(globalThis.QQ = globalThis.QQ || {});
