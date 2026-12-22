import {
  memo,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import { MoveHorizontal } from 'lucide-react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { ScrollWordReveal } from '@/components/ui/kinetic-text';
import { PORTFOLIO_ITEMS } from '@/data/portfolio';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

type HorizontalAtelierTrackProps = {
  onOpenBooking: (preset?: BookingPreset) => void;
};

const chapters = [
  {
    id: 'orquideas-3d-french-rosa',
    tag: 'Esculpido',
    title: 'Relieve Esculpido',
    detail: 'Flores esculpidas pétalo a pétalo',
    description:
      'Las orquídeas toman volumen sobre un french rosa. Cada pétalo se esculpe a mano para que el relieve acompañe la forma de tu uña.',
    surface: '#381A27',
    accent: '#F3DFC8',
    petal: '#E7A9BA',
    imagePosition: '50% 48%',
  },
  {
    id: 'ojo-de-gato-perla-oro-3d',
    tag: 'Pigmento',
    title: 'Chrome, Cat-Eye & Oro',
    detail: 'Pigmento magnético, perla y oro',
    description:
      'El pigmento magnético dibuja una línea de luz que cambia con cada ángulo. El cromo, las perlas y el oro marcan distintos puntos de brillo.',
    surface: '#562034',
    accent: '#F7E4E9',
    petal: '#E7A9BA',
    imagePosition: '50% 50%',
  },
  {
    id: 'coquette-pastel-conejito-lazo-3d',
    tag: 'Arte a mano',
    title: 'Coquette & Arte a Mano',
    detail: 'Tonos pastel y detalles personalizados',
    description:
      'Lazos translúcidos, capas pastel y figuras en miniatura adaptadas al espacio de cada uña y a la referencia que traigas.',
    surface: '#6E2D40',
    accent: '#FFF4F7',
    petal: '#F7E4E9',
    imagePosition: '50% 48%',
  },
  {
    id: 'vino-cromo-dorado-lazos',
    tag: 'Bioseguridad',
    title: 'Bioseguridad · 21 Días',
    detail: 'Preparación respetuosa y sellado profesional',
    description:
      'Cada cita inicia con instrumental desinfectado y preparación cuidadosa de la lámina natural para disfrutar hasta tres semanas de brillo intacto.',
    surface: '#260E18',
    accent: '#E7A9BA',
    petal: '#F3DFC8',
    imagePosition: '50% 52%',
  },
] as const;

type Chapter = (typeof chapters)[number];
const chapterCount = chapters.length;

function ChapterMedia({
  chapter,
  index,
  zoom,
  reducedMotion,
}: {
  chapter: Chapter;
  index: number;
  zoom: MotionValue<number>;
  reducedMotion: boolean;
}) {
  const lightPosition = useMotionValue(50);
  const lightStrength = useMotionValue(0);
  const sheenOpacity = useSpring(lightStrength, { stiffness: 260, damping: 32 });
  const sheen = useMotionTemplate`linear-gradient(112deg,
    transparent calc(${lightPosition}% - 22%),
    rgba(231, 169, 186, 0.16) calc(${lightPosition}% - 11%),
    rgba(243, 223, 200, 0.52) calc(${lightPosition}% - 3%),
    rgba(255, 244, 247, 0.74) ${lightPosition}%,
    rgba(243, 223, 200, 0.28) calc(${lightPosition}% + 5%),
    transparent calc(${lightPosition}% + 20%))`;

  const media = PORTFOLIO_ITEMS.find(
    (item) => item.id === chapter.id && item.type === 'image',
  );
  const source = media?.src960 || media?.src || media?.src480;
  const sourceSet =
    media?.src480 && media.src960 && media.src480 !== media.src960
      ? `${media.src480} 480w, ${media.src960} 960w`
      : undefined;
  const showHint = index === 0 && !reducedMotion && Boolean(source);

  useEffect(() => {
    if (reducedMotion) lightStrength.jump(0);
  }, [lightStrength, reducedMotion]);

  function moveLight(event: PointerEvent<HTMLDivElement>) {
    if (reducedMotion || !source) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
    lightPosition.set(8 + x * 84 + (y - 0.5) * 12);
    lightStrength.set(0.76);
  }

  function clearLight() {
    lightStrength.set(0);
  }

  return (
    <div
      className={`relative isolate min-h-0 overflow-hidden bg-[#562034] ${
        reducedMotion ? '' : 'touch-pan-y'
      }`}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') moveLight(event);
      }}
      onPointerDown={moveLight}
      onPointerMove={moveLight}
      onPointerUp={(event) => {
        if (event.pointerType !== 'mouse') clearLight();
      }}
      onPointerLeave={clearLight}
      onPointerCancel={clearLight}
      onLostPointerCapture={clearLight}
    >
      <motion.div
        className="absolute inset-0"
        style={{ scale: reducedMotion ? 1 : zoom }}
      >
        {source && media ? (
          <img
            alt={media.alt}
            className="h-full w-full select-none object-cover"
            decoding="async"
            draggable={false}
            height={media.height}
            loading="lazy"
            sizes="(min-width: 1280px) 640px, (min-width: 768px) 55vw, calc(100vw - 2rem)"
            src={source}
            srcSet={sourceSet}
            style={{ objectPosition: chapter.imagePosition }}
            width={media.width}
          />
        ) : null}
      </motion.div>

      {!reducedMotion && source && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-screen"
          style={{ backgroundImage: sheen, opacity: sheenOpacity }}
        />
      )}

      {showHint && (
        <p className="pointer-events-none absolute inset-x-3 bottom-3 flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-md bg-[#260E18]/88 px-3 py-1.5 text-[0.6875rem] leading-snug text-[#FFF4F7] sm:inset-x-5 sm:bottom-5 sm:text-xs">
          <MoveHorizontal aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          <span>Mueve el cursor o desliza sobre la foto para ver el brillo</span>
        </p>
      )}
    </div>
  );
}

