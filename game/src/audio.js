// Gobble Dash — every sound is synthesized with WebAudio: no audio files,
// no network, just oscillators and filtered noise. The barnyard band (a
// little music loop) starts once the player has pressed anything.

const NOTE = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0,
  B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
  A5: 880.0, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0,
  A3: 220.0, B3: 246.94, C2: 65.41, G2: 98.0,
};

// A cheerful farm tune: melody notes (0 = rest) over a walking bass.
const TUNE_MELODY = [
  NOTE.E4, NOTE.G4, NOTE.A4, NOTE.G4, NOTE.E4, NOTE.D4, NOTE.C4, 0,
  NOTE.E4, NOTE.G4, NOTE.A4, NOTE.C5, NOTE.A4, NOTE.G4, NOTE.E4, 0,
  NOTE.F4, NOTE.A4, NOTE.G4, NOTE.F4, NOTE.E4, NOTE.D4, NOTE.C4, 0,
  NOTE.D4, NOTE.E4, NOTE.D4, NOTE.C4, NOTE.D4, 0, NOTE.G3, 0,
];
const TUNE_BASS = [
  NOTE.C3, NOTE.C3, NOTE.G2, NOTE.C3, NOTE.F3, NOTE.F3, NOTE.C3, NOTE.G2,
  NOTE.C3, NOTE.C3, NOTE.G2, NOTE.C3, NOTE.F3, NOTE.F3, NOTE.C3, NOTE.G2,
  NOTE.F3, NOTE.F3, NOTE.C3, NOTE.F3, NOTE.G3, NOTE.G3, NOTE.C3, NOTE.G2,
  NOTE.G3, NOTE.G3, NOTE.C3, NOTE.G3, NOTE.C3, NOTE.C3, NOTE.G2, NOTE.G2,
];
const BEAT = 0.21;

export function createAudio() {
  return {
    ctx: null,
    muted: false,
    musicOn: false,
    musicStep: 0,
    musicNextAt: 0,
    started: false,
  };
}

/** Create (or resume) the context. Call from a user gesture. */
export function ensureAudio(audio) {
  if (!audio.ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
  }
  if (audio.ctx.state === 'suspended') void audio.ctx.resume();
  audio.started = true;
}

function tone(audio, freq, dur, type, gain, slideTo, when = 0) {
  if (!audio.ctx || audio.muted) return;
  const t0 = audio.ctx.currentTime + when;
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(audio.ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(audio, dur, freq, gain, when = 0) {
  if (!audio.ctx || audio.muted) return;
  const t0 = audio.ctx.currentTime + when;
  const len = Math.max(1, Math.floor(audio.ctx.sampleRate * dur));
  const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.ctx.createBufferSource();
  src.buffer = buf;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const g = audio.ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(audio.ctx.destination);
  src.start(t0);
}

export const sfx = {
  jump(audio) { noise(audio, 0.16, 900, 0.10); tone(audio, 300, 0.14, 'sine', 0.10, 620); },
  land(audio) { noise(audio, 0.08, 300, 0.10); },
  slide(audio) { noise(audio, 0.22, 1400, 0.08); },
  dash(audio) { noise(audio, 0.25, 2200, 0.12); tone(audio, 500, 0.2, 'sawtooth', 0.05, 1100); },
  corn(audio) { tone(audio, NOTE.E5, 0.09, 'square', 0.07); tone(audio, NOTE.G5, 0.12, 'square', 0.07, null, 0.07); },
  golden(audio) {
    [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C5 * 2].forEach((f, i) => tone(audio, f, 0.14, 'triangle', 0.10, null, i * 0.07));
  },
  feather(audio) { tone(audio, NOTE.A5, 0.16, 'sine', 0.09, NOTE.C5 * 2); },
  gobble(audio) {
    // Tom's signature: three quick low clucks, then a rising gobble.
    [0, 0.09, 0.18].forEach((t) => tone(audio, 190, 0.07, 'square', 0.10, 120, t));
    tone(audio, 220, 0.22, 'sawtooth', 0.07, 420, 0.26);
  },
  stumble(audio) {
    noise(audio, 0.25, 240, 0.22);
    tone(audio, 160, 0.3, 'sawtooth', 0.12, 55);
  },
  alarm(audio) {
    tone(audio, 660, 0.12, 'square', 0.08);
    tone(audio, 520, 0.12, 'square', 0.08, null, 0.14);
  },
  hide(audio) { tone(audio, 420, 0.18, 'sine', 0.08, 840); },
  stage(audio) {
    [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5].forEach((f, i) => tone(audio, f, 0.16, 'triangle', 0.09, null, i * 0.09));
  },
  caught(audio) {
    [NOTE.G4, NOTE.E4, NOTE.C4, NOTE.G3].forEach((f, i) => tone(audio, f, 0.34, 'sawtooth', 0.10, null, i * 0.3));
    noise(audio, 0.5, 180, 0.14, 0.1);
  },
  escaped(audio) {
    const seq = [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C5 * 2];
    seq.forEach((f, i) => tone(audio, f, 0.22, 'triangle', 0.11, null, i * 0.11));
    tone(audio, NOTE.C5 * 2, 0.6, 'triangle', 0.10, null, seq.length * 0.11);
  },
  click(audio) { tone(audio, 700, 0.06, 'square', 0.06); },
};

/** Advance the music loop; call once per frame while playing. */
export function musicTick(audio, playing) {
  if (!audio.ctx || audio.muted || !audio.started) return;
  if (!playing) { audio.musicOn = false; return; }
  if (!audio.musicOn) {
    audio.musicOn = true;
    audio.musicStep = 0;
    audio.musicNextAt = audio.ctx.currentTime + 0.05;
  }
  while (audio.musicNextAt < audio.ctx.currentTime + 0.12) {
    const i = audio.musicStep % TUNE_MELODY.length;
    const when = Math.max(0, audio.musicNextAt - audio.ctx.currentTime);
    const melody = TUNE_MELODY[i];
    if (melody) tone(audio, melody, BEAT * 0.92, 'square', 0.028, null, when);
    tone(audio, TUNE_BASS[i], BEAT * 0.95, 'triangle', 0.05, null, when);
    audio.musicStep += 1;
    audio.musicNextAt += BEAT;
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
