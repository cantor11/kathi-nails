import { useId, useState, type PointerEvent } from 'react';
import { Hand, SlidersHorizontal } from 'lucide-react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { playSfx } from '@/lib/soundFx';

export type NailShapeId = 'almond' | 'coffin' | 'square' | 'oval';
export type NailFinishId = 'cat-eye' | 'chrome-oro' | 'french-3d' | 'vino-espejo';

export const NAIL_SHAPE_LABELS: Record<NailShapeId, string> = {
  almond: 'Almendrada',
  coffin: 'Coffin',
  square: 'Cuadrada',
  oval: 'Ovalada',
};

export const NAIL_FINISH_LABELS: Record<NailFinishId, string> = {
  'cat-eye': 'Ojo de Gato Perlado',
  'chrome-oro': 'Chrome & Oro',
  'french-3d': 'French & Relieve',
  'vino-espejo': 'Vino Espejo',
};

const SHAPES: NailShapeId[] = ['almond', 'coffin', 'square', 'oval'];
const FINISHES: NailFinishId[] = ['cat-eye', 'chrome-oro', 'french-3d', 'vino-espejo'];

type NailStudioVisualizerProps = {
  shape: NailShapeId;
  finish: NailFinishId;
  onShapeChange: (shape: NailShapeId) => void;
  onFinishChange: (finish: NailFinishId) => void;
};

// Matching cubic segments keep the cuticle, sidewalls, and free edge aligned during a morph.
const SILHOUETTES: Record<NailShapeId, string> = {
  almond:
    'M 0 44 C -13 44 -21 37 -21 24 C -21 3 -14 -25 -7 -37 C -4 -43 -2 -46 0 -46 C 2 -46 4 -43 7 -37 C 14 -25 21 3 21 24 C 21 37 13 44 0 44 Z',
  coffin:
    'M 0 44 C -13 44 -21 37 -21 24 C -21 4 -18 -22 -15 -39 C -14 -42 -9 -42 0 -42 C 9 -42 14 -42 15 -39 C 18 -22 21 4 21 24 C 21 37 13 44 0 44 Z',
  square:
    'M 0 44 C -13 44 -21 37 -21 24 C -21 5 -21 -20 -21 -34 C -21 -40 -17 -41 0 -41 C 17 -41 21 -40 21 -34 C 21 -20 21 5 21 24 C 21 37 13 44 0 44 Z',
  oval:
    'M 0 44 C -13 44 -21 37 -21 24 C -21 5 -22 -18 -16 -31 C -12 -39 -6 -43 0 -43 C 6 -43 12 -39 16 -31 C 22 -18 21 5 21 24 C 21 37 13 44 0 44 Z',
};

const SMILE_LINES: Record<NailShapeId, string> = {
  almond: 'M -25 -33 C -12 -21 -8 -12 0 -12 C 8 -12 12 -21 25 -33',
  coffin: 'M -25 -38 C -14 -25 -8 -24 0 -24 C 8 -24 14 -25 25 -38',
  square: 'M -25 -34 C -14 -24 -8 -23 0 -23 C 8 -23 14 -24 25 -34',
  oval: 'M -25 -32 C -13 -21 -8 -17 0 -17 C 8 -17 13 -21 25 -32',
};

const PALETTES: Record<NailFinishId, readonly [string, string, string, string]> = {
  'cat-eye': ['#74394E', '#D38EA4', '#F5C9D5', '#94546B'],
  'chrome-oro': ['#774839', '#D6927D', '#FFDBC0', '#855047'],
  'french-3d': ['#B77585', '#E7A9B5', '#FADAE1', '#D38E9E'],
  'vino-espejo': ['#381A27', '#6E2D40', '#923C53', '#381A27'],
};

const SHEENS: Record<NailFinishId, { color: string; opacity: number; edge: number }> = {
  'cat-eye': { color: '#FFF0DF', opacity: 0.98, edge: 0.55 },
  'chrome-oro': { color: '#FFE0A0', opacity: 1, edge: 0.14 },
  'french-3d': { color: '#FFF3E9', opacity: 0.46, edge: 0.1 },
  'vino-espejo': { color: '#FFF0F3', opacity: 0.86, edge: 0.05 },
};

const FINGERS = [
  { transform: 'translate(102 90) rotate(-13) scale(.95)', lightOffset: -9 },
  { transform: 'translate(180 72) scale(1.08)', lightOffset: 0 },
  { transform: 'translate(258 98) rotate(12) scale(.89)', lightOffset: 9 },
];

