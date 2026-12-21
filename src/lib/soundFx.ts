import { isMotionEnabled } from './motionPreference';

export type SfxKind =
  | 'intro'
  | 'tap'
  | 'hover'
  | 'chime'
  | 'open'
  | 'close'
  | 'whoosh'
  | 'sparkle'
  | 'confirm';

type AudioGraph = {
  context: AudioContext;
  input: BiquadFilterNode;
  noise?: AudioBuffer;
};

type Note = readonly [
  frequency: number,
  offset: number,
  duration: number,
  level: number,
];

const STORAGE_KEY = 'kathi-sfx-v2';
const HOVER_COOLDOWN_MS = 95;
const DEDUP_MS = 60;
const INTERACTIVE_SELECTOR =
  'button, a, [role="button"], summary, select, input[type="range"], input[type="checkbox"], input[type="radio"]';
const IMPLICIT_SUBMIT_TYPES = new Set([
  'text', 'search', 'tel', 'url', 'email', 'password', 'date', 'month',
  'week', 'time', 'datetime-local', 'number',
]);
const pendingClicks = new Set<number>();
const listeners = new Set<() => void>();

let graph: AudioGraph | undefined;
let globalSubscribers = 0;
let lastExplicit = -Infinity;
let lastEnter = -Infinity;
let lastHover = -Infinity;
let enabled = true;

if (typeof window !== 'undefined') {
  try {
    enabled = window.localStorage.getItem(STORAGE_KEY) !== 'false';
  } catch {
    enabled = true;
  }
}

export function isSfxEnabled(): boolean {
  return enabled;
}

export function subscribeSfx(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function toggleSfx(): boolean {
  enabled = !enabled;

  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, String(enabled));
    }
  } catch {
    // Keep in-memory state when storage is blocked.
  }

  if (enabled) {
    playSfx('chime');
  }

  for (const listener of listeners) listener();
  return enabled;
}

function getGraph(): AudioGraph | undefined {
  if (graph && graph.context.state !== 'closed') return graph;
  if (typeof window === 'undefined') return undefined;

  const AudioContextClass =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioContextClass) return undefined;

  const context = new AudioContextClass();
  const input = context.createBiquadFilter();
  const compressor = context.createDynamicsCompressor();
  const master = context.createGain();

  input.type = 'lowpass';
  input.frequency.value = 6800;
  input.Q.value = Math.SQRT1_2;
  compressor.threshold.value = -6;
  compressor.knee.value = 10;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.12;
  master.gain.value = 0.96;

  input.connect(compressor);
  compressor.connect(master);
  master.connect(context.destination);

  graph = { context, input };
  return graph;
}

function createSweepNoise(context: AudioContext): AudioBuffer {
  const noise = context.createBuffer(
    1,
    Math.ceil(context.sampleRate * 0.32),
    context.sampleRate,
  );
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = Math.random() * 2 - 1;
  }

  return noise;
}

function envelope(
  param: AudioParam,
  time: number,
  attack: number,
  duration: number,
  peak: number,
): void {
  const end = time + duration;
  param.setValueAtTime(0.0001, time);
  param.exponentialRampToValueAtTime(peak, time + attack);
  param.exponentialRampToValueAtTime(0.0001, end - 0.004);
  param.linearRampToValueAtTime(0, end);
}

function oscillator(
  audio: AudioGraph,
  frequency: number,
  time: number,
  duration: number,
  peak: number,
  attack: number,
  type: OscillatorType = 'sine',
): void {
  const source = audio.context.createOscillator();
  const gain = audio.context.createGain();

  source.type = type;
  source.frequency.value = frequency;
  envelope(gain.gain, time, attack, duration, peak);
  source.connect(gain);
  gain.connect(audio.input);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };
  source.start(time);
  source.stop(time + duration);
}

function phrase(
  audio: AudioGraph,
  time: number,
  peak: number,
  notes: readonly Note[],
  attack = 0.009,
): void {
  for (const [frequency, offset, duration, level] of notes) {
    const start = time + offset;
    oscillator(audio, frequency, start, duration, peak * level, attack);
    oscillator(
      audio,
      frequency * 2,
      start,
      duration * 0.58,
      peak * level * 0.16,
      attack,
    );
  }
}

function silkSweep(audio: AudioGraph, time: number): void {
  const { context, input } = audio;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  const end = time + 0.3;

  source.buffer = audio.noise ??= createSweepNoise(context);
  filter.type = 'bandpass';
  filter.Q.value = 0.7;
  filter.frequency.setValueAtTime(360, time);
  filter.frequency.exponentialRampToValueAtTime(1450, time + 0.13);
  filter.frequency.exponentialRampToValueAtTime(520, end);
  envelope(gain.gain, time, 0.075, 0.3, 0.3);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(input);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
  source.start(time);
  source.stop(end);
}

