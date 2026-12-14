// Small DOM helpers. All text goes in with textContent, never as HTML.
(function (QQ) {
  var ui = QQ.ui = QQ.ui || {};

  ui.root = function () { return document.getElementById('ui'); };

  // el('button', { class: 'btn', text: 'Go', onclick: fn, title: '…' }, child, 'text', …)
  ui.el = function (tag, props) {
    var node = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v === undefined || v === null || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'style') Object.assign(node.style, v);
      else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (k === 'value') node.value = v;
      else if (k === 'checked' || k === 'disabled' || k === 'selected') node[k] = !!v;
      else node.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) append(node, arguments[i]);
    return node;
  };

  function append(node, child) {
    if (child === null || child === undefined || child === false) return;
    if (Array.isArray(child)) { child.forEach(function (c) { append(node, c); }); return; }
    node.appendChild(typeof child === 'string' || typeof child === 'number' ? document.createTextNode(String(child)) : child);
  }

  ui.clear = function (node) { while (node.firstChild) node.removeChild(node.firstChild); return node; };

  var openModals = [];
  // A centred card on a dimmed background. Returns { card, close }.
  ui.modal = function (opts) {
    opts = opts || {};
    var card = ui.el('div', { class: 'card' + (opts.wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true' });
    var overlay = ui.el('div', { class: 'overlay' }, card);
    var closed = false;
    var handle = {
      card: card,
      overlay: overlay,
      close: function () {
        if (closed) return;
        closed = true;
        overlay.remove();
        openModals = openModals.filter(function (m) { return m !== handle; });
        if (opts.onClose) opts.onClose();
      },
      dismissable: !!opts.dismissable
    };
    if (opts.dismissable) {
      overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) handle.close(); });
    }
    ui.root().appendChild(overlay);
    openModals.push(handle);
    return handle;
  };
  ui.anyModalOpen = function () { return openModals.length > 0; };
  ui.closeTopModal = function () {
    var top = openModals[openModals.length - 1];
    if (top && top.dismissable) { top.close(); return true; }
    return false;
  };

  ui.header = function (title, onClose) {
    return ui.el('div', { class: 'card-head' },
      ui.el('h2', { text: title }),
      onClose ? ui.el('button', { class: 'close-x', 'aria-label': 'Close', text: '✕', onclick: onClose }) : null);
  };

  ui.toast = function (text, ms) {
    var t = ui.el('div', { class: 'toast', text: text });
    ui.root().appendChild(t);
    setTimeout(function () { t.remove(); }, ms || 2600);
  };

  // Promise<boolean>: a friendly yes/no card (window.confirm is tiny on a projector).
  ui.confirm = function (message, okLabel, danger) {
    return new Promise(function (resolve) {
      var m = ui.modal({ dismissable: true, onClose: function () { resolve(false); } });
      m.card.appendChild(ui.el('p', { text: message, style: { fontSize: '1.2em' } }));
      m.card.appendChild(ui.el('div', { class: 'row end' },
        ui.el('button', { class: 'btn ghost', text: 'Cancel', onclick: function () { m.close(); } }),
        ui.el('button', { class: 'btn' + (danger ? ' danger' : ''), text: okLabel || 'OK', onclick: function () { resolve(true); m.close(); } })));
    });
  };
})(globalThis.QQ = globalThis.QQ || {});