const SPRING = { type: 'spring', stiffness: 230, damping: 27 } as const;
const FINGER_PATH =
  'M -31 222 C -34 177 -31 128 -29 90 C -28 60 -34 32 -32 9 C -31 -15 -20 -27 0 -27 C 20 -27 31 -15 32 9 C 34 32 28 60 29 90 C 31 128 34 177 31 222 Z';

const OPTION_CLASS =
  'flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-2.5 py-2 text-center text-xs font-semibold leading-snug transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]';
const OPTION_ACTIVE = 'border-[#6E2D40] bg-[#6E2D40] text-[#FFF8FA]';
const OPTION_IDLE = 'border-[#C7899A] bg-[#FFF4F7] text-[#552438] hover:bg-[#F1D0DD]';

export function NailStudioVisualizer({
  shape,
  finish,
  onShapeChange,
  onFinishChange,
}: NailStudioVisualizerProps) {
  const id = useId();
  const reducedMotion = useReducedMotion();
  const [angle, setAngle] = useState(0);
  const lightX = useMotionValue(0);
  const lightY = useMotionValue(0);
  const easedX = useSpring(lightX, SPRING);
  const easedY = useSpring(lightY, SPRING);
  const morph = reducedMotion ? { duration: 0 } : SPRING;

  const outline = SILHOUETTES[shape];
  const smile = SMILE_LINES[shape];
  const [shade, midtone, highlight, edge] = PALETTES[finish];
  const sheen = SHEENS[finish];

  function moveLight(nextAngle: number, verticalOffset: number) {
    setAngle(nextAngle);
    lightX.set(nextAngle * 0.44);
    lightY.set(verticalOffset);
  }

  function followPointer(event: PointerEvent<HTMLDivElement>) {
    if (
      event.pointerType !== 'mouse' &&
      !event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
    moveLight(Math.round(x * 200 - 100), (y - 0.5) * 38);
  }

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="min-w-0 space-y-3 rounded-[1.5rem] border border-[#D7A2B1] bg-[#FAE5ED] p-3.5 text-[#381A27] sm:p-4"
    >
      <div className="flex items-center gap-2">
        <Hand aria-hidden="true" className="h-4 w-4 shrink-0 text-[#6E2D40]" />
        <h3 id={`${id}-heading`} className="font-display text-xl italic leading-tight sm:text-2xl">
          Probador de Forma y Acabado
        </h3>
      </div>

      <div
        className="relative isolate touch-pan-y overflow-hidden rounded-[1.1rem] border border-[#986275] bg-[#2B101D] shadow-[inset_0_0_0_4px_rgba(255,207,222,0.08)] motion-safe:cursor-ew-resize"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          if (event.pointerType !== 'mouse') {
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          followPointer(event);
        }}
        onPointerMove={(event) => {
          if (event.isPrimary) followPointer(event);
        }}
      >
        <svg
          role="img"
          aria-labelledby={`${id}-preview`}
          viewBox="0 0 360 204"
          className="pointer-events-none mx-auto block h-auto w-full max-w-[27rem] select-none"
        >
          <title id={`${id}-preview`}>
            {`Tres uñas de forma ${NAIL_SHAPE_LABELS[shape]} con acabado ${NAIL_FINISH_LABELS[finish]}`}
          </title>
          <defs>
            <radialGradient id={`${id}-velvet`} cx="50%" cy="43%" r="64%">
              <stop stopColor="#633249" />
              <stop offset="1" stopColor="#2B101D" />
            </radialGradient>
            <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="1" y2=".25">
              <stop stopColor="#985D69" />
              <stop offset=".38" stopColor="#D29A98" />
              <stop offset=".62" stopColor="#F1BCAC" />
              <stop offset="1" stopColor="#AB6B76" />
            </linearGradient>
            <linearGradient id={`${id}-nail`} x1="0" y1="0" x2="1" y2=".85">
              <stop stopColor={shade} />
              <stop offset=".36" stopColor={midtone} />
              <stop offset=".58" stopColor={highlight} />
              <stop offset="1" stopColor={edge} />
            </linearGradient>
            <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
              <stop stopColor={sheen.color} stopOpacity="0" />
              <stop offset=".32" stopColor={sheen.color} stopOpacity={sheen.edge} />
              <stop offset=".5" stopColor={sheen.color} stopOpacity={sheen.opacity} />
              <stop offset=".69" stopColor={sheen.color} stopOpacity={sheen.edge} />
              <stop offset="1" stopColor={sheen.color} stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#2B101D" stopOpacity="0" />
              <stop offset="1" stopColor="#2B101D" stopOpacity=".72" />
            </linearGradient>
            <clipPath id={`${id}-nail-clip`} clipPathUnits="userSpaceOnUse">
              <motion.path initial={false} animate={{ d: outline }} transition={morph} />
            </clipPath>
          </defs>

          <rect width="360" height="204" fill={`url(#${id}-velvet)`} />

          {FINGERS.map(({ transform, lightOffset }) => (
            <g key={transform} transform={transform}>
              <path d={FINGER_PATH} transform="translate(4 6)" fill="#200B15" opacity=".58" />
              <path d={FINGER_PATH} fill={`url(#${id}-skin)`} />
              <path
                d="M -18 75 C -10 71 -1 70 8 72 M -12 83 C -5 81 3 81 10 83"
                fill="none"
                stroke="#814350"
                strokeLinecap="round"
                opacity=".42"
              />
              <motion.path
                initial={false}
                animate={{ d: outline }}
                transition={morph}
                transform="translate(0 2)"
                fill="#602D3D"
                opacity=".52"
              />
              <motion.path
                initial={false}
                animate={{ d: outline }}
                transition={morph}
                fill={`url(#${id}-nail)`}
              />

              <g clipPath={`url(#${id}-nail-clip)`}>
                {finish === 'french-3d' && (
                  <>
                    <motion.path
                      initial={false}
                      animate={{ d: `${smile} L 25 -53 L -25 -53 Z` }}
                      transition={morph}
                      fill="#FFF2E8"
                    />
                    <motion.path
                      initial={false}
                      animate={{ d: smile }}
                      transition={morph}
                      transform="translate(0 1.8)"
                      fill="none"
                      stroke="#995667"
                      strokeWidth="1.4"
                      opacity=".55"
                    />
                    <motion.path
                      initial={false}
                      animate={{ d: smile }}
                      transition={morph}
                      fill="none"
                      stroke="#FFF9F0"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </>
                )}

                <motion.g
                  style={{
                    x: reducedMotion ? lightX : easedX,
                    y: reducedMotion ? lightY : easedY,
                  }}
                >
                  <g transform={`translate(${lightOffset} 0) rotate(34)`}>
                    <rect
                      x={finish === 'cat-eye' ? -20 : -12}
                      y="-84"
                      width={finish === 'cat-eye' ? 40 : 24}
                      height="168"
                      fill={`url(#${id}-sheen)`}
                    />
                    {finish === 'chrome-oro' && (
                      <path d="M 0 -80 V 80" stroke="#FFF4D7" strokeWidth="1.5" opacity=".68" />
                    )}
                  </g>
                </motion.g>
              </g>

              <motion.path
                initial={false}
                animate={{ d: outline }}
                transition={morph}
                fill="none"
                stroke="#FFF0ED"
                strokeWidth=".85"
                strokeOpacity=".46"
              />
            </g>
          ))}

          <rect y="151" width="360" height="53" fill={`url(#${id}-fade)`} />
        </svg>
      </div>

      <div>
        <label
          htmlFor={`${id}-light`}
          className="flex items-center gap-2 text-xs font-semibold text-[#552438]"
        >
          <SlidersHorizontal aria-hidden="true" className="h-4 w-4 shrink-0" />
          Ángulo de luz
        </label>
        <input
          id={`${id}-light`}
          aria-describedby={`${id}-hint`}
          aria-valuetext={`${angle} grados`}
          type="range"
          min={-100}
          max={100}
          value={angle}
          onChange={(event) => moveLight(event.currentTarget.valueAsNumber, 0)}
          className="block h-11 w-full cursor-ew-resize accent-[#6E2D40] focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-[#6E2D40]"
        />
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-[#552438]">
          Inclina o desliza sobre las uñas para mover el reflejo magnético
        </p>
      </div>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-1.5 text-xs font-semibold tracking-wide uppercase text-[#6E2D40]">
          Forma
        </legend>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          {SHAPES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={shape === option}
              onClick={() => {
                playSfx('tap');
                onShapeChange(option);
              }}
              className={`${OPTION_CLASS} ${shape === option ? OPTION_ACTIVE : OPTION_IDLE}`}
            >
              {NAIL_SHAPE_LABELS[option]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-1.5 text-xs font-semibold tracking-wide uppercase text-[#6E2D40]">
          Acabado
        </legend>
        <div className="grid grid-cols-2 gap-1.5">
          {FINISHES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={finish === option}
              onClick={() => {
                playSfx('chime');
                onFinishChange(option);
              }}
              className={`${OPTION_CLASS} ${finish === option ? OPTION_ACTIVE : OPTION_IDLE}`}
            >
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-[#925E70] ring-inset"
                style={{
                  background: `linear-gradient(135deg, ${PALETTES[option].join(', ')})`,
                }}
              />
              {NAIL_FINISH_LABELS[option]}
            </button>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
