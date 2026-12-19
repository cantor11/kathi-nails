import * as React from 'react';
import { Hand, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';
import { MaskedSplitText } from './ui/kinetic-text';
import {
  HAND_POSE_LABELS,
  NAIL_FINISH_LABELS,
  NAIL_LENGTH_LABELS,
  NAIL_SHAPE_LABELS,
} from './ui/nail-studio-visualizer';
import {
  NAIL_COLORS,
  type HandPoseId,
  type NailFinishId,
  type NailLengthId,
  type NailShapeId,
} from './ui/nail-studio-types';

const NailStudio3D = React.lazy(() => import('./ui/nail-studio-3d'));

type Modality = (typeof BRAND.modalities)[number];
type NailColor = (typeof NAIL_COLORS)[number];

const MODALITY_LABELS = {
  [BRAND.modalities[0]]: 'En estudio privado en Cali',
  [BRAND.modalities[1]]: 'Servicio a domicilio en Cali',
} as const satisfies Record<Modality, string>;

const MIN_ZOOM_STEP = -2;
const MAX_ZOOM_STEP = 3;
const ZOOM_INCREMENT = 0.14;

const fieldLabelClass =
  'mb-2 text-xs font-semibold tracking-wide text-[#F3BBD0]';

const focusClass =
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFF4F7]';

