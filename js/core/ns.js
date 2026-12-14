// Quiet Quest — every script hangs its parts on this one global object.
// Classic scripts (not ES modules) so the app runs from a double-clicked file.
(function (QQ) {
  QQ.version = '1.0.0';
  QQ.space = QQ.space || {};
  QQ.ui = QQ.ui || {};
})(globalThis.QQ = globalThis.QQ || {});
