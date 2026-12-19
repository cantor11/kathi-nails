import * as React from 'react';
import {
  Hand,
  RotateCcw,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { playSfx } from '@/lib/soundFx';
import {
  NAIL_COLORS,
  type HandPoseId,
  type NailFinishId,
  type NailLengthId,
  type NailShapeId,
} from './nail-studio-types';

export { NAIL_COLORS };
export type { HandPoseId, NailFinishId, NailLengthId, NailShapeId };

export const HAND_POSE_LABELS = {
  showcase: 'Exhibición',
  straight: 'Recta',
  claw: 'Garras',
} as const satisfies Record<HandPoseId, string>;

export const NAIL_SHAPE_LABELS = {
  almond: 'Almendrada',
  coffin: 'Coffin',
  square: 'Cuadrada',
  oval: 'Ovalada',
} as const satisfies Record<NailShapeId, string>;

export const NAIL_LENGTH_LABELS = {
  short: 'Corto',
  medium: 'Medio',
  long: 'Largo',
} as const satisfies Record<NailLengthId, string>;

export const NAIL_FINISH_LABELS = {
  'cat-eye': 'Ojo de Gato',
  'chrome-oro': 'Chrome & Oro',
  french: 'French',
  'relieve-floral': 'Relieve Floral',
  'vino-espejo': 'Vino Espejo',
} as const satisfies Record<NailFinishId, string>;

const NailStudio3D = React.lazy(() => import('./nail-studio-3d'));

const DEFAULT_ZOOM_STEP = 0;
const MIN_ZOOM_STEP = -2;
const MAX_ZOOM_STEP = 3;
const ZOOM_INCREMENT = 0.14;

const viewButtonClass =
  'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-[#4B1528] transition-colors hover:bg-[#F4DCE5]/80 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#6E2D40] disabled:cursor-default disabled:text-[#765A66] disabled:hover:bg-transparent';

const fieldLabelClass =
  'mb-1.5 text-xs font-semibold tracking-wide text-[#4B1528]';

type NailStudioVisualizerProps = {
  shape: NailShapeId;
  length: NailLengthId;
  finish: NailFinishId;
  colorId: string;
  pose: HandPoseId;
  onShapeChange: (shape: NailShapeId) => void;
  onLengthChange: (length: NailLengthId) => void;
  onFinishChange: (finish: NailFinishId) => void;
  onColorChange: (colorId: string) => void;
  onPoseChange: (pose: HandPoseId) => void;
};

class StageErrorBoundary extends React.Component<
  React.PropsWithChildren,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div
          role="status"
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 pb-10 text-center text-[#FAE5ED]"
        >
          <Hand aria-hidden="true" className="size-8" />
          <p className="text-sm font-semibold">Vista interactiva no disponible</p>
          <p className="max-w-[26ch] text-sm text-[#F4C9D6]">
            Puedes seguir eligiendo tu combinación con los controles de abajo.
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}

function ChoiceGroup<Id extends string>({
  legend,
  labels,
  value,
  sound,
  onChange,
}: {
  legend: string;
  labels: Readonly<Record<Id, string>>;
  value: Id;
  sound: 'tap' | 'chime';
  onChange: (id: Id) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={fieldLabelClass}>{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(labels) as Id[]).map((id) => {
          const selected = value === id;

          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                if (!selected) {
                  playSfx(sound);
                  onChange(id);
                }
              }}
              className={`min-h-11 min-w-11 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40] sm:text-sm ${
                selected
                  ? 'border-[#6E2D40] bg-[#6E2D40] text-white'
                  : 'border-[#B4778B] bg-[#FFF5F8] text-[#4B1528] hover:bg-[#F4D4E0]'
              }`}
            >
              {labels[id]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function NailStudioVisualizer({
  shape,
  length,
  finish,
  colorId,
  pose,
  onShapeChange,
  onLengthChange,
  onFinishChange,
  onColorChange,
  onPoseChange,
}: NailStudioVisualizerProps) {
  const headingId = React.useId();
  const lightId = React.useId();
  const stageRef = React.useRef<HTMLDivElement>(null);
  const [stageReady, setStageReady] = React.useState(
    () => typeof IntersectionObserver === 'undefined',
  );
  const [lightAngle, setLightAngle] = React.useState(0);
  const [zoomStep, setZoomStep] = React.useState(DEFAULT_ZOOM_STEP);
  const [resetSignal, setResetSignal] = React.useState(0);

  React.useEffect(() => {
    if (stageReady) return;
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setStageReady(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setStageReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: '700px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [stageReady]);

  const activeColor =
    NAIL_COLORS.find((color) => color.id === colorId) ?? NAIL_COLORS[0];

  function adjustZoom(direction: -1 | 1) {
    playSfx('tap');
    setZoomStep((step) =>
      Math.max(MIN_ZOOM_STEP, Math.min(MAX_ZOOM_STEP, step + direction)),
    );
  }

  function resetView() {
    playSfx('whoosh');
    setZoomStep(DEFAULT_ZOOM_STEP);
    setLightAngle(0);
    setResetSignal((signal) => signal + 1);
  }

  return (
    <section aria-labelledby={headingId} className="min-w-0 pt-1">
      <header className="mb-3 flex items-start gap-2.5">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-[#6E2D40] text-white">
          <SlidersHorizontal aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0">
          <h3
            id={headingId}
            className="font-display text-2xl italic leading-tight text-[#381A27]"
          >
            Probador Interactivo de Uñas 3D
          </h3>
          <p className="mt-0.5 text-xs leading-snug text-[#633748] sm:text-sm">
            Cambia la pose de la mano, gira en 360° y combina forma, largo, color y acabado.
          </p>
        </div>
      </header>

      <div
        ref={stageRef}
        data-lenis-prevent=""
        data-lenis-prevent-touch=""
        className="relative isolate h-[290px] touch-none overflow-hidden rounded-2xl border border-[#8E5065] bg-[#452131] bg-[radial-gradient(ellipse_at_48%_40%,#83465C_0%,#522839_62%,#321520_100%)] sm:h-[340px]"
      >
        <StageErrorBoundary>
          {stageReady ? (
            <React.Suspense
              fallback={
                <div
                  role="status"
                  className="absolute inset-0 grid place-items-center px-4 text-center text-sm font-medium text-[#FAE5ED]"
                >
                  <span className="rounded-md bg-[#381A27] px-3.5 py-1.5">
                    Cargando mano 3D...
                  </span>
                </div>
              }
            >
              <NailStudio3D
                shape={shape}
                length={length}
                finish={finish}
                pose={pose}
                colorHex={activeColor?.hex ?? '#F4C9D6'}
                lightAngle={lightAngle}
                zoom={1 + zoomStep * ZOOM_INCREMENT}
                resetSignal={resetSignal}
                className="absolute inset-0 h-full w-full"
              />
            </React.Suspense>
          ) : (
            <div
              role="status"
              className="absolute inset-0 grid place-items-center px-4 text-center text-sm font-medium text-[#FAE5ED]"
            >
              <span className="rounded-md bg-[#381A27] px-3.5 py-1.5">
                Estudio 3D listo al acercarte
              </span>
            </div>
          )}
        </StageErrorBoundary>

        <span className="liquid-glass-dark pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-md border border-[#F7E4E9]/22 px-2.5 py-1 text-[11px] font-medium text-[#FAE5ED]">
          Arrastra en 360° · Pellizca para zoom
        </span>

        <div
          role="group"
          aria-label="Controles de vista"
          className="liquid-glass-pill absolute bottom-2 right-2 z-10 flex gap-0.5 rounded-full border border-[#BC8193]/60 p-0.5"
        >
          <button
            type="button"
            aria-label="Alejar"
            title="Alejar"
            disabled={zoomStep === MIN_ZOOM_STEP}
            onClick={() => adjustZoom(-1)}
            className={viewButtonClass}
          >
            <ZoomOut aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Acercar"
            title="Acercar"
            disabled={zoomStep === MAX_ZOOM_STEP}
            onClick={() => adjustZoom(1)}
            className={viewButtonClass}
          >
            <ZoomIn aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Reiniciar vista"
            title="Reiniciar vista"
            onClick={resetView}
            className={viewButtonClass}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      <div className="mt-3.5 grid gap-3.5">
        <ChoiceGroup
          legend="Pose de la mano"
          labels={HAND_POSE_LABELS}
          value={pose}
          sound="chime"
          onChange={onPoseChange}
        />

        <div className="min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor={lightId}
              className="text-xs font-semibold tracking-wide text-[#4B1528]"
            >
              Ángulo de luz
            </label>
            <span aria-hidden="true" className="text-xs font-semibold tabular-nums text-[#633748]">
              {lightAngle}°
            </span>
          </div>
          <input
            id={lightId}
            type="range"
            min={-100}
            max={100}
            step={1}
            value={lightAngle}
            onChange={(event) => {
              setLightAngle(event.currentTarget.valueAsNumber);
            }}
            onPointerUp={() => playSfx('tap')}
            className="min-h-11 w-full cursor-ew-resize accent-[#6E2D40] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6E2D40]"
          />
        </div>

        <ChoiceGroup
          legend="Forma"
          labels={NAIL_SHAPE_LABELS}
          value={shape}
          sound="tap"
          onChange={onShapeChange}
        />

        <ChoiceGroup
          legend="Largo"
          labels={NAIL_LENGTH_LABELS}
          value={length}
          sound="tap"
          onChange={onLengthChange}
        />

        <fieldset className="min-w-0">
          <legend className={fieldLabelClass}>
            Color del gel — <span className="font-medium">{activeColor?.label}</span>
          </legend>
          <div className="flex flex-wrap gap-1">
            {NAIL_COLORS.map((color) => {
              const selected = color.id === activeColor?.id;

              return (
                <button
                  key={color.id}
                  type="button"
                  aria-label={color.label}
                  aria-pressed={selected}
                  title={color.label}
                  onClick={() => {
                    if (!selected) {
                      playSfx('chime');
                      onColorChange(color.id);
                    }
                  }}
                  className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-2 transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40] ${
                    selected
                      ? 'border-[#6E2D40] bg-[#FFF5F8] scale-105'
                      : 'border-transparent hover:border-[#A4657C]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="size-7 rounded-full border border-[#381A27]/30 shadow-inner"
                    style={{ backgroundColor: color.hex }}
                  />
                </button>
              );
            })}
          </div>
        </fieldset>

        <ChoiceGroup
          legend="Acabado"
          labels={NAIL_FINISH_LABELS}
          value={finish}
          sound="chime"
          onChange={onFinishChange}
        />
      </div>
    </section>
  );
}
