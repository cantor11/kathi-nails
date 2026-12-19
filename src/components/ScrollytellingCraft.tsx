import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { GlareCard } from '@/components/ui/glare-card';
import { SlidingNumber } from '@/components/ui/sliding-number';
import { PORTFOLIO_ITEMS } from '@/data/portfolio';
import { trackEvent } from '@/lib/analytics';
import type { BookingPreset } from '@/types/kathi';

interface CraftChapter {
  index: number;
  title: string;
  emphasis: string;
  body: string;
  detail: string;
  days: number;
  icon3d: string;
  photoId: string;
}

const CHAPTERS: readonly CraftChapter[] = [
  {
    index: 0,
    title: 'Escultura',
    emphasis: 'hecha a tu medida.',
    body: 'Cada set se diseña según la anatomía de tus manos, tu tono de piel y el nivel de relieve o brillo que sueñas — desde acrílicas con flores 3D hasta bases minimalistas.',
    detail: 'Cero moldes genéricos · Atención 1 a 1 con Angie Diaz',
    days: 1,
    icon3d: '/media/3dicons/brush-premium.webp',
    photoId: 'vino-cromo-dorado-lazos',
  },
  {
    index: 1,
    title: 'Bioseguridad',
    emphasis: 'y detalle de taller.',
    body: 'Instrumental higienizado y sellado antes de cada cita, preparación respetuosa de la lámina natural y geles de alto rendimiento elegidos por su adherencia y brillo espejo.',
    detail: 'Protocolo estricto de limpieza · Productos profesionales',
    days: 14,
    icon3d: '/media/3dicons/star-premium.webp',
    photoId: 'ojo-de-gato-perla-oro-3d',
  },
  {
    index: 2,
    title: 'Hasta 21 días',
    emphasis: 'intactas en Cali.',
    body: 'Estructura firme, sellado limpio en cutícula y acabados pensados para acompañarte hasta 3 semanas en óptimas condiciones, ya sea en estudio privado o a domicilio.',
    detail: 'Garantía de duración hasta 3 semanas · Estudio o domicilio',
    days: 21,
    icon3d: '/media/3dicons/heart-clay.webp',
    photoId: 'encaje-negro-ojo-de-gato-rosa',
  },
];

function getPhoto(id: string) {
  return PORTFOLIO_ITEMS.find((item) => item.id === id) ?? PORTFOLIO_ITEMS[0];
}

