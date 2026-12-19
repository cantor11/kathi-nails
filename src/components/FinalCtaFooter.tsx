import { Link } from 'react-router-dom';
import { Mail, MapPin, MessageCircle, Settings2 } from 'lucide-react';
import { BRAND } from '../config/brand';
import { EDITORIAL_IMAGES } from '../data/services';
import type { BookingPreset } from '../types/kathi';
import { trackEvent } from '../lib/analytics';

export interface FinalCtaFooterProps {
  onOpenBooking: (preset?: BookingPreset) => void;
  onOpenCookies: () => void;
}

export function FinalCtaFooter({
  onOpenBooking,
  onOpenCookies,
}: FinalCtaFooterProps) {
  return (
    <footer className="border-t border-[#E7A9BA]/55 bg-[#FFF9FB] px-4 pt-16 pb-28 text-[#381A27] sm:px-6 md:pb-12 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#381A27] via-[#4D2031] to-[#6E2D40] px-6 py-10 text-[#F7E4E9] shadow-[0_26px_60px_-20px_rgba(56,26,39,0.45)] sm:px-10 sm:py-14 lg:px-14">
          <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <img
                src={EDITORIAL_IMAGES.logoKathiDark}
                alt={`${BRAND.name} por ${BRAND.owner}`}
                width={EDITORIAL_IMAGES.logoWidth}
                height={EDITORIAL_IMAGES.logoHeight}
                loading="lazy"
                decoding="async"
                className="h-14 w-auto object-contain sm:h-16"
              />
              <h2 className="mt-5 font-display text-[length:var(--text-h2)] font-semibold leading-[1.08] tracking-[-0.02em] text-balance text-[#FFF9FB]">
                Lista para lucir unas manos impecables hechas a tu medida en Cali
              </h2>
              <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[#F7E4E9]/90 sm:text-base">
                Cuéntale a {BRAND.owner} el servicio, estilo o referencia que te gusta y
                recibe tu cotización personalizada para cita en estudio privado o servicio a
                domicilio.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col">
              <button
                type="button"
                onClick={() => {
                  trackEvent('footer_cta_booking_open', { location: 'closing_card' });
                  onOpenBooking();
                }}
                className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-[#FFF9FB] px-7 py-3.5 text-sm font-semibold text-[#381A27] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.35)] transition-colors hover:bg-[#F7E4E9]"
              >
                <MessageCircle className="h-4 w-4 shrink-0 text-[#6E2D40]" aria-hidden="true" />
                <span>Cotizar y agendar cita</span>
              </button>

              <a
                href={BRAND.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent('whatsapp_direct_click', { location: 'closing_card' })
                }
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#F7E4E9]/35 bg-[#381A27]/40 px-6 py-2.5 text-sm font-medium text-[#F7E4E9] transition-colors hover:bg-[#381A27]/75"
              >
                <span>WhatsApp directo: {BRAND.whatsappDisplay}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-10 border-b border-[#E7A9BA]/45 pb-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-display text-2xl font-semibold text-[#381A27]">
              {BRAND.name}
            </p>
            <p className="mt-2 max-w-[44ch] text-sm leading-relaxed text-[#381A27]/85">
              Estudio especializado en uñas esculpidas, gel, nail art, diseño de cejas y
              cuidado facial por {BRAND.owner}. {BRAND.locationCopy}.
            </p>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <a
                href={BRAND.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 w-fit items-center gap-2 font-medium text-[#6E2D40] underline decoration-[#C27C92]/60 underline-offset-4 transition-colors hover:text-[#381A27]"
              >
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Zona referencial en Cali (Google Maps)</span>
              </a>
              <a
                href={`mailto:${BRAND.email}`}
                className="inline-flex min-h-11 w-fit items-center gap-2 font-medium text-[#6E2D40] underline decoration-[#C27C92]/60 underline-offset-4 transition-colors hover:text-[#381A27]"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{BRAND.email}</span>
              </a>
            </div>
          </div>

          <nav aria-label="Navegación rápida" className="md:col-span-3">
            <p className="text-sm font-semibold text-[#381A27]">Explorar</p>
            <ul className="mt-3 space-y-1 text-sm">
              <li>
                <a
                  href="#servicios"
                  className="inline-flex min-h-11 items-center text-[#381A27]/85 transition-colors hover:text-[#6E2D40]"
                >
                  Servicios y especialidades
                </a>
              </li>
              <li>
                <a
                  href="#galeria"
                  className="inline-flex min-h-11 items-center text-[#381A27]/85 transition-colors hover:text-[#6E2D40]"
                >
                  Portafolio real y reels
                </a>
              </li>
              <li>
                <a
                  href="#angie"
                  className="inline-flex min-h-11 items-center text-[#381A27]/85 transition-colors hover:text-[#6E2D40]"
                >
                  Estudio y domicilio en Cali
                </a>
              </li>
            </ul>
          </nav>

          <nav aria-label="Canales de contacto y redes" className="md:col-span-4">
            <p className="text-sm font-semibold text-[#381A27]">Contacto y redes</p>
            <ul className="mt-3 grid grid-cols-1 gap-1 text-sm sm:grid-cols-2 md:grid-cols-1">
              <li>
                <a
                  href={BRAND.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-[#381A27]/85 transition-colors hover:text-[#6E2D40]"
                >
                  <span className="font-medium">WhatsApp:</span>
                  <span>{BRAND.whatsappDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={BRAND.socials.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-[#381A27]/85 transition-colors hover:text-[#6E2D40]"
                >
                  <span className="font-medium">{BRAND.socials.instagram.label}:</span>
                  <span>{BRAND.socials.instagram.handle}</span>
                </a>
              </li>
              <li>
                <a
                  href={BRAND.socials.tiktok.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-[#381A27]/85 transition-colors hover:text-[#6E2D40]"
                >
                  <span className="font-medium">{BRAND.socials.tiktok.label}:</span>
                  <span>{BRAND.socials.tiktok.handle}</span>
                </a>
              </li>
              <li>
                <a
                  href={BRAND.socials.facebook.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-[#381A27]/85 transition-colors hover:text-[#6E2D40]"
                >
                  <span className="font-medium">{BRAND.socials.facebook.label}:</span>
                  <span>{BRAND.socials.facebook.handle}</span>
                </a>
              </li>
              <li>
                <a
                  href={BRAND.socials.threads.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-[#381A27]/85 transition-colors hover:text-[#6E2D40]"
                >
                  <span className="font-medium">{BRAND.socials.threads.label}:</span>
                  <span>{BRAND.socials.threads.handle}</span>
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-6 flex flex-col gap-4 text-xs text-[#6E2D40] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Kathi Nails · Cali, Colombia</p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link
              to="/privacidad"
              className="inline-flex min-h-11 items-center font-medium underline decoration-[#C27C92]/60 underline-offset-4 transition-colors hover:text-[#381A27]"
            >
              Política de privacidad
            </Link>
            <Link
              to="/terminos"
              className="inline-flex min-h-11 items-center font-medium underline decoration-[#C27C92]/60 underline-offset-4 transition-colors hover:text-[#381A27]"
            >
              Términos y condiciones
            </Link>
            <button
              type="button"
              onClick={onOpenCookies}
              className="inline-flex min-h-11 items-center gap-1.5 font-medium underline decoration-[#C27C92]/60 underline-offset-4 transition-colors hover:text-[#381A27]"
            >
              <Settings2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Preferencias de cookies</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
