import * as React from 'react';
import { Hand, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { playSfx } from '@/lib/soundFx';
import { loadHandModel, saveData } from '@/lib/pageMedia';
import { MaskedSplitText } from './ui/kinetic-text';
import {
  HAND_POSE_LABELS,
  NAIL_COLORS,
  NAIL_FINISH_LABELS,
  NAIL_LENGTH_LABELS,
  NAIL_SHAPE_LABELS,
  type HandPoseId,
  type NailFinishId,
  type NailLengthId,
  type NailShapeId,
} from './ui/nail-studio-types';

const NailStudio3D = React.lazy(() => {
  // Start both transfers together. The rig handles a failed model load.
  void loadHandModel().catch(() => {});
  return import('./ui/nail-studio-3d');
});

const stageLoader = (
  <div
    role="status"
    className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center"
  >
    <Hand
      aria-hidden="true"
      className="size-8 text-[#FFF4F7] motion-safe:animate-pulse"
      strokeWidth={1.5}
    />
    <p className="text-sm font-medium text-[#FFF4F7]">Preparando tu vista 3D.</p>
  </div>
);

type NailColor = (typeof NAIL_COLORS)[number];

const MIN_ZOOM_STEP = -2;
const MAX_ZOOM_STEP = 3;
const ZOOM_INCREMENT = 0.14;

const fieldLabelClass =
  'mb-2 text-xs font-semibold tracking-wide text-[#F3BBD0]';

const focusClass =
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFF4F7]';

const optionFocusClass =
  'focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#FFF4F7]';

const viewButtonClass =
  'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-[#FFF4F7] transition-colors hover:bg-[#FAE5ED]/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#FFF4F7] disabled:cursor-default disabled:text-[#B99AA7] disabled:hover:bg-transparent';

type StageProps = { onPrepared: () => void };

