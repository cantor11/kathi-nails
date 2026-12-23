import { memo, useId, useRef } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from 'motion/react';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import { Magnetic } from '@/components/ui/magnetic';
import { StudioMap } from './StudioLinks';
import { BRAND } from '@/config/brand';
import { EDITORIAL_IMAGES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { useMotionReduced } from '@/lib/motionPreference';
import { useScrollSpring } from '@/lib/useScrollSpring';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const MODALITIES = [
  {
    id: 'studio',
    label: 'En estudio',
    modality: BRAND.modalities[0],
    title: 'Tu cita en el estudio',
    description:
      'Te atendemos con cita previa en República de Israel, en un espacio privado y con instrumental esterilizado.',
    action: 'Agendar en estudio',
  },
  {
    id: 'domicilio',
    label: 'Servicio a domicilio',
    modality: BRAND.modalities[1],
    title: 'Tu cita en casa',
    description:
      'Llevamos el maletín profesional y el instrumental sellado hasta tu hogar en Cali. Confirmamos cobertura y horario al agendar.',
    action: 'Agendar a domicilio',
  },
] as const;

export const StudioAndDomicilio = memo(function StudioAndDomicilio({
  value,
  onChange,
  onOpenBooking,
}: {
  value: (typeof BRAND.modalities)[number];
  onChange: (value: (typeof BRAND.modalities)[number]) => void;
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const panelId = useId();
  const reduceMotion = useMotionReduced();
  const modality = value === BRAND.modalities[0] ? MODALITIES[0] : MODALITIES[1];
  const selected = modality.id;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const { progress } = useScrollSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    mass: 0.45,
  });
  const archScale = useTransform(progress, [0, 0.46], [0.88, 1]);
  const archY = useTransform(progress, [0, 0.46], [56, 0]);
  const archRotate = useTransform(progress, [0, 0.46], [-2, 0]);
  const imgY = useTransform(progress, [0, 1], [54, -44]);
  const imgScale = useTransform(progress, [0, 1], [1.14, 1]);

  return (
    <section
      ref={sectionRef}
      id="estudio"
      aria-labelledby="estudio-heading"
      className="relative scroll-mt-24 overflow-x-clip bg-gradient-to-b from-[#301320] via-[#260E19] to-[#1D0A13] px-5 pt-14 pb-8 text-[#FFF2F6] sm:px-8 sm:pt-20 sm:pb-12"
    >
      <div className="mx-auto max-w-5xl xl:max-w-6xl">
        <div className="grid items-center gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
          <div
            data-reveal=""
            className="relative isolate mx-auto w-full max-w-[19rem] min-w-0 sm:max-w-[22.5rem]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-12 -inset-y-10 -z-10 bg-[radial-gradient(ellipse_at_50%_46%,rgba(169,68,99,0.44)_0%,rgba(116,39,67,0.22)_38%,rgba(116,39,67,0.06)_62%,transparent_78%)]"
            />
            <motion.div
              className="relative aspect-[5/6] origin-bottom overflow-hidden border border-[#D496A8]/40 bg-[#4D2333] shadow-2xl shadow-[#17070E]/60 [border-radius:50%_50%_24px_24px/38%_38%_24px_24px]"
              style={
                reduceMotion
                  ? undefined
                  : {
                      scale: archScale,
                      y: archY,
                      rotate: archRotate,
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
                    : 'absolute inset-x-0 -top-14 h-[calc(100%+7rem)] w-full object-cover object-[42%_50%]'
                }
                style={reduceMotion ? undefined : { y: imgY, scale: imgScale }}
              />
            </motion.div>
          </div>

          <div data-reveal="" className="min-w-0">
            <p className="mb-3 text-xs font-semibold tracking-wide text-[#F1BDC9]">
              Estudio privado · {BRAND.city}
            </p>
            <div id="estudio-heading">
              <MaskedSplitText
                as="h2"
                text="Tu cita con"
                accentText={BRAND.name}
                className="font-display text-4xl font-medium leading-[1.02] tracking-tight text-balance sm:text-5xl sm:max-md:text-6xl lg:text-[3.1rem]"
                accentClassName="italic text-[#F1BDC9]"
              />
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#EBCDD7] sm:text-base">
              Trae una foto o una idea. Te ayudamos a elegir la forma, el largo y los detalles que mejor se adaptan a tus manos.
            </p>

            <p className="mt-7 mb-2 text-xs font-semibold tracking-wide text-[#F1BDC9]">
              ¿Dónde prefieres tu cita?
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
                    onChange(option.modality);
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
                href="#ubicacion"
                className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-[#F1BDC9] underline decoration-[#E5A6B7] underline-offset-4 hover:text-[#FFF7FA] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F8D6E1]"
              >
                Ver ubicación del estudio
              </a>
            </div>
          </div>
        </div>

        <StudioMap />
      </div>
    </section>
  );
});
