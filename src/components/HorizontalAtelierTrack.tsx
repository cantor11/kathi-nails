import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ScrollWordReveal } from '@/components/ui/kinetic-text';
import { PORTFOLIO_ITEMS } from '@/data/portfolio';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const CHAPTERS = [
  {
    number: '01',
    title: 'Relieve 3D Esculpido',
    photoId: 'orquideas-3d-french-rosa',
    note: 'Cada pétalo se moldea a mano. El relieve y la composición se ajustan a la forma de tus uñas.',
    metric: '100% artesanal',
  },
  {
    number: '02',
    title: 'Chrome, Cat-Eye & Oro',
    photoId: 'ojo-de-gato-perla-oro-3d',
    note: 'El efecto ojo de gato cambia con la luz. Los detalles dorados acompañan el reflejo nacarado.',
    metric: 'Brillo espejo',
  },
  {
    number: '03',
    title: 'Coquette & Arte a Mano',
    photoId: 'coquette-pastel-conejito-lazo-3d',
    note: 'Lazos, tonos pastel y detalles pintados a mano. Cada motivo se adapta al tamaño de la uña.',
    metric: 'Diseño único',
  },
  {
    number: '04',
    title: 'Bioseguridad · 21 Días',
    photoId: 'vino-cromo-dorado-lazos',
    note: 'Instrumental higienizado antes de cada cita y preparación cuidadosa para una duración de hasta tres semanas.',
    metric: 'Hasta 3 semanas',
  },
] as const;

type Chapter = (typeof CHAPTERS)[number];

function ChapterSpread({
  chapter,
  reversed,
}: {
  chapter: Chapter;
  reversed: boolean;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start end', 'end start'],
  });

  const cardY = useTransform(scrollYProgress, [0, 0.45, 1], [64, 0, -18]);
  const cardScale = useTransform(scrollYProgress, [0, 0.45, 1], [0.95, 1, 0.99]);
  const cardOpacity = useTransform(scrollYProgress, [0, 0.42, 1], [0.35, 1, 0.96]);
  const imgY = useTransform(scrollYProgress, [0, 1], [-36, 36]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.16, 1.02]);

  const photo = PORTFOLIO_ITEMS.find(
    (item) => item.id === chapter.photoId && item.type === 'image',
  );
  const photoSrc = photo?.src960 || photo?.src480 || photo?.src;
  const srcSet = [
    photo?.src480 ? `${photo.src480} 480w` : '',
    photo?.src960 ? `${photo.src960} 960w` : '',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <article ref={cardRef} aria-labelledby={`atelier-chapter-${chapter.number}`}>
      <motion.div
        className="grid min-w-0 items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-12 will-change-transform"
        style={
          reduceMotion ? undefined : { y: cardY, scale: cardScale, opacity: cardOpacity }
        }
      >
        {photo && photoSrc && (
          <div
            className={`relative aspect-[4/3] min-w-0 overflow-hidden rounded-[1.75rem] bg-[#FAF0F4] shadow-[0_24px_56px_-32px_rgba(56,26,39,0.32)] sm:aspect-[16/10] lg:col-span-7 ${
              reversed ? 'lg:col-start-6 lg:row-start-1' : ''
            }`}
          >
            <motion.div
              className={
                reduceMotion ? 'absolute inset-0' : 'absolute inset-x-0 -inset-y-10 will-change-transform'
              }
              style={reduceMotion ? undefined : { y: imgY, scale: imgScale }}
            >
              <img
                src={photoSrc}
                srcSet={srcSet || undefined}
                sizes="(min-width: 1280px) 670px, (min-width: 1024px) 56vw, calc(100vw - 40px)"
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </motion.div>
          </div>
        )}

        <div
          className={`min-w-0 border-t border-[#E4C8D2] pt-4 lg:col-span-5 lg:pt-6 ${
            reversed ? 'lg:col-start-1 lg:row-start-1' : ''
          }`}
        >
          <span
            aria-hidden="true"
            className="font-display text-5xl leading-none italic text-[#6E2D40] sm:text-7xl"
          >
            {chapter.number}
          </span>
          <h3
            id={`atelier-chapter-${chapter.number}`}
            className="mt-2 text-balance font-display text-3xl leading-tight text-[#381A27] sm:text-4xl"
          >
            {chapter.title}
          </h3>
          <p className="mt-3 max-w-sm text-pretty text-base leading-relaxed text-[#5B293C]">
            {chapter.note}
          </p>
          <div className="mt-5 border-t border-[#E4C8D2] pt-4">
            <span className="inline-block rounded-full border border-[#E4C8D2] bg-[#FAF0F4] px-3.5 py-1 text-xs font-semibold tracking-wide text-[#6E2D40] uppercase">
              {chapter.metric}
            </span>
          </div>
        </div>
      </motion.div>
    </article>
  );
}

export function HorizontalAtelierTrack({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end end'],
  });

  return (
    <section
      ref={sectionRef}
      id="historia"
      aria-labelledby="historia-heading"
      className="relative scroll-mt-24 overflow-x-clip bg-[#FFF8FA] pt-24 pb-16 text-[#381A27] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <header className="mb-10 sm:mb-14">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6E2D40]">
            Esencia del estudio
          </p>
          <div id="historia-heading" className="mt-3">
            {reduceMotion ? (
              <h2 className="max-w-4xl text-balance font-display text-4xl leading-tight sm:text-6xl">
                Cada set se diseña desde cero.
              </h2>
            ) : (
              <div role="heading" aria-level={2}>
                <ScrollWordReveal
                  text="Cada set se diseña desde cero."
                  className="max-w-4xl text-balance font-display text-4xl leading-tight sm:text-6xl"
                />
              </div>
            )}
          </div>
          <div aria-hidden="true" className="mt-6 h-px bg-[#E4C8D2]">
            <motion.div
              className="h-full origin-left bg-[#6E2D40]"
              style={{ scaleX: reduceMotion ? 1 : scrollYProgress }}
            />
          </div>
        </header>

        <div className="grid gap-12 sm:gap-16 lg:gap-24">
          {CHAPTERS.map((chapter, index) => (
            <ChapterSpread
              key={chapter.photoId}
              chapter={chapter}
              reversed={index % 2 === 1}
            />
          ))}
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[#E4C8D2] pt-6 sm:mt-16">
          <p className="font-display text-2xl italic leading-tight text-[#381A27] sm:text-3xl">
            ¿Tienes una referencia o idea especial?
          </p>
          <button
            type="button"
            className="min-h-12 min-w-11 max-w-full cursor-pointer rounded-full bg-[#6E2D40] px-6 py-3 text-sm font-semibold text-[#FFF7FA] transition hover:bg-[#381A27] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6E2D40]"
            onClick={() => {
              playSfx('confirm');
              trackEvent('cta_click', { location: 'atelier_chapters' });
              onOpenBooking();
            }}
          >
            Cotizar mi diseño por WhatsApp
          </button>
        </div>
      </div>
    </section>
  );
}
