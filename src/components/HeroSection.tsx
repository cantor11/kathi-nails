import { useEffect, useRef } from 'react';
import { animate, createDrawable, createScope } from 'animejs';
import { ArrowDownRight } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { CardBody, CardContainer, CardItem } from '@/components/ui/3d-card';
import { BorderBeam } from '@/components/ui/border-beam';
import { Lens } from '@/components/ui/lens';
import { Magnetic } from '@/components/ui/magnetic';
import { ShimmerButton } from '@/components/ui/shimmer-button';
import { Spotlight } from '@/components/ui/spotlight';
import { PORTFOLIO_ITEMS } from '@/data/portfolio';
import { trackEvent } from '@/lib/analytics';
import type { BookingPreset } from '@/types/kathi';

const HERO_PRIMARY =
  PORTFOLIO_ITEMS.find((item) => item.id === 'orquideas-3d-french-rosa') ??
  PORTFOLIO_ITEMS[0];

export function HeroSection({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const brushRootRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const auraScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);

  useEffect(() => {
    if (prefersReducedMotion || !brushRootRef.current) return;
    const scope = createScope({ root: brushRootRef.current }).add(() => {
      const paths = createDrawable('.kathi-brush-stroke');
      animate(paths, {
        draw: ['0 0', '0 1'],
        ease: 'outQuart',
        duration: 680,
        delay: 60,
      });
    });
    return () => scope.revert();
  }, [prefersReducedMotion]);

  const primarySrcSet =
    HERO_PRIMARY.src480 && HERO_PRIMARY.src960
      ? `${HERO_PRIMARY.src480} 480w, ${HERO_PRIMARY.src960} 960w`
      : undefined;

  return (
    <section
      id="inicio"
      ref={sectionRef}
      className="velvet-aura relative flex min-h-dvh items-center overflow-hidden pt-[4.25rem] pb-24 text-[#F7E4E9] sm:pt-24 sm:pb-16 lg:pt-24 lg:pb-14"
    >
      <Spotlight size={480} />
      <div aria-hidden="true" className="velvet-grain absolute inset-0" />
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { scale: auraScale }}
        className="pointer-events-none absolute top-1/4 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(194,124,146,0.22)_0%,rgba(110,45,64,0.1)_48%,transparent_72%)] blur-3xl lg:left-[68%]"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-4 px-5 sm:gap-8 sm:px-8 lg:grid-cols-12 lg:gap-12">
        {/* Visual focal stage: first on mobile (matching comp_mobile_hero), right column on desktop (matching comp_desktop_hero) */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: imageY }}
          className="order-1 flex justify-center lg:order-2 lg:col-span-6 lg:justify-end"
        >
          <CardContainer containerClassName="w-full max-w-[238px] sm:max-w-[390px] lg:max-w-[465px] lg:-rotate-[1.5deg] lg:transition-transform lg:duration-500 lg:hover:rotate-0">
            <CardBody className="relative w-full">
              <CardItem
                translateZ={36}
                rotateZ={-1.5}
                className="relative w-full overflow-hidden rounded-[1.75rem] border border-[#E7A9BA]/22 bg-[#230D17] shadow-[0_36px_90px_-24px_rgba(0,0,0,0.85)]"
              >
                <Lens
                  zoomFactor={1.55}
                  lensSize={175}
                  ariaLabel="Acercar detalle del set esculpido en 3D"
                  className="rounded-[1.75rem]"
                >
                  <img
                    src={HERO_PRIMARY.src960 ?? HERO_PRIMARY.src480}
                    srcSet={primarySrcSet}
                    sizes="(min-width: 64rem) 465px, (min-width: 40rem) 400px, 330px"
                    alt={HERO_PRIMARY.alt}
                    width={HERO_PRIMARY.width}
                    height={HERO_PRIMARY.height}
                    fetchPriority="high"
                    decoding="async"
                    className="block aspect-[4/3.65] w-full object-cover object-center sm:aspect-[4/4.6]"
                  />
                </Lens>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(128deg,rgba(247,228,233,0.16)_0%,transparent_34%,transparent_66%,rgba(24,8,15,0.42)_100%)]"
                />
                <BorderBeam
                  size={120}
                  duration={9}
                  colorFrom="#E7A9BA"
                  colorTo="#6E2D40"
                  borderWidth={1.25}
                />
              </CardItem>
            </CardBody>
          </CardContainer>
        </motion.div>

        {/* Editorial display & single primary CTA */}
        <div className="order-2 flex flex-col items-center text-center lg:order-1 lg:col-span-6 lg:items-start lg:text-left">
          <h1 className="max-w-[12.5ch] text-balance font-display text-[clamp(2.35rem,9.5vw,5.4rem)] font-normal leading-[0.95] tracking-[-0.025em] text-[#F7E4E9]">
            Arte que te hace decir:{' '}
            <span className="italic text-[#E7A9BA]">este es el lugar.</span>
          </h1>

          <div
            ref={brushRootRef}
            aria-hidden="true"
            className="mt-2.5 w-36 sm:mt-4 sm:w-52 lg:mt-5"
          >
            <svg
              viewBox="0 0 220 18"
              fill="none"
              className="h-auto w-full overflow-visible"
            >
              <path
                className="kathi-brush-stroke"
                d="M4 13 C 54 3, 126 16, 214 6"
                stroke="#E7A9BA"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.82"
              />
            </svg>
          </div>

          <p className="mt-2.5 max-w-[40ch] text-[0.8125rem] leading-relaxed text-[#DFB9C5] sm:mt-5 sm:text-base">
            Manicura escultórica y arte personalizado en Cali por Angie Diaz.
            Estudio privado o a domicilio con duración de hasta 3 semanas.
          </p>

          <div className="mt-4 flex flex-col items-center gap-1.5 sm:mt-8 sm:flex-row sm:gap-4 lg:items-center">
            <Magnetic>
              <ShimmerButton
                type="button"
                background="#6E2D40"
                shimmerColor="#F7E4E9"
                className="min-h-[52px] px-8 text-sm font-medium tracking-wide"
                onClick={() => {
                  trackEvent('cta_click', { location: 'hero' });
                  onOpenBooking();
                }}
              >
                Agendar mi cita por WhatsApp
              </ShimmerButton>
            </Magnetic>

            <a
              href="#galeria"
              className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 text-sm text-[#E5C6D0] transition-colors hover:text-[#F7E4E9]"
            >
              <span>Ver trabajos reales</span>
              <ArrowDownRight className="h-4 w-4 text-[#E7A9BA]" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
