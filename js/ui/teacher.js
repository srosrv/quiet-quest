// Teacher settings: listening, crew names, voyage and backups.
(function (QQ) {
  var ui = QQ.ui = QQ.ui || {};
  var el = function () { return ui.el.apply(null, arguments); };
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function listeningTab(app, body, close) {
    var s = app.data.settings;
    var levelLabel = el('b');
    function describe() {
      var rel = QQ.noise.LEVELS[s.level] + s.fineTune;
      levelLabel.textContent = QQ.noise.LEVEL_NAMES[s.level] + (s.fineTune ? ' (' + (s.fineTune > 0 ? '+' : '') + s.fineTune + ' dB)' : '') + ' — limit is ' + rel + ' dB above your quiet room';
    }

    // Live meter with the limit marked.
    var fillBar = el('i'), mark = el('b');
    var gauge = el('div', { class: 'engine', style: { position: 'static', width: '100%', marginTop: '0.4em' } },
      el('div', { class: 'bar' }, fillBar, mark));
    var live = true;
    (function tick() {
      if (!live || !gauge.isConnected) return;
      var rel = app.currentRelDb(), lim = QQ.noise.LEVELS[s.level] + s.fineTune, max = lim + 12;
      fillBar.style.width = (rel === null ? 0 : Math.max(0, Math.min(1, rel / max)) * 100) + '%';
      fillBar.style.background = rel !== null && rel > lim ? 'var(--amber)' : 'var(--green)';
      mark.style.left = (lim / max * 100) + '%';
      requestAnimationFrame(tick);
    })();

    var opts = el('div', { class: 'options' });
    ui.LEVEL_INFO.forEach(function (l) {
      opts.appendChild(el('button', { class: 'option' + (s.level === l.id ? ' on' : ''), onclick: function () {
        s.level = l.id; app.save(true); describe();
        Array.prototype.forEach.call(opts.children, function (c) { c.classList.remove('on'); });
        this.classList.add('on');
      } }, el('span', { class: 'ic', text: l.ic }), el('b', { text: l.name }), el('small', { text: l.desc })));
    });

    var fine = el('input', { type: 'range', min: '-10', max: '10', step: '1', value: String(s.fineTune), oninput: function () {
      s.fineTune = Number(fine.value); describe(); app.save();
    } });

    var chips = el('div', { class: 'chips' });
    QQ.store.LEG_MINUTES.forEach(function (min) {
      chips.appendChild(el('button', { class: 'chip' + (s.legMinutes === min ? ' on' : ''), text: min + ' min', onclick: function () {
        s.legMinutes = min; app.save(true);
        Array.prototype.forEach.call(chips.children, function (c) { c.classList.remove('on'); });
        this.classList.add('on');
      } }));
    });

    var simSlider = el('input', { type: 'range', min: '0', max: '40', step: '1', value: String(app.simulate.relDb), oninput: function () {
      app.simulate.relDb = Number(simSlider.value);
    } });
    var simBox = el('input', { type: 'checkbox', checked: app.simulate.on, onchange: function () {
      app.useSimulator(simBox.checked);
      simRow.classList.toggle('hidden', !simBox.checked);
    } });
    var simRow = el('div', { class: app.simulate.on ? '' : 'hidden' },
      el('div', { class: 'scale', style: { display: 'flex', justifyContent: 'space-between' } }, el('span', { text: 'pretend quiet' }), el('span', { text: 'pretend loud' })),
      simSlider);
    var muteBox = el('input', { type: 'checkbox', checked: s.muted, onchange: function () {
      s.muted = muteBox.checked; QQ.sfx.setMuted(s.muted); app.save(true);
    } });

    describe();
    body.appendChild(el('h3', { text: 'Microphone' }));
    body.appendChild(el('p', null, app.simulate.on ? '🎛️ Using the noise simulator' : (app.mic ? '🎤 ' + app.mic.label : '🎤 No microphone connected')));
    body.appendChild(gauge);
    body.appendChild(el('div', { class: 'row' },
      el('button', { class: 'btn small', text: 'Change microphone', onclick: function () { close(); app.runSetup('mic'); } }),
      el('button', { class: 'btn small ghost', text: 'Run the silence check again', onclick: function () { close(); app.runSetup(app.mic ? 'silence' : 'mic'); } })));
    body.appendChild(el('h3', { text: 'How quiet?' }));
    body.appendChild(opts);
    body.appendChild(el('label', { class: 'field' }, 'Fine-tune: ', levelLabel));
    body.appendChild(el('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '0.8em', color: 'var(--muted)' } },
      el('span', { text: '← stricter' }), el('span', { text: 'more relaxed →' })));
    body.appendChild(fine);
    body.appendChild(el('h3', { text: app.world.words.perStop }));
    body.appendChild(chips);
    body.appendChild(el('h3', { text: 'Extras' }));
    body.appendChild(el('label', { class: 'field' }, muteBox, ' Mute celebration sounds'));
    body.appendChild(el('label', { class: 'field' }, simBox, ' Noise simulator (demo the app, or test without a microphone)'));
    body.appendChild(simRow);
    if (app.world.applyQuality) {
      var gfx = el('select', { onchange: function () { app.setGraphics(gfx.value); describeGfx(); } },
        el('option', { value: 'auto', text: 'Automatic' }), el('option', { value: 'high', text: 'High' }), el('option', { value: 'standard', text: 'Standard' }));
      gfx.value = s.graphics || 'auto';
      var gfxNote = el('span', { style: { color: 'var(--muted)', fontSize: '0.85em' } });
      var describeGfx = function () {
        var lv = app.graphicsLevel();
        gfxNote.textContent = gfx.value === 'auto' ? (lv ? '  (now: ' + lv + ', it lowers the detail by itself if this computer is slow)' : '') : '';
      };
      describeGfx();
      body.appendChild(el('label', { class: 'field' }, 'Graphics: ', gfx, gfxNote));
    }
    return function () { live = false; };
  }

  function crewTab(app, body) {
    var list = el('div', { class: 'crew-list' });
    var input = el('input', { type: 'text', maxlength: String(QQ.crew.MAX_NAME), placeholder: 'First name or nickname' });
    var bulk = el('textarea', { rows: '4', placeholder: 'Or paste several names, one per line', style: { width: '100%', borderRadius: '14px', padding: '0.6em', background: 'rgba(255,255,255,0.06)', color: 'var(--ink)', border: '2px solid var(--edge)', font: 'inherit' } });

    function addOne() {
      var s = QQ.crew.add(app.data, input.value);
      if (!s) { ui.toast(input.value.trim() ? 'That name is already on the crew' : 'Type a name first'); return; }
      input.value = '';
      app.save(true);
      render();
      input.focus();
    }
    function addMany() {
      var added = 0;
      bulk.value.split(/[\n,]+/).forEach(function (n) { if (QQ.crew.add(app.data, n)) added++; });
      bulk.value = '';
      app.save(true);
      ui.toast('Added ' + added + ' crew member' + (added === 1 ? '' : 's'));
      render();
    }
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') addOne(); });

    function renameDialog(s) {
      var m = ui.modal({ dismissable: true });
      var f = el('input', { type: 'text', maxlength: String(QQ.crew.MAX_NAME), value: s.name });
      function save() {
        if (!QQ.crew.rename(app.data, s.id, f.value)) { ui.toast('That name is empty or already taken'); return; }
        app.save(true); m.close(); render();
      }
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter') save(); });
      m.card.appendChild(ui.header('Rename', m.close));
      m.card.appendChild(f);
      m.card.appendChild(el('div', { class: 'row end' }, el('button', { class: 'btn go', text: 'Save', onclick: save })));
      setTimeout(function () { f.focus(); f.select(); }, 50);
    }

    function render() {
      ui.clear(list);
      var crew = QQ.crew.sorted(app.data);
      if (!crew.length) list.appendChild(el('div', { class: 'empty', text: 'No names yet.' }));
      crew.forEach(function (s) {
        list.appendChild(el('div', { class: 'item' },
          el('span', { class: 'nm', text: s.name }),
          el('span', { class: 'fine', text: '⭐ ' + s.stars.length + ' · ' + QQ.crew.rankFor(s.stars.length, app.rankNames()).name }),
          el('button', { class: 'btn small ghost', text: '✏️', title: 'Rename', onclick: function () { renameDialog(s); } }),
          el('button', { class: 'btn small ghost', text: '🗑', title: 'Remove', onclick: function () {
            ui.confirm('Remove ' + s.name + ' from the crew? Their stars will be deleted.', 'Remove', true).then(function (ok) {
              if (ok) { QQ.crew.remove(app.data, s.id); app.save(true); render(); }
            });
          } })));
      });
    }

    body.appendChild(el('p', { class: 'fine', text: 'Use first names or nicknames. Names are only stored on this computer.' }));
    body.appendChild(el('div', { class: 'row', style: { marginTop: 0 } }, el('div', { style: { flex: 1 } }, input), el('button', { class: 'btn', text: 'Add', onclick: addOne })));
    body.appendChild(el('div', { style: { marginTop: '0.6em' } }, bulk));
    body.appendChild(el('div', { class: 'row end', style: { marginTop: '0.4em' } }, el('button', { class: 'btn small ghost', text: 'Add all', onclick: addMany })));
    body.appendChild(el('h3', { text: 'Crew' }));
    body.appendChild(list);
    render();
    setTimeout(function () { input.focus(); }, 50);
  }

  // ---- Quiet-minutes chart: teacher panel only, class totals, never per student ----
  var CHART_DAYS = 28;   // four school weeks
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WD2 = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function svg(tag, attrs, text) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function keyDate(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dayName(p) { var d = keyDate(p.key); return WD[p.weekday] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
  function fmtMin(m) { return m > 0 && m < 1 ? '<1' : String(Math.round(m)); }
  function minWords(m) { return m > 0 && m < 1 ? 'under 1 minute' : Math.round(m) === 1 ? '1 minute' : Math.round(m) + ' minutes'; }
  function niceStep(max) {
    var steps = [1, 2, 5, 10, 15, 20, 30, 60, 90, 120, 180, 240, 360, 480];
    for (var i = 0; i < steps.length; i++) if (max / steps[i] <= 4) return steps[i];
    return Math.ceil(max / 240) * 60;
  }

  // emsWide: the panel's width in its own ems. The drawing uses 20 units per em, so chart
  // text stays the size of the panel text on a laptop and on a projector alike.
  function quietChart(series, todayKey, emsWide) {
    var W = Math.round(Math.min(80, Math.max(30, emsWide || 50)) * 20), H = 330, L = 56, R = 8, T = 40, B = 62;
    var ph = H - T - B, base = T + ph;
    var max = 0, total = 0, best = null;
    series.forEach(function (p) { total += p.minutes; if (p.minutes > max) { max = p.minutes; best = p; } });
    var step = niceStep(Math.max(max, 10)), top = Math.ceil(Math.max(max, 10) / step) * step;
    function y(m) { return base - m / top * ph; }

    // A little air wherever days are skipped (weekends), so each school week reads as a group.
    var pos = [], u = 0;
    series.forEach(function (p, i) {
      if (i > 0 && Math.round((keyDate(p.key) - keyDate(series[i - 1].key)) / 864e5) > 1) u += 0.6;
      pos.push(u + 0.5); u += 1;
    });
    var slot = (W - L - R) / Math.max(u, 1), barW = Math.min(24, slot * 0.6);

    var root = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'group', 'aria-label': 'Quiet minutes per school day, last 4 weeks' });
    root.appendChild(svg('text', { x: L - 12, y: T - 18, 'text-anchor': 'end', class: 'tick' }, 'min'));
    for (var v = 0; v <= top; v += step) {
      root.appendChild(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: v ? 'grid' : 'grid base' }));
      root.appendChild(svg('text', { x: L - 12, y: y(v) + 6, 'text-anchor': 'end', class: 'tick' }, String(v)));
    }
    if (!total) {
      root.appendChild(svg('text', { x: L + (W - L - R) / 2, y: T + ph / 4 + 8, 'text-anchor': 'middle', class: 'none' }, 'No quiet minutes recorded yet'));
    }

    var wrap = el('div', { class: 'qchart' });
    var tip = el('div', { class: 'tip hidden' });
    var slots = [];
    series.forEach(function (p, i) {
      var cx = L + pos[i] * slot, isToday = p.key === todayKey;
      var h = p.minutes > 0 ? Math.max(3, base - y(p.minutes)) : 0, yt = base - h;
      var g = svg('g', { class: 'slot' + (isToday ? ' today' : ''), tabindex: '-1',
        'aria-label': (isToday ? 'Today so far' : dayName(p)) + ': ' + minWords(p.minutes) + ' of quiet' });
      g.appendChild(svg('rect', { class: 'hit', x: cx - slot / 2, y: T - 30, width: slot, height: H - T + 30 }));
      if (h) {
        var x0 = cx - barW / 2, x1 = cx + barW / 2, r = Math.min(4, h, barW / 2);
        g.appendChild(svg('path', { class: 'bar', d: 'M' + x0 + ',' + base + 'V' + (yt + r) + 'A' + r + ',' + r + ' 0 0 1 ' + (x0 + r) + ',' + yt +
          'H' + (x1 - r) + 'A' + r + ',' + r + ' 0 0 1 ' + x1 + ',' + (yt + r) + 'V' + base + 'Z' }));
      }
      if (h && (p === best || isToday)) g.appendChild(svg('text', { class: 'val', x: cx, y: yt - 9, 'text-anchor': 'middle' }, fmtMin(p.minutes)));
      g.appendChild(svg('text', { class: 'day', x: cx, y: base + 26, 'text-anchor': 'middle' }, isToday ? 'Today' : WD2[p.weekday]));
      g.appendChild(svg('text', { class: 'day', x: cx, y: base + 50, 'text-anchor': 'middle' }, String(keyDate(p.key).getDate())));

      function show() {
        ui.clear(tip);
        tip.appendChild(el('b', { text: fmtMin(p.minutes) + ' min' }));
        tip.appendChild(el('span', { text: ' · ' + (isToday ? 'today so far' : dayName(p)) }));
        tip.style.left = (cx / W * 100) + '%';
        tip.style.top = ((yt - 34) / H * 100) + '%';   // above the bar's value label
        tip.className = 'tip' + (cx < W * 0.15 ? ' start' : cx > W * 0.85 ? ' end' : '');
      }
      function hide() { tip.className = 'tip hidden'; }
      g.addEventListener('pointerenter', show);
      g.addEventListener('pointerleave', hide);
      g.addEventListener('focus', show);
      g.addEventListener('blur', hide);
      g.addEventListener('keydown', function (e) {
        var to = e.key === 'ArrowLeft' ? i - 1 : e.key === 'ArrowRight' ? i + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? slots.length - 1 : -1;
        if (to < 0 || to >= slots.length) return;
        e.preventDefault();
        slots.forEach(function (s) { s.setAttribute('tabindex', '-1'); });
        slots[to].setAttribute('tabindex', '0');
        slots[to].focus();
      });
      slots.push(g);
      root.appendChild(g);
    });
    if (slots.length) slots[slots.length - 1].setAttribute('tabindex', '0');   // one tab stop; arrows move between days
    wrap.appendChild(root);
    wrap.appendChild(tip);

    var summary = series.length ? dayName(series[0]).slice(4) + ' – ' + dayName(series[series.length - 1]).slice(4) + ' · ' + fmtMin(total) + ' min in all' : '';
    if (best) summary += ' · best day ' + dayName(best) + ' (' + fmtMin(best.minutes) + ' min)';
    var rows = el('tbody');
    series.forEach(function (p) { rows.appendChild(el('tr', null, el('td', { text: dayName(p) }), el('td', { text: fmtMin(p.minutes) }))); });
    return el('div', null,
      el('p', { class: 'fine', text: summary }),
      wrap,
      el('details', { class: 'qchart-table' }, el('summary', { text: 'Show as a table' }),
        el('table', null, el('thead', null, el('tr', null, el('th', { text: 'Day' }), el('th', { text: 'Quiet minutes' }))), rows)));
  }

  function voyageTab(app, body, close) {
    var W = app.world, w = W.words, v = app.journey();
    var daily = app.data.stats.daily, today = QQ.store.dayKey(new Date());
    var week = 0;
    for (var i = 0; i < 7; i++) {
      var d = new Date(); d.setDate(d.getDate() - i);
      week += daily[QQ.store.dayKey(d)] || 0;
    }
    body.appendChild(el('h3', { text: 'Adventure' }));
    body.appendChild(ui.worldChoice(app, true));
    body.appendChild(el('h3', { text: 'This ' + w.journeyName }));
    body.appendChild(el('p', null, cap(w.journeyName) + ' ' + v.number + ': ' + w.where(v)));
    body.appendChild(el('p', null, '🤫 Quiet time today: ' + Math.round((daily[today] || 0) / 60) + ' min · last 7 days: ' + Math.round(week / 60) + ' min'));
    body.appendChild(el('h3', { text: 'Quiet minutes per school day' }));
    body.appendChild(quietChart(QQ.store.quietSeries(app.data, new Date(), CHART_DAYS), today,
      body.clientWidth / parseFloat(getComputedStyle(body).fontSize)));

    var file = el('input', { type: 'file', accept: '.json,application/json', class: 'hidden', onchange: function () {
      var f = file.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        var data = QQ.store.fromBackup(String(reader.result));
        file.value = '';
        if (!data) { ui.toast('That file isn’t a Quiet Quest backup. Nothing was changed.', 4000); return; }
        var found = data.species.length + ' species' + (data.foes.length ? ', ' + data.foes.length + ' rogues' : '');
        ui.confirm('Replace everything on this computer with the backup (' + data.crew.length + ' crew, ' + found + ')?', 'Load backup').then(function (ok) {
          if (ok) { app.replaceData(data); close(); ui.toast('Backup loaded ✓'); }
        });
      };
      reader.readAsText(f);
    } });

    body.appendChild(el('h3', { text: 'Backups' }));
    body.appendChild(el('p', { class: 'fine', text: 'Everything is saved in this browser on this computer. Save a backup file now and then, in case the browser’s data gets cleared.' }));
    body.appendChild(el('div', { class: 'row' },
      el('button', { class: 'btn', text: '💾 Save backup file', onclick: function () { app.downloadBackup(); } }),
      el('button', { class: 'btn ghost', text: '📂 Load backup file', onclick: function () { file.click(); } }), file));

    body.appendChild(el('h3', { text: 'Start over' }));
    body.appendChild(el('div', { class: 'row' },
      el('button', { class: 'btn ghost', text: '🔄 ' + w.newJourney + ' (keep crew and ' + w.collectionShort + ')', onclick: function () {
        ui.confirm('Start a brand-new ' + w.journeyName + ' from home? Crew stars and the ' + w.collection + ' are kept.', w.newJourney).then(function (ok) { if (ok) { close(); app.newVoyage(); } });
      } }),
      el('button', { class: 'btn danger', text: 'Erase everything', onclick: function () {
        ui.confirm('Erase ALL Quiet Quest data on this computer (crew, stars, both worlds’ progress and discoveries, settings)? This can’t be undone, unless you saved a backup file.', 'Erase everything', true).then(function (ok) { if (ok) { close(); app.eraseAll(); } });
      } })));

    body.appendChild(el('h3', { text: 'Keyboard shortcuts' }));
    [['Space', 'Pause / resume (“' + w.status.orbit.label.toLowerCase() + '”)'], ['C', 'Award a star'], ['G', w.collection], ['T', 'Teacher settings'], ['F', 'Full screen'], ['Esc', 'Close a panel']].forEach(function (k) {
      body.appendChild(el('div', { style: { margin: '0.3em 0' } }, el('span', { class: 'kbd', text: k[0] }), '  ' + k[1]));
    });
  }

  function open(app, tab) {
    var cleanup = null;
    var m = ui.modal({ wide: true, dismissable: true, onClose: function () { if (cleanup) cleanup(); } });
    var body = el('div');
    var tabs = el('div', { class: 'tabs' });
    var W = app.world;
    var TABS = [['listening', '🎤 Listening'], ['crew', W.ranks[0].icon + ' ' + cap(W.words.crewWord)],
      ['voyage', W.icon + ' ' + cap(W.words.journeyName) + ' & backups']];
    function show(id) {
      if (cleanup) { cleanup(); cleanup = null; }
      ui.clear(body);
      Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle('on', b.dataset.tab === id); });
      if (id === 'listening') cleanup = listeningTab(app, body, m.close);
      else if (id === 'crew') crewTab(app, body);
      else voyageTab(app, body, m.close);
    }
    TABS.forEach(function (t) { tabs.appendChild(el('button', { 'data-tab': t[0], text: t[1], onclick: function () { show(t[0]); } })); });
    m.card.appendChild(ui.header('⚙️ Teacher settings', m.close));
    m.card.appendChild(tabs);
    m.card.appendChild(body);
    show(tab || 'listening');
  }

  ui.teacher = { open: open };
})(globalThis.QQ = globalThis.QQ || {});
