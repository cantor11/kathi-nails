import { useId, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import { Magnetic } from '@/components/ui/magnetic';
import { BRAND } from '@/config/brand';
import { EDITORIAL_IMAGES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const MODALITIES = [
  {
    id: 'studio',
    label: 'Estudio privado',
    modality: BRAND.modalities[0],
    title: 'Tu cita en el estudio',
    description:
      'Un espacio privado en Cali para elegir el color, revisar tu referencia y realizar tu set con calma e instrumental esterilizado.',
    action: 'Agendar en estudio',
  },
  {
    id: 'domicilio',
    label: 'Domicilio en Cali',
    modality: BRAND.modalities[1],
    title: 'Tu cita en casa',
    description:
      'Angie lleva el maletín profesional e instrumental sellado hasta tu hogar en Cali. Confirmamos cobertura y horario al agendar.',
    action: 'Agendar a domicilio',
  },
] as const;

const PILLARS = [
  {
    number: '01',
    title: 'Hasta 3 semanas intactas',
    description:
      'Estructura firme y brillo espejo diseñados para acompañarte en óptimas condiciones.',
  },
  {
    number: '02',
    title: 'Tal cual tu referencia',
    description:
      'Revisamos juntas tu inspiración para cuidar el color, la forma y cada relieve artesanal.',
  },
  {
    number: '03',
    title: 'Atención cercana y sin afán',
    description:
      'Turnos personalizados en estudio privado o a domicilio con estrictos protocolos de higiene.',
  },
] as const;

type ModalityId = (typeof MODALITIES)[number]['id'];

export function StudioAndDomicilio({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const panelId = useId();
  const reduceMotion = useMotionReduced();
  const [selected, setSelected] = useState<ModalityId>('studio');
  const modality = selected === 'studio' ? MODALITIES[0] : MODALITIES[1];

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    mass: 0.45,
  });
  const archScale = useTransform(progress, [0, 0.46], [0.88, 1]);
  const archY = useTransform(progress, [0, 0.46], [56, 0]);
  const archRotate = useTransform(progress, [0, 0.46], [-2, 0]);
  const archClip = useTransform(
    progress,
    [0, 0.46],
    [
      'inset(9% 7% 10% 7% round 50% 50% 24px 24px / 38% 38% 24px 24px)',
      'inset(0% 0% 0% 0% round 50% 50% 24px 24px / 38% 38% 24px 24px)',
    ],
  );
  const imgY = useTransform(progress, [0, 1], [54, -44]);
  const imgScale = useTransform(progress, [0, 1], [1.14, 1]);

  return (
    <section
      ref={sectionRef}
      id="angie"
      aria-labelledby="angie-heading"
      className="relative scroll-mt-24 overflow-x-clip bg-gradient-to-b from-[#301320] via-[#260E19] to-[#1D0A13] px-5 py-20 text-[#FFF2F6] sm:px-8 sm:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
          <div data-reveal="" className="relative isolate mx-auto w-full max-w-[28rem] min-w-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-10 -inset-y-8 -z-10 bg-[radial-gradient(ellipse_at_50%_46%,#A94463_0%,#742743_30%,transparent_70%)] opacity-50 blur-3xl"
            />
            <motion.div
              className="relative aspect-[5/6] origin-bottom overflow-hidden border border-[#D496A8]/40 bg-[#4D2333] shadow-2xl shadow-[#17070E]/60 [border-radius:50%_50%_24px_24px/38%_38%_24px_24px] will-change-transform"
              style={
                reduceMotion
                  ? undefined
                  : {
                      scale: archScale,
                      y: archY,
                      rotate: archRotate,
                      clipPath: archClip,
                    }
              }
            >
              <motion.img
                src={EDITORIAL_IMAGES.domicilioCali}
                alt={EDITORIAL_IMAGES.domicilioCaliAlt}
                width={1200}
                height={900}
                loading="lazy"
                decoding="async"
                className={
                  reduceMotion
                    ? 'absolute inset-0 h-full w-full object-cover object-[42%_50%]'
                    : 'absolute inset-x-0 -top-14 h-[calc(100%+7rem)] w-full object-cover object-[42%_50%] will-change-transform'
                }
                style={reduceMotion ? undefined : { y: imgY, scale: imgScale }}
              />
            </motion.div>
          </div>

          <div data-reveal="" className="min-w-0">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#F1BDC9]">
              {BRAND.owner} · {BRAND.city}
            </p>
            <div id="angie-heading">
              <MaskedSplitText
                as="h2"
                text="Angie Diaz ·"
                accentText="Cali"
                className="font-display text-4xl font-medium leading-[1.02] tracking-tight sm:text-6xl"
                accentClassName="italic text-[#F1BDC9]"
              />
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#EBCDD7] sm:text-base">
              Elige dónde prefieres vivir tu cita de manicura personalizada en Cali.
            </p>

            <div
              role="group"
              aria-label="Modalidad de la cita"
              className="mt-7 grid w-full max-w-md grid-cols-2 gap-1 rounded-full border border-[#9D6578] bg-[#1D0A13] p-1"
            >
              {MODALITIES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected === option.id}
                  aria-controls={panelId}
                  onClick={() => {
                    if (selected === option.id) return;
                    playSfx('tap');
                    trackEvent('modality_selected', { modality: option.modality });
                    setSelected(option.id);
                  }}
                  className={`relative isolate min-h-11 cursor-pointer rounded-full px-3 py-2 text-center text-xs font-semibold transition-colors sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F8D6E1] ${
                    selected === option.id ? 'text-[#381A27]' : 'text-[#FFF2F6]'
                  }`}
                >
                  {selected === option.id &&
                    (reduceMotion ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 rounded-full bg-[#FFF7FA]"
                      />
                    ) : (
                      <motion.span
                        aria-hidden="true"
                        layoutId="modality-pill"
                        className="absolute inset-0 -z-10 rounded-full bg-[#FFF7FA]"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      />
                    ))}
                  {option.label}
                </button>
              ))}
            </div>

            <div
              id={panelId}
              aria-live="polite"
              className="mt-4 min-h-36 rounded-[1.75rem] border border-[#9D6578]/60 bg-[#3C1929]/90 p-5 sm:p-6"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={selected}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
                >
                  <h3 className="font-display text-3xl italic text-[#FFF7FA]">
                    {modality.title}
                  </h3>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-[#EBCDD7] sm:text-base">
                    {modality.description}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Magnetic>
                <button
                  type="button"
                  className="inline-flex min-h-12 max-w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#FFF7FA] px-6 py-3 text-center text-sm font-semibold text-[#381A27] transition-colors hover:bg-[#F8D6E1] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F8D6E1]"
                  onClick={() => {
                    playSfx('confirm');
                    trackEvent('booking_open', {
                      source: 'studio_and_domicilio',
                      modality: modality.modality,
                    });
                    onOpenBooking({ modality: modality.modality });
                  }}
                >
                  {modality.action}
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                </button>
              </Magnetic>
              <a
                href={BRAND.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-[#F1BDC9] underline decoration-[#E5A6B7] underline-offset-4 hover:text-[#FFF7FA] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F8D6E1]"
              >
                Ver zona en Google Maps
              </a>
            </div>
          </div>
        </div>

        <ol className="mt-16 grid list-none gap-8 md:mt-24 md:grid-cols-3">
          {PILLARS.map((pillar, index) => (
            <motion.li
              key={pillar.number}
              className="relative min-w-0 pt-6"
              initial={reduceMotion ? false : { opacity: 0, y: 48 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{
                duration: reduceMotion ? 0 : 0.66,
                delay: reduceMotion ? 0 : index * 0.12,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <motion.span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px origin-left bg-gradient-to-r from-[#F2BEC6] to-[#B56D84]/45"
                initial={reduceMotion ? false : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{
                  duration: reduceMotion ? 0 : 0.72,
                  delay: reduceMotion ? 0 : index * 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
              <h3 className="flex items-baseline gap-3 font-display text-2xl text-[#FFF7FA]">
                <span
                  aria-hidden="true"
                  className="shrink-0 text-base italic tabular-nums text-[#F1BDC9]"
                >
                  {pillar.number}
                </span>
                {pillar.title}
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#EBCDD7]">
                {pillar.description}
              </p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
