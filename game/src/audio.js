// Synthesised sound: no audio files, everything is WebAudio. The engine hum
// follows throttle, the wind follows speed, and events play short notes.
export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc1 = null;
  let engineOsc2 = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (started) return;
    started = true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);

      // Engine: two detuned oscillators through a low-pass filter.
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.connect(master);
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineGain.connect(filter);
      engineOsc1 = ctx.createOscillator();
      engineOsc1.type = 'sawtooth';
      engineOsc1.frequency.value = 55;
      engineOsc1.connect(engineGain);
      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'square';
      engineOsc2.frequency.value = 82;
      engineOsc2.connect(engineGain);
      engineOsc1.start();
      engineOsc2.start();

      // Wind: looped noise through a band-pass filter.
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 500;
      band.Q.value = 0.6;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      noise.connect(band);
      band.connect(windGain);
      windGain.connect(master);
      noise.start();
    } catch {
      ctx = null;
    }
  }

  function tone(freq, at, dur, vol, type = 'sine') {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(vol, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  return {
    /** Call from any user gesture; safe to call often. */
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setMuted(value) {
      muted = value;
      if (master && ctx) master.gain.value = muted ? 0 : 0.5;
    },
    isMuted() {
      return muted;
    },
    /** Engine and wind follow the flight state; call every frame. */
    update(throttle, speed, airborne) {
      if (!ctx) return;
      const t = ctx.currentTime;
      const rpm = 40 + throttle * 70 + speed * 0.35;
      engineOsc1.frequency.setTargetAtTime(rpm, t, 0.1);
      engineOsc2.frequency.setTargetAtTime(rpm * 1.5, t, 0.1);
      engineGain.gain.setTargetAtTime(airborne ? 0.05 + throttle * 0.1 : 0.02 + throttle * 0.05, t, 0.1);
      windGain.gain.setTargetAtTime(airborne ? Math.min(0.16, speed * 0.0012) : 0, t, 0.15);
    },
    ring() {
      if (!ctx) return;
      const t = ctx.currentTime;
      tone(659, t, 0.35, 0.22);
      tone(988, t + 0.09, 0.5, 0.2);
    },
    landing() {
      if (!ctx) return;
      const t = ctx.currentTime;
      tone(523, t, 0.3, 0.2);
      tone(659, t + 0.1, 0.3, 0.2);
      tone(784, t + 0.2, 0.45, 0.2);
    },
    crash() {
      if (!ctx) return;
      const t = ctx.currentTime;
      tone(70, t, 0.6, 0.35, 'sawtooth');
      tone(45, t + 0.05, 0.8, 0.3, 'sine');
    },
    click() {
      if (!ctx) return;
      tone(880, ctx.currentTime, 0.08, 0.12, 'triangle');
    },
    warn() {
      if (!ctx) return;
      tone(440, ctx.currentTime, 0.18, 0.15, 'square');
    },
  };
}
