import { useId, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import { BRAND } from '@/config/brand';
import { EDITORIAL_IMAGES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const options = [
  {
    label: 'Estudio privado',
    modality: BRAND.modalities[0],
    description:
      'Te recibo en mi estudio privado en Cali. Revisamos tu referencia con calma y elegimos juntas el largo, la forma y el acabado de tu set con instrumental esterilizado.',
    action: 'Agendar en estudio',
  },
  {
    label: 'Domicilio en Cali',
    modality: BRAND.modalities[1],
    description:
      'Llevo mi maletín profesional e instrumental sellado hasta tu casa en Cali. Al agendar confirmamos la cobertura para tu dirección y acordamos la hora.',
    action: 'Agendar a domicilio',
  },
] as const;

const pillars = [
  {
    title: 'Hasta 3 semanas intactas',
    detail: 'Estructura firme y brillo espejo diseñados para acompañarte en óptimas condiciones.',
  },
  {
    title: 'Tal cual tu referencia',
    detail: 'Partimos de tus ideas y cuidamos la forma, el color y cada relieve artesanal.',
  },
  {
    title: 'Atención cercana y sin afán',
    detail: 'Turnos personalizados en estudio o a domicilio con estrictos protocolos de higiene.',
  },
] as const;

export function StudioAndDomicilio({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const groupName = useId();
  const [selected, setSelected] = useState<0 | 1>(0);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const imgY = useTransform(scrollYProgress, [0, 1], [44, -28]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.09, 1]);
  const active = options[selected];

  return (
    <section
      ref={sectionRef}
      id="angie"
      aria-labelledby="angie-heading"
      className="relative scroll-mt-20 overflow-x-clip bg-[#240E18] px-5 py-20 text-[#FFF2F6] sm:px-8 sm:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_20%,rgba(110,45,64,0.34),transparent_60%)]"
      />
      <div className="relative mx-auto max-w-6xl">
        <div className="grid items-center gap-10 lg:grid-cols-[0.86fr_1.14fr] lg:gap-16">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-sm min-w-0 overflow-hidden rounded-t-full border border-[#E7A9BA]/25 shadow-[0_32px_72px_-26px_rgba(0,0,0,0.65)]">
            <motion.img
              src={EDITORIAL_IMAGES.domicilioCali}
              alt={EDITORIAL_IMAGES.domicilioCaliAlt}
              width={1200}
              height={900}
              loading="lazy"
              decoding="async"
              className="absolute -top-12 left-0 h-[calc(100%+6rem)] w-full max-w-none object-cover object-[42%_50%] will-change-transform"
              style={reduceMotion ? undefined : { y: imgY, scale: imgScale }}
            />
          </div>

          <div className="min-w-0">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#E7A9BA]">
              Atención personalizada 1 a 1
            </p>
            <div id="angie-heading">
              <MaskedSplitText
                as="h2"
                text="Angie Diaz ·"
                accentText="Cali"
                className="font-display text-4xl font-medium leading-tight text-[#FFF7FA] sm:text-6xl"
                accentClassName="italic text-[#E7A9BA]"
              />
            </div>

            <fieldset className="mt-7 min-w-0">
              <legend className="sr-only">Modalidad de atención</legend>
              <div className="inline-flex max-w-full flex-wrap gap-1 rounded-full border border-[#E7A9BA]/25 bg-[#1B0911]/60 p-1">
                {options.map((option, index) => (
                  <label
                    key={option.modality}
                    className="relative isolate inline-flex cursor-pointer"
                  >
                    <input
                      type="radio"
                      name={groupName}
                      value={option.modality}
                      checked={selected === index}
                      className="peer sr-only"
                      onChange={() => {
                        setSelected(index === 0 ? 0 : 1);
                        playSfx('tap');
                        trackEvent('modality_selected', {
                          modality: option.modality,
                        });
                      }}
                    />
                    {selected === index && (
                      <motion.span
                        aria-hidden="true"
                        layoutId={reduceMotion ? undefined : 'modality-pill'}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 -z-10 rounded-full bg-[#FFF7FA]"
                      />
                    )}
                    <span className="inline-flex min-h-11 items-center rounded-full px-4 py-2 text-xs font-semibold text-[#F7E4E9] transition-colors peer-checked:text-[#381A27] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#E7A9BA] sm:px-5 sm:text-sm">
                      {option.label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mt-5 rounded-3xl border border-[#E7A9BA]/20 bg-[#2F1421]/85 p-6 sm:p-8">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={active.modality}
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: reduceMotion ? 0 : 0.2 }}
                >
                  <h3 className="font-display text-3xl italic text-[#FFF7FA]">
                    {active.modality}
                  </h3>
                  <p className="mt-3 max-w-prose text-sm leading-relaxed text-[#F7E4E9] sm:text-base">
                    {active.description}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <button
                      type="button"
                      className="inline-flex min-h-12 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FFF7FA] px-6 py-2.5 text-sm font-semibold text-[#381A27] transition hover:bg-[#F7E4E9] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E7A9BA]"
                      onClick={() => {
                        playSfx('confirm');
                        trackEvent('booking_open', {
                          source: 'studio_and_domicilio',
                          modality: active.modality,
                        });
                        onOpenBooking({ modality: active.modality });
                      }}
                    >
                      {active.action}
                      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                    </button>
                    <a
                      href={BRAND.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center rounded text-sm font-medium text-[#F7E4E9] underline decoration-[#E7A9BA]/55 underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E7A9BA]"
                    >
                      Ver zona en Google Maps
                    </a>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        <ol className="mt-16 grid gap-6 sm:grid-cols-3">
          {pillars.map((pillar, index) => (
            <motion.li
              key={pillar.title}
              initial={reduceMotion ? false : { opacity: 0, y: 38 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{
                duration: reduceMotion ? 0 : 0.5,
                delay: reduceMotion ? 0 : index * 0.1,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="min-w-0 border-t border-[#E7A9BA]/30 pt-5"
            >
              <span
                aria-hidden="true"
                className="block font-display text-2xl italic tabular-nums text-[#E7A9BA]"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-2 font-display text-2xl text-[#FFF7FA]">
                {pillar.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#E5C6D0]">
                {pillar.detail}
              </p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
