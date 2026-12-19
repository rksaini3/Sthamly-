// Sthamly AI web: jawab ko shabd-dar-shabd dikhane wala pacer.
// Provider kabhi kayi shabd ek saath bhejta hai (jaise poora vaakya). Ye un tukdon ko shabdon mein todkar
// ek sthir gati se dikhata hai. Bahut bakaya ho to tezi se aage badhta hai, taaki pichhe na rahe.
// Tab chhupi ho to turant poora text dikha deta hai.

export interface StreamPacer {
  // Naya tukda (delta) jodta hai.
  push(text: string): void;
  // Bacha hua sab turant dikhata hai (ruka ya error par).
  flush(): void;
  // Bakaya khatam hone par resolve hota hai, shabd-dar-shabd dikhate hue.
  drain(): Promise<void>;
}

// Shabd ke saath uske pichhe ka space rakhta hai, taaki joda hua text bilkul waisa hi bane.
export function tokenize(text: string): string[] {
  return text.match(/\S+\s*|\s+/g) ?? [];
}

// Ek step mein kitne tokens dikhane hain: bakaya jitna zyada, utne zyada.
export function tokensForBacklog(backlog: number): number {
  if (backlog > 60) return Math.ceil(backlog / 4);
  if (backlog > 20) return 3;
  return 1;
}

export interface PacerOptions {
  // Agla step kab chale. Default: 30 ms baad.
  schedule?: (fn: () => void) => void;
  // Tab chhupi ho to true. Default: document.hidden.
  isHidden?: () => boolean;
}

export function createStreamPacer(emit: (text: string) => void, options: PacerOptions = {}): StreamPacer {
  const schedule = options.schedule ?? ((fn: () => void) => void setTimeout(fn, 30));
  const isHidden = options.isHidden ?? (() => typeof document !== "undefined" && document.hidden);

  let queue: string[] = [];
  let scheduled = false;
  let waiters: Array<() => void> = [];

  function wake(): void {
    const list = waiters;
    waiters = [];
    for (const resolve of list) resolve();
  }

  function flush(): void {
    if (queue.length > 0) {
      const rest = queue.join("");
      queue = [];
      emit(rest);
    }
    wake();
  }

  function step(): void {
    scheduled = false;
    if (queue.length === 0) {
      wake();
      return;
    }
    if (isHidden()) {
      flush();
      return;
    }
    const n = tokensForBacklog(queue.length);
    emit(queue.splice(0, n).join(""));
    if (queue.length > 0) arm();
    else wake();
  }

  function arm(): void {
    if (scheduled) return;
    scheduled = true;
    schedule(step);
  }

  return {
    push(text: string): void {
      if (text.length === 0) return;
      queue.push(...tokenize(text));
      arm();
    },
    flush,
    drain(): Promise<void> {
      if (queue.length === 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        waiters.push(resolve);
        arm();
      });
    },
  };
}
