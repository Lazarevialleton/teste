let audioCtx: AudioContext | null = null;

function getCtx() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx || audioCtx.state === "closed") audioCtx = new Ctx();
  if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}

function noiseBurst(ctx: AudioContext, now: number, dur: number, freq: number, q: number, vol: number, type: BiquadFilterType = "bandpass") {
  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (dur / 5)));
  noise.buffer = buffer;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(f).connect(g).connect(ctx.destination);
  noise.start(now);
  return noise;
}

export function playPlierCut() {
  const ctx = getCtx(); if (!ctx) return;
  const now = ctx.currentTime;
  // Transitoire métallique net - coup de cisaille
  noiseBurst(ctx, now, 0.06, 3800, 5, 0.85, "bandpass");
  // Corps métallique résonnant
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(2200, now);
  osc.frequency.exponentialRampToValueAtTime(180, now + 0.055);
  g.gain.setValueAtTime(0.22, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  osc.connect(g).connect(ctx.destination);
  osc.start(now); osc.stop(now + 0.08);
  // Snap de fil tendu - triangle descendant
  const o2 = ctx.createOscillator(); const g2 = ctx.createGain();
  o2.type = "triangle";
  o2.frequency.setValueAtTime(2800, now + 0.01);
  o2.frequency.exponentialRampToValueAtTime(350, now + 0.09);
  g2.gain.setValueAtTime(0.0001, now); g2.gain.linearRampToValueAtTime(0.25, now + 0.012); g2.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  o2.connect(g2).connect(ctx.destination); o2.start(now); o2.stop(now + 0.12);
  // Résonance grave - le "clac" final
  const o3 = ctx.createOscillator(); const g3 = ctx.createGain();
  o3.type = "sine";
  o3.frequency.setValueAtTime(80, now + 0.02);
  g3.gain.setValueAtTime(0.0001, now + 0.02); g3.gain.linearRampToValueAtTime(0.15, now + 0.025); g3.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  o3.connect(g3).connect(ctx.destination); o3.start(now + 0.02); o3.stop(now + 0.2);
  // Queue métallique
  noiseBurst(ctx, now + 0.025, 0.07, 1200, 1.5, 0.1, "highpass");
}

export function playFenceCut() { playPlierCut(); }

export function playScribble() {
  const ctx = getCtx(); if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.18;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate;
    const scratch = (Math.random() * 2 - 1) * 0.55;
    const tone = Math.sin(t * 190 * Math.PI * 2) * 0.12;
    data[i] = (scratch + tone) * Math.exp(-t * 13) * (0.75 + 0.25 * Math.sin(t * 60 * Math.PI * 2));
  }
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1700; bp.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.24, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(bp).connect(g).connect(ctx.destination);
  src.start(now);
}

export function playUiClick(kind: "button" | "soft" | "nav" = "button") {
  const ctx = getCtx(); if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  if (kind === "nav") {
    osc.type = "sine"; osc.frequency.setValueAtTime(620, now); osc.frequency.exponentialRampToValueAtTime(320, now + 0.05);
    g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  } else if (kind === "soft") {
    osc.type = "sine"; osc.frequency.setValueAtTime(420, now); osc.frequency.exponentialRampToValueAtTime(260, now + 0.04);
    g.gain.setValueAtTime(0.045, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
  } else {
    osc.type = "triangle"; osc.frequency.setValueAtTime(900, now); osc.frequency.exponentialRampToValueAtTime(260, now + 0.035);
    g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
  }
  osc.connect(g).connect(ctx.destination); osc.start(now); osc.stop(now + 0.07);
}

export function playSuccess() {
  const ctx = getCtx(); if (!ctx) return;
  const now = ctx.currentTime;
  [523, 784].forEach((f, i) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.type='sine'; o.frequency.value=f; g.gain.setValueAtTime(0.0001, now+i*0.06); g.gain.linearRampToValueAtTime(0.06, now+i*0.06+0.01); g.gain.exponentialRampToValueAtTime(0.001, now+i*0.06+0.18); o.connect(g).connect(ctx.destination); o.start(now+i*0.06); o.stop(now+i*0.06+0.2); });
}

export function playSprayStart() {
  const ctx = getCtx(); if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.7;
  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate;
    const envelope = Math.min(1, t / 0.06) * (1 - Math.max(0, (t - 0.5) / 0.2));
    data[i] = (Math.random() * 2 - 1) * envelope;
  }
  noise.buffer = buffer;
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2600;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 5200; bp.Q.value = 0.6;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.12, now); g.gain.linearRampToValueAtTime(0.22, now + 0.12); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(hp).connect(bp).connect(g).connect(ctx.destination);
  noise.start(now);
}

export function playSprayDone() {
  const ctx = getCtx(); if (!ctx) return;
  const now = ctx.currentTime;
  [392, 587, 784].forEach((f, i) => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = i === 2 ? "triangle" : "sine";
    o.frequency.setValueAtTime(f, now + i * 0.035);
    g.gain.setValueAtTime(0.0001, now + i * 0.035);
    g.gain.linearRampToValueAtTime(0.11, now + i * 0.035 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.035 + 0.24);
    o.connect(g).connect(ctx.destination);
    o.start(now + i * 0.035); o.stop(now + i * 0.035 + 0.25);
  });
  noiseBurst(ctx, now, 0.05, 1800, 1.2, 0.05, "lowpass");
}
