// The heads-up display over the 3D scene: route, engine gauge, next stop, toolbar.
(function (QQ) {
  var ui = QQ.ui = QQ.ui || {};
  var el = function () { return ui.el.apply(null, arguments); };

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  ui.hud = {
    // world: the current world (its stops and words; see js/core/worlds.js)
    create: function (root, world, actions) {
      var stops = world.STOPS, words = world.words, STATUS = words.status;
      var n = stops.length;
      // Route: home on the left, then each stop.
      var fill = el('div', { class: 'fill' });
      var ship = el('div', { class: 'ship' + (words.flipMover ? ' flip' : ''), text: words.mover });
      var stopEls = [];
      var track = el('div', { class: 'track' }, el('div', { class: 'line' }), fill);
      track.appendChild(el('div', { class: 'stop home', style: { left: '0%' } }, el('div', { class: 'dot' }), el('div', { class: 'nm', text: 'Home' })));
      stops.forEach(function (s, i) {
        var e = el('div', { class: 'stop', style: { left: ((i + 1) / n * 100) + '%' } },
          el('div', { class: 'dot', style: { background: s.dot } }),
          el('div', { class: 'nm', text: s.name }));
        stopEls.push(e);
        track.appendChild(e);
      });
      track.appendChild(ship);
      track.style.setProperty('--slot', (100 / n) + '%');      // each stop's label keeps to its own share
      var route = el('div', { class: 'route' }, track);

      var ic = el('span', { class: 'ic' }), label = el('div', { class: 'label' }), sub = el('div', { class: 'sub' });
      var barFill = el('i'), barMark = el('b');
      var simTag = el('div', { class: 'simtag hidden', text: '🎛️ Noise simulator: not listening to the room' });
      var engine = el('div', { class: 'engine' },
        el('div', { class: 'head' }, ic, el('div', null, label, sub)),
        el('div', { class: 'bar' }, barFill, barMark),
        el('div', { class: 'scale' }, el('span', { text: 'quiet' }), el('span', { text: 'loud' })),
        simTag);

      var nextName = el('div', { class: 'v' }), pct = el('div', { class: 'pct' }), nextK = el('div', { class: 'k', text: words.nextStop });
      var next = el('div', { class: 'nextstop' }, nextK, nextName, pct);

      function tool(icon, title, fn) { return el('button', { title: title, 'aria-label': title, text: icon, onclick: fn }); }
      var pauseBtn = tool('⏸', 'Pause / resume (Space)', actions.togglePause);
      var toolbar = el('div', { class: 'toolbar' },
        pauseBtn,
        tool('⭐', 'Award a star (C)', actions.crew),
        tool(words.collectionIcon, words.collection + ' (G)', actions.guide),
        tool('⚙️', 'Teacher settings (T)', actions.teacher),
        tool('⛶', 'Full screen (F)', actions.fullscreen));

      var banner = el('div', { class: 'banner hidden' });
      // Who's blocking the road (worlds with enemies), and how much mischief they have left.
      var foeIc = el('span', { class: 'ic' }), foeName = el('div', { class: 'nm' }), foeWhat = el('div', { class: 'what' });
      var foeFill = el('i'), foeHint = el('div', { class: 'hint' });
      var foe = el('div', { class: 'foe hidden' },
        el('div', { class: 'head' }, foeIc, el('div', null, foeName, foeWhat)),
        el('div', { class: 'left' }, el('span', { text: 'Mischief' }), el('div', { class: 'bar' }, foeFill)),
        foeHint);
      var deck = el('div', { class: 'deck' }, engine, el('div', { class: 'side' }, foe, next));
      var hud = el('div', { class: 'hud' }, route, deck, toolbar, banner);
      root.appendChild(hud);

      var last = {};
      function set(key, value, fn) { if (last[key] !== value) { last[key] = value; fn(value); } }

      return {
        el: hud,
        setVisible: function (v) { hud.classList.toggle('hidden', !v); },
        showTravel: function (v) { deck.classList.toggle('hidden', !v); },   // (the gauge's own class is rewritten with each status)
        // info: { status, relDb, relThreshold, fraction, leg, complete }
        update: function (info) {
          var st = STATUS[info.status] || STATUS.orbit;
          set('status', info.status, function () {
            engine.className = 'engine ' + info.status;
            ic.textContent = st.ic; label.textContent = st.label; sub.textContent = st.sub;
          });
          var max = (info.relThreshold || 12) + 12;
          var level = info.relDb === null || info.relDb === undefined ? 0 : Math.max(0, Math.min(1, info.relDb / max));
          set('bar', Math.round(level * 200), function () { barFill.style.width = (level * 100).toFixed(1) + '%'; });
          set('mark', info.relThreshold, function () { barMark.style.left = ((info.relThreshold || 12) / max * 100).toFixed(1) + '%'; });

          var pos = info.complete ? 1 : (info.leg + Math.min(1, info.fraction)) / n;
          set('pos', Math.round(pos * 2000), function () {
            fill.style.width = (pos * 100) + '%';
            ship.style.left = (pos * 100) + '%';
          });
          set('leg', info.leg + ':' + info.complete + ':' + (info.fraction >= 1), function () {
            stopEls.forEach(function (e, i) {
              e.classList.toggle('visited', i < info.leg || (info.complete && i <= info.leg) || (i === info.leg && info.fraction >= 1));
              e.classList.toggle('next', !info.complete && i === info.leg);
            });
            nextK.textContent = info.complete ? cap(words.journeyName) : words.nextStop;
            nextName.textContent = info.complete ? 'Complete!' : stops[info.leg].name;
          });
          set('pct', info.complete ? 'done' : Math.floor(info.fraction * 100), function (v) { pct.textContent = v === 'done' ? '🎉' : v + '%'; });
          set('sim', !!info.simulated, function (v) { simTag.classList.toggle('hidden', !v); });
          set('paused', !!info.paused, function (p) { pauseBtn.textContent = p ? '▶️' : '⏸'; });
        },
        // f: { icon, name, text, meter (1 full .. 0 won over), hint } or null to hide.
        foe: function (f) {
          set('foe', f ? f.name : '', function () {
            foe.classList.toggle('hidden', !f);
            if (!f) return;
            foeIc.textContent = f.icon; foeName.textContent = f.name; foeWhat.textContent = f.text; foeHint.textContent = f.hint || '';
          });
          if (f) set('foeMeter', Math.round(f.meter * 400), function () { foeFill.style.width = (f.meter * 100).toFixed(1) + '%'; });
        },
        banner: function (text, warn) {
          if (last.bannerText === (text || '') && last.bannerWarn === !!warn) return;
          last.bannerText = text || ''; last.bannerWarn = !!warn;
          banner.textContent = text || '';
          banner.classList.toggle('hidden', !text);
          banner.classList.toggle('warn', !!warn);
        }
      };
    }
  };
})(globalThis.QQ = globalThis.QQ || {});