function scheduleSfx(audio: AudioGraph, kind: SfxKind): void {
  const time = audio.context.currentTime + 0.008;

  switch (kind) {
    case 'tap':
      oscillator(audio, 620, time, 0.082, 0.34, 0.003, 'triangle');
      oscillator(audio, 1240, time, 0.052, 0.065, 0.003);
      break;
    case 'hover':
      oscillator(audio, 840, time, 0.039, 0.24, 0.004);
      break;
    case 'chime':
      phrase(audio, time, 0.36, [
        [587, 0, 0.24, 1],
        [880, 0.085, 0.26, 0.83],
        [1175, 0.155, 0.26, 0.56],
      ]);
      break;
    case 'open':
      phrase(
        audio,
        time,
        0.34,
        [
          [440, 0, 0.24, 1],
          [659, 0.065, 0.25, 0.84],
          [880, 0.14, 0.28, 0.74],
        ],
        0.025,
      );
      break;
    case 'close':
      phrase(
        audio,
        time,
        0.28,
        [
          [659, 0, 0.16, 0.9],
          [440, 0.08, 0.22, 1],
        ],
        0.014,
      );
      break;
    case 'whoosh':
      silkSweep(audio, time);
      break;
    case 'sparkle':
      phrase(audio, time, 0.32, [
        [880, 0, 0.15, 1],
        [1175, 0.055, 0.16, 0.85],
        [1568, 0.11, 0.2, 0.62],
      ]);
      break;
    case 'intro':
      phrase(
        audio,
        time,
        0.34,
        [
          [392, 0, 0.31, 1],
          [523, 0.07, 0.32, 0.83],
          [659, 0.14, 0.34, 0.79],
          [988, 0.23, 0.35, 0.62],
        ],
        0.02,
      );
      break;
    case 'confirm':
      phrase(
        audio,
        time,
        0.42,
        [
          [523, 0, 0.23, 0.85],
          [659, 0.075, 0.24, 0.83],
          [784, 0.15, 0.27, 0.85],
          [1046, 0.23, 0.39, 1],
        ],
        0.014,
      );
      break;
  }
}

function requestSfx(kind: SfxKind): boolean {
  if (!enabled || typeof window === 'undefined') return false;

  const requestedAt = performance.now();
  if (kind === 'hover' && requestedAt - lastHover < HOVER_COOLDOWN_MS) {
    return false;
  }

  try {
    const audio = getGraph();
    if (!audio) return false;

    if (audio.context.state === 'running') {
      scheduleSfx(audio, kind);
    } else {
      void audio.context
        .resume()
        .then(() => {
          if (
            enabled &&
            audio.context.state === 'running' &&
            performance.now() - requestedAt < 400
          ) {
            scheduleSfx(audio, kind);
          }
        })
        .catch(() => {});
    }

    if (kind === 'hover') lastHover = requestedAt;
    return true;
  } catch {
    // Audio errors must never interrupt the interaction.
    return false;
  }
}

export function playSfx(kind: SfxKind): void {
  const now = performance.now();
  if (now - lastEnter <= DEDUP_MS) return;

  if (requestSfx(kind)) lastExplicit = now;
}

function unlockAudio(): void {
  if (!enabled) return;

  try {
    const audio = getGraph();
    if (audio && audio.context.state !== 'running') {
      void audio.context.resume().catch(() => {});
    }
  } catch {
    // Retry on the next gesture.
  }
}

function getEventElement(event: Event): Element | undefined {
  return event.composedPath().find(
    (entry): entry is Element => entry instanceof Element,
  );
}

function onGlobalClick(event: MouseEvent): void {
  const isInteractive = event.composedPath().some(
    (entry) => entry instanceof Element && entry.matches(INTERACTIVE_SELECTOR),
  );
  if (!isInteractive) return;

  unlockAudio();
  const clickedAt = performance.now();
  const cutoff = clickedAt - DEDUP_MS;
  if (Math.max(lastExplicit, lastEnter) >= cutoff) return;

  const timer = window.setTimeout(() => {
    pendingClicks.delete(timer);
    if (Math.max(lastExplicit, lastEnter) < cutoff) requestSfx('tap');
  }, 0);
  pendingClicks.add(timer);
}

function isSubmitTarget(target: Element | undefined): boolean {
  if (!target) return false;
  if (target.matches('form')) return true;

  const control = target.closest('button, input');
  if (control instanceof HTMLButtonElement) return control.type === 'submit';
  if (!(control instanceof HTMLInputElement)) return false;
  if (control.type === 'submit' || control.type === 'image') return true;

  return control.form !== null && IMPLICIT_SUBMIT_TYPES.has(control.type);
}

function onGlobalKeyDown(event: KeyboardEvent): void {
  unlockAudio();
  if (event.key !== 'Enter' || event.repeat || event.isComposing) return;

  const now = performance.now();
  const kind = isSubmitTarget(getEventElement(event)) ? 'confirm' : 'tap';
  if (requestSfx(kind)) lastEnter = now;
}

export function initGlobalSfx(): () => void {
  if (typeof window === 'undefined') return () => {};

  globalSubscribers += 1;
  if (globalSubscribers === 1) {
    window.addEventListener('pointerdown', unlockAudio, true);
    window.addEventListener('keydown', onGlobalKeyDown, true);
    window.addEventListener('click', onGlobalClick, true);
  }

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    globalSubscribers -= 1;
    if (globalSubscribers !== 0) return;

    window.removeEventListener('pointerdown', unlockAudio, true);
    window.removeEventListener('keydown', onGlobalKeyDown, true);
    window.removeEventListener('click', onGlobalClick, true);
    for (const timer of pendingClicks) window.clearTimeout(timer);
    pendingClicks.clear();
  };
}

export function fireRoseConfetti(origin?: { x?: number; y?: number }): void {
  if (typeof window === 'undefined' || !isMotionEnabled()) return;

  void import('canvas-confetti')
    .then(({ default: confetti }) => {
      if (!isMotionEnabled()) return;
      return confetti({
        particleCount: 52,
        spread: 64,
        startVelocity: 24,
        origin: { x: origin?.x ?? 0.5, y: origin?.y ?? 0.7 },
        colors: ['#6E2D40', '#C27C92', '#E7A9BA', '#F7E4E9', '#E9BD66'],
      });
    })
    .catch(() => {});
}
