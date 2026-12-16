// Just enough of a browser page for the setup screens to run in jsc.
var rafQueue = [], timers = [];
function requestAnimationFrame(fn) { rafQueue.push(fn); return rafQueue.length; }
function runFrames(n) { for (var i = 0; i < n; i++) { var q = rafQueue; rafQueue = []; q.forEach(function (f) { f(i * 16); }); } }
function setTimeout(fn) { timers.push(fn); return timers.length; }
function clearTimeout() {}
function setInterval() { return 0; }
function clearInterval() {}
var performance = { now: function () { return 0; } };
function Node(tag) {
  this.tagName = (tag || '').toUpperCase(); this.children = []; this.parentNode = null;
  this.style = { setProperty: function (k, v) { this[k] = v; } }; this.attrs = {}; this.listeners = {}; this._text = ''; this.className = '';
  var self = this;       // as on a real page, setting className replaces whatever classList had
  function list() { return self.className.split(/\s+/).filter(Boolean); }
  this.classList = { add: function (c) { if (!this.contains(c)) self.className = list().concat(c).join(' '); },
    remove: function (c) { self.className = list().filter(function (x) { return x !== c; }).join(' '); },
    toggle: function (c, on) { if (on === undefined) on = !this.contains(c); if (on) this.add(c); else this.remove(c); },
    contains: function (c) { return list().indexOf(c) >= 0; } };
}
Node.prototype = {
  appendChild: function (c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; },
  removeChild: function (c) { this.children = this.children.filter(function (x) { return x !== c; }); c.parentNode = null; return c; },
  remove: function () { if (this.parentNode) this.parentNode.removeChild(this); },
  get firstChild() { return this.children[0] || null; },
  set textContent(v) { this.children = []; this._text = String(v); },
  get textContent() { return this._text + this.children.map(function (c) { return c.textContent; }).join(''); },
  setAttribute: function (k, v) { this.attrs[k] = v; },
  addEventListener: function (k, f) { (this.listeners[k] = this.listeners[k] || []).push(f); },
  click: function () { var self = this; (this.listeners.click || []).forEach(function (f) { f.call(self, {}); }); },
  focus: function () {},
  after: function (n) { this.parentNode.appendChild(n); },
  get isConnected() { var n = this; while (n.parentNode) n = n.parentNode; return n === document.body; }
};
var document = { body: new Node('body'), createElement: function (t) { return new Node(t); }, createTextNode: function (s) { var n = new Node('#text'); n._text = s; return n; } };
var uiRoot = new Node('div'); document.body.appendChild(uiRoot);
document.getElementById = function (id) { return id === 'ui' ? uiRoot : null; };
var navigator = {}; var window = globalThis;

function findNode(node, pred) { if (pred(node)) return node; for (var i = 0; i < node.children.length; i++) { var r = findNode(node.children[i], pred); if (r) return r; } return null; }
function button(text) { return findNode(uiRoot, function (n) { return n.tagName === 'BUTTON' && n.textContent.indexOf(text) >= 0; }); }
function heading() { var h = findNode(uiRoot, function (n) { return n.tagName === 'H2' || n.tagName === 'H1'; }); return h ? h.textContent : ''; }
function settle() { var p = Promise.resolve(); for (var i = 0; i < 12; i++) p = p.then(function () {}); return p; }

// Async tests, run one after another with a fresh page each time.
var __uitests = [];
function uitest(name, fn) { __uitests.push({ name: name, fn: fn }); }
