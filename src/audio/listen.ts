/** Records the sound of a browser tab the user picks. */
export const canListen = () => 'getDisplayMedia' in (navigator.mediaDevices ?? {}) && 'MediaRecorder' in window;

export class NoTabAudio extends Error {}

export async function listenToTab(seconds: number, onTime: (left: number) => void, stop: AbortSignal): Promise<ArrayBuffer> {
  // Keep Calco in front: the browser would otherwise jump to the shared tab.
  const Controller = (window as unknown as { CaptureController?: new () => { setFocusBehavior(b: string): void } }).CaptureController;
  const controller = Controller && new Controller();
  controller?.setFocusBehavior('no-focus-change');
  const options = {
    ...(controller && { controller }),
    video: true,
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false },
    selfBrowserSurface: 'exclude',
    systemAudio: 'include',
  };
  const stream = await navigator.mediaDevices.getDisplayMedia(options as DisplayMediaStreamOptions);
  try {
    const audio = stream.getAudioTracks();
    if (!audio.length) throw new NoTabAudio();
    const recorder = new MediaRecorder(new MediaStream(audio), { audioBitsPerSecond: 256_000 });
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const ended = new Promise<void>((ok, no) => {
      recorder.onstop = () => ok();
      recorder.onerror = () => no(new Error('recording failed'));
    });
    const finish = () => recorder.state !== 'inactive' && recorder.stop();
    const start = performance.now();
    recorder.start();
    onTime(seconds);
    const timer = setInterval(() => {
      const left = seconds - (performance.now() - start) / 1000;
      onTime(Math.max(0, left));
      if (left <= 0) finish();
    }, 200);
    stop.addEventListener('abort', finish);
    audio[0].addEventListener('ended', finish);
    await ended.finally(() => clearInterval(timer));
    return await new Blob(parts, { type: recorder.mimeType }).arrayBuffer();
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
}
