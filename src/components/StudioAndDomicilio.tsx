import { useId, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import { Magnetic } from '@/components/ui/magnetic';
import { BRAND } from '@/config/brand';
import { EDITORIAL_IMAGES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { useMotionReduced } from '@/lib/motionPreference';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const MODALITIES = [
  {
    id: 'studio',
    label: 'En estudio',
    modality: BRAND.modalities[0],
    title: 'Tu cita en el estudio',
    description:
      'Un espacio privado en Cali para elegir el color, revisar tu referencia y realizar tu set con calma e instrumental esterilizado.',
    action: 'Agendar en estudio',
  },
  {
    id: 'domicilio',
    label: 'Servicio a domicilio',
    modality: BRAND.modalities[1],
    title: 'Tu cita en casa',
    description:
      'Angie lleva el maletín profesional e instrumental sellado hasta tu hogar en Cali. Confirmamos cobertura y horario al agendar.',
    action: 'Agendar a domicilio',
  },
] as const;

const SUPPORTING_PROMISES = [
  {
    title: 'Tal cual tu referencia',
    description:
      'Revisamos juntas tu inspiración para cuidar el color, la forma y cada relieve artesanal.',
  },
  {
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
      className="relative scroll-mt-24 overflow-x-clip bg-gradient-to-b from-[#301320] via-[#260E19] to-[#1D0A13] px-5 py-20 text-[#FFF2F6] sm:px-8 sm:max-md:py-28 lg:py-20"
    >
      <div className="mx-auto max-w-5xl xl:max-w-6xl">
        <div className="grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
          <div
            data-reveal=""
            className="relative isolate mx-auto w-full max-w-[28rem] min-w-0 lg:max-w-[22.5rem]"
          >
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
            <p className="mb-3 text-xs font-semibold tracking-wide text-[#F1BDC9]">
              {BRAND.owner} · {BRAND.city}
            </p>
            <div id="angie-heading">
              <MaskedSplitText
                as="h2"
                text="Angie Diaz ·"
                accentText="Cali"
                className="font-display text-4xl font-medium leading-[1.02] tracking-tight sm:text-5xl sm:max-md:text-6xl lg:text-[3.1rem]"
                accentClassName="italic text-[#F1BDC9]"
              />
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#EBCDD7] sm:text-base">
              Elige dónde prefieres vivir tu cita de manicura personalizada en Cali.
            </p>

            <p className="mt-7 mb-2 text-xs font-semibold tracking-wide text-[#F1BDC9]">
              Modalidad (Solo Cali)
            </p>
            <div
              role="group"
              aria-label="Modalidad (Solo Cali)"
              className="grid w-full max-w-md grid-cols-2 gap-1 rounded-full border border-[#9D6578] bg-[#1D0A13] p-1"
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
                  className={`relative isolate min-h-11 min-w-11 cursor-pointer rounded-full px-3 py-2 text-center text-xs font-semibold transition-colors sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F8D6E1] ${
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
                        layoutId={panelId}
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
              className="mt-5 min-h-32 border-l-2 border-[#D496A8]/70 pl-5"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={selected}
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
                >
                  <h3 className="font-display text-3xl italic text-[#FFF7FA] lg:text-[1.65rem]">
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
                  className="inline-flex min-h-12 max-w-full cursor-pointer items-center justify-center rounded-full bg-[#FFF7FA] px-6 py-3 text-center text-sm font-semibold text-[#381A27] transition-colors hover:bg-[#F8D6E1] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F8D6E1]"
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

        <div
          data-reveal=""
          className="mt-16 grid items-start gap-8 border-t border-[#D496A8]/65 pt-7 md:grid-cols-[1.35fr_1fr] md:gap-12 md:pt-9 lg:mt-16 lg:gap-20"
        >
          <div className="min-w-0">
            <h3 className="max-w-[15ch] text-balance font-display text-4xl font-medium leading-[1.02] tracking-tight text-[#FFF7FA] sm:text-5xl lg:text-[2.75rem]">
              Hasta 3 semanas intactas
            </h3>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#EBCDD7] sm:text-base">
              Estructura firme y brillo espejo diseñados para acompañarte en óptimas condiciones.
            </p>
          </div>

          <ul className="m-0 min-w-0 list-none divide-y divide-[#D496A8]/65 p-0">
            {SUPPORTING_PROMISES.map(({ title, description }) => (
              <li key={title} className="py-5 first:pt-0 last:pb-0">
                <h3 className="font-display text-2xl leading-tight text-[#FFF7FA] sm:max-md:text-3xl lg:text-[1.4rem]">
                  {title}
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#EBCDD7]">
                  {description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
