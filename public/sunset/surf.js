/* the sea. it's only noise, turned up and down slowly */
let ctx, out, on = false;
export async function surf() {
  if (!ctx) {
    if (navigator.audioSession) navigator.audioSession.type = "playback"; ctx = new (window.AudioContext || window.webkitAudioContext)(); const N = ctx.sampleRate * 12, b = ctx.createBuffer(2, N, ctx.sampleRate), EDGE = ctx.sampleRate * .6;
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0, lower = 0; for (let i = 0; i < N; i++) { const t = i / ctx.sampleRate, n = Math.random() * 2 - 1, wave = (k, off) => { const q = ((t + off) / 12 * k) % 1; return q < .42 ? Math.sin(q / .42 * Math.PI / 2) ** 2 : Math.exp(-(q - .42) * 6); }, v = .18 + .82 * Math.max(wave(2, ch * .5), .7 * wave(3, 1.7)); low += (n - low) * .09; lower += (low - lower) * .25; d[i] = (lower * 2.6 + (n - low) * .07 * v) * v; } for (let i = 0; i < EDGE; i++) { const k = i / EDGE; d[i] = d[i] * k + d[N - EDGE + i | 0] * (1 - k); } }
    const src = ctx.createBufferSource(); src.buffer = b; src.loop = true; src.loopEnd = 11.4; out = ctx.createGain(); out.gain.value = 0; src.connect(out).connect(ctx.destination); src.start();
  }
  await ctx.resume(); on = !on; out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(on ? .85 : 0, ctx.currentTime, .35); return on;
}
