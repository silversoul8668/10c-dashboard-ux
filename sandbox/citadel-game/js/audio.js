(function (global) {
  'use strict';

  var STORAGE_KEY_MUTE = 'citadel_10c_muted';
  var ctx = null;
  var masterGain = null;
  var muted = false;
  var ambientOn = false;
  var ambientNodes = null;
  var gestureBound = false;

  try {
    muted = localStorage.getItem(STORAGE_KEY_MUTE) === 'true';
  } catch (e) {
    muted = false;
  }

  function ensureContext() {
    if (!ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.7;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function bindFirstGesture() {
    if (gestureBound) return;
    gestureBound = true;
    var unlock = function () {
      ensureContext();
      if (ambientOn && !muted && !ambientNodes) {
        startAmbient();
      }
      global.removeEventListener('pointerdown', unlock, true);
      global.removeEventListener('keydown', unlock, true);
    };
    global.addEventListener('pointerdown', unlock, true);
    global.addEventListener('keydown', unlock, true);
  }

  bindFirstGesture();

  function bindLifecyclePause() {
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', function () {
        if (!ctx) return;
        if (document.hidden) {
          if (ctx.state === 'running') {
            ctx.suspend().catch(function () {});
          }
        } else if (!muted) {
          ctx.resume().catch(function () {});
        }
      });
    }
    if (global && global.addEventListener) {
      global.addEventListener('pagehide', function () {
        if (ctx && ctx.state === 'running') {
          ctx.suspend().catch(function () {});
        }
      });
    }
  }

  bindLifecyclePause();

  function playTone(freq, endFreq, duration, type, volume, delay) {
    if (muted) return;
    var audio = ensureContext();
    if (!audio || !masterGain) return;

    var now = audio.currentTime + (delay || 0);
    var osc = audio.createOscillator();
    var gain = audio.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.12, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function startAmbient() {
    if (muted || ambientNodes) return;
    var audio = ensureContext();
    if (!audio || !masterGain) return;

    var filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 1.4;

    var padGain = audio.createGain();
    padGain.gain.setValueAtTime(0.0001, audio.currentTime);
    padGain.gain.linearRampToValueAtTime(0.04, audio.currentTime + 1.2);

    var osc1 = audio.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 55; // A1 sub

    var osc2 = audio.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 82.41; // E2 fifth

    var osc3 = audio.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.value = 110.2; // A2 subtle detune

    var lfo = audio.createOscillator();
    var lfoGain = audio.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 95;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(filter);
    osc3.connect(filter);
    filter.connect(padGain);
    padGain.connect(masterGain);

    osc1.start();
    osc2.start();
    osc3.start();
    lfo.start();

    ambientNodes = {
      osc1: osc1,
      osc2: osc2,
      osc3: osc3,
      lfo: lfo,
      padGain: padGain
    };
  }

  function stopAmbient() {
    if (!ambientNodes || !ctx) {
      ambientNodes = null;
      return;
    }
    var nodes = ambientNodes;
    ambientNodes = null;
    try {
      var now = ctx.currentTime;
      nodes.padGain.gain.cancelScheduledValues(now);
      nodes.padGain.gain.setValueAtTime(Math.max(0.0001, nodes.padGain.gain.value), now);
      nodes.padGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      setTimeout(function () {
        try { nodes.osc1.stop(); } catch (e) {}
        try { nodes.osc2.stop(); } catch (e) {}
        try { nodes.osc3.stop(); } catch (e) {}
        try { nodes.lfo.stop(); } catch (e) {}
      }, 400);
    } catch (e) {}
  }

  var CitadelAudio = {
    playClick: function () {
      playTone(680, 340, 0.06, 'triangle', 0.09, 0);
    },

    playHover: function () {
      playTone(960, 1120, 0.035, 'sine', 0.03, 0);
    },

    playLaunch: function () {
      playTone(110, 220, 0.24, 'sawtooth', 0.08, 0);
      playTone(220, 440, 0.26, 'triangle', 0.09, 0.08);
      playTone(440, 660, 0.32, 'sine', 0.1, 0.16);
      playTone(880, 880, 0.38, 'sine', 0.06, 0.24);
    },

    playSwipe: function (dir) {
      if (dir === 'left' || dir === 'no' || dir === 'reject') {
        playTone(420, 190, 0.13, 'sawtooth', 0.08, 0);
      } else {
        playTone(320, 640, 0.13, 'triangle', 0.08, 0);
      }
    },

    playAlarm: function () {
      playTone(460, 290, 0.15, 'square', 0.06, 0);
      playTone(440, 260, 0.18, 'square', 0.06, 0.18);
    },

    playSuccess: function () {
      playTone(523.25, 523.25, 0.12, 'triangle', 0.08, 0);
      playTone(659.25, 659.25, 0.12, 'triangle', 0.08, 0.09);
      playTone(783.99, 783.99, 0.22, 'sine', 0.09, 0.18);
    },

    playLaser: function () {
      playTone(1040, 280, 0.08, 'sawtooth', 0.05, 0);
    },

    playExplosion: function () {
      playTone(180, 48, 0.18, 'square', 0.07, 0);
      playTone(110, 36, 0.2, 'sawtooth', 0.06, 0.02);
    },

    playPickup: function () {
      playTone(587.33, 880, 0.09, 'sine', 0.07, 0);
      playTone(880, 1174.66, 0.11, 'triangle', 0.06, 0.05);
    },

    playShockwave: function () {
      playTone(140, 620, 0.22, 'sine', 0.08, 0);
      playTone(620, 120, 0.28, 'triangle', 0.07, 0.1);
    },

    playHit: function () {
      playTone(190, 75, 0.14, 'sawtooth', 0.09, 0);
    },

    playLaneSwitch: function () {
      playTone(380, 540, 0.055, 'triangle', 0.06, 0);
    },

    toggleAmbient: function (on) {
      ambientOn = typeof on === 'boolean' ? on : !ambientOn;
      if (ambientOn && !muted) {
        startAmbient();
      } else {
        stopAmbient();
      }
      return ambientOn;
    },

    setMuted: function (bool) {
      muted = Boolean(bool);
      try {
        localStorage.setItem(STORAGE_KEY_MUTE, String(muted));
      } catch (e) {}
      if (masterGain && ctx) {
        masterGain.gain.setValueAtTime(muted ? 0 : 0.7, ctx.currentTime);
      }
      if (muted) {
        stopAmbient();
      } else if (ambientOn) {
        startAmbient();
      }
      return muted;
    },

    isMuted: function () {
      return muted;
    },

    isAmbientOn: function () {
      return ambientOn;
    }
  };

  global.CitadelAudio = CitadelAudio;
})(window);
