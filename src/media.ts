export const maxSeconds = 30;
const rate = 24000;

// Mono 16-bit PCM, 24 kHz. No temporary file or network transcription.
export function wave(samples: Float32Array) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const tag = (i: number, s: string) => bytes.set(new TextEncoder().encode(s), i);
  tag(0, 'RIFF');
  view.setUint32(4, bytes.length - 8, true);
  tag(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((v, i) =>
    view.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(v * 32768))), true),
  );
  return bytes;
}
function asData(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return 'data:audio/wav;base64,' + btoa(binary);
}

export function microphone(
  onReady: (audio: string, seconds: number) => void,
  update: (seconds: number, peak: number) => void,
  ended: (error?: string) => void,
) {
  let stream: MediaStream | undefined,
    context: AudioContext | undefined,
    node: ScriptProcessorNode | undefined;
  let timer: ReturnType<typeof setTimeout>;
  const blocks: Float32Array[] = [];
  let length = 0,
    closed = false,
    sampleRate = rate;
  function stop(save = false, error?: string) {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    stream?.getTracks().forEach((t) => t.stop());
    if (node) {
      node.onaudioprocess = null;
      node.disconnect();
    }
    context?.close().catch(() => {});
    if (save && length > sampleRate * 0.22) {
      const combined = new Float32Array(length);
      let offset = 0;
      for (const block of blocks) {
        combined.set(block, offset);
        offset += block.length;
      }
      const resampled = new Float32Array(
        Math.min(rate * maxSeconds, Math.floor((length * rate) / sampleRate)),
      );
      for (let i = 0; i < resampled.length; i++) {
        const start = Math.floor((i * sampleRate) / rate),
          end = Math.max(start + 1, Math.floor(((i + 1) * sampleRate) / rate));
        let sum = 0;
        for (let j = start; j < end; j++) sum += combined[j];
        resampled[i] = sum / (end - start);
      }
      onReady(asData(wave(resampled)), Math.ceil(resampled.length / rate));
    }
    ended(error || (save && length <= sampleRate * 0.22 ? 'short' : ''));
  }
  async function start() {
    if (closed || context) return;
    timer = setTimeout(() => stop(false, 'timeout'), 30000);
    try {
      context = new AudioContext();
      const resume = context.resume().catch(() => {});
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (closed) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.getTracks().forEach((t) => (t.onended = () => stop(false, 'media')));
      await resume;
      if (closed) return;
      if (context.state !== 'running') throw Error();
      sampleRate = context.sampleRate;
      const source = context.createMediaStreamSource(stream);
      // ScriptProcessor also works on older WebKit builds without AudioWorklet.
      // Its output buffer stays silent, avoiding microphone feedback.
      node = context.createScriptProcessor(4096, 1, 1);
      node.onaudioprocess = (e) => {
        if (closed) return;
        const block = new Float32Array(e.inputBuffer.getChannelData(0));
        blocks.push(block);
        length += block.length;
        let power = 0;
        for (const v of block) power += v * v;
        update(Math.floor(length / sampleRate), Math.min(1, Math.sqrt(power / block.length) * 9));
        if (length >= sampleRate * maxSeconds) stop(true);
      };
      clearTimeout(timer);
      timer = setTimeout(() => stop(true), maxSeconds * 1000);
      source.connect(node);
      node.connect(context.destination);
      update(0, 0);
    } catch {
      stop(false, 'media');
    }
  }
  return { start, stop };
}

export async function picture(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12_000_000)
    throw Error();
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1500 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const jpeg = canvas.toDataURL('image/jpeg', 0.84);
    if (jpeg.length > 2_000_000 || !jpeg.startsWith('data:image/jpeg;base64,')) throw Error();
    return jpeg;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function voiceFor(fr: boolean) {
  return window.speechSynthesis
    ?.getVoices()
    .find((v) => v.localService && v.lang.toLowerCase().startsWith(fr ? 'fr' : 'en'));
}

let chimeContext: AudioContext | undefined;
export function enableChime() {
  try {
    chimeContext ??= new AudioContext();
    void chimeContext.resume().catch(() => {});
  } catch {
    /* Focus works without an audio device. */
  }
}
export function chime() {
  const ctx = chimeContext;
  if (!ctx || ctx.state !== 'running') return;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    const start = ctx.currentTime + i * 0.105;
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.055, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.67);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.68);
  });
}
