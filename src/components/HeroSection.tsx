import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { animate, createDrawable, createScope } from 'animejs';
import { ArrowDownRight, Check, Home, MapPin, MessageCircle } from 'lucide-react';
import { BRAND } from '../config/brand';
import { PORTFOLIO_ITEMS } from '../data/portfolio';
import { trackEvent } from '../lib/analytics';
import type { BookingPreset } from '../types/kathi';

export interface HeroSectionProps {
  onOpenBooking: (preset?: BookingPreset) => void;
}

export function HeroSection({ onOpenBooking }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const brushRootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const [canHoverFine, setCanHoverFine] = useState(false);

  const featuredSets = useMemo(() => {
    const heroItems = PORTFOLIO_ITEMS.filter(
      (item) => item.featuredHero && item.type === 'image',
    );
    const byId = (id: string) =>
      heroItems.find((item) => item.id === id) ?? heroItems[0];
    return {
      primary: byId('orquideas-3d-french-rosa'),
      wine: byId('vino-cromo-dorado-lazos'),
      catEye: byId('ojo-de-gato-perla-oro-3d'),
      lace: byId('encaje-negro-ojo-de-gato-rosa'),
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setCanHoverFine(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Anime.js v4 brushstroke flourish inspired by the paintbrush in logo.jfif
  useEffect(() => {
    const root = brushRootRef.current;
    if (!root) return;

    const prefersReduced =
      shouldReduceMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    if (prefersReduced) {
      return;
    }

    const scope = createScope({ root }).add(() => {
      const strokeDrawables = createDrawable('.kathi-brush-stroke');
      animate(strokeDrawables, {
        draw: ['0 0', '0 1'],
        duration: 1050,
        ease: 'outQuart',
      });

      animate('.kathi-brush-nib', {
        opacity: [0.45, 1],
        translateX: [-8, 0],
        translateY: [4, 0],
        duration: 480,
        delay: 220,
        ease: 'outCubic',
      });
    });

    return () => {
      scope.revert();
    };
  }, [shouldReduceMotion]);

  // Subtle 2.5D pointer tilt on desktop fine pointers
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothRotateY = useSpring(pointerX, { stiffness: 150, damping: 20 });
  const smoothRotateX = useSpring(pointerY, { stiffness: 150, damping: 20 });

  // Scroll-linked gentle vertical parallax across mobile & desktop
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const primaryParallaxY = useTransform(scrollYProgress, [0, 1], [0, -24]);
  const secondaryParallaxY = useTransform(scrollYProgress, [0, 1], [0, -48]);
  const tertiaryParallaxY = useTransform(scrollYProgress, [0, 1], [0, 30]);

  const handleStagePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!canHoverFine || shouldReduceMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const normX = (event.clientX - rect.left) / rect.width - 0.5;
    const normY = (event.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(normX * 10);
    pointerY.set(normY * -8);
  };

  const handleStagePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const handlePrimaryCta = () => {
    trackEvent('cta_click', { location: 'hero' });
    onOpenBooking();
  };

  return (
    <section
      id="inicio"
      ref={sectionRef}
      className="relative flex min-h-[100dvh] items-center overflow-x-clip bg-[#F7E4E9] pt-24 pb-16 sm:pt-28 md:pt-32 md:pb-24"
    >
      {/* Subtle velvet atmospheric wash echoing the blush-to-petal palette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(62% 54% at 78% 36%, rgba(231, 169, 186, 0.48) 0%, rgba(247, 228, 233, 0) 72%), radial-gradient(48% 45% at 14% 78%, rgba(255, 249, 251, 0.85) 0%, rgba(247, 228, 233, 0) 75%)',
        }}
      />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Editorial copy column */}
        <div className="lg:col-span-6">
          <h1
            className="font-display font-semibold text-balance text-[#381A27]"
            style={{
              fontSize: 'var(--text-hero)',
              lineHeight: 1.02,
              letterSpacing: '-0.025em',
            }}
          >
            Arte en tus manos que te hace decir:{' '}
            <em className="font-medium italic text-[#6E2D40]">
              este es el lugar.
            </em>
          </h1>

          {/* Anime.js v4 brushstroke flourish inspired by logo.jfif */}
          <div
            ref={brushRootRef}
            aria-hidden="true"
            className="mt-4 mb-5 max-w-[260px] sm:max-w-[300px]"
          >
            <svg
              viewBox="0 0 300 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-8 w-full overflow-visible sm:h-9"
            >
              <path
                className="kathi-brush-stroke"
                d="M6 27C52 9 102 10 152 22C194 32 224 33 250 25"
                stroke="#C27C92"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                className="kathi-brush-stroke"
                d="M14 29C58 14 106 15 154 25C192 33 220 34 246 27"
                stroke="#E7A9BA"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <g className="kathi-brush-nib">
                <path
                  d="M254 24.5C259.5 23.2 263.5 19.6 266.2 17.6C267.5 19.5 266.4 23.8 261.2 25.4C257.9 26.4 255.4 25.5 254 24.5Z"
                  fill="#98546D"
                />
                <path
                  d="M266.5 17.4L292 6.5C293.3 5.9 294.7 6.8 294.2 8.1C293.8 9.1 292.9 9.7 291.8 10.3L268.2 20.1L266.5 17.4Z"
                  fill="#381A27"
                />
              </g>
            </svg>
          </div>

          <p
            className="max-w-[52ch] leading-relaxed text-[#4A2232]"
            style={{ fontSize: 'var(--text-body-lg)' }}
          >
            En <strong>{BRAND.name}</strong>, {BRAND.owner} diseña cada set a tu
            medida en Cali: acrílicas, builder gel, press on y semipermanente
            con higiene rigurosa y hasta 3 semanas impecables, en estudio
            privado o a domicilio.
          </p>

          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center">
            <motion.button
              type="button"
              onClick={handlePrimaryCta}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              className="sheen-surface inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full bg-[#6E2D40] px-7 py-3.5 text-sm font-semibold text-[#F7E4E9] shadow-[0_18px_36px_-14px_rgba(110,45,64,0.6)] transition-colors hover:bg-[#381A27] sm:w-auto sm:text-base"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Agendar mi cita por WhatsApp</span>
            </motion.button>

            <a
              href="#galeria"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[#98546D]/40 bg-[#FFF9FB]/75 px-6 py-3 text-sm font-semibold text-[#381A27] transition-colors hover:border-[#6E2D40] hover:bg-[#FFF9FB] hover:text-[#6E2D40] sm:w-auto sm:text-base"
            >
              <span>Ver trabajos reales</span>
              <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </div>

          <dl className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-[#C27C92]/35 pt-5 text-xs font-medium text-[#5B293B] sm:text-sm">
            <div className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6E2D40]" aria-hidden="true" />
              <dt className="sr-only">Ubicación</dt>
              <dd>{BRAND.city}</dd>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <Home className="h-3.5 w-3.5 shrink-0 text-[#6E2D40]" aria-hidden="true" />
              <dt className="sr-only">Modalidad</dt>
              <dd>Estudio privado y a domicilio</dd>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 shrink-0 text-[#6E2D40]" aria-hidden="true" />
              <dt className="sr-only">Durabilidad</dt>
              <dd>Hasta 3 semanas de duración</dd>
            </div>
          </dl>
        </div>

        {/* 2.5D "Capsula Velvet" visual composition echoing paleta.png */}
        <div
          ref={stageRef}
          onPointerMove={handleStagePointerMove}
          onPointerLeave={handleStagePointerLeave}
          className="preserve-3d relative mx-auto w-full max-w-[440px] pb-8 sm:pb-10 lg:col-span-6 lg:max-w-[520px]"
        >
          {/* Glossy stacked Velvet Palette arches symmetrically crowning the photographic capsule */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 left-0 mx-auto flex w-[88%] flex-col items-center sm:w-[82%]"
          >
            <div
              className="h-7 w-[68%] rounded-t-full"
              style={{
                background:
                  'linear-gradient(180deg, #4D2436 0%, #381A27 100%)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,249,251,0.3), 0 10px 22px -10px rgba(56,26,39,0.4)',
              }}
            />
            <div
              className="-mt-3.5 h-8 w-[80%] rounded-t-full"
              style={{
                background:
                  'linear-gradient(180deg, #83384E 0%, #6E2D40 100%)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,249,251,0.34), 0 10px 22px -10px rgba(110,45,64,0.35)',
              }}
            />
            <div
              className="-mt-3.5 h-8 w-[90%] rounded-t-full"
              style={{
                background:
                  'linear-gradient(180deg, #AC6881 0%, #98546D 100%)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,249,251,0.42), 0 10px 22px -10px rgba(152,84,109,0.3)',
              }}
            />
          </div>

          {/* 3D tilt & parallax container */}
          <motion.div
            style={
              shouldReduceMotion
                ? undefined
                : {
                    rotateX: canHoverFine ? smoothRotateX : 0,
                    rotateY: canHoverFine ? smoothRotateY : 0,
                    y: primaryParallaxY,
                    transformStyle: 'preserve-3d',
                  }
            }
            className="relative z-10 pt-10 sm:pt-11"
          >
            {/* Primary LCP Velvet Capsule */}
            <figure
              className="sheen-surface relative mx-auto w-[88%] overflow-hidden rounded-[2.6rem] border border-[#FFF9FB]/85 bg-[#FFF9FB] p-2 sm:w-[82%] sm:rounded-[3.25rem]"
              style={{
                boxShadow:
                  '0 28px 60px -20px rgba(56, 26, 39, 0.34), inset 0 1px 0 rgba(255, 249, 251, 0.9)',
              }}
            >
              <div className="relative aspect-[4/4.35] overflow-hidden rounded-[2.15rem] sm:rounded-[2.75rem]">
                <img
                  src={featuredSets.primary.src960}
                  srcSet={`${featuredSets.primary.src480} 480w, ${featuredSets.primary.src960} 960w`}
                  sizes="(max-width: 640px) 80vw, (max-width: 1024px) 46vw, 410px"
                  width={featuredSets.primary.width}
                  height={featuredSets.primary.height}
                  alt={featuredSets.primary.alt}
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                {/* Soft top velvet specular rim */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#FFF9FB]/30 to-transparent"
                />
                <figcaption className="absolute top-3.5 left-3.5 inline-flex max-w-[66%] items-center gap-2 rounded-full bg-[#381A27]/88 px-3.5 py-1.5 text-xs font-medium text-[#FFF9FB] backdrop-blur-sm">
                  <span className="truncate">{featuredSets.primary.styleTag}</span>
                  <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-[#E7A9BA]" />
                  <span className="shrink-0 text-[#E7A9BA]">Real</span>
                </figcaption>
              </div>
            </figure>

            {/* Secondary floating Velvet Capsule (top-right): Vino Cromo Dorado */}
            <motion.button
              type="button"
              onClick={() => {
                trackEvent('cta_click', { location: 'hero_capsule_wine' });
                onOpenBooking({
                  notes: `Me gustó este set: ${featuredSets.wine.title}`,
                });
              }}
              style={
                shouldReduceMotion
                  ? undefined
                  : { y: secondaryParallaxY, z: 28 }
              }
              whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
              aria-label={`Cotizar un diseño similar a ${featuredSets.wine.title}`}
              className="group absolute top-4 right-0 z-20 flex w-[132px] flex-col overflow-hidden rounded-[1.75rem] border border-[#FFF9FB]/85 bg-[#FFF9FB] p-1.5 text-left shadow-[0_20px_40px_-16px_rgba(56,26,39,0.34)] transition-transform duration-300 hover:-translate-y-1 sm:top-6 sm:w-[152px]"
            >
              <div className="aspect-square w-full overflow-hidden rounded-[1.35rem]">
                <img
                  src={featuredSets.wine.src480}
                  srcSet={`${featuredSets.wine.src480} 480w, ${featuredSets.wine.src960} 960w`}
                  sizes="152px"
                  width={featuredSets.wine.width}
                  height={featuredSets.wine.height}
                  alt={featuredSets.wine.alt}
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>
              <span className="mt-1.5 block truncate px-1.5 pb-0.5 text-[11px] font-semibold text-[#381A27]">
                {featuredSets.wine.styleTag}
              </span>
            </motion.button>

            {/* Tertiary floating dark velvet capsule (bottom-left): Encaje + Angie signature */}
            <motion.button
              type="button"
              onClick={() => {
                trackEvent('cta_click', { location: 'hero_capsule_lace' });
                onOpenBooking({
                  notes: `Me gustó este set: ${featuredSets.lace.title}`,
                });
              }}
              style={
                shouldReduceMotion
                  ? undefined
                  : { y: tertiaryParallaxY, z: 36 }
              }
              whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
              aria-label={`Cotizar un diseño similar a ${featuredSets.lace.title}`}
              className="group absolute -bottom-7 left-0 z-20 flex max-w-[235px] items-center gap-3 rounded-full border border-[#C27C92]/45 bg-[#381A27] p-2 pr-4 text-left text-[#F7E4E9] shadow-[0_20px_42px_-16px_rgba(56,26,39,0.5)] transition-transform duration-300 hover:-translate-y-1 sm:-bottom-8 sm:max-w-[260px]"
            >
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#E7A9BA]/60">
                <img
                  src={featuredSets.lace.src480}
                  srcSet={`${featuredSets.lace.src480} 480w, ${featuredSets.lace.src960} 960w`}
                  sizes="48px"
                  width={featuredSets.lace.width}
                  height={featuredSets.lace.height}
                  alt={featuredSets.lace.alt}
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>
              <div className="min-w-0">
                <span className="block truncate text-xs font-semibold text-[#FFF9FB]">
                  Diseño 100% a medida
                </span>
                <span className="block truncate text-[11px] text-[#E7A9BA]">
                  {BRAND.owner} · Cali
                </span>
              </div>
            </motion.button>

            {/* Subtle desktop-only cat-eye accent capsule */}
            <div className="absolute -right-1 bottom-4 z-20 hidden w-[108px] overflow-hidden rounded-full border border-[#FFF9FB]/85 bg-[#FFF9FB] p-1.5 shadow-[0_18px_36px_-14px_rgba(56,26,39,0.28)] sm:block">
              <div className="aspect-square overflow-hidden rounded-full">
                <img
                  src={featuredSets.catEye.src480}
                  srcSet={`${featuredSets.catEye.src480} 480w, ${featuredSets.catEye.src960} 960w`}
                  sizes="108px"
                  width={featuredSets.catEye.width}
                  height={featuredSets.catEye.height}
                  alt={featuredSets.catEye.alt}
                  fetchPriority="low"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
