import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import {
  Check,
  Home,
  MapPin,
  MessageCircle,
  Palette,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PORTFOLIO_ITEMS } from '../data/portfolio';
import { trackEvent } from '../lib/analytics';
import type { BookingPreset } from '../types/kathi';

export interface ScrollytellingCraftProps {
  onOpenBooking: (preset?: BookingPreset) => void;
}

interface CraftBeat {
  id: string;
  shortLabel: string;
  headline: string;
  copy: string;
}

const ACT_ONE_BEATS: readonly CraftBeat[] = [
  {
    id: 'vino-cromo-dorado-lazos',
    shortLabel: 'Cromo Dorado',
    headline: 'Trazos metálicos esculpidos a mano',
    copy: 'Cada lazo y marco dorado se levanta en relieve con precisión milimétrica sobre tonos vino profundos y bases rosadas limpias.',
  },
  {
    id: 'ojo-de-gato-perla-oro-3d',
    shortLabel: 'Ojo de Gato',
    headline: 'Luz magnética que se mueve contigo',
    copy: 'Trabajamos pigmentos magnéticos perlados y contornos dorados que capturan la luz desde cualquier ángulo sin perder delicadeza.',
  },
  {
    id: 'encaje-negro-ojo-de-gato-rosa',
    shortLabel: 'Encaje y Seda',
    headline: 'Arte fino sin plantillas repetidas',
    copy: 'Traemos tu referencia o construimos una desde cero: encaje pintado a pincel fino, brillos aterciopelados y balance pensado para tus manos.',
  },
  {
    id: 'orquideas-3d-french-rosa',
    shortLabel: 'Relieve 3D',
    headline: 'Flores pétalo a pétalo con armonía',
    copy: 'Esculpimos orquídeas en relieve suave y sonrisas french limpias que se sienten cómodas en tu rutina y roban miradas.',
  },
] as const;

const DURABILITY_WEEKS = [
  {
    week: 'Semana 1',
    title: 'Brillo espejo desde el primer día',
    detail:
      'Cutícula limpia sin maltratar la lámina, sellado uniforme y relieve protegido frente al agua y el ritmo diario.',
  },
  {
    week: 'Semana 2',
    title: 'Estructura firme y cero levantamientos',
    detail:
      'La arquitectura anatómica acompaña el crecimiento natural manteniendo bordes sellados, color intenso y tacto ligero.',
  },
  {
    week: 'Semana 3',
    title: 'Hasta 3 semanas impecables',
    detail:
      'Tus manos siguen presentables y resistentes hasta por 3 semanas en óptimas condiciones, listas para tu próximo diseño.',
  },
] as const;

