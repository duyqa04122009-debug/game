(function () {
  'use strict';
  var Sound = { ctx: null, on: true };
  window.Sound = Sound;

  Sound.unlock = function () {
    try {
      if (!Sound.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        Sound.ctx = new AC();
      }
      if (Sound.ctx.state === 'suspended') Sound.ctx.resume();
    } catch (e) {}
  };

  function tone(freq, dur, type, vol, delay) {
    var c = Sound.ctx;
    if (!c) return;
    var t = c.currentTime + (delay || 0);
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  Sound.play = function (name) {
    if (!Sound.on || !Sound.ctx) return;
    try {
      if (name === 'coin') {
        tone(988, 0.09, 'square', 0.06);
        tone(1319, 0.18, 'square', 0.06, 0.08);
      } else if (name === 'buy') {
        [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.14, 'triangle', 0.12, i * 0.07); });
      } else if (name === 'claim') {
        [659, 784, 988, 1319].forEach(function (f, i) { tone(f, 0.16, 'triangle', 0.12, i * 0.09); });
      } else if (name === 'error') {
        tone(180, 0.2, 'sawtooth', 0.08);
      } else {
        tone(700, 0.05, 'square', 0.04);
      }
    } catch (e) {}
  };

  document.addEventListener('pointerdown', Sound.unlock, { passive: true });
})();
