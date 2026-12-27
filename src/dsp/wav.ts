/** Mono 24-bit PCM. */
export function encodeWav(audio: Float32Array, rate: number): ArrayBuffer {
  const bytes = audio.length * 3;
  const out = new ArrayBuffer(44 + bytes + (bytes & 1));
  const v = new DataView(out);
  const tag = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  tag(0, 'RIFF'); v.setUint32(4, out.byteLength - 8, true); tag(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 3, true); v.setUint16(32, 3, true); v.setUint16(34, 24, true);
  tag(36, 'data'); v.setUint32(40, bytes, true);
  for (let i = 0; i < audio.length; i++) {
    const x = Math.round(Math.max(-1, Math.min(1, audio[i])) * 8388607);
    v.setUint8(44 + i * 3, x & 255);
    v.setUint8(45 + i * 3, (x >> 8) & 255);
    v.setUint8(46 + i * 3, (x >> 16) & 255);
  }
  return out;
}
