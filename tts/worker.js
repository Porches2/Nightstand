/* Nightstand voice worker: turns text into speech on the device with a small neural voice (Piper, LJ Speech). */
importScripts("ort.wasm.min.js");
ort.env.wasm.wasmPaths = new URL("./", self.location.href).href;
ort.env.wasm.numThreads = 1;
let cfg = null, session = null, phonemize = null, ready = null, minGen = 0;
const PARTS = 3;
async function init() {
  cfg = await (await fetch("voice.json")).json();
  const bufs = []; let got = 0; const total = 63531379;
  for (let i = 0; i < PARTS; i++) {
    const r = await fetch("voice." + i + ".bin"); if (!r.ok) throw new Error("voice part " + i + " " + r.status);
    if (r.body && r.body.getReader) {
      const rd = r.body.getReader(), chunks = []; let n = 0;
      for (;;) { const x = await rd.read(); if (x.done) break; chunks.push(x.value); n += x.value.length; got += x.value.length; postMessage({ type: "progress", pct: Math.min(96, Math.round(got / total * 96)) }); }
      const b = new Uint8Array(n); let o = 0; for (const c of chunks) { b.set(c, o); o += c.length; } bufs.push(b);
    } else { const b = new Uint8Array(await r.arrayBuffer()); got += b.length; bufs.push(b); postMessage({ type: "progress", pct: Math.round(got / total * 96) }); }
  }
  const all = new Uint8Array(bufs.reduce((n, b) => n + b.length, 0)); let o = 0; for (const b of bufs) { all.set(b, o); o += b.length; }
  session = await ort.InferenceSession.create(all, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
  phonemize = (await import("./phonemizer.js")).phonemize;
  postMessage({ type: "progress", pct: 100 });
}
async function toIds(text) {
  const m = cfg.phoneme_id_map, pad = m["_"], voice = (cfg.espeak && cfg.espeak.voice) || "en-us";
  const pieces = text.replace(/[“”"()\[\]*_]/g, " ").replace(/[—–]|--+/g, ", ").replace(/\s+/g, " ").trim().split(/(\s*[,.!?;:]+\s*)/);
  let ph = "";
  for (const p of pieces) {
    if (!p) continue;
    if (/^[\s,.!?;:]+$/.test(p)) { const c = p.trim()[0]; if (c) ph += c + " "; }
    else { const r = await phonemize(p, voice); ph += r.join(" "); }
  }
  ph = ph.trim(); if (!/[.!?,;:]$/.test(ph)) ph += ".";
  const ids = [...m["^"], ...pad];
  for (const ch of ph) { const v = m[ch]; if (v) { ids.push(...v, ...pad); } }
  ids.push(...m["$"]); return ids;
}
async function synth(text, rate) {
  const ids = await toIds(text), inf = cfg.inference || {};
  const feeds = {
    input: new ort.Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
    input_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor("float32", Float32Array.from([inf.noise_scale || 0.667, (inf.length_scale || 1) / (rate || 1), inf.noise_w || 0.8]), [3])
  };
  const out = await session.run(feeds); const pcm = out.output.data;
  return pcm instanceof Float32Array ? pcm : Float32Array.from(pcm);
}
let chain = Promise.resolve();
onmessage = e => {
  const d = e.data;
  if (d.type === "cancel") { minGen = d.gen; return; }
  if (d.type === "init") { if (!ready) ready = init(); ready.then(() => postMessage({ type: "ready" })).catch(err => { ready = null; postMessage({ type: "error", message: String(err && err.message || err) }); }); return; }
  if (d.type === "synth") chain = chain.then(async () => {
    if (d.gen < minGen) return;
    try { if (!ready) ready = init(); await ready; const t0 = performance.now(); const pcm = await synth(d.text, d.rate); if (d.gen < minGen) return; postMessage({ type: "audio", gen: d.gen, seq: d.seq, pcm, sr: cfg.audio.sample_rate, ms: performance.now() - t0 }, [pcm.buffer]); }
    catch (err) { postMessage({ type: "fail", gen: d.gen, seq: d.seq, message: String(err && err.message || err) }); }
  });
};
