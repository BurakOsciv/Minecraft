/* Synthesized Cartoon Web Audio Sound Effects (zero external MP3 files!) */
(() => {
  let ctx = null;
  let enabled = localStorage.getItem('goldcraft_sound') !== 'off';

  function getCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'triangle', gainPeak = 0.14, delay = 0, slideTo = null) {
    const audio = getCtx();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  window.GoldAudio = {
    isEnabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      localStorage.setItem('goldcraft_sound', enabled ? 'on' : 'off');
      if (enabled) this.pop();
      return enabled;
    },
    pop() {
      tone(420, 0.09, 'sine', 0.14, 0, 740);
    },
    openShop() {
      tone(330, 0.11, 'triangle', 0.14, 0, 520);
      tone(523.25, 0.12, 'triangle', 0.14, 0.07, 659.25);
      tone(783.99, 0.22, 'sine', 0.13, 0.14, 1046.5);
    },
    coin() {
      tone(987.77, 0.1, 'sine', 0.13, 0);
      tone(1318.51, 0.26, 'sine', 0.15, 0.08);
    },
    fanfare() {
      tone(523.25, 0.12, 'triangle', 0.16, 0);
      tone(659.25, 0.12, 'triangle', 0.16, 0.09);
      tone(783.99, 0.14, 'triangle', 0.17, 0.18);
      tone(1046.5, 0.38, 'sine', 0.18, 0.27);
      tone(1567.98, 0.32, 'sine', 0.09, 0.34);
    },
    error() {
      tone(240, 0.14, 'sawtooth', 0.08, 0, 170);
      tone(185, 0.18, 'sawtooth', 0.07, 0.11, 130);
    }
  };
})();
