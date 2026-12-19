// Sthamly AI web: awaaz ka level (0 se 1) padhne ka chhota helper. Sirf dikhane ke liye; audio kahin save nahi hota.
// AudioContext ko user ke click ke andar hi banana chahiye, warna browser use suspended rakhta hai.

export interface LevelMeter {
  // Abhi ka level. Stream na jude ho to 0.
  level(): number;
  // getUserMedia ka stream jodta hai (tracks ka band karna caller ki zimmedari).
  attach(stream: MediaStream): void;
  // Analyser aur AudioContext band karta hai.
  close(): void;
}

export function createLevelMeter(): LevelMeter {
  let ctx: AudioContext | null = null;
  try {
    const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    if (Ctor) {
      ctx = new Ctor();
      if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    }
  } catch {
    ctx = null;
  }

  let analyser: AnalyserNode | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let buf: Uint8Array<ArrayBuffer> | null = null;
  let closed = false;

  return {
    attach(stream: MediaStream): void {
      if (ctx === null || closed) return;
      try {
        source = ctx.createMediaStreamSource(stream);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        buf = new Uint8Array(analyser.fftSize);
      } catch {
        analyser = null;
        buf = null;
      }
    },
    level(): number {
      if (analyser === null || buf === null) return 0;
      analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) {
        const d = (v - 128) / 128;
        sum += d * d;
      }
      return Math.min(1, Math.sqrt(sum / buf.length) * 3);
    },
    close(): void {
      closed = true;
      try {
        source?.disconnect();
      } catch {
        // already disconnected
      }
      analyser = null;
      buf = null;
      source = null;
      const c = ctx;
      ctx = null;
      if (c) void c.close().catch(() => undefined);
    },
  };
}
