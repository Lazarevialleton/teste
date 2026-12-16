export function playSnip() {
  if (typeof window === "undefined") return;
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.01));
  noise.buffer = buffer;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass"; hp.frequency.value = 1800;
  const gp = ctx.createGain();
  gp.gain.setValueAtTime(0.6, now);
  gp.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  noise.connect(hp).connect(gp).connect(ctx.destination);
  noise.start(now);

  const osc = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(900, now);
  osc.frequency.exponentialRampToValueAtTime(120, now + 0.05);
  g2.gain.setValueAtTime(0.15, now);
  g2.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(g2).connect(ctx.destination);
  osc.start(now); osc.stop(now + 0.07);

  noise.onended = () => { ctx.close().catch(() => {}); };
}

export function playFenceCut() {
  if (typeof window === "undefined") return;
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  const now = ctx.currentTime;
  // metallic snip
  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.015));
  noise.buffer = buffer;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3200; bp.Q.value = 2.5;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.7, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  noise.connect(bp).connect(g).connect(ctx.destination);
  noise.start(now);
  // wire ping
  const osc = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(2600, now);
  osc.frequency.exponentialRampToValueAtTime(700, now + 0.09);
  g2.gain.setValueAtTime(0.22, now);
  g2.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  osc.connect(g2).connect(ctx.destination);
  osc.start(now); osc.stop(now + 0.13);
  // small rattle
  const osc2 = ctx.createOscillator();
  const g3 = ctx.createGain();
  osc2.type = "square"; osc2.frequency.setValueAtTime(140, now + 0.02);
  g3.gain.setValueAtTime(0.06, now + 0.02); g3.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc2.connect(g3).connect(ctx.destination);
  osc2.start(now + 0.02); osc2.stop(now + 0.1);
  noise.onended = () => { ctx.close().catch(() => {}); };
}

export function playScribble() {
  if (typeof window === "undefined") return;
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  const now = ctx.currentTime;
  const dur = 0.16;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate;
    const scratch = (Math.random() * 2 - 1) * 0.6;
    const tone = Math.sin(t * 180 * Math.PI * 2) * 0.15;
    data[i] = (scratch + tone) * Math.exp(-t * 14) * (0.7 + 0.3 * Math.sin(t * 55 * Math.PI * 2));
  }
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1600; bp.Q.value = 0.7;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 4200;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.28, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(bp).connect(lp).connect(g).connect(ctx.destination);
  src.start(now);
  src.onended = () => { ctx.close().catch(() => {}); };
}