const viewButtonClass =
  'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-[#FFF4F7] transition-colors hover:bg-[#FAE5ED]/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#FFF4F7] disabled:cursor-default disabled:text-[#B99AA7] disabled:hover:bg-transparent';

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
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center"
        >
          <Hand
            aria-hidden="true"
            className="size-9 text-[#F3BBD0]"
            strokeWidth={1.5}
          />
          <p className="font-display text-2xl font-medium text-[#FFF4F7]">
            Vista interactiva no disponible
          </p>
          <p className="max-w-[32ch] text-sm leading-relaxed text-[#EBD3DC]">
            Puedes seguir personalizando tus uñas y reservar tu combinación.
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
  sound = 'tap',
  onChange,
}: {
  legend: string;
  labels: Readonly<Record<Id, string>>;
  value: Id;
  sound?: 'tap' | 'chime';
  onChange: (id: Id) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={fieldLabelClass}>{legend}</legend>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(labels) as Id[]).map((id) => {
          const selected = value === id;

          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                if (selected) return;

                playSfx(sound);
                onChange(id);
              }}
              className={`min-h-11 min-w-11 cursor-pointer rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors duration-200 sm:text-sm ${focusClass} ${
                selected
                  ? 'border-[#FAE5ED] bg-[#FAE5ED] text-[#2A0E1B]'
                  : 'border-[#E7A9BA]/30 bg-[#24101B] text-[#F7E4E9] hover:border-[#E7A9BA]/60 hover:bg-[#341626]'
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

export function NailStudioSection({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const lightId = React.useId();
  const stageRef = React.useRef<HTMLDivElement>(null);

  const [stageReady, setStageReady] = React.useState(false);
  const [pose, setPose] = React.useState<HandPoseId>('showcase');
  const [shape, setShape] = React.useState<NailShapeId>('almond');
  const [length, setLength] = React.useState<NailLengthId>('medium');
  const [finish, setFinish] = React.useState<NailFinishId>('cat-eye');
  const [activeColor, setActiveColor] = React.useState<NailColor>(
    NAIL_COLORS[1],
  );
  const [lightAngle, setLightAngle] = React.useState(0);
  const [zoomStep, setZoomStep] = React.useState(0);
  const [resetSignal, setResetSignal] = React.useState(0);
  const [modality, setModality] = React.useState<Modality>(
    BRAND.modalities[0],
  );

  React.useEffect(() => {
    const node = stageRef.current;

    if (!node || typeof IntersectionObserver === 'undefined') {
      setStageReady(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;

        setStageReady(true);
        observer.disconnect();
      },
      { rootMargin: '700px 0px' },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  const shapeLabel = NAIL_SHAPE_LABELS[shape];
  const lengthLabel = NAIL_LENGTH_LABELS[length];
  const finishLabel = NAIL_FINISH_LABELS[finish];
  const poseLabel = HAND_POSE_LABELS[pose];

  const combination = [
    shapeLabel,
    lengthLabel,
    activeColor.label,
    finishLabel,
    poseLabel,
  ].join(' · ');

  function adjustZoom(direction: -1 | 1) {
    playSfx('tap');

    setZoomStep((step) =>
      Math.max(MIN_ZOOM_STEP, Math.min(MAX_ZOOM_STEP, step + direction)),
    );
  }

  function resetView() {
    playSfx('whoosh');
    setZoomStep(0);
    setLightAngle(0);
    setResetSignal((signal) => signal + 1);
  }

  function handleBooking() {
    const service = 'Acrílicas';

    const notes = [
      'Mi combinación del probador 3D:',
      `Forma: ${shapeLabel}`,
      `Largo: ${lengthLabel}`,
      `Color del gel: ${activeColor.label}`,
      `Acabado: ${finishLabel}`,
      `Pose de la mano: ${poseLabel}`,
    ].join('\n');

    playSfx('confirm');

    try {
      trackEvent('service_booking_click', {
        service,
        modality,
        source: 'nail_studio_3d',
        shape,
        length,
        color: activeColor.id,
        finish,
        pose,
      });
    } finally {
      onOpenBooking({ service, modality, notes });
    }
  }

  return (
    <section
      id="probador-3d"
      aria-label="Probador Interactivo de Uñas 3D"
      className="relative isolate w-full scroll-mt-20 border-y border-[#E7A9BA]/20 bg-[#140810] bg-[radial-gradient(ellipse_at_30%_35%,#3A1728_0%,#1A0A14_55%,#12070E_100%)] text-[#FFF4F7]"
    >
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-28">
        <header className="mb-9 grid gap-4 sm:mb-12 lg:mb-14">
          <p className="text-xs font-semibold tracking-wide text-[#F3BBD0]">
            Experiencia interactiva · Estudio 3D
          </p>

          <MaskedSplitText
            as="h2"
            text="Probador Interactivo de"
            accentText="Uñas 3D"
            className="font-display text-4xl font-medium leading-[1.02] tracking-tight text-[#FFF4F7] sm:text-6xl"
            accentClassName="italic text-[#F3BBD0]"
          />

          <p className="max-w-xl text-sm leading-relaxed text-[#EBD3DC] sm:text-base">
            Cambia la pose de la mano, gira en 360° y combina forma, largo,
            color y acabado en tiempo real.
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-7">
            <div
              ref={stageRef}
              data-lenis-prevent=""
              data-lenis-prevent-touch=""
              role="group"
              aria-label="Vista interactiva de la mano en 3D"
              className="relative isolate h-[380px] touch-none overflow-hidden rounded-2xl border border-[#E7A9BA]/28 bg-[#391725] bg-[radial-gradient(ellipse_at_50%_36%,#6D364B_0%,#391725_58%,#1C0A13_100%)] sm:h-[440px] lg:h-[560px]"
            >
              <StageErrorBoundary>
                {stageReady && (
                  <React.Suspense
                    fallback={
                      <div
                        role="status"
                        className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center"
                      >
                        <Hand
                          aria-hidden="true"
                          className="size-8 text-[#F3BBD0] motion-safe:animate-pulse"
                          strokeWidth={1.5}
                        />
                        <p className="text-sm font-medium text-[#FFF4F7]">
                          Preparando tu vista 3D…
                        </p>
                      </div>
                    }
                  >
                    <NailStudio3D
                      shape={shape}
                      length={length}
                      finish={finish}
                      pose={pose}
                      colorHex={activeColor.hex}
                      lightAngle={lightAngle}
                      zoom={1 + zoomStep * ZOOM_INCREMENT}
                      resetSignal={resetSignal}
                      className="absolute inset-0 h-full w-full"
                    />

                    <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-md border border-[#F7E4E9]/18 bg-[#12070E]/75 px-2.5 py-1 text-[11px] font-medium text-[#FCEBF1] sm:left-4 sm:top-4">
                      Arrastra en 360° · Pellizca para zoom
                    </span>

                    <div
                      role="group"
                      aria-label="Controles de vista"
                      className="absolute bottom-3 right-3 z-10 flex items-center gap-0.5 rounded-full border border-[#E7A9BA]/30 bg-[#1B0B14]/82 p-1 backdrop-blur-md sm:bottom-4 sm:right-4"
                    >
                      <button
                        type="button"
                        aria-label="Alejar"
                        title="Alejar"
                        disabled={zoomStep === MIN_ZOOM_STEP}
                        onClick={() => adjustZoom(-1)}
                        className={viewButtonClass}
                      >
                        <ZoomOut
                          aria-hidden="true"
                          className="size-[18px]"
                          strokeWidth={1.75}
                        />
                      </button>

                      <button
                        type="button"
                        aria-label="Acercar"
                        title="Acercar"
                        disabled={zoomStep === MAX_ZOOM_STEP}
                        onClick={() => adjustZoom(1)}
                        className={viewButtonClass}
                      >
                        <ZoomIn
                          aria-hidden="true"
                          className="size-[18px]"
                          strokeWidth={1.75}
                        />
                      </button>

                      <span
                        aria-hidden="true"
                        className="mx-0.5 h-5 w-px bg-[#E7A9BA]/25"
                      />

                      <button
                        type="button"
                        aria-label="Reiniciar vista"
                        title="Reiniciar vista"
                        onClick={resetView}
                        className={viewButtonClass}
                      >
                        <RotateCcw
                          aria-hidden="true"
                          className="size-[18px]"
                          strokeWidth={1.75}
                        />
                      </button>
                    </div>
                  </React.Suspense>
                )}
              </StageErrorBoundary>
            </div>

            <div className="mt-5 flex items-start gap-3 border-t border-[#E7A9BA]/20 pt-4">
              <span
                aria-hidden="true"
                className="mt-1 size-3 shrink-0 rounded-full border border-[#FFF4F7]/60"
                style={{ backgroundColor: activeColor.hex }}
              />

              <p
                aria-live="polite"
                aria-atomic="true"
                className="text-xs font-medium leading-relaxed tracking-wide text-[#EBD3DC] sm:text-sm"
              >
                <span className="sr-only">Tu combinación actual: </span>
                {combination}
              </p>
            </div>
          </div>

          <div className="grid min-w-0 gap-5 border-t border-[#E7A9BA]/20 pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <ChoiceGroup
              legend="Pose de la mano"
              labels={HAND_POSE_LABELS}
              value={pose}
              sound="chime"
              onChange={setPose}
            />

            <ChoiceGroup
              legend="Forma"
              labels={NAIL_SHAPE_LABELS}
              value={shape}
              onChange={setShape}
            />

            <ChoiceGroup
              legend="Largo"
              labels={NAIL_LENGTH_LABELS}
              value={length}
              onChange={setLength}
            />

            <fieldset className="min-w-0">
              <legend className={fieldLabelClass}>
                Color del gel
                <span className="ml-2 font-medium tracking-normal text-[#FFF4F7]">
                  {activeColor.label}
                </span>
              </legend>

              <div className="flex flex-wrap gap-1.5">
                {NAIL_COLORS.map((color) => {
                  const selected = color.id === activeColor.id;

                  return (
                    <button
                      key={color.id}
                      type="button"
                      aria-label={color.label}
                      aria-pressed={selected}
                      title={color.label}
                      onClick={() => {
                        if (selected) return;

                        playSfx('chime');
                        setActiveColor(color);
                      }}
                      className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-2 transition-colors duration-200 ${focusClass} ${
                        selected
                          ? 'border-[#FFF4F7]'
                          : 'border-transparent hover:border-[#E7A9BA]/65'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="size-8 rounded-full border border-[#FFF4F7]/45"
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
              onChange={setFinish}
            />

            <div className="min-w-0">
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor={lightId}
                  className="text-xs font-semibold tracking-wide text-[#F3BBD0]"
                >
                  Ángulo de luz
                </label>

                <output
                  htmlFor={lightId}
                  aria-live="off"
                  className="text-sm font-medium tabular-nums text-[#FFF4F7]"
                >
                  {lightAngle}°
                </output>
              </div>

              <input
                id={lightId}
                type="range"
                min={-100}
                max={100}
                step={1}
                value={lightAngle}
                aria-valuetext={`${lightAngle} grados`}
                onChange={(event) =>
                  setLightAngle(event.currentTarget.valueAsNumber)
                }
                onPointerUp={() => playSfx('tap')}
                className={`block min-h-11 w-full cursor-ew-resize rounded-sm accent-[#F3BBD0] ${focusClass}`}
              />
            </div>

            <div className="grid gap-5 border-t border-[#E7A9BA]/20 pt-5">
              <ChoiceGroup
                legend="Modalidad"
                labels={MODALITY_LABELS}
                value={modality}
                onChange={setModality}
              />

              <button
                type="button"
                onClick={handleBooking}
                className={`inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#FAE5ED] px-5 py-3.5 text-center text-sm font-semibold leading-snug text-[#260D19] transition-colors duration-200 hover:bg-white active:bg-[#F3BBD0] sm:text-base ${focusClass}`}
              >
                Reservar esta combinación por WhatsApp
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