const ChapterCard = memo(function ChapterCard({
  chapter,
  index,
  progress,
  reducedMotion,
}: {
  chapter: Chapter;
  index: number;
  progress: MotionValue<number>;
  reducedMotion: boolean;
}) {
  const hasNext = index < chapterCount - 1;
  const exitRange = [index / chapterCount, (index + 1) / chapterCount];
  const entryRange =
    index === 0 ? [0, 0.16] : [(index - 1) / chapterCount, index / chapterCount];
  const depthScale = useTransform(progress, exitRange, [
    1,
    hasNext ? 0.9 - (2 - index) * 0.02 : 1,
  ]);
  const tilt = useTransform(progress, exitRange, [0, hasNext ? 3.5 : 0]);
  const shade = useTransform(progress, exitRange, [0, hasNext ? 0.28 : 0]);
  const rise = useTransform(progress, entryRange, [index === 0 ? 0 : 28, 0]);
  const zoom = useTransform(progress, entryRange, [1.14, 1]);
  const headingId = `historia-capitulo-${chapter.id}`;

  const frameStyle = {
    '--chapter-offset': `${index * 16}px`,
    zIndex: index + 1,
  } as CSSProperties;

  return (
    <div
      className={`relative mb-8 last:mb-0 sm:mb-12 ${
        reducedMotion
          ? ''
          : 'sticky top-[calc(7.25rem+var(--chapter-offset))] sm:top-[calc(8rem+var(--chapter-offset))] [@media(max-height:680px)]:static'
      }`}
      style={frameStyle}
    >
      <div
        data-reveal-card={window.matchMedia('(pointer: coarse)').matches ? undefined : ''}
        style={{ perspective: reducedMotion ? undefined : '1100px' }}
      >
        <motion.article
          aria-labelledby={headingId}
          className="relative isolate grid origin-top overflow-hidden rounded-[1.5rem] border border-[#E7A9BA]/45 shadow-[0_18px_42px_-16px_rgba(56,26,39,0.6)] md:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] md:rounded-[2rem]"
          style={{
            backgroundColor: chapter.surface,
            color: chapter.accent,
            scale: reducedMotion ? 1 : depthScale,
            rotateX: reducedMotion ? 0 : tilt,
            y: reducedMotion ? 0 : rise,
          }}
        >
          <div
            className="relative z-20 flex min-w-0 flex-col justify-center border-b px-5 py-6 sm:px-8 sm:py-8 md:border-b-0 md:border-r md:px-7 md:py-7 lg:px-9 lg:py-8"
            style={{ borderColor: `${chapter.petal}50` }}
          >
            <div className="mb-3 flex items-center gap-3 md:mb-6" aria-hidden="true">
              <span
                className="text-xs font-semibold tracking-wide"
                style={{ color: chapter.petal }}
              >
                {chapter.tag}
              </span>
              <span className="h-px w-8" style={{ backgroundColor: chapter.petal }} />
            </div>

            <h3
              id={headingId}
              className="max-w-[15ch] text-balance font-display text-[clamp(1.9rem,6vw,2.5rem)] font-medium italic leading-[1.02] tracking-tight max-md:text-[clamp(2rem,4.1vw,4rem)] md:text-[clamp(1.85rem,2.6vw,2.65rem)]"
            >
              {chapter.title}
            </h3>

            <p
              className="mt-3 text-sm font-semibold leading-snug md:mt-5"
              style={{ color: chapter.petal }}
            >
              {chapter.detail}
            </p>

            <p className="mt-2 max-w-[35ch] text-sm leading-relaxed md:mt-3 md:text-[0.94rem]">
              {chapter.description}
            </p>
          </div>

          <div className="grid h-[clamp(13rem,30svh,18rem)] min-w-0 md:h-auto md:min-h-[clamp(18rem,38svh,23.5rem)]">
            <ChapterMedia
              chapter={chapter}
              index={index}
              zoom={zoom}
              reducedMotion={reducedMotion}
            />
          </div>

          {!reducedMotion && hasNext && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 bg-[#260E18]"
              style={{ opacity: shade }}
            />
          )}
        </motion.article>
      </div>
    </div>
  );
});

