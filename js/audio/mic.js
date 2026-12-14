// Microphone access. Audio never leaves the browser: we only read loudness.
(function (QQ) {
  function supported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }

  async function listDevices() {
    var devs = await navigator.mediaDevices.enumerateDevices();
    return devs.filter(function (d) { return d.kind === 'audioinput'; }).map(function (d, i) {
      return { deviceId: d.deviceId, label: d.label || ('Microphone ' + (i + 1)) };
    });
  }

  async function open(deviceId) {
    var audio = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    if (deviceId) audio.deviceId = { exact: deviceId };
    var stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: audio });
    } catch (e) {
      // The saved microphone may be gone (unplugged, different room): fall back to the default one.
      if (deviceId && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) return open(null);
      throw e;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    var ctx = new Ctx();
    if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) { /* resumes on next click */ } }
    var source = ctx.createMediaStreamSource(stream);
    var analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    var buf = new Float32Array(analyser.fftSize);
    var track = stream.getAudioTracks()[0];
    var info = track.getSettings ? track.getSettings() : {};
    var ended = false;
    track.addEventListener('ended', function () { ended = true; });

    return {
      deviceId: info.deviceId || deviceId || null,
      label: track.label || 'Microphone',
      readDb: function () {
        if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(function () {});
        analyser.getFloatTimeDomainData(buf);
        var sum = 0;
        for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        return QQ.noise.rmsToDb(Math.sqrt(sum / buf.length));
      },
      isLive: function () { return !ended && track.readyState === 'live'; },
      isMuted: function () { return track.muted === true; },
      onEnded: function (cb) { track.addEventListener('ended', cb); },
      stop: function () {
        if (ended && ctx.state === 'closed') return;
        ended = true;
        stream.getTracks().forEach(function (t) { t.stop(); });
        if (ctx.state !== 'closed') ctx.close().catch(function () {});
      }
    };
  }

  // Sample the silent room for a few seconds; the median is the baseline.
  function calibrate(mic, seconds, onTick) {
    return new Promise(function (resolve) {
      var samples = [];
      var start = performance.now();
      var lastWhole = -1;
      var timer = setInterval(function () {
        samples.push(mic.readDb());
        var elapsed = (performance.now() - start) / 1000;
        var remaining = Math.max(0, Math.ceil(seconds - elapsed));
        if (remaining !== lastWhole) { lastWhole = remaining; if (onTick) onTick(remaining); }
        if (elapsed >= seconds) {
          clearInterval(timer);
          resolve(QQ.noise.median(samples));
        }
      }, 50);
    });
  }

  QQ.mic = { supported: supported, listDevices: listDevices, open: open, calibrate: calibrate };
})(globalThis.QQ = globalThis.QQ || {});
