import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Spotlight } from '@/components/ui/spotlight';
import { Tilt } from '@/components/ui/tilt';
import { BRAND } from '../config/brand';
import { EDITORIAL_IMAGES } from '../data/services';
import { trackEvent } from '../lib/analytics';
import type { BookingPreset } from '../types/kathi';

const [studioModality, homeModality] = BRAND.modalities;

const modalityOptions = [
  { value: studioModality, label: 'Estudio privado' },
  { value: homeModality, label: 'Domicilio en Cali' },
] as const;

const clientExperience = [
  {
    image: '/media/peeps/client-1.svg',
    title: 'Hasta 3 semanas intactas',
    detail: 'Acabado firme, brillante y duradero con el cuidado recomendado.',
  },
  {
    image: '/media/peeps/client-2.svg',
    title: 'Tal cual tu referencia',
    detail: 'Cuidamos el color, la forma y cada relieve del diseño que elegiste.',
  },
  {
    image: '/media/peeps/client-3.svg',
    title: 'Comodidad en estudio o casa',
    detail: 'Atención cercana en Cali, con instrumental sellado para cada cita.',
  },
] as const;

export function StudioAndDomicilio({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const [modality, setModality] =
    useState<(typeof BRAND.modalities)[number]>(studioModality);
  const reduceMotion = useReducedMotion();
  const isStudio = modality === studioModality;

  return (
    <section
      id="angie"
      aria-labelledby="angie-heading"
      className="relative scroll-mt-24 overflow-hidden bg-[#1B0A12] px-5 py-16 text-[#F7E4E9] sm:px-8 sm:py-24"
    >
      <Spotlight />
      <div aria-hidden="true" className="velvet-grain absolute inset-0" />

      <div className="relative mx-auto max-w-5xl text-center">
        <h2
          id="angie-heading"
          className="font-display text-[clamp(2.5rem,7vw,4.75rem)] font-medium leading-none tracking-tight text-[#F7E4E9]"
        >
          Angie Diaz · Cali
        </h2>

        <Tilt rotationFactor={7} className="mx-auto mt-8 w-44 sm:mt-10 sm:w-60">
          <figure className="overflow-hidden rounded-t-full border border-[#E7A9BA]/25 shadow-[0_26px_60px_-22px_rgba(0,0,0,0.75)]">
            <img
              src={EDITORIAL_IMAGES.domicilioCali}
              alt={EDITORIAL_IMAGES.domicilioCaliAlt}
              width={1200}
              height={900}
              loading="lazy"
              decoding="async"
              className="block aspect-[6/7] w-full object-cover object-[42%_50%]"
            />
          </figure>
        </Tilt>

        <div
          role="group"
          aria-label="Modalidad de atención"
          className="mt-7 inline-grid max-w-full grid-cols-2 rounded-full border border-[#E7A9BA]/25 bg-[#18080F] p-1"
        >
          {modalityOptions.map(({ value, label }) => {
            const selected = value === modality;

            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                aria-controls="angie-modality"
                onClick={() => setModality(value)}
                className="relative isolate min-h-11 cursor-pointer rounded-full px-4 text-xs font-medium text-[#DFB9C5] aria-pressed:text-[#F7E4E9] focus-visible:z-10 sm:px-6 sm:text-sm"
              >
                {selected && (
                  <motion.span
                    aria-hidden="true"
                    layoutId={reduceMotion ? undefined : 'modality-pill'}
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-[#6E2D40]"
                  />
                )}
                {label}
              </button>
            );
          })}
        </div>

        <p className="mx-auto mt-7 max-w-xl text-sm leading-relaxed text-[#DFB9C5] sm:text-base">
          Soy Angie. Me tomo el tiempo de adaptar cada detalle a tus manos y a tu
          estilo. Trabajo con protocolos estrictos de higiene e instrumental
          esterilizado. En los sets de gel y acrílico, la garantía de duración
          es de hasta tres semanas con el cuidado recomendado.
        </p>

        <div id="angie-modality" className="mx-auto mt-8 max-w-lg">
          <div aria-live="polite" aria-atomic="true">
            <AnimatePresence initial={false} mode="wait">
              <motion.div
                key={modality}
                initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: reduceMotion ? 0 : 0.18 }}
              >
                <h3 className="font-display text-3xl italic leading-tight text-[#F7E4E9]">
                  {modality}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#DFB9C5]">
                  {isStudio
                    ? `Te recibo en mi estudio privado en ${BRAND.city}. Al confirmar tu cita, te comparto la dirección exacta por WhatsApp.`
                    : 'Llevo mi estudio móvil a tu casa en Cali, con lámpara profesional, geles de alta gama e instrumental esterilizado y sellado para tu cita.'}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            {isStudio && (
              <a
                href={BRAND.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent('maps_zone_click', { section: 'angie' })
                }
                className="inline-flex min-h-11 items-center text-sm text-[#DFB9C5] underline decoration-[#E7A9BA]/45 hover:text-[#F7E4E9]"
              >
                Ver zona en Google Maps
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                trackEvent('modality_select', { modality });
                onOpenBooking({ modality });
              }}
              className="min-h-11 cursor-pointer rounded-full bg-[#6E2D40] px-6 py-2.5 text-sm font-medium text-[#F7E4E9] transition-colors hover:bg-[#98546D]"
            >
              {isStudio ? 'Agendar en estudio' : 'Agendar a domicilio'}
            </button>
          </div>
        </div>

        <ul
          aria-label="La experiencia de las clientas"
          className="mx-auto mt-14 grid max-w-4xl grid-cols-1 divide-y divide-[#E7A9BA]/20 border-y border-[#E7A9BA]/20 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        >
          {clientExperience.map(({ image, title, detail }) => (
            <li key={image} className="px-4 py-6 sm:px-6 sm:py-8">
              <img
                src={image}
                alt=""
                aria-hidden="true"
                width={48}
                height={48}
                loading="lazy"
                decoding="async"
                className="mx-auto rounded-full border border-[#E7A9BA]/35"
              />
              <h3 className="mt-3 text-pretty font-display text-xl leading-tight sm:text-2xl">
                {title}
              </h3>
              <p className="mt-1.5 text-pretty text-xs leading-relaxed text-[#DFB9C5] sm:text-sm">
                {detail}
              </p>
            </li>
          ))}
        </ul>

        <nav
          aria-label="Redes de Kathi Nails"
          className="mt-8 flex justify-center gap-3"
        >
          {Object.entries(BRAND.socials).map(([network, { label, url }]) => (
            <a
              key={network}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              onClick={() =>
                trackEvent('social_click', { network, section: 'angie' })
              }
              className="inline-flex size-11 items-center justify-center rounded-full border border-[#E7A9BA]/30 bg-[#F7E4E9] transition-transform hover:scale-105 hover:bg-[#FFF9FB]"
            >
              <img
                src={`/media/brand/icons/${network}.svg`}
                alt=""
                aria-hidden="true"
                width={18}
                height={18}
                loading="lazy"
                decoding="async"
              />
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
