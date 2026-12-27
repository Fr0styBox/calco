/**
 * Runs the published NAM AudioWorklet faster than real time, outside an
 * AudioContext. The worklet file only needs three globals, so a Worker (or Node)
 * can host it and we analyse with exactly the engine that plays.
 */
const QUANTUM = 128;
export const NAM_RATE = 48000;

interface Processor {
  port: { onmessage: ((e: { data: unknown }) => void) | null };
  process(i: Float32Array[][], o: Float32Array[][], p: Record<string, Float32Array>): boolean;
}

type Replies = Map<number, (r: { ok: boolean; error?: string; modelInfo?: unknown }) => void>;

let ctor: (new () => Processor) | null = null;
let paramNames: string[] = [];

export class OfflineNam {
  private readonly proc: Processor;
  private readonly replies: Replies;
  private nextId = 1;
  loudness: number | null = null;

  private constructor(proc: Processor, replies: Replies) {
    this.proc = proc;
    this.replies = replies;
  }

  static async create(importWorklet: () => Promise<unknown>, wasmBytes: ArrayBuffer): Promise<OfflineNam> {
    if (!ctor) {
      const g = globalThis as Record<string, unknown>;
      g.sampleRate = NAM_RATE;
      g.AudioWorkletProcessor = class {
        port = { onmessage: null, postMessage: (m: unknown) => (this as { reply?: (m: unknown) => void }).reply?.(m) };
      };
      g.registerProcessor = (_: string, c: new () => Processor) => {
        ctor = c;
        const d = (c as unknown as { parameterDescriptors?: { name: string }[] }).parameterDescriptors ?? [];
        paramNames = d.map((x) => x.name);
      };
      await importWorklet();
    }
    if (!ctor) throw new Error('The NAM engine did not register');
    const proc = new ctor();
    const replies = new Map();
    (proc as unknown as { reply: (m: { requestId: number }) => void }).reply = (m) => {
      replies.get(m.requestId)?.(m);
      replies.delete(m.requestId);
    };
    const nam = new OfflineNam(proc, replies);
    await nam.request({ type: 'init', wasmBytes });
    return nam;
  }

  private request(message: Record<string, unknown>): Promise<unknown> {
    const requestId = this.nextId++;
    return new Promise((resolve, reject) => {
      this.replies.set(requestId, (r) => (r.ok ? resolve(r.modelInfo) : reject(new Error(r.error))));
      this.proc.port.onmessage?.({ data: { ...message, requestId } });
    });
  }

  async load(json: string): Promise<void> {
    const info = (await this.request({ type: 'load-model', json, slimSize: -1 })) as { loudnessDb: number | null };
    this.loudness = info.loudnessDb;
  }

  render(input: Float32Array, gain: number): Float32Array {
    const out = new Float32Array(input.length);
    const inBlock = new Float32Array(QUANTUM);
    const outBlock = new Float32Array(QUANTUM);
    const params: Record<string, Float32Array> = {};
    for (const n of paramNames) params[n] = new Float32Array([/input/i.test(n) ? gain : 1]);
    for (let i = 0; i < input.length; i += QUANTUM) {
      const n = Math.min(QUANTUM, input.length - i);
      inBlock.fill(0);
      inBlock.set(input.subarray(i, i + n));
      this.proc.process([[inBlock]], [[outBlock]], params);
      out.set(n === QUANTUM ? outBlock : outBlock.subarray(0, n), i);
    }
    return out;
  }
}
