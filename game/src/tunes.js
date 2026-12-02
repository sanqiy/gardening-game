// Sunpatch Garden — tiny synthesized sounds, no audio files.
// Each effect is one or two short oscillator notes through a gain envelope.

export function freshSfx() {
  let ctx = null;
  return {
    ensure() {
      if (!ctx) {
        try {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch {
          ctx = null;
        }
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    play(name) {
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const notes = {
        plant: [[520, 0.09, 'triangle'], [660, 0.12, 'triangle']],
        water: [[880, 0.06, 'sine'], [620, 0.1, 'sine'], [440, 0.12, 'sine']],
        pick: [[740, 0.08, 'triangle'], [980, 0.14, 'triangle']],
        coin: [[990, 0.07, 'square'], [1320, 0.16, 'square']],
        weed: [[300, 0.1, 'sawtooth'], [180, 0.12, 'sawtooth']],
        day: [[392, 0.12, 'triangle'], [523, 0.12, 'triangle'], [659, 0.2, 'triangle']],
        click: [[700, 0.05, 'sine']],
        error: [[160, 0.16, 'sawtooth']],
      }[name];
      if (!notes) return;
      let t = now;
      for (const [freq, dur, wave] of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.12, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
        t += dur * 0.7;
      }
    },
    muted: false,
  };
}
