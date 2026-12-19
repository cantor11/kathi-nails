import { ArrowUpRight, Home, MapPin, ShieldCheck } from 'lucide-react';
import { BRAND } from '../config/brand';
import { EDITORIAL_IMAGES } from '../data/services';
import type { BookingPreset } from '../types/kathi';
import { trackEvent } from '../lib/analytics';

export interface StudioAndDomicilioProps {
  onOpenBooking: (preset?: BookingPreset) => void;
}

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function ThreadsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      <path d="M19 12a7 7 0 1 0-7 7c3.3 0 6-1.8 6-4.5 0-2.4-2.1-3.8-4.7-3.8-2 0-3.3 1-3.3 2.4 0 1.3 1.1 2.2 2.6 2.2 1.8 0 2.9-1.2 2.9-3.2V9.8c0-1.9-1.3-3.1-3.3-3.1-1.6 0-2.8.7-3.4 1.8" />
    </svg>
  );
}

export function StudioAndDomicilio({ onOpenBooking }: StudioAndDomicilioProps) {
  const socialItems = [
    {
      key: 'instagram',
      label: BRAND.socials.instagram.label,
      handle: BRAND.socials.instagram.handle,
      url: BRAND.socials.instagram.url,
      icon: <InstagramIcon />,
    },
    {
      key: 'tiktok',
      label: BRAND.socials.tiktok.label,
      handle: BRAND.socials.tiktok.handle,
      url: BRAND.socials.tiktok.url,
      icon: <TikTokIcon />,
    },
    {
      key: 'facebook',
      label: BRAND.socials.facebook.label,
      handle: BRAND.socials.facebook.handle,
      url: BRAND.socials.facebook.url,
      icon: <FacebookIcon />,
    },
    {
      key: 'threads',
      label: BRAND.socials.threads.label,
      handle: BRAND.socials.threads.handle,
      url: BRAND.socials.threads.url,
      icon: <ThreadsIcon />,
    },
  ];

  return (
    <section
      id="angie"
      aria-labelledby="angie-heading"
      className="scroll-mt-24 px-4 py-20 sm:px-6 sm:py-28 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <h2
              id="angie-heading"
              className="font-display text-[length:var(--text-h2)] font-semibold leading-[1.08] tracking-[-0.02em] text-balance text-[#381A27]"
            >
              El cuidado artesanal de {BRAND.owner} en {BRAND.city}
            </h2>
            <p className="mt-4 max-w-[64ch] text-[length:var(--text-body)] leading-relaxed text-[#381A27]/85">
              En {BRAND.name}, cada sesión se agenda sin prisas para dedicarle a tus manos y
              a tu mirada la precisión técnica que merecen: preparación suave de la lámina
              natural, arquitectura ligera y acabados que reflejan tu personalidad.
            </p>

            <div className="mt-6 flex items-start gap-3.5 rounded-2xl border border-[#C27C92]/40 bg-[#FFF9FB] p-5 shadow-[0_12px_30px_-14px_rgba(110,45,64,0.16)]">
              <span
                aria-hidden="true"
                className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F7E4E9] text-[#6E2D40]"
              >
                <ShieldCheck className="h-5 w-5" />
              </span>
              <p className="text-sm font-semibold leading-relaxed text-[#381A27] sm:text-base">
                Trabajo 100% personalizado, higiene rigurosa y garantía de duración de hasta
                3 semanas en óptimas condiciones
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <figure className="overflow-hidden rounded-3xl border border-[#E7A9BA]/60 bg-[#FFF9FB] shadow-[0_22px_52px_-20px_rgba(56,26,39,0.2)]">
              <img
                src={EDITORIAL_IMAGES.domicilioCali}
                alt={EDITORIAL_IMAGES.domicilioCaliAlt}
                width={EDITORIAL_IMAGES.domicilioCaliWidth}
                height={EDITORIAL_IMAGES.domicilioCaliHeight}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] h-auto w-full object-cover"
              />
              <figcaption className="border-t border-[#E7A9BA]/40 px-5 py-3.5 text-xs font-medium text-[#6E2D40]">
                Instrumental esterilizado, lámpara profesional y paleta curada de geles para
                atención en estudio privado o en la comodidad de tu hogar en Cali.
              </figcaption>
            </figure>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          <article className="flex flex-col justify-between rounded-3xl border border-[#E7A9BA]/60 bg-[#FFF9FB] p-6 shadow-[0_18px_42px_-18px_rgba(56,26,39,0.15)] sm:p-8">
            <div>
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7E4E9] text-[#6E2D40]">
                <MapPin className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-[#381A27] sm:text-3xl">
                Estudio privado en Cali
              </h3>
              <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[#381A27]/85 sm:text-base">
                Un espacio tranquilo, íntimo y dedicado exclusivamente a tu cita. Para
                cuidar tu privacidad y brindarte atención ordenada, compartimos la dirección
                exacta del estudio en Cali al confirmar tu reserva por WhatsApp.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href={BRAND.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('maps_zone_click', { section: 'angie' })}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#6E2D40] bg-transparent px-5 py-2.5 text-sm font-semibold text-[#6E2D40] transition-colors hover:bg-[#6E2D40] hover:text-[#F7E4E9]"
              >
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ver zona en Google Maps</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => {
                  trackEvent('modality_select', { modality: 'Estudio privado en Cali' });
                  onOpenBooking({ modality: 'Estudio privado en Cali' });
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#F7E4E9] px-5 py-2.5 text-sm font-semibold text-[#381A27] transition-colors hover:bg-[#E7A9BA]/55"
              >
                Reservar en estudio
              </button>
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-3xl border border-[#E7A9BA]/60 bg-[#FFF9FB] p-6 shadow-[0_18px_42px_-18px_rgba(56,26,39,0.15)] sm:p-8">
            <div>
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7E4E9] text-[#6E2D40]">
                <Home className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-[#381A27] sm:text-3xl">
                Servicio a domicilio en Cali
              </h3>
              <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[#381A27]/85 sm:text-base">
                Llevamos la experiencia completa de {BRAND.name} hasta tu casa en Cali con
                kit profesional esterilizado, lámpara UV/LED, insumos sellados y toda nuestra
                colección de tonos, relieves 3D y efectos especiales.
              </p>
            </div>

            <div className="mt-7">
              <button
                type="button"
                onClick={() => {
                  trackEvent('modality_select', {
                    modality: 'Servicio a domicilio en Cali',
                  });
                  onOpenBooking({ modality: 'Servicio a domicilio en Cali' });
                }}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-6 py-3 text-sm font-semibold text-[#F7E4E9] shadow-[0_12px_28px_-12px_rgba(110,45,64,0.55)] transition-colors hover:bg-[#381A27]"
              >
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Agendar a domicilio</span>
              </button>
            </div>
          </article>
        </div>

        <div className="mt-10 rounded-3xl border border-[#E7A9BA]/55 bg-[#FFF9FB]/90 p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#381A27] sm:text-2xl">
                Comunidad Kathi Nails en redes sociales
              </h3>
              <p className="mt-1 text-sm text-[#6E2D40]">
                Inspírate con nuevos sets reales, procesos en estudio y disponibilidad
                semanal en Cali.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {socialItems.map((social) => (
                <a
                  key={social.key}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent('social_click', {
                      network: social.key,
                      section: 'angie',
                    })
                  }
                  className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-[#C27C92]/40 bg-[#F7E4E9]/70 px-4 py-2 text-sm font-medium text-[#381A27] transition-colors hover:border-[#6E2D40] hover:bg-[#6E2D40] hover:text-[#F7E4E9]"
                >
                  {social.icon}
                  <span className="font-semibold">{social.label}</span>
                  <span className="text-xs opacity-85">{social.handle}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
