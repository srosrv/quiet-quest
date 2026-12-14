// Full-screen celebration for stars and rank-ups. Click to finish early.
(function (QQ) {
  var ui = QQ.ui = QQ.ui || {};
  var COLORS = ['#ffd23f', '#ff5d8f', '#48dbfb', '#5ee69a', '#9b7fff', '#ff9f43'];

  // opts: { icon, title, subtitle, big, sound } → Promise that resolves when it ends.
  ui.celebrate = function (opts) {
    return new Promise(function (resolve) {
      var node = ui.el('div', { class: 'celebrate', role: 'status' },
        ui.el('div', { class: 'burst', text: opts.icon || '⭐' }),
        ui.el('div', { class: 'title', text: opts.title }),
        opts.subtitle ? ui.el('div', { class: 'subtitle', text: opts.subtitle }) : null);
      var pieces = opts.big ? 120 : 60;
      for (var i = 0; i < pieces; i++) {
        node.appendChild(ui.el('i', { class: 'confetti', style: {
          left: (Math.random() * 100) + 'vw', background: COLORS[i % COLORS.length],
          animationDuration: (2 + Math.random() * 2.5) + 's', animationDelay: (Math.random() * 0.8) + 's',
          transform: 'rotate(' + Math.floor(Math.random() * 360) + 'deg)'
        } }));
      }
      ui.root().appendChild(node);
      QQ.sfx.play(opts.sound || (opts.big ? 'rankup' : 'star'));
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        node.remove();
        resolve();
      }
      node.addEventListener('click', finish);
      setTimeout(finish, opts.big ? 5200 : 3600);
    });
  };
})(globalThis.QQ = globalThis.QQ || {});
