import { Link } from 'react-router-dom';
import { Magnetic } from '@/components/ui/magnetic';
import { ShimmerButton } from '@/components/ui/shimmer-button';
import { BRAND } from '../config/brand';
import { EDITORIAL_IMAGES } from '../data/services';
import { trackEvent } from '../lib/analytics';
import type { BookingPreset } from '../types/kathi';

const socialLinks = [
  ...Object.values(BRAND.socials),
  { label: 'WhatsApp', url: BRAND.whatsappUrl },
];

const footerLink =
  'inline-flex min-h-11 items-center text-[#DFB9C5] underline decoration-[#E7A9BA]/35 transition-colors hover:text-[#F7E4E9]';

export function FinalCtaFooter({
  onOpenBooking,
  onOpenCookies,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
  onOpenCookies: () => void;
}) {
  return (
    <footer className="border-t border-[#E7A9BA]/15 bg-[#18080F] px-5 pb-28 text-[#F7E4E9] sm:px-8 md:pb-12">
      <div className="mx-auto max-w-6xl">
        <section
          aria-labelledby="closing-cta-heading"
          className="flex flex-col items-center px-0 py-16 text-center sm:py-24 lg:py-28"
        >
          <h2
            id="closing-cta-heading"
            className="max-w-[14ch] text-balance font-display text-[clamp(2.85rem,8vw,6.75rem)] font-normal italic leading-[0.94] tracking-tight text-[#F7E4E9]"
          >
            Tu próximo set empieza aquí.
          </h2>

          <Magnetic className="mt-9 max-w-full">
            <ShimmerButton
              type="button"
              className="min-h-[52px] max-w-full whitespace-normal px-7 sm:px-9"
              onClick={() => {
                trackEvent('footer_cta_booking_open', {
                  location: 'closing_card',
                });
                onOpenBooking();
              }}
            >
              Agendar mi cita por WhatsApp
            </ShimmerButton>
          </Magnetic>

          <a
            href={BRAND.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackEvent('whatsapp_direct_click', { location: 'closing_card' })
            }
            className={`${footerLink} mt-3 text-sm`}
          >
            WhatsApp directo · {BRAND.whatsappDisplay}
          </a>
        </section>

        <div className="flex flex-col items-center gap-6 border-y border-[#E7A9BA]/15 py-9 text-center md:flex-row md:justify-between md:text-left">
          <div>
            <img
              src={EDITORIAL_IMAGES.logoKathiDark}
              alt={BRAND.name}
              width={415}
              height={238}
              loading="lazy"
              decoding="async"
              className="mx-auto h-auto w-28 md:mx-0"
            />
            <p className="mt-3 text-sm text-[#DFB9C5]">{BRAND.locationCopy}</p>
            <div className="flex flex-wrap justify-center gap-x-5 text-sm md:justify-start">
              <a
                href={BRAND.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={footerLink}
              >
                Ver zona en Google Maps
              </a>
              <a href={`mailto:${BRAND.email}`} className={footerLink}>
                {BRAND.email}
              </a>
            </div>
          </div>

          <nav aria-label="Redes sociales y WhatsApp">
            <ul className="flex flex-wrap justify-center gap-x-5 text-sm md:justify-end">
              {socialLinks.map(({ label, url }) => (
                <li key={label}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={footerLink}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2 pt-5 text-center text-sm text-[#DFB9C5] md:flex-row md:justify-between md:text-left">
          <p>© 2026 Kathi Nails · Cali, Colombia</p>
          <nav aria-label="Información legal y cookies">
            <ul className="flex flex-wrap justify-center gap-x-5">
              <li>
                <Link to="/privacidad" className={footerLink}>
                  Privacidad
                </Link>
              </li>
              <li>
                <Link to="/terminos" className={footerLink}>
                  Términos y condiciones
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCookies}
                  className={`${footerLink} cursor-pointer`}
                >
                  Preferencias de cookies
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