export const HorizontalAtelierTrack = memo(function HorizontalAtelierTrack({
  onOpenBooking,
}: HorizontalAtelierTrackProps) {
  const deckRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useMotionReduced();
  const [activeChapter, setActiveChapter] = useState(0);
  const { scrollYProgress } = useScroll({
    target: deckRef,
    offset: ['start start', 'end end'],
  });
  const soften = !reducedMotion && window.matchMedia('(pointer: coarse)').matches;
  const idle = useMotionValue(0);
  const smooth = useSpring(soften ? scrollYProgress : idle, {
    stiffness: 330,
    damping: 34,
    mass: 0.85,
    restDelta: 0.00015,
    restSpeed: 0.002,
  });
  const progress = soften ? smooth : scrollYProgress;

  useEffect(() => {
    let lastChapter = -1;
    function updateChapter(value: number) {
      const index = Math.max(
        0,
        Math.min(chapterCount - 1, Math.floor(value * chapterCount)),
      );
      if (index === lastChapter) return;
      lastChapter = index;
      setActiveChapter(index);
    }

    updateChapter(progress.get());
    return progress.on('change', updateChapter);
  }, [progress]);

  function openBooking() {
    playSfx('confirm');
    trackEvent('cta_click', { location: 'atelier_deck' });
    onOpenBooking();
  }

  return (
    <section
      id="historia"
      aria-labelledby="historia-heading"
      className="relative isolate scroll-mt-24 bg-gradient-to-b from-[#F7E4E9] via-[#F2D5DF] to-[#F7E4E9] px-4 pb-16 pt-20 text-[#381A27] sm:px-8 sm:max-md:pb-24 sm:max-md:pt-24 lg:py-20"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_10%_8%,#E7A9BA_0%,transparent_36%),radial-gradient(ellipse_at_93%_54%,#E7A9BA_0%,transparent_44%)] opacity-75"
      />

      <div className="mx-auto max-w-5xl xl:max-w-6xl">
        <header
          data-reveal=""
          className="mb-6 grid gap-3 sm:mb-8 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:items-end md:gap-8"
        >
          <div>
            <p className="mb-2 text-xs font-semibold tracking-wide text-[#6E2D40]">
              Oficio del estudio
            </p>
            <div
              id="historia-heading"
              className="text-balance font-display text-[clamp(2.35rem,8vw,3.1rem)] font-medium leading-[0.98] tracking-tight max-md:text-[clamp(2.5rem,7vw,5.5rem)] md:text-[clamp(2.5rem,3.8vw,3.65rem)]"
            >
              {reducedMotion ? (
                <h2>El arte detrás de tus uñas</h2>
              ) : (
                <div role="heading" aria-level={2}>
                  <ScrollWordReveal text="El arte detrás de tus uñas" />
                </div>
              )}
            </div>
          </div>
          <p className="max-w-[32ch] text-sm leading-relaxed text-[#562034] sm:text-base">
            Cuatro capítulos interactivos sobre nuestros relieves, pigmentos y
            cuidado profesional en Cali.
          </p>
        </header>

        <div
          className={`relative z-20 mb-5 flex min-w-0 items-center gap-3 rounded-full border border-white/75 bg-[#FFF8FA]/94 px-2.5 py-1.5 shadow-[0_8px_24px_-12px_rgba(56,26,39,0.28)] max-[420px]:flex-col max-[420px]:gap-1 sm:gap-5 sm:px-3.5 ${
            reducedMotion
              ? ''
              : 'sticky top-[4.5rem] sm:top-[4.85rem] [@media(max-height:680px)]:static'
          }`}
        >
          <ol aria-label="Capítulos del atelier" className="flex shrink-0 gap-1 max-[420px]:w-full sm:gap-2">
            {chapters.map((chapter, index) => (
              <li
                key={chapter.id}
                aria-current={activeChapter === index ? 'step' : undefined}
                className={`rounded-full px-2.5 py-1 text-center text-[0.6875rem] font-semibold leading-none transition-colors max-[420px]:grow max-[420px]:px-0.5 max-[360px]:text-[0.625rem] ${
                  activeChapter === index
                    ? 'bg-[#562034] text-[#FFF4F7]'
                    : 'bg-[#F2D5DF] text-[#562034]'
                }`}
              >
                {chapter.tag}
              </li>
            ))}
          </ol>

          <div aria-hidden="true" className="h-px min-w-0 flex-1 bg-[#E7A9BA] max-[420px]:w-[94%] max-[420px]:flex-none">
            <motion.div
              className="h-full origin-left bg-[#562034]"
              style={{
                scaleX: reducedMotion
                  ? (activeChapter + 1) / chapterCount
                  : progress,
              }}
            />
          </div>
        </div>

        <div ref={deckRef} className="relative isolate">
          {chapters.map((chapter, index) => (
            <ChapterCard
              key={chapter.id}
              chapter={chapter}
              index={index}
              progress={progress}
              reducedMotion={reducedMotion}
            />
          ))}
        </div>

        <div
          data-reveal=""
          className="mt-10 flex flex-col items-start gap-4 rounded-[1.5rem] border border-[#6E2D40] bg-[#562034] p-5 text-[#FFF4F7] shadow-[0_22px_50px_-24px_rgba(56,26,39,0.65)] sm:mt-14 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-8 sm:py-6 lg:mt-10 lg:px-7 lg:py-5"
        >
          <p className="text-balance font-display text-[clamp(1.5rem,5vw,2rem)] italic leading-tight max-md:text-[clamp(1.65rem,4vw,2.75rem)] md:text-[clamp(1.5rem,2.2vw,2rem)]">
            ¿Tienes una referencia en mente?
          </p>
          <button
            type="button"
            onClick={openBooking}
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#F7E4E9] px-5 py-3 text-center text-sm font-semibold leading-snug text-[#381A27] transition-colors hover:bg-[#F3DFC8] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFF4F7] sm:w-auto sm:shrink-0 sm:px-6"
          >
            Cotizar mi diseño por WhatsApp
          </button>
        </div>
      </div>
    </section>
  );
});
