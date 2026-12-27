import * as ort from 'onnxruntime-web/webgpu';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import mjsUrl from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url';
import { BINS, FRAMES, GUITAR, SEGMENT, reconstruct, spectrogram } from '../dsp/demucs';

const MODEL =
  'https://huggingface.co/Andremi/audioweb-models/resolve/953d0a9e46fd364860c9413ee4c7a9aa4fbcae4b/demucs_htdemucs_6s_s78_fp16w_ca.onnx';
const MODEL_BYTES = 55439704;
const CACHE = 'calco-model-v1';

export type SeparateReply =
  | { type: 'download'; done: number }
  | { type: 'starting' }
  | { type: 'progress'; done: number; total: number; device: string }
  | { type: 'done'; left: Float32Array; right: Float32Array }
  | { type: 'error'; message: string };

const post = (m: SeparateReply, transfer: Transferable[] = []) => postMessage(m, { transfer });

ort.env.wasm.wasmPaths = { wasm: new URL(wasmUrl, import.meta.url).href, mjs: new URL(mjsUrl, import.meta.url).href };
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(6, Math.max(1, navigator.hardwareConcurrency - 2)) : 1;
ort.env.logLevel = 'error';

let session: ort.InferenceSession | null = null;
let device = '';

async function model(): Promise<Uint8Array> {
  const cache = await caches.open(CACHE).catch(() => null);
  const hit = await cache?.match(MODEL);
  if (hit) return new Uint8Array(await hit.arrayBuffer());
  const res = await fetch(MODEL);
  if (!res.ok || !res.body) throw new Error(`model ${res.status}`);
  const bytes = new Uint8Array(MODEL_BYTES);
  let at = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (at + value.length > MODEL_BYTES) throw new Error('model size');
    bytes.set(value, at);
    at += value.length;
    post({ type: 'download', done: at / MODEL_BYTES });
  }
  if (at !== MODEL_BYTES) throw new Error('model size');
  // A full disk or private window only costs the next visit a download.
  await cache?.put(MODEL, new Response(bytes.slice())).catch(() => {});
  return bytes;
}

async function open(provider: 'webgpu' | 'wasm'): Promise<void> {
  const bytes = await model();
  post({ type: 'starting' });
  await session?.release().catch(() => {});
  session = await ort.InferenceSession.create(bytes, { executionProviders: [provider] });
  device = provider;
}

async function run(left: Float32Array, right: Float32Array): Promise<[Float32Array, Float32Array]> {
  const mix = new Float32Array(2 * SEGMENT);
  mix.set(left);
  mix.set(right, SEGMENT);
  const out = await session!.run({
    mix: new ort.Tensor('float32', mix, [1, 2, SEGMENT]),
    spec: new ort.Tensor('float32', spectrogram(left, right), [1, 2, BINS, FRAMES, 2]),
  });
  const result = reconstruct(out.freq.data as Float32Array, out.time.data as Float32Array, GUITAR);
  if (!result[0].every(Number.isFinite)) throw new Error('not finite');
  return result;
}

async function separate(left: Float32Array, right: Float32Array): Promise<void> {
  const n = left.length;
  // Demucs expects the mix at zero mean and unit deviation.
  let sum = 0;
  let sq = 0;
  for (let i = 0; i < n; i++) {
    const m = (left[i] + right[i]) / 2;
    sum += m;
    sq += m * m;
  }
  const mean = sum / n;
  const std = Math.sqrt(Math.max(1e-12, sq / n - mean * mean)) + 1e-8;
  const hop = Math.round(SEGMENT * 0.75);
  const starts = [0];
  while (starts[starts.length - 1] + SEGMENT < n) starts.push(starts[starts.length - 1] + hop);
  const outL = new Float32Array(n);
  const outR = new Float32Array(n);
  const weight = new Float32Array(n);
  for (const [k, at] of starts.entries()) {
    post({ type: 'progress', done: k, total: starts.length, device });
    const l = new Float32Array(SEGMENT);
    const r = new Float32Array(SEGMENT);
    const len = Math.min(SEGMENT, n - at);
    for (let i = 0; i < len; i++) {
      l[i] = (left[at + i] - mean) / std;
      r[i] = (right[at + i] - mean) / std;
    }
    let res: [Float32Array, Float32Array];
    try {
      res = await run(l, r);
    } catch (e) {
      if (device !== 'webgpu') throw e;
      await open('wasm');
      res = await run(l, r);
    }
    for (let i = 0; i < len; i++) {
      const w = Math.min(i + 1, SEGMENT - i) / SEGMENT;
      outL[at + i] += res[0][i] * w * std;
      outR[at + i] += res[1][i] * w * std;
      weight[at + i] += w;
    }
  }
  for (let i = 0; i < n; i++) {
    outL[i] /= weight[i];
    outR[i] /= weight[i];
  }
  post({ type: 'done', left: outL, right: outR }, [outL.buffer, outR.buffer]);
}

onmessage = async (e: MessageEvent<{ left: Float32Array; right: Float32Array; cpu?: boolean }>) => {
  try {
    if (!session) {
      const gpu = !e.data.cpu && 'gpu' in navigator && (await (navigator as unknown as { gpu: { requestAdapter(): Promise<unknown> } }).gpu.requestAdapter().catch(() => null));
      if (gpu) await open('webgpu').catch(() => open('wasm'));
      else await open('wasm');
    }
    await separate(e.data.left, e.data.right);
  } catch (err) {
    post({ type: 'error', message: err instanceof Error ? err.message : String(err) });
  }
};
