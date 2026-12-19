import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import {
  ScrollVelocityContainer,
  ScrollVelocityRow,
} from '@/components/ui/scroll-based-velocity';
import { PORTFOLIO_ITEMS } from '@/data/portfolio';
import { trackEvent } from '@/lib/analytics';
import { isPlainAnchorClick, smoothScrollToHash } from '@/lib/smoothScroll';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const COVER_PHOTOS = [
  'orquideas-3d-french-rosa',
  'vino-cromo-dorado-lazos',
  'ojo-de-gato-perla-oro-3d',
].map((id) => PORTFOLIO_ITEMS.find((item) => item.id === id && item.type === 'image'));

const [coverPhoto, upperPhoto, lowerPhoto] = COVER_PHOTOS;
const EDITORIAL_STRIP =
  'Acrílicas · Press On · Builder Gel · Base Ruber · Semipermanente · Cejas · Pestañas · Cali, Colombia';

const CTA_CLASS =
  'inline-flex min-h-12 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-center text-sm font-semibold transition-all duration-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFF7FA]';

function EditorialPhoto({
  photo,
  sizes,
  priority = false,
  className,
}: {
  photo: (typeof COVER_PHOTOS)[number];
  sizes: string;
  priority?: boolean;
  className: string;
}) {
  const src = photo?.src960 ?? photo?.src ?? photo?.src480;
  if (!photo || !src) return null;

  const srcSet =
    [
      photo.src480 && `${photo.src480} 480w`,
      photo.src960 && `${photo.src960} 960w`,
    ]
      .filter(Boolean)
      .join(', ') || undefined;

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photo.alt}
      fetchPriority={priority ? 'high' : undefined}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

export function HeroSection({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const coverScale = useTransform(scrollYProgress, [0, 1], [1, 1.14]);
  const coverY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const upperY = useTransform(scrollYProgress, [0, 1], [0, -55]);
  const lowerY = useTransform(scrollYProgress, [0, 1], [0, 45]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -56]);
  const contentOpacity = useTransform(scrollYProgress, [0, 1], [1, 0.2]);

  return (
    <>
      <section
        ref={sectionRef}
        id="inicio"
        aria-labelledby="hero-heading"
        className="relative isolate min-h-svh w-full overflow-hidden bg-[#1D0B14] text-[#FFF7FA]"
      >
        {/* Full-bleed edge-to-edge nail photography stage */}
        <div className="absolute inset-0 lg:grid lg:grid-cols-[minmax(0,6.6fr)_minmax(0,3.4fr)] lg:gap-1.5">
          <div className="relative h-full min-w-0 overflow-hidden">
            <motion.div
              className="absolute inset-x-0 -top-[90px] bottom-0 origin-bottom will-change-transform"
              style={reduceMotion ? undefined : { scale: coverScale, y: coverY }}
            >
              <EditorialPhoto
                photo={coverPhoto}
                sizes="(min-width: 1024px) 66vw, 100vw"
                priority
                className="object-[52%_48%]"
              />
            </motion.div>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(24,8,15,0.22)_0%,rgba(24,8,15,0.14)_42%,rgba(24,8,15,0.88)_100%)] lg:bg-[linear-gradient(20deg,rgba(24,8,15,0.92)_0%,rgba(24,8,15,0.58)_36%,rgba(24,8,15,0.08)_75%)]"
            />
          </div>

          <div className="hidden min-h-0 min-w-0 grid-rows-2 gap-1.5 lg:grid">
            <div className="relative overflow-hidden">
              <motion.div
                className="absolute inset-x-0 top-0 -bottom-[55px] will-change-transform"
                style={reduceMotion ? undefined : { y: upperY }}
              >
                <EditorialPhoto
                  photo={upperPhoto}
                  sizes="34vw"
                  className="object-center"
                />
              </motion.div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D0B14]/35 via-transparent to-transparent"
              />
            </div>

            <div className="relative overflow-hidden">
              <motion.div
                className="absolute inset-x-0 -top-[45px] bottom-0 will-change-transform"
                style={reduceMotion ? undefined : { y: lowerY }}
              >
                <EditorialPhoto
                  photo={lowerPhoto}
                  sizes="34vw"
                  className="object-center"
                />
              </motion.div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D0B14]/40 via-transparent to-transparent"
              />
            </div>
          </div>
        </div>

        {/* Bottom-left editorial portfolio cover typography */}
        <div className="relative flex min-h-svh w-full items-end px-5 pb-[calc(6.25rem+env(safe-area-inset-bottom))] pt-24 sm:px-8 sm:pb-12 lg:w-[66%] lg:px-[clamp(2.5rem,5.5vw,5.5rem)] lg:pb-14">
          <motion.div
            className="relative w-full min-w-0 max-w-[40rem] focus-within:!opacity-100"
            style={reduceMotion ? undefined : { y: contentY, opacity: contentOpacity }}
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#F7E4E9] sm:mb-4">
              Kathi Nails · Estudio en Cali
            </p>
            <div id="hero-heading">
              <MaskedSplitText
                as="h1"
                text="Arte en tus manos,"
                accentText="hecho a tu medida."
                className="font-display text-[clamp(2.5rem,9vw,5.4rem)] font-medium leading-[0.96] tracking-[-0.03em] text-[#FFF7FA]"
                accentClassName="italic text-[#F7D5DF]"
                delay={0.05}
              />
            </div>
            <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-[#FFF7FA]/92 sm:text-base">
              Manicura de autor, relieve 3D y cuidado profesional en estudio privado o a domicilio en Cali.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                className={`${CTA_CLASS} bg-[#FFF7FA] text-[#381A27] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.55)] hover:bg-[#F7E4E9]`}
                onClick={() => {
                  playSfx('confirm');
                  trackEvent('cta_click', { location: 'hero' });
                  onOpenBooking();
                }}
              >
                Agendar mi cita por WhatsApp
              </button>
              <a
                href="#galeria"
                className={`${CTA_CLASS} border border-[#FFF7FA]/55 bg-[#240E18]/70 text-[#FFF7FA] backdrop-blur-md hover:bg-[#381A27]`}
                onClick={(event) => {
                  if (!isPlainAnchorClick(event)) return;
                  event.preventDefault();
                  playSfx('tap');
                  smoothScrollToHash('#galeria');
                }}
              >
                Ver portafolio
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="w-full overflow-hidden border-y border-[#E7A9BA]/20 bg-[#240E18] py-3.5 text-[#F7E4E9]">
        <p className="sr-only">{EDITORIAL_STRIP}</p>
        <div aria-hidden="true">
          {reduceMotion ? (
            <p className="px-5 text-center text-xs font-medium leading-relaxed tracking-[0.12em] uppercase">
              {EDITORIAL_STRIP}
            </p>
          ) : (
            <ScrollVelocityContainer>
              <ScrollVelocityRow
                baseVelocity={2}
                direction={1}
                className="whitespace-nowrap text-xs font-medium tracking-[0.18em] uppercase sm:text-sm"
              >
                <span className="inline-block pr-8">{EDITORIAL_STRIP}</span>
              </ScrollVelocityRow>
            </ScrollVelocityContainer>
          )}
        </div>
      </div>
    </>
  );
}
