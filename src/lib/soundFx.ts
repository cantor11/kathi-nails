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
  noise: AudioBuffer;
};

type Note = readonly [
  frequency: number,
  offset: number,
  duration: number,
  level: number,
];

const STORAGE_KEY = 'kathi-sfx-enabled';
const HOVER_COOLDOWN_MS = 95;
const UNLOCK_EVENTS = ['pointerdown', 'click', 'touchstart', 'keydown'] as const;
const listeners = new Set<() => void>();

let graph: AudioGraph | undefined;
let resumeTask: Promise<boolean> | undefined;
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
    void unlockAudio().then(() => playSfx('chime'));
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
  input.frequency.value = 3800;
  input.Q.value = Math.SQRT1_2;
  compressor.threshold.value = -14;
  compressor.knee.value = 12;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.12;
  master.gain.value = 0.92;

  input.connect(compressor);
  compressor.connect(master);
  master.connect(context.destination);

  const noise = context.createBuffer(
    1,
    Math.ceil(context.sampleRate * 0.32),
    context.sampleRate,
  );
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = Math.random() * 2 - 1;
  }

  graph = { context, input, noise };
  return graph;
}

function resumeAudio(context: AudioContext): Promise<boolean> {
  if (context.state === 'running') return Promise.resolve(true);

  if (!resumeTask) {
    resumeTask = context
      .resume()
      .then(
        () => context.state === 'running',
        () => false,
      )
      .finally(() => {
        resumeTask = undefined;
      });
  }

  return resumeTask;
}

async function unlockAudio(): Promise<void> {
  if (!enabled) return;

  try {
    const audio = getGraph();
    if (audio && (await resumeAudio(audio.context))) {
      for (const event of UNLOCK_EVENTS) {
        window.removeEventListener(event, unlockAudio, true);
      }
    }
  } catch {
    // Retry on a subsequent gesture.
  }
}

if (typeof window !== 'undefined') {
  for (const event of UNLOCK_EVENTS) {
    window.addEventListener(event, unlockAudio, { capture: true, passive: true });
  }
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
    oscillator(audio, frequency, start, duration, peak * level * 0.84, attack);
    oscillator(
      audio,
      frequency * 2,
      start,
      duration * 0.7,
      peak * level * 0.16,
      attack,
    );
  }
}

function silkSweep(audio: AudioGraph, time: number): void {
  const { context, input, noise } = audio;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  const end = time + 0.3;

  source.buffer = noise;
  filter.type = 'bandpass';
  filter.Q.value = 0.7;
  filter.frequency.setValueAtTime(360, time);
  filter.frequency.exponentialRampToValueAtTime(1450, time + 0.13);
  filter.frequency.exponentialRampToValueAtTime(520, end);
  envelope(gain.gain, time, 0.105, 0.3, 0.2);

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
      oscillator(audio, 620, time, 0.09, 0.14, 0.003, 'triangle');
      oscillator(audio, 1240, time, 0.06, 0.055, 0.003);
      break;
    case 'hover':
      oscillator(audio, 840, time, 0.04, 0.075, 0.004, 'triangle');
      break;
    case 'chime':
      phrase(audio, time, 0.19, [
        [587, 0, 0.24, 1],
        [880, 0.085, 0.26, 0.83],
        [1175, 0.155, 0.26, 0.56],
      ]);
      break;
    case 'open':
      phrase(
        audio,
        time,
        0.18,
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
        0.15,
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
      phrase(audio, time, 0.17, [
        [880, 0, 0.15, 1],
        [1175, 0.055, 0.16, 0.85],
        [1568, 0.11, 0.2, 0.62],
      ]);
      break;
    case 'intro':
      phrase(
        audio,
        time,
        0.18,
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
        0.22,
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

export function playSfx(kind: SfxKind): void {
  if (!enabled || typeof window === 'undefined') return;

  try {
    const audio = getGraph();
    if (!audio) return;

    const play = () => {
      if (!enabled) return;
      if (kind === 'hover') {
        const now = performance.now();
        if (now - lastHover < HOVER_COOLDOWN_MS) return;
        lastHover = now;
      }
      scheduleSfx(audio, kind);
    };

    if (audio.context.state === 'running') {
      play();
      return;
    }

    const requestedAt = performance.now();
    void resumeAudio(audio.context)
      .then((running) => {
        if (running && performance.now() - requestedAt < 400) play();
      })
      .catch(() => {});
  } catch {
    // Audio errors must never interrupt UX.
  }
}

export function fireRoseConfetti(origin?: { x?: number; y?: number }): void {
  if (
    typeof window === 'undefined' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  void import('canvas-confetti')
    .then(({ default: confetti }) =>
      confetti({
        particleCount: 52,
        spread: 64,
        startVelocity: 24,
        origin: { x: origin?.x ?? 0.5, y: origin?.y ?? 0.7 },
        colors: ['#6E2D40', '#C27C92', '#E7A9BA', '#F7E4E9', '#E9BD66'],
        disableForReducedMotion: true,
      }),
    )
    .catch(() => {});
}
