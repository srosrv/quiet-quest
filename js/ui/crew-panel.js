// Crew panel: tap a name to award a star (with an optional reason).
(function (QQ) {
  var ui = QQ.ui = QQ.ui || {};
  var el = function () { return ui.el.apply(null, arguments); };

  function open(app) {
    var m = ui.modal({ wide: true, dismissable: true });
    var selected = null, reason = null;
    var grid = el('div', { class: 'grid-crew' });
    var reasons = el('div', { class: 'chips' });
    var awardBtn = el('button', { class: 'btn big go', text: '⭐ Award star', disabled: true, onclick: award });
    var undoBtn = el('button', { class: 'btn ghost small', text: '↶ Undo last star', onclick: undo });

    function renderGrid() {
      ui.clear(grid);
      var crew = QQ.crew.sorted(app.data);
      if (!crew.length) {
        grid.appendChild(el('div', { class: 'empty' },
          el('p', { text: 'No crew yet! Add your students’ names in the teacher settings.' }),
          el('button', { class: 'btn', text: 'Add names', onclick: function () { m.close(); ui.teacher.open(app, 'crew'); } })));
        return;
      }
      crew.forEach(function (s) {
        var rank = QQ.crew.rankFor(s.stars.length, app.rankNames());
        grid.appendChild(el('button', { class: 'crew-btn' + (selected === s.id ? ' on' : ''), onclick: function () {
          selected = s.id;
          awardBtn.disabled = false;
          awardBtn.textContent = '⭐ Award star to ' + s.name;
          renderGrid();
        } }, el('div', { class: 'nm', text: s.name }), el('div', { class: 'rk', text: rank.name }), el('div', { class: 'st', text: '⭐ ' + s.stars.length })));
      });
    }

    QQ.crew.REASONS.forEach(function (r) {
      reasons.appendChild(el('button', { class: 'chip', text: r, onclick: function () {
        reason = reason === r ? null : r;
        Array.prototype.forEach.call(reasons.children, function (c) { c.classList.toggle('on', c.textContent === reason); });
      } }));
    });

    function award() {
      if (!selected) return;
      var result = QQ.crew.award(app.data, selected, reason, Date.now());
      if (!result) return;
      app.save(true);
      m.close();
      app.celebrateAward(result);
    }

    function undo() {
      var r = QQ.crew.undoLast(app.data);
      if (!r) { ui.toast('No stars to undo'); return; }
      app.save(true);
      ui.toast('Removed a star from ' + r.student.name);
      renderGrid();
    }

    m.card.appendChild(ui.header('⭐ Award a star', m.close));
    m.card.appendChild(grid);
    m.card.appendChild(el('h3', { text: 'Why? (optional)' }));
    m.card.appendChild(reasons);
    m.card.appendChild(el('div', { class: 'row' }, awardBtn, el('span', { style: { flex: 1 } }), undoBtn));
    renderGrid();
  }

  ui.crew = { open: open };
})(globalThis.QQ = globalThis.QQ || {});
