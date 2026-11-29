/* Kalera Catch — tiny WebAudio beeps, no audio files needed.
 * The AudioContext is created/resumed only from a user gesture
 * (pointerdown / keydown), so browsers never block it.
 */
(function (root) {
  'use strict';

  var ctx = null;

  function ensure() {
    if (!ctx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { ctx = new AC(); }
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') { ctx.resume(); }
    return ctx;
  }

  function beep(freq, dur, type, vol, delay) {
    var c = ensure();
    if (!c) { return; }
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function catchSound() { beep(880, 0.12, 'sine', 0.16); beep(1318, 0.1, 'sine', 0.1, 0.06); }
  function gemSound() { beep(1046, 0.1, 'sine', 0.16); beep(1318, 0.1, 'sine', 0.14, 0.07); beep(1760, 0.16, 'sine', 0.12, 0.14); }
  function bombSound() { beep(220, 0.28, 'sawtooth', 0.16); beep(110, 0.32, 'sawtooth', 0.14, 0.08); }
  function levelSound() { beep(660, 0.1, 'triangle', 0.15); beep(880, 0.1, 'triangle', 0.15, 0.09); beep(1108, 0.18, 'triangle', 0.15, 0.18); }
  function gameOverSound() { beep(392, 0.18, 'triangle', 0.15); beep(311, 0.18, 'triangle', 0.15, 0.16); beep(233, 0.36, 'triangle', 0.15, 0.32); }

  root.KaleraAudio = {
    unlock: ensure,
    catch: catchSound,
    gem: gemSound,
    bomb: bombSound,
    level: levelSound,
    gameOver: gameOverSound
  };
})(typeof window !== 'undefined' ? window : globalThis);
