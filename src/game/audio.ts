let ctx: AudioContext | null = null;
let enabled = true;
let crowdGain: GainNode | null = null;
let crowdSources: AudioScheduledSourceNode[] = [];

export function setAudioEnabled(on: boolean) {
  enabled = on;
  if (!on) stopCrowd();
}

export function unlockAudio() {
  if (typeof window === "undefined") return;
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    /* audio unavailable */
  }
}

function tone(freq: number, dur: number, type: OscillatorType, gainValue: number, delay = 0, slideTo?: number) {
  if (!ctx || !enabled) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + dur);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.03);
}

function noiseBurst(dur: number, gainValue: number, delay = 0, freq = 400, q = 1.2) {
  if (!ctx || !enabled) return;
  const start = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(freq, start);
  filter.Q.setValueAtTime(q, start);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(start);
  src.stop(start + dur + 0.02);
}

export function playWhistle() {
  tone(880, 0.16, "square", 0.035);
  tone(1240, 0.12, "square", 0.025, 0.08);
}

export function playGoal() {
  tone(523, 0.12, "triangle", 0.05);
  tone(659, 0.14, "triangle", 0.05, 0.09);
  tone(784, 0.22, "triangle", 0.045, 0.18);
}

/** A kick leaving the foot: short thud plus leather noise. */
export function playKick() {
  tone(180, 0.09, "sine", 0.05);
  noiseBurst(0.08, 0.04, 0, 900, 0.8);
}

/** A missed chance or a shot that does not come off. */
export function playMiss() {
  tone(320, 0.22, "triangle", 0.035, 0, 90);
  noiseBurst(0.14, 0.03, 0.02, 280, 0.7);
}

/** A save, a block, or a tackle that wins the ball. */
export function playSave() {
  noiseBurst(0.1, 0.05, 0, 700, 1.4);
  tone(260, 0.08, "sine", 0.03, 0.02);
  tone(420, 0.1, "triangle", 0.025, 0.06);
}

/** A small flourish for a trophy or a career ending. */
export function playTrophy() {
  tone(523, 0.12, "triangle", 0.04);
  tone(659, 0.12, "triangle", 0.04, 0.1);
  tone(784, 0.14, "triangle", 0.045, 0.2);
  tone(1046, 0.28, "triangle", 0.04, 0.34);
}

/** A quieter two-note hit when a contract is signed. */
export function playSign() {
  tone(392, 0.12, "sine", 0.03);
  tone(523, 0.18, "triangle", 0.035, 0.1);
}

function brownBuffer(seconds: number) {
  if (!ctx) return null;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    last = (last + (Math.random() * 2 - 1) * 0.02) * 0.98;
    data[i] = last * 4;
  }
  return buffer;
}

/** Distant crowd bed for a big match. Looping, quiet, generated in code. */
export function startCrowd() {
  unlockAudio();
  if (!ctx || !enabled || crowdGain) return;
  const buffer = brownBuffer(2.4);
  if (!buffer) return;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.018, ctx.currentTime + 0.8);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 480;
  filter.Q.value = 0.7;
  filter.connect(gain);
  gain.connect(ctx.destination);
  const sources: AudioBufferSourceNode[] = [];
  // Two slightly offset loops so the bed does not click on a single loop point.
  for (const offset of [0, 1.1]) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(filter);
    src.start(ctx.currentTime, offset);
    sources.push(src);
  }
  crowdGain = gain;
  crowdSources = sources;
}

export function stopCrowd() {
  if (!ctx || !crowdGain) {
    crowdSources = [];
    crowdGain = null;
    return;
  }
  const gain = crowdGain;
  const sources = crowdSources;
  const now = ctx.currentTime;
  try {
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
  } catch {
    /* already fading */
  }
  window.setTimeout(() => {
    for (const src of sources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        /* already stopped */
      }
    }
    try {
      gain.disconnect();
    } catch {
      /* already disconnected */
    }
  }, 450);
  crowdGain = null;
  crowdSources = [];
}

export function isCrowdPlaying() {
  return crowdGain != null;
}