export function ScrollytellingCraft({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const containerRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.4,
  });

  const stageRotateY = useTransform(smoothProgress, [0, 0.5, 1], [-5, 0, 5]);
  const stageScale = useTransform(smoothProgress, [0, 0.5, 1], [0.97, 1.01, 0.99]);
  const iconFloatY = useTransform(smoothProgress, [0, 1], [16, -24]);
  const progressScaleX = useTransform(smoothProgress, [0, 1], [0.12, 1]);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (prefersReducedMotion) return;
    const next = latest < 0.34 ? 0 : latest < 0.68 ? 1 : 2;
    setActiveIndex((prev) => (prev === next ? prev : next));
  });

  const chapter = CHAPTERS[activeIndex];
  const photo = getPhoto(chapter.photoId);

  if (prefersReducedMotion) {
    return (
      <section
        id="historia"
        aria-label="El oficio de Kathi Nails"
        className="border-t border-[#E7A9BA]/15 bg-[#1C0A13] px-5 py-16 text-[#F7E4E9] sm:px-8 sm:py-24"
      >
        <div className="mx-auto max-w-6xl space-y-16">
          {CHAPTERS.map((item) => {
            const p = getPhoto(item.photoId);
            return (
              <div
                key={item.index}
                className="grid items-center gap-8 border-b border-[#E7A9BA]/15 pb-12 last:border-b-0 md:grid-cols-12"
              >
                <div className="md:col-span-5">
                  <img
                    src={p.src960 ?? p.src480}
                    alt={p.alt}
                    width={p.width}
                    height={p.height}
                    loading="lazy"
                    className="aspect-square w-full rounded-2xl object-cover"
                  />
                </div>
                <div className="md:col-span-7">
                  <h2 className="font-display text-4xl font-normal leading-tight text-[#F7E4E9]">
                    {item.title} <span className="italic text-[#E7A9BA]">{item.emphasis}</span>
                  </h2>
                  <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#DFB9C5] sm:text-base">
                    {item.body}
                  </p>
                  <p className="mt-4 text-xs tracking-wide text-[#E7A9BA]">{item.detail}</p>
                </div>
              </div>
            );
          })}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                trackEvent('cta_click', { location: 'scrollytelling' });
                onOpenBooking();
              }}
              className="group inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-[#F7E4E9] underline decoration-[#E7A9BA]/55 underline-offset-4 transition hover:text-[#E7A9BA]"
            >
              <span>Reservar mi espacio en Cali</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="historia"
      ref={containerRef}
      aria-label="El oficio de Kathi Nails"
      className="relative border-t border-[#E7A9BA]/15 bg-[#1C0A13] text-[#F7E4E9] lg:h-[200vh]"
    >
      <div className="flex flex-col justify-center py-16 lg:sticky lg:top-0 lg:h-dvh lg:py-0">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14">
          {/* 2.5D Champagne-Rose Pearl Glare Showcase */}
          <div className="relative flex justify-center lg:col-span-5">
            <motion.div
              style={{
                rotateY: stageRotateY,
                scale: stageScale,
                transformPerspective: 1100,
              }}
              className="relative w-full max-w-[320px] sm:max-w-[380px] lg:max-w-[420px]"
            >
              <GlareCard className="w-full" innerClassName="aspect-[4/4.6]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={photo.id}
                    initial={{ opacity: 0.2, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.2, scale: 0.98 }}
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    className="relative h-full w-full"
                  >
                    <img
                      src={photo.src960 ?? photo.src480}
                      srcSet={
                        photo.src480 && photo.src960
                          ? `${photo.src480} 480w, ${photo.src960} 960w`
                          : undefined
                      }
                      sizes="(min-width: 64rem) 420px, 340px"
                      alt={photo.alt}
                      width={photo.width}
                      height={photo.height}
                      loading="lazy"
                      decoding="async"
                      className="block h-full w-full object-cover"
                    />
                  </motion.div>
                </AnimatePresence>
              </GlareCard>

              <motion.img
                key={chapter.icon3d}
                src={chapter.icon3d}
                alt=""
                aria-hidden="true"
                width={84}
                height={84}
                loading="lazy"
                style={{ y: iconFloatY }}
                className="pointer-events-none absolute -right-4 -bottom-6 hidden h-16 w-16 drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)] sm:block sm:h-20 sm:w-20"
              />
            </motion.div>
          </div>

          {/* Interactive Narrative & Live 21-Day Durability Counter */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7A9BA]/18 pb-4">
              <div role="group" aria-label="Etapas del oficio" className="flex items-center gap-6">
                {CHAPTERS.map((item) => {
                  const isCurrent = item.index === activeIndex;
                  return (
                    <button
                      key={item.index}
                      type="button"
                      aria-pressed={isCurrent}
                      aria-label={`Etapa 0${item.index + 1}: ${item.title}`}
                      onClick={() => setActiveIndex(item.index)}
                      className={`min-h-11 cursor-pointer text-xs font-medium tracking-[0.18em] uppercase tabular-nums transition-colors ${
                        isCurrent
                          ? 'text-[#F7E4E9]'
                          : 'text-[#C27C92]/75 hover:text-[#F7E4E9]'
                      }`}
                    >
                      0{item.index + 1}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-baseline gap-2 text-xs tracking-wider text-[#DFB9C5] uppercase">
                <span>Duración</span>
                <span className="font-display text-2xl font-medium text-[#E7A9BA] sm:text-3xl">
                  <SlidingNumber value={chapter.days} padStart />
                </span>
                <span>días</span>
              </div>
            </div>

            <div className="mt-2 h-px w-full overflow-hidden bg-[#E7A9BA]/15">
              <motion.div
                style={{ scaleX: progressScaleX, transformOrigin: 'left center' }}
                className="h-full w-full bg-gradient-to-r from-[#98546D] via-[#E7A9BA] to-[#F7E4E9]"
              />
            </div>

            <div className="mt-8 min-h-[210px] sm:mt-10 sm:min-h-[230px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={chapter.index}
                  initial={{ opacity: 0.25, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0.15, y: -10 }}
                  transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                >
                  <h2 className="max-w-[16ch] text-balance font-display text-[clamp(2.4rem,6vw,4.35rem)] font-normal leading-[0.98] tracking-[-0.025em] text-[#F7E4E9]">
                    {chapter.title}{' '}
                    <span className="italic text-[#E7A9BA]">{chapter.emphasis}</span>
                  </h2>
                  <p className="mt-5 max-w-[52ch] text-sm leading-relaxed text-[#DFB9C5] sm:text-base">
                    {chapter.body}
                  </p>
                  <p className="mt-5 text-xs tracking-wide text-[#E7A9BA]">
                    {chapter.detail}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => {
                  trackEvent('cta_click', { location: 'scrollytelling' });
                  onOpenBooking();
                }}
                className="group inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-[#F7E4E9] underline decoration-[#E7A9BA]/55 underline-offset-4 transition hover:text-[#E7A9BA]"
              >
                <span>Reservar mi espacio en Cali</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