export function ScrollytellingCraft({
  onOpenBooking,
}: ScrollytellingCraftProps) {
  const shouldReduceMotion = useReducedMotion();
  const [activeBeatIndex, setActiveBeatIndex] = useState(0);
  const [supportsViewTimeline, setSupportsViewTimeline] = useState(false);

  const beatRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const timelineRef = useRef<HTMLDivElement | null>(null);

  const featuredById = useMemo(() => {
    const map = new Map<string, (typeof PORTFOLIO_ITEMS)[number]>();
    for (const item of PORTFOLIO_ITEMS) {
      if (item.featuredHero) {
        map.set(item.id, item);
      }
    }
    return map;
  }, []);

  useEffect(() => {
    if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
      setSupportsViewTimeline(
        CSS.supports('(animation-timeline: view()) and (animation-range: entry)'),
      );
    }
  }, []);

  // Scroll-driven beat synchronization for Act 1 sticky stage
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const indexAttr = entry.target.getAttribute('data-beat-index');
            if (indexAttr !== null) {
              setActiveBeatIndex(Number(indexAttr));
            }
          }
        }
      },
      {
        rootMargin: '-32% 0px -38% 0px',
        threshold: 0.25,
      },
    );

    for (const el of beatRefs.current) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  // Scroll-linked timeline progress for Act 3 (fallback when CSS view() isn't used & motion allowed)
  const { scrollYProgress: timelineProgress } = useScroll({
    target: timelineRef,
    offset: ['start 82%', 'end 52%'],
  });
  const lineScaleX = useTransform(timelineProgress, [0, 1], [0.12, 1]);

  const activeBeat = ACT_ONE_BEATS[activeBeatIndex] ?? ACT_ONE_BEATS[0];
  const activePortfolioItem =
    featuredById.get(activeBeat.id) ??
    PORTFOLIO_ITEMS.find((item) => item.featuredHero) ??
    PORTFOLIO_ITEMS[0];

  const useMotionFallbackReveal = !supportsViewTimeline && !shouldReduceMotion;
  const cssScrollRevealClass =
    supportsViewTimeline && !shouldReduceMotion ? 'scroll-reveal-card' : '';

  return (
    <section
      id="historia"
      className="relative overflow-x-clip bg-[#FFF9FB] py-20 text-[#381A27] sm:py-24 lg:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Narrative heading */}
        <div className="max-w-2xl">
          <h2
            className="font-display font-semibold text-balance text-[#381A27]"
            style={{
              fontSize: 'var(--text-h2)',
              lineHeight: 1.08,
              letterSpacing: '-0.02em',
            }}
          >
            De la duda al:{' '}
            <em className="font-medium italic text-[#6E2D40]">
              este es el lugar.
            </em>
          </h2>
          <p
            className="mt-4 max-w-[60ch] leading-relaxed text-[#5B293B]"
            style={{ fontSize: 'var(--text-body-lg)' }}
          >
            Sabemos lo frustrante que es salir de una cita con uñas gruesas,
            diseños que no se parecen a tu idea o esmaltes que se levantan a la
            semana. Por eso cuidamos cada paso como un oficio artesanal.
          </p>
        </div>

        {/* ACT 1 — Arte 100% personalizado (Sticky Velvet Capsule Showcase) */}
        <div className="mt-14 grid items-start gap-10 lg:mt-20 lg:grid-cols-12 lg:gap-14">
          <div className="lg:sticky lg:top-28 lg:col-span-6">
            <div className="relative mx-auto max-w-[460px]">
              {/* Stacked velvet rim echoing paleta.png */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-2 -bottom-3 h-16 rounded-[2.4rem]"
                style={{
                  background:
                    'linear-gradient(180deg, #C27C92 0%, #98546D 100%)',
                  boxShadow: '0 22px 44px -18px rgba(56,26,39,0.28)',
                }}
              />

              <div className="relative overflow-hidden rounded-[2.25rem] border border-[#E7A9BA]/70 bg-[#F7E4E9] p-2.5 shadow-[0_24px_56px_-22px_rgba(56,26,39,0.24)]">
                <div
                  role="tabpanel"
                  aria-label={activePortfolioItem.title}
                  className="relative aspect-square overflow-hidden rounded-[1.8rem] bg-[#381A27]"
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activePortfolioItem.id}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 1 }
                          : { opacity: 0.2, scale: 1.03 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        shouldReduceMotion
                          ? { opacity: 1 }
                          : { opacity: 0.15, scale: 0.98 }
                      }
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.38,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="h-full w-full"
                    >
                      <img
                        src={activePortfolioItem.src960}
                        srcSet={`${activePortfolioItem.src480} 480w, ${activePortfolioItem.src960} 960w`}
                        sizes="(max-width: 1024px) 90vw, 440px"
                        width={activePortfolioItem.width}
                        height={activePortfolioItem.height}
                        alt={activePortfolioItem.alt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#381A27]/88 via-[#381A27]/35 to-transparent px-5 pt-14 pb-4 text-[#FFF9FB]">
                    <p className="text-xs font-medium text-[#E7A9BA]">
                      {activePortfolioItem.styleTag}
                    </p>
                    <p className="mt-0.5 font-display text-xl font-semibold leading-snug">
                      {activePortfolioItem.title}
                    </p>
                  </div>
                </div>

                {/* Quick selector pills for touch & keyboard clarity */}
                <div
                  role="tablist"
                  aria-label="Seleccionar trabajo real destacado"
                  className="mt-2.5 flex flex-wrap gap-1.5"
                >
                  {ACT_ONE_BEATS.map((beat, idx) => {
                    const isSelected = idx === activeBeatIndex;
                    return (
                      <button
                        key={beat.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveBeatIndex(idx)}
                        className={`min-h-11 flex-1 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                          isSelected
                            ? 'bg-[#381A27] text-[#F7E4E9]'
                            : 'bg-[#FFF9FB] text-[#5B293B] hover:bg-[#E7A9BA]/35'
                        }`}
                      >
                        {beat.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <h3
              className="font-display font-semibold text-[#381A27]"
              style={{ fontSize: 'var(--text-h3)', lineHeight: 1.15 }}
            >
              Arte 100% personalizado para tus manos
            </h3>
            <p className="mt-2.5 max-w-[56ch] text-sm leading-relaxed text-[#5B293B] sm:text-base">
              Trae tu inspiración o déjate asesorar por Angie según la forma de
              tus dedos, tu tono de piel y el largo que te resulte más cómodo.
            </p>

            <div className="mt-6 space-y-3.5">
              {ACT_ONE_BEATS.map((beat, idx) => {
                const isActive = idx === activeBeatIndex;
                return (
                  <button
                    key={beat.id}
                    ref={(node) => {
                      beatRefs.current[idx] = node;
                    }}
                    data-beat-index={idx}
                    type="button"
                    onClick={() => setActiveBeatIndex(idx)}
                    aria-pressed={isActive}
                    className={`w-full rounded-[1.5rem] border p-5 text-left transition-[background-color,border-color,box-shadow] duration-300 ${cssScrollRevealClass} ${
                      isActive
                        ? 'border-[#98546D]/60 bg-[#F7E4E9] shadow-[0_14px_32px_-18px_rgba(110,45,64,0.34)]'
                        : 'border-[#E7A9BA]/55 bg-[#FFF9FB] hover:border-[#C27C92]/70 hover:bg-[#F7E4E9]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-display text-xl font-semibold text-[#381A27]">
                        {beat.headline}
                      </span>
                      <span
                        className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                          isActive
                            ? 'bg-[#6E2D40] text-[#F7E4E9]'
                            : 'bg-[#F7E4E9] text-[#6E2D40]'
                        }`}
                      >
                        {beat.shortLabel}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#4A2232]">
                      {beat.copy}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => {
                  trackEvent('cta_click', {
                    location: 'story_act1_set',
                    set: activePortfolioItem.id,
                  });
                  onOpenBooking({
                    notes: `Me gustó este estilo: ${activePortfolioItem.title}`,
                  });
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#6E2D40]/45 bg-[#FFF9FB] px-5 py-2.5 text-sm font-semibold text-[#6E2D40] transition-colors hover:bg-[#6E2D40] hover:text-[#F7E4E9]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Quiero un diseño similar a este</span>
              </button>
            </div>
          </div>
        </div>

        {/* ACT 2 — Bioseguridad, detalle y productos premium */}
        <div className="mt-24 lg:mt-32">
          <div className="max-w-2xl">
            <h3
              className="font-display font-semibold text-balance text-[#381A27]"
              style={{ fontSize: 'var(--text-h2)', lineHeight: 1.08 }}
            >
              Bioseguridad, detalle y productos que respaldan cada set
            </h3>
            <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[#5B293B] sm:text-base">
              La belleza que dura empieza antes del color: limpieza cuidadosa,
              herramientas higienizadas y materiales profesionales elegidos por
              rendimiento, nunca por atajos.
            </p>
          </div>

          {/* Asymmetrical 2.5D velvet + silk staggered composition */}
          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            <motion.article
              initial={useMotionFallbackReveal ? { opacity: 0, y: 20 } : false}
              whileInView={
                useMotionFallbackReveal ? { opacity: 1, y: 0 } : undefined
              }
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              className={`sheen-surface flex flex-col justify-between rounded-[2rem] border border-[#98546D]/40 bg-[#381A27] p-7 text-[#F7E4E9] shadow-[0_24px_48px_-20px_rgba(56,26,39,0.45)] sm:p-8 lg:col-span-6 ${cssScrollRevealClass}`}
            >
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C27C92]/40 bg-[#6E2D40] text-[#F7E4E9]">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <h4 className="mt-6 font-display text-2xl font-semibold text-[#FFF9FB] sm:text-3xl">
                  Higiene y esterilización sin excepciones
                </h4>
                <p className="mt-3 max-w-[48ch] text-sm leading-relaxed text-[#F7E4E9]/90 sm:text-base">
                  Cada herramienta metálica pasa por limpieza y desinfección
                  rigurosa antes de tu cita, y los elementos descartables se
                  estrenan contigo tanto en estudio privado como a domicilio.
                </p>
              </div>
              <ul className="mt-6 space-y-2 border-t border-[#98546D]/35 pt-5 text-sm text-[#F7E4E9]">
                <li className="flex items-center gap-2.5">
                  <Check
                    className="h-4 w-4 shrink-0 text-[#E7A9BA]"
                    aria-hidden="true"
                  />
                  <span>Instrumental higienizado entre cada clienta</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check
                    className="h-4 w-4 shrink-0 text-[#E7A9BA]"
                    aria-hidden="true"
                  />
                  <span>Protocolo limpio en estudio y en maletín a domicilio</span>
                </li>
              </ul>
            </motion.article>

            <div className="grid gap-5 lg:col-span-6">
              <motion.article
                initial={
                  useMotionFallbackReveal ? { opacity: 0, y: 20 } : false
                }
                whileInView={
                  useMotionFallbackReveal ? { opacity: 1, y: 0 } : undefined
                }
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.45,
                  delay: 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                className={`sheen-surface rounded-[2rem] border border-[#C27C92]/35 bg-[#F7E4E9] p-6 shadow-[0_18px_40px_-20px_rgba(110,45,64,0.22)] sm:p-7 ${cssScrollRevealClass}`}
              >
                <div className="flex items-start gap-4">
                  <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF9FB] text-[#6E2D40] shadow-xs">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-display text-2xl font-semibold text-[#381A27]">
                      Preparación respetuosa de tu uña natural
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-[#4A2232]">
                      Limpieza suave de cutícula sin lastimar ni sobre-limar la
                      lámina. Priorizamos que tu uña crezca sana, fuerte y con
                      acabado limpio en los bordes.
                    </p>
                  </div>
                </div>
              </motion.article>

              <motion.article
                initial={
                  useMotionFallbackReveal ? { opacity: 0, y: 20 } : false
                }
                whileInView={
                  useMotionFallbackReveal ? { opacity: 1, y: 0 } : undefined
                }
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.45,
                  delay: 0.14,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                className={`sheen-surface rounded-[2rem] border border-[#C27C92]/40 bg-[#FFF9FB] p-6 shadow-[0_18px_40px_-20px_rgba(56,26,39,0.16)] sm:p-7 ${cssScrollRevealClass}`}
              >
                <div className="flex items-start gap-4">
                  <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F7E4E9] text-[#6E2D40]">
                    <Palette className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-display text-2xl font-semibold text-[#381A27]">
                      Geles, bases y acabados de alta gama
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-[#4A2232]">
                      Trabajamos con geles constructores, bases ruber, acrílicos
                      seleccionados y Masglo Gel Evolution para brillo profundo
                      y adherencia comprobada.
                    </p>
                  </div>
                </div>
              </motion.article>
            </div>
          </div>
        </div>

        {/* ACT 3 — Hasta 3 semanas impecables (Durability Timeline + Estudio / Domicilio Cali) */}
        <div
          ref={timelineRef}
          className="mt-24 rounded-[2.25rem] border border-[#C27C92]/35 bg-[#F7E4E9]/85 p-6 shadow-[0_24px_54px_-24px_rgba(56,26,39,0.2)] sm:p-10 lg:mt-32 lg:p-12"
        >
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h3
                className="font-display font-semibold text-balance text-[#381A27]"
                style={{ fontSize: 'var(--text-h2)', lineHeight: 1.08 }}
              >
                Hasta 3 semanas impecables, en estudio privado o a domicilio en
                Cali
              </h3>
              <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[#4A2232] sm:text-base">
                Así se siente llevar un set bien preparado semana tras semana,
                sin preocuparte por retoques de emergencia.
              </p>
            </div>
          </div>

          {/* Scroll-linked durability progress track */}
          <div className="relative mt-10">
            <div
              aria-hidden="true"
              className="mb-6 hidden h-1.5 w-full overflow-hidden rounded-full bg-[#E7A9BA]/65 md:block"
            >
              <motion.div
                style={
                  shouldReduceMotion
                    ? { scaleX: 1, transformOrigin: 'left center' }
                    : { scaleX: lineScaleX, transformOrigin: 'left center' }
                }
                className="h-full w-full rounded-full bg-[#6E2D40]"
              />
            </div>

            <ol className="grid gap-5 md:grid-cols-3">
              {DURABILITY_WEEKS.map((item, idx) => (
                <motion.li
                  key={item.week}
                  initial={
                    useMotionFallbackReveal ? { opacity: 0, y: 18 } : false
                  }
                  whileInView={
                    useMotionFallbackReveal ? { opacity: 1, y: 0 } : undefined
                  }
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: 0.42,
                    delay: idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`rounded-[1.6rem] border border-[#FFF9FB]/90 bg-[#FFF9FB] p-6 shadow-[0_14px_30px_-18px_rgba(56,26,39,0.16)] ${cssScrollRevealClass}`}
                >
                  <span className="inline-flex rounded-full bg-[#6E2D40] px-3.5 py-1 text-xs font-semibold text-[#F7E4E9]">
                    {item.week}
                  </span>
                  <h4 className="mt-4 font-display text-2xl font-semibold text-[#381A27]">
                    {item.title}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A2232]">
                    {item.detail}
                  </p>
                </motion.li>
              ))}
            </ol>
          </div>

          {/* Dual modality booking bar */}
          <div className="mt-9 flex flex-col items-start justify-between gap-5 rounded-[1.75rem] border border-[#C27C92]/35 bg-[#FFF9FB] p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="space-y-1">
              <p className="font-display text-xl font-semibold text-[#381A27] sm:text-2xl">
                Tú eliges dónde vivir tu cita en Cali
              </p>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#5B293B] sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin
                    className="h-4 w-4 text-[#6E2D40]"
                    aria-hidden="true"
                  />
                  Estudio privado (dirección al confirmar)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Home
                    className="h-4 w-4 text-[#6E2D40]"
                    aria-hidden="true"
                  />
                  Servicio a domicilio equipado
                </span>
              </p>
            </div>

            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  trackEvent('cta_click', { location: 'story_act3_studio' });
                  onOpenBooking({ modality: 'Estudio privado en Cali' });
                }}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-6 py-3 text-sm font-semibold text-[#F7E4E9] shadow-[0_12px_28px_-12px_rgba(110,45,64,0.55)] transition-colors hover:bg-[#381A27]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Agendar en estudio</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  trackEvent('cta_click', { location: 'story_act3_domicilio' });
                  onOpenBooking({ modality: 'Servicio a domicilio en Cali' });
                }}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#6E2D40]/45 bg-[#F7E4E9]/70 px-6 py-3 text-sm font-semibold text-[#381A27] transition-colors hover:border-[#6E2D40] hover:bg-[#F7E4E9]"
              >
                <Home className="h-4 w-4 shrink-0 text-[#6E2D40]" aria-hidden="true" />
                <span>Pedir a domicilio</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