class StageErrorBoundary extends React.Component<
  React.PropsWithChildren<StageProps>,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onPrepared();
  }

  render() {
    if (this.state.failed) {
      return (
        <div
          role="status"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#391725] px-6 text-center"
        >
          <Hand
            aria-hidden="true"
            className="size-9 text-[#F3BBD0]"
            strokeWidth={1.5}
          />
          <p className="font-display text-2xl font-medium text-[#FFF4F7]">
            Vista interactiva no disponible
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

      <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:gap-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(Object.keys(labels) as Id[]).map((id) => {
          const selected = value === id;

          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              onClick={(event) => {
                event.currentTarget.scrollIntoView({
                  inline: 'nearest',
                  block: 'nearest',
                  behavior: 'smooth',
                });
                playSfx(sound);

                if (!selected) onChange(id);
              }}
              className={`min-h-11 min-w-[44px] shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors duration-200 sm:text-sm lg:min-h-9 lg:px-2 lg:py-1 lg:text-xs ${optionFocusClass} ${
                selected
                  ? 'border-[#FAE5ED] bg-[#FAE5ED] text-[#2A0E1B] focus-visible:outline-[#2A0E1B]'
                  : 'border-[#E7A9BA]/55 bg-[#24101B] text-[#F7E4E9] hover:border-[#E7A9BA]/75 hover:bg-[#341626]'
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

export const NailStudioSection = React.memo(function NailStudioSection({ onPrepared }: StageProps) {
  const lightId = React.useId();
  const stageRef = React.useRef<HTMLDivElement>(null);

  const [stageReady, setStageReady] = React.useState(!saveData);
  const [pose, setPose] = React.useState<HandPoseId>('showcase');
  const [shape, setShape] = React.useState<NailShapeId>('almond');
  const [length, setLength] = React.useState<NailLengthId>('medium');
  const [finish, setFinish] = React.useState<NailFinishId>('cat-eye');
  const [activeColor, setActiveColor] = React.useState<NailColor>(NAIL_COLORS[1]);
  const [lightAngle, setLightAngle] = React.useState(0);
  const [zoomStep, setZoomStep] = React.useState(0);
  const [resetSignal, setResetSignal] = React.useState(0);

  React.useEffect(() => {
    if (!saveData) return;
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
      { rootMargin: '350px 0px' },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  const combination = [
    NAIL_SHAPE_LABELS[shape],
    NAIL_LENGTH_LABELS[length],
    activeColor.label,
    NAIL_FINISH_LABELS[finish],
    HAND_POSE_LABELS[pose],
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

  return (
    <section
      id="probador-3d"
      aria-label="Probador de uñas 3D"
      className="relative isolate w-full scroll-mt-20 border-y border-[#E7A9BA]/20 bg-[#140810] bg-[radial-gradient(ellipse_at_30%_35%,#3A1728_0%,#1A0A14_55%,#12070E_100%)] text-[#FFF4F7]"
    >
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:max-lg:py-20 lg:max-w-[76rem] lg:py-18">
        <header className="mb-9 grid gap-4 sm:max-lg:mb-12 lg:mb-8">
          <MaskedSplitText
            as="h2"
            text="Probador de"
            accentText="uñas 3D"
            className="font-display text-4xl font-medium leading-[1.02] tracking-tight text-[#FFF4F7] sm:max-lg:text-6xl lg:text-[3rem]"
            accentClassName="italic text-[#F3BBD0]"
          />
          <p className="text-sm leading-relaxed text-[#EBD3DC] sm:text-base">
            Combina formas, largos y acabados para elegir tu diseño.
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_31rem] lg:items-start">
          <div className="min-w-0 lg:sticky lg:top-24">
            <div
              ref={stageRef}
              data-lenis-prevent=""
              data-lenis-prevent-touch=""
              role="group"
              aria-label="Vista interactiva de la mano en 3D"
              className="relative isolate h-[380px] touch-none overflow-hidden rounded-2xl border border-[#E7A9BA]/28 bg-[#391725] bg-[radial-gradient(ellipse_at_50%_36%,#6D364B_0%,#391725_58%,#1C0A13_100%)] sm:h-[440px] lg:h-[450px] xl:h-[480px]"
            >
              <StageErrorBoundary onPrepared={onPrepared}>
                {stageReady && (
                  <React.Suspense fallback={stageLoader}>
                    <NailStudio3D
                      onPrepared={onPrepared}
                      shape={shape}
                      length={length}
                      finish={finish}
                      pose={pose}
                      colorHex={activeColor.hex}
                      lightAngle={lightAngle}
                      zoom={1 + zoomStep * ZOOM_INCREMENT}
                      resetSignal={resetSignal}
                      className="absolute inset-0 h-full w-full"
                    >
                      {stageLoader}
                    </NailStudio3D>

                    <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-md border border-[#F7E4E9]/18 bg-[#12070E] px-2.5 py-1 text-[11px] font-medium text-[#FCEBF1] sm:left-4 sm:top-4">
                      Arrastra para girar · Pellizca para acercar o alejar
                    </span>

                    <div
                      role="group"
                      aria-label="Controles de vista"
                      className="absolute bottom-3 right-3 z-10 flex items-center gap-0.5 rounded-full border border-[#E7A9BA]/30 bg-[#1B0B14] p-1 sm:bottom-4 sm:right-4"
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

          <div className="grid min-w-0 gap-5 border-t border-[#E7A9BA]/20 pt-5 lg:gap-3.5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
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
                onChange={(event) => {
                  setLightAngle(event.currentTarget.valueAsNumber);

                  if (event.currentTarget.matches(':focus-visible')) {
                    playSfx('tap');
                  }
                }}
                onPointerUp={() => playSfx('tap')}
                className={`block min-h-[44px] w-full cursor-ew-resize rounded-sm accent-[#F3BBD0] ${focusClass}`}
              />
            </div>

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

              <div
                role="group"
                aria-label="Color del gel"
                className="flex flex-nowrap gap-2 overflow-x-auto overscroll-x-contain snap-x snap-proximity p-1.5 -m-1.5 lg:grid lg:grid-cols-8 lg:justify-items-center lg:gap-1 lg:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {NAIL_COLORS.map((color) => {
                  const selected = color.id === activeColor.id;

                  return (
                    <button
                      key={color.id}
                      type="button"
                      aria-label={color.label}
                      aria-pressed={selected}
                      title={color.label}
                      onClick={(event) => {
                        event.currentTarget.scrollIntoView({
                          inline: 'center',
                          block: 'nearest',
                          behavior: 'smooth',
                        });
                        playSfx('chime');

                        if (!selected) setActiveColor(color);
                      }}
                      className={`grid size-11 shrink-0 snap-start cursor-pointer place-items-center rounded-full border-2 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#FFF4F7] lg:size-9 ${
                        selected
                          ? 'border-[#FFF4F7]'
                          : 'border-transparent hover:border-[#E7A9BA]/65'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="size-8 rounded-full border border-[#FFF4F7]/55 lg:size-6"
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

            <p className="border-t border-[#E7A9BA]/20 pt-4 text-xs leading-relaxed text-[#EBD3DC] lg:pt-2 lg:text-sm">
              Guarda una captura de tu combinación para mostrárnosla en tu cita.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
});
