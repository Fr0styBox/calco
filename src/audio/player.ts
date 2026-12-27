import { IrNode, LiveInput, NamEngine, type NamNode } from 'neural-amp-modeler-wasm';
import { EQ } from '../dsp/eq';

export const RATE = 48000;
const db = (x: number) => 10 ** (x / 20);
const base = new URL('./', document.baseURI).href;

export interface RigSettings { gain: number; eq: number[]; reverb: number; volume: number; delay: number; time: number }

/** Everything audible: the record on one side, the rig on the other, a crossfade between them. */
export class Player {
  readonly ctx: AudioContext;
  private readonly master: GainNode;
  readonly meter: AnalyserNode;
  private readonly record: GainNode;
  private readonly rigOut: GainNode;
  private readonly backing: GainNode;
  private readonly rigIn: GainNode;
  private readonly riff: GainNode;
  private readonly cab: IrNode;
  private readonly reverb: IrNode;
  private readonly eq: BiquadFilterNode[];
  private readonly volume: GainNode;
  private readonly echo: DelayNode;
  private readonly echoLevel: GainNode;
  private nam: NamNode;
  private sources: AudioBufferSourceNode[] = [];
  private live: LiveInput | null = null;
  private liveGain: GainNode;
  private startedAt = 0;
  private loopLength = 1;
  playing = false;

  private constructor(ctx: AudioContext, nam: NamNode) {
    this.ctx = ctx;
    this.nam = nam;
    const gain = (v = 1) => new GainNode(ctx, { gain: v });
    this.master = gain();
    this.meter = new AnalyserNode(ctx, { fftSize: 2048 });
    this.record = gain();
    this.rigOut = gain(0);
    this.backing = gain(0);
    this.rigIn = gain();
    this.riff = gain();
    this.liveGain = gain();
    this.volume = gain();
    this.cab = new IrNode(ctx);
    this.reverb = new IrNode(ctx);
    this.eq = EQ.map((b) => new BiquadFilterNode(ctx, { type: b.type, frequency: b.freq, Q: b.q }));
    this.riff.connect(this.rigIn);
    this.liveGain.connect(this.rigIn);
    this.rigIn.connect(nam).connect(this.cab.input);
    let last: AudioNode = this.cab.output;
    for (const f of this.eq) last = last.connect(f);
    last.connect(this.reverb.input);
    this.echo = new DelayNode(ctx, { maxDelayTime: 1, delayTime: 0.4 });
    this.echoLevel = gain(0);
    last.connect(this.echo).connect(this.echoLevel).connect(this.reverb.input);
    this.echo.connect(gain(0.35)).connect(this.echo);
    this.reverb.output.connect(this.volume).connect(this.rigOut).connect(this.master);
    this.record.connect(this.master);
    this.backing.connect(this.master);
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -3, ratio: 20, attack: 0.002, release: 0.1, knee: 0 });
    this.master.connect(limiter).connect(this.meter).connect(ctx.destination);
  }

  static async create(): Promise<Player> {
    const ctx = new AudioContext({ sampleRate: RATE, latencyHint: 'interactive' });
    const engine = await NamEngine.attach(ctx, { assetBaseUrl: `${base}engine/` });
    return new Player(ctx, await engine.createNode());
  }

  async decode(data: ArrayBuffer): Promise<AudioBuffer> {
    return this.ctx.decodeAudioData(data);
  }
  loadAmp(json: string) {
    return this.nam.loadModel(json);
  }
  setCab(ir: AudioBuffer | null) {
    this.cab.load(ir, { mix: 1 });
  }
  setRoom(ir: AudioBuffer) {
    this.reverb.load(ir, { mix: 0 });
  }
  setRig(s: RigSettings) {
    const t = this.ctx.currentTime;
    this.nam.inputGain.setTargetAtTime(db(s.gain), t, 0.02);
    this.eq.forEach((f, i) => f.gain.setTargetAtTime(s.eq[i], t, 0.02));
    this.reverb.setMix(s.reverb);
    this.echoLevel.gain.setTargetAtTime(s.delay, t, 0.02);
    this.echo.delayTime.setTargetAtTime(s.time, t, 0.05);
    this.volume.gain.setTargetAtTime(db(s.volume), t, 0.02);
  }

  /** Crossfade between the record and the rig. */
  hear(side: 'record' | 'rig', backing: boolean) {
    const t = this.ctx.currentTime;
    this.record.gain.setTargetAtTime(side === 'record' ? 1 : 0, t, 0.015);
    this.rigOut.gain.setTargetAtTime(side === 'rig' ? 1 : 0, t, 0.015);
    this.backing.gain.setTargetAtTime(side === 'rig' && backing ? 1 : 0, t, 0.015);
    this.riff.gain.setTargetAtTime(this.live ? 0 : 1, t, 0.015);
  }

  async play(record: AudioBuffer | null, riff: AudioBuffer | null, backing: AudioBuffer | null) {
    await this.ctx.resume();
    this.stop();
    const start = this.ctx.currentTime + 0.03;
    const add = (buffer: AudioBuffer | null, to: AudioNode) => {
      if (!buffer) return;
      const s = new AudioBufferSourceNode(this.ctx, { buffer, loop: true });
      s.connect(to);
      s.start(start);
      this.sources.push(s);
    };
    add(record, this.record);
    add(riff, this.riff);
    add(backing, this.backing);
    this.startedAt = start;
    this.loopLength = record?.duration ?? 1;
    this.playing = true;
  }
  stop() {
    for (const s of this.sources) {
      s.stop();
      s.disconnect();
    }
    this.sources = [];
    this.playing = false;
  }
  /** Position in the record's loop, 0 to 1. */
  get position(): number {
    return this.playing ? (Math.max(0, this.ctx.currentTime - this.startedAt) % this.loopLength) / this.loopLength : 0;
  }

  async openLive(deviceId?: string) {
    await this.ctx.resume();
    this.closeLive();
    this.live = await LiveInput.open(this.ctx, deviceId ? { deviceId } : undefined);
    this.live.output.connect(this.liveGain);
    return this.live;
  }
  closeLive() {
    this.live?.output.disconnect();
    this.live?.close();
    this.live = null;
  }
  get liveInput() {
    return this.live;
  }
}
