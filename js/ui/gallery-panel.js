// Rogues' Gallery (Knight's Quest): every troublemaker the class has won over, grouped by
// quest and castle, and naming rights for students (the Field Guide's twin).
(function (QQ) {
  var ui = QQ.ui = QQ.ui || {};
  var el = function () { return ui.el.apply(null, arguments); };
  var K = function () { return QQ.knight; };

  function studentName(app, id) {
    var s = id && QQ.crew.find(app.data, id);
    return s ? s.name : null;
  }

  function nameDialog(app, foe, onSaved) {
    var k = K(), kind = k.foeKind(foe);
    var m = ui.modal({ dismissable: true });
    var select = el('select', null, el('option', { value: '', text: '— nobody in particular —' }));
    QQ.crew.sorted(app.data).forEach(function (s) { select.appendChild(el('option', { value: s.id, text: s.name, selected: s.id === foe.namedBy })); });
    var input = el('input', { type: 'text', maxlength: String(QQ.crew.MAX_NAME), value: foe.name || '', placeholder: k.foeName({ seed: foe.seed, name: null }) });
    var img = el('img', { alt: '', style: { width: '9em', height: '9em', display: 'block', margin: '0 auto', borderRadius: '16px', background: 'rgba(255,255,255,0.06)' } });
    var url = k.portrait(foe);
    if (url) img.src = url;
    function save() {
      if (!k.renameFoe(app.data, foe.id, input.value, select.value || null)) { ui.toast('Type a name first'); return; }
      app.save(true);
      m.close();
      var who = studentName(app, foe.namedBy);
      ui.toast(who ? who + ' named the ' + kind.noun + ' ' + foe.name + '!' : 'Named the ' + kind.noun + ' ' + foe.name + '!');
      onSaved();
    }
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') save(); });
    m.card.appendChild(ui.header('✏️ Name this ' + kind.noun, m.close));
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
    var k = K();
    var m = ui.modal({ wide: true, dismissable: true });
    var body = el('div');
    var queue = [];

    function render() {
      ui.clear(body);
      queue = [];
      var quests = {};
      app.data.foes.forEach(function (f) { (quests[f.voyage] = quests[f.voyage] || []).push(f); });
      var current = app.data.quest.number;
      if (!quests[current]) quests[current] = [];
      var numbers = Object.keys(quests).map(Number).sort(function (a, b) { return b - a; });
      numbers.forEach(function (qn) {
        if (numbers.length > 1) body.appendChild(el('h3', { text: 'Quest ' + qn + (qn === current ? ' (this one)' : '') }));
        k.STOPS.forEach(function (stop, si) {
          var list = k.foesFor(app.data, qn, si);
          if (!list.length && qn !== current) return;
          var section = el('div', { class: 'guide-planet' },
            el('h3', null, el('span', { class: 'dot', style: { background: stop.dot } }), 'On the road to ' + (stop.the ? 'the ' : '') + stop.name));
          var grid = el('div', { class: 'grid-guide' });
          k.ZONES.forEach(function (z, slot) {
            var f = list.filter(function (x) { return x.id === 'q' + qn + '-c' + si + '-' + slot; })[0];
            if (!f) {
              grid.appendChild(el('div', { class: 'creature-card locked' }, el('img', { alt: '' }), el('div', { class: 'nm', text: '???' }),
                el('div', { class: 'known', text: 'Still up to mischief somewhere' })));
              return;
            }
            var kind = k.foeKind(f), img = el('img', { alt: '' });
            queue.push({ img: img, foe: f });
            var by = studentName(app, f.namedBy);
            grid.appendChild(el('div', { class: 'creature-card' }, img,
              el('div', { class: 'nm', text: kind.icon + ' ' + k.foeName(f) }),
              el('div', { class: 'known', text: 'The ' + kind.noun + ' who ' + kind.then + '.' }),
              by ? el('div', { class: 'by', text: 'Named by ' + by }) : null,
              el('button', { class: 'btn small ghost', text: f.name ? 'Rename' : 'Name it ✏️', onclick: function () { nameDialog(app, f, render); } })));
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
        var url = k.portrait(item.foe);
        if (url) item.img.src = url;
        setTimeout(next, 16);
      })();
    }

    var count = app.data.foes.length;
    m.card.appendChild(ui.header('🖼️ Rogues’ Gallery', m.close));
    m.card.appendChild(el('p', { class: 'fine', text: count ? count + ' troublemaker' + (count === 1 ? '' : 's') + ' won over so far. Reward a student by letting them name one!' : 'Nobody won over yet: the first troublemaker is waiting on the road.' }));
    m.card.appendChild(body);
    render();
  }

  ui.gallery = { open: open };
})(globalThis.QQ = globalThis.QQ || {});
