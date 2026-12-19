import confetti from 'canvas-confetti';

const storageKey = 'kathi_sfx_muted';
const listeners = new Set<() => void>();

function readPreference(): boolean {
  try {
    return (
      typeof window === 'undefined' ||
      window.localStorage.getItem(storageKey) !== '1'
    );
  } catch {
    return true;
  }
}

let enabled = readPreference();
let audio: AudioContext | undefined;
let pendingResume: Promise<void> | undefined;

export type SfxKind = 'intro' | 'tap' | 'chime' | 'whoosh' | 'sparkle' | 'confirm';

type Note = readonly [
  frequency: number,
  offset: number,
  duration: number,
  gain: number,
  wave?: 'sine' | 'triangle',
];

const cues: Record<Exclude<SfxKind, 'whoosh'>, readonly Note[]> = {
  tap: [
    [520, 0, 0.085, 0.032],
    [1040, 0, 0.05, 0.01],
  ],
  chime: [
    [587.33, 0, 0.34, 0.034, 'triangle'],
    [880, 0.08, 0.38, 0.026],
    [1174.66, 0.14, 0.34, 0.016],
  ],
  sparkle: [
    [880, 0, 0.16, 0.022],
    [1174.66, 0.045, 0.18, 0.019],
    [1567.98, 0.09, 0.24, 0.016],
    [1975.53, 0.135, 0.28, 0.012],
  ],
  intro: [
    [392, 0, 0.48, 0.028, 'triangle'],
    [523.25, 0.08, 0.48, 0.022],
    [659.25, 0.16, 0.46, 0.018],
    [987.77, 0.24, 0.44, 0.014],
  ],
  confirm: [
    [523.25, 0, 0.24, 0.032, 'triangle'],
    [659.25, 0.06, 0.28, 0.028],
    [783.99, 0.12, 0.36, 0.026],
    [1046.5, 0.18, 0.42, 0.018],
  ],
};

export function fireRoseConfetti(origin?: { x?: number; y?: number }): void {
  if (
    typeof window === 'undefined' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  void confetti({
    origin: { x: origin?.x ?? 0.5, y: origin?.y ?? 0.62 },
    colors: ['#FFF7FA', '#E7A9BA', '#C27C92', '#6E2D40', '#F3D4A0'],
    particleCount: 44,
    shapes: ['circle', 'square'],
    spread: 68,
    startVelocity: 25,
    gravity: 0.72,
    scalar: 0.76,
    ticks: 160,
    disableForReducedMotion: true,
  });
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
      window.localStorage.setItem(storageKey, enabled ? '0' : '1');
    }
  } catch {
    // Keep the in-memory setting when storage is unavailable.
  }

  if (enabled) {
    playSfx('chime', true);
  }

  listeners.forEach((listener) => listener());
  return enabled;
}

function getAudio(): AudioContext | undefined {
  if (
    typeof window === 'undefined' ||
    typeof window.AudioContext !== 'function'
  ) {
    return;
  }

  try {
    if (!audio || audio.state === 'closed') audio = new window.AudioContext();
    return audio;
  } catch {
    return undefined;
  }
}

function resumeAudio(context: AudioContext): Promise<void> {
  if (context.state === 'running') return Promise.resolve();

  if (!pendingResume) {
    pendingResume = context.resume().finally(() => {
      pendingResume = undefined;
    });
  }

  return pendingResume;
}

function unlockAudio(): void {
  window.removeEventListener('pointerdown', unlockAudio, true);
  window.removeEventListener('keydown', unlockAudio, true);

  const context = getAudio();
  if (context) void resumeAudio(context).catch(() => {});
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlockAudio, {
    capture: true,
    once: true,
    passive: true,
  });
  window.addEventListener('keydown', unlockAudio, {
    capture: true,
    once: true,
  });
}

function playNote(context: AudioContext, start: number, note: Note): void {
  const [frequency, offset, duration, peak, wave = 'sine'] = note;
  const time = start + offset;
  const end = time + duration;
  const oscillator = context.createOscillator();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();

  oscillator.type = wave;
  oscillator.frequency.value = frequency;
  filter.type = 'lowpass';
  filter.frequency.value = 2200;
  filter.Q.value = 0.45;

  envelope.gain.setValueAtTime(0, time);
  envelope.gain.linearRampToValueAtTime(peak, time + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, end - 0.005);
  envelope.gain.linearRampToValueAtTime(0, end);

  oscillator.connect(filter).connect(envelope).connect(context.destination);
  oscillator.onended = () => {
    oscillator.disconnect();
    filter.disconnect();
    envelope.disconnect();
  };
  oscillator.start(time);
  oscillator.stop(end);
}

function playWhoosh(context: AudioContext, start: number): void {
  const duration = 0.24;
  const buffer = context.createBuffer(
    1,
    Math.ceil(context.sampleRate * duration),
    context.sampleRate,
  );
  const samples = buffer.getChannelData(0);

  for (let index = 0; index < samples.length; index++) {
    samples[index] = Math.random() * 2 - 1;
  }

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();

  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.Q.value = 0.85;
  filter.frequency.setValueAtTime(420, start);
  filter.frequency.exponentialRampToValueAtTime(1200, start + 0.1);
  filter.frequency.exponentialRampToValueAtTime(520, start + duration);

  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(0.052, start + 0.075);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration - 0.01);
  envelope.gain.linearRampToValueAtTime(0, start + duration);

  source.connect(filter).connect(envelope).connect(context.destination);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    envelope.disconnect();
  };
  source.start(start);
}

export function playSfx(kind: SfxKind, force = false): void {
  if (!enabled && !force) return;

  const context = getAudio();
  if (!context) return;

  const play = () => {
    if ((!enabled && !force) || context.state !== 'running') return;

    const start = context.currentTime + 0.008;
    if (kind === 'whoosh') {
      playWhoosh(context, start);
    } else {
      for (const note of cues[kind]) playNote(context, start, note);
    }
  };

  if (context.state === 'running') {
    play();
  } else {
    void resumeAudio(context).then(play).catch(() => {});
  }
}
