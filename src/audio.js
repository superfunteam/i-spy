const song = new Audio("/spy-funk.mp3");
song.preload = "none";
song.loop = true;
let ctx,
  playing = false;
export const audio = {
  music: localStorage.music !== "off",
  effects: localStorage.effects !== "off",
};
export function syncMusic(play = playing, volume = 0.37) {
  playing = play;
  song.volume = volume;
  if (playing && audio.music) song.play().catch(() => {});
  else song.pause();
}
export function unlock() {
  ctx ||= new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  if (playing && song.paused) syncMusic();
}
function note(freq, time, length, type = "sine", volume = 0.09, to = freq) {
  if (!audio.effects || !ctx) return;
  const osc = ctx.createOscillator(),
    amp = ctx.createGain(),
    t = ctx.currentTime + time;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(volume, t + 0.009);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}
// A paper swish has two edges. Sweep a band of noise, then flick the corner.
let noise;
function rustle(time, length, from, to, volume) {
  if (!audio.effects || !ctx) return;
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  const band = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  const t = ctx.currentTime + time;
  source.buffer = noise;
  band.type = "bandpass";
  band.Q.value = 1.1;
  band.frequency.setValueAtTime(from, t);
  band.frequency.exponentialRampToValueAtTime(to, t + length);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(volume, t + length * 0.28);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(band).connect(amp).connect(ctx.destination);
  source.start(t, Math.random() * 0.5, length);
}
function paper(t) {
  rustle(t, 0.32, 550, 4900, 0.19);
  rustle(t + 0.11, 0.18, 4400, 850, 0.12);
  rustle(t + 0.19, 0.08, 2000, 400, 0.21);
}
function stamp(t) {
  note(164, t, 0.23, "sine", 0.32, 48);
  rustle(t, 0.12, 1600, 220, 0.43);
  note(310, t + 0.04, 0.095, "triangle", 0.13, 115);
}
export function sound(event) {
  switch (event) {
    case "print":
      paper(0.22);
      for (let i = 0; i < 6; i++)
        rustle(0.58 + i * 0.055, 0.055, 1800, 550, 0.14);
      return stamp(0.94);
    case "paper":
      return paper(0);
    case "stamp":
      return stamp(0);
    case "mission":
      paper(0);
      stamp(0.49);
      // A short brass-and-bass spy sting resolves into the countdown.
      [165, 0, 330, 392, 370, 0, 247, 311, 330, 0, 659].forEach((f, i) => {
        if (!f) return;
        const t = 0.13 + i * 0.145;
        note(f, t, i === 10 ? 0.52 : 0.22, "triangle", 0.18, f * 0.985);
        note(f / 2, t, 0.27, "sine", 0.19);
        note(f * 1.5, t, 0.12, "square", 0.025);
      });
      paper(1.78);
      return paper(2.01);
    case "toot":
      // A descending raspberry, then one tiny squeak.
      for (let i = 0; i < 8; i++) {
        const t = i * 0.043 + i * i * 0.0015;
        note(155 - 10 * i, t, 0.115, "sawtooth", 0.11, 65 - 3 * i);
        rustle(t, 0.09, 550, 150, 0.25);
      }
      return note(240, 0.56, 0.18, "triangle", 0.23, 92);
    case "pop":
      return note(370, 0, 0.13, "sine", 0.15, 900);
    case "join":
      return [524, 784, 1048].forEach((f, i) => note(f, i * 0.06, 0.26));
    case "miss":
      return note(205, 0, 0.33, "triangle", 0.24, 64);
    case "tick":
      return note(760, 0, 0.135, "square", 0.045);
    case "go":
      return note(1210, 0, 0.46, "sine", 0.2);
    case "timeout":
      return [440, 370, 311, 220].forEach((f, i) =>
        note(f, i * 0.15, 0.65, "triangle", 0.23, f * 0.91),
      );
    case "win":
    case "final": {
      const melody =
        event === "win"
          ? [523, 659, 784, 1047, 0, 1047, 1319]
          : [523, 659, 784, 1047, 0, 784, 1047, 1319, 1568, 0, 1568, 2093];
      melody.forEach((f, i) => {
        if (!f) return;
        const length = i === melody.length - 1 ? 1.8 : 0.37;
        for (const m of [1, 1.25, 1.5])
          note(f * m, i * 0.105, length, "triangle", 0.092);
        note(f / 2, i * 0.105, length, "sawtooth", 0.042);
        note(125, i * 0.105, 0.2, "sine", 0.16, 40);
      });
    }
  }
}

// Preload while the target counts down. A scheduled rate curve stays in sync
// through pauses and reconnects, even if the tab throttles animation frames.
const tracks = new Map();
let source,
  bus,
  current,
  generation = 0;
export async function roundMusic(state, offset) {
  const live = state?.phase === "hunt" && !state.paused;
  const key = live ? state.round + "-" + state.deadline : null;
  if (key && current === key) return;
  current = key;
  const request = ++generation;
  if (source) {
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    source.stop(ctx.currentTime + 0.16);
    source = null;
  }
  if (!audio.music || !state || !ctx || (!live && state.phase !== "ready"))
    return;
  const index = (state.round - 1) % 2;
  if (!tracks.has(index)) {
    tracks.set(
      index,
      fetch("/round" + index + ".mp3")
        .then((r) => r.arrayBuffer())
        .then((raw) => ctx.decodeAudioData(raw)),
    );
  }
  try {
    const buffer = await tracks.get(index);
    if (request !== generation || !live) return;
    const length = state.config.seconds;
    const left = Math.min(
      length,
      (state.deadline - Date.now() - offset) / 1000,
    );
    if (left <= 0) return;
    const phase = 1 - left / length;
    const t = ctx.currentTime;
    source = ctx.createBufferSource();
    bus = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopEnd = index === 0 ? 30.55 : 32.1;
    bus.gain.setValueAtTime(0.0001, t);
    bus.gain.linearRampToValueAtTime(0.41, t + 0.1);
    source.connect(bus).connect(ctx.destination);
    const rates = Float32Array.from({ length: 121 }, (_, i) => {
      const p = phase + ((1 - phase) * i) / 120;
      return 0.82 + 0.56 * p * p;
    });
    source.playbackRate.setValueCurveAtTime(rates, t, left);
    // Integral of the playback rate. Short rounds jump into the busy section.
    const seek =
      (length === 15 ? 14.8 : 0) +
      length * (0.82 * phase + (0.56 * phase ** 3) / 3);
    source.start(t, seek % source.loopEnd);
    source.stop(t + left + 0.1);
  } catch {
    tracks.delete(index);
    if (request === generation && live) syncMusic(true);
  }
}
