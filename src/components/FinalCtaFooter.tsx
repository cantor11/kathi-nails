import { useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { BRAND } from '@/config/brand';
import { EDITORIAL_IMAGES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const channels = [
  {
    id: 'instagram',
    label: BRAND.socials.instagram.label,
    href: BRAND.socials.instagram.url,
    external: true,
  },
  {
    id: 'tiktok',
    label: BRAND.socials.tiktok.label,
    href: BRAND.socials.tiktok.url,
    external: true,
  },
  {
    id: 'facebook',
    label: BRAND.socials.facebook.label,
    href: BRAND.socials.facebook.url,
    external: true,
  },
  {
    id: 'threads',
    label: BRAND.socials.threads.label,
    href: BRAND.socials.threads.url,
    external: true,
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    href: BRAND.whatsappUrl,
    external: true,
  },
  {
    id: 'maps',
    label: 'Google Maps',
    href: BRAND.mapsUrl,
    external: true,
  },
  {
    id: 'email',
    label: 'Correo',
    href: `mailto:${BRAND.email}`,
    external: false,
  },
] as const;

const iconShapes = {
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  tiktok: (
    <path
      fill="currentColor"
      stroke="none"
      d="M14 2h3c.3 2.6 1.8 4.1 4 4.5v3a8 8 0 0 1-4-1.4v7.8a6 6 0 1 1-6-6h1v3h-1a3 3 0 1 0 3 3V2Z"
    />
  ),
  facebook: (
    <path
      fill="currentColor"
      stroke="none"
      d="M14 22v-9h3l.5-3H14V8c0-.9.3-1.5 1.6-1.5H18V3.7c-.5-.1-1.5-.2-2.7-.2-2.8 0-4.8 1.7-4.8 4.8V10H8v3h2.5v9H14Z"
    />
  ),
  threads: (
    <path d="M20 8c-.9-3.5-3.7-5.5-8-5.5-5.5 0-8.5 3.5-8.5 9.5s3 9.5 8.5 9.5c4.6 0 7.5-2.2 7.5-5.5 0-3.1-2.5-4.8-7.1-4.8-2.5 0-4 1.1-4 2.8 0 1.5 1.3 2.5 3 2.5 2.7 0 4-2.2 4-5.2 0-3.2-1.3-4.8-3.7-4.8-1.3 0-2.4.5-3.2 1.5" />
  ),
  whatsapp: (
    <>
      <path d="M5 17.7A8.8 8.8 0 1 1 8 20l-4.5 1.2L5 17.7Z" />
      <path
        fill="currentColor"
        stroke="none"
        d="M9 7.1c-.4 0-.9.2-1.2.6-.6.7-.7 1.7-.2 2.8 1 2.6 3.4 4.7 6 5.5 1 .3 2.2.1 2.7-.6.3-.4.5-1.1.3-1.4-.3-.3-2-1.1-2.3-1.1-.3 0-.7.8-1 .9-.5.2-2.8-1.6-3.2-2.6-.2-.4.6-.9.6-1.3 0-.3-.8-2.3-1-2.6-.2-.2-.4-.2-.7-.2Z"
      />
    </>
  ),
  maps: (
    <>
      <path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  email: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
} satisfies Record<(typeof channels)[number]['id'], ReactNode>;

const textLinkClass =
  'inline-flex min-h-11 max-w-full items-center rounded text-sm text-[#E8CAD4] underline decoration-[#E7A9BA]/35 underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E7A9BA]';

export function FinalCtaFooter({
  onOpenBooking,
  onOpenCookies,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
  onOpenCookies: () => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'center center'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [52, 0]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.35, 1]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.96, 1]);

  return (
    <div className="overflow-x-clip bg-[#18080F] pb-36 text-[#FFF2F6] md:pb-10">
      <section
        ref={sectionRef}
        aria-labelledby="final-cta-heading"
        className="mx-auto max-w-6xl px-5 pt-16 pb-12 sm:px-8 sm:pt-24 sm:pb-16"
      >
        <motion.div
          style={reduceMotion ? undefined : { y, scale }}
          className="relative isolate rounded-[2rem] border border-[#E7A9BA]/20 bg-[radial-gradient(ellipse_at_top,rgba(110,45,64,0.44)_0%,rgba(36,14,24,0.92)_68%,rgba(24,8,15,1)_100%)] px-6 py-14 text-center sm:px-12 sm:py-20 will-change-transform"
        >
          <motion.div
            aria-hidden="true"
            style={reduceMotion ? undefined : { opacity }}
            className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-[radial-gradient(ellipse_at_top,rgba(110,45,64,0.34),transparent_66%)]"
          />
          <h2
            id="final-cta-heading"
            className="font-display text-4xl font-normal leading-tight text-[#FFF7FA] sm:text-6xl lg:text-7xl"
          >
            Tu próximo set{' '}
            <em className="block italic text-[#E7A9BA] sm:inline">empieza aquí.</em>
          </h2>
          <div className="mt-8 flex flex-col items-center gap-2.5">
            <button
              type="button"
              className="inline-flex min-h-12 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FFF7FA] px-6 py-3 text-sm font-semibold text-[#381A27] transition hover:bg-[#F7E4E9] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E7A9BA]"
              onClick={() => {
                playSfx('confirm');
                trackEvent('booking_open', { source: 'final_cta' });
                onOpenBooking();
              }}
            >
              Agendar mi cita por WhatsApp
              <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            </button>
            <a
              href={BRAND.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${textLinkClass} break-words`}
              onClick={() => {
                playSfx('tap');
                trackEvent('contact_click', {
                  channel: 'whatsapp',
                  source: 'final_cta',
                });
              }}
            >
              <span>WhatsApp directo · {BRAND.whatsappDisplay}</span>
            </a>
          </div>
        </motion.div>
      </section>

      <footer className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col gap-8 border-t border-[#E7A9BA]/20 py-9 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <img
              src={EDITORIAL_IMAGES.logoKathiDark}
              alt={BRAND.name}
              width={415}
              height={238}
              loading="lazy"
              decoding="async"
              className="h-11 w-auto max-w-full object-contain"
            />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#E8CAD4]">
              {BRAND.locationCopy}
            </p>
            <div className="mt-1 flex flex-wrap gap-x-5">
              <a
                href={BRAND.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={textLinkClass}
              >
                Ver zona en Google Maps
              </a>
              <a href={`mailto:${BRAND.email}`} className={textLinkClass}>
                <span className="[overflow-wrap:anywhere]">{BRAND.email}</span>
              </a>
            </div>
          </div>

          <nav aria-label="Redes sociales y contacto">
            <p className="mb-3 text-xs font-semibold tracking-[0.16em] text-[#E7A9BA] uppercase lg:text-right">
              Síguenos y contáctanos
            </p>
            <ul className="flex flex-wrap gap-2.5 lg:justify-end">
              {channels.map(({ id, label, href, external }) => (
                <li key={id}>
                  <a
                    href={href}
                    aria-label={label}
                    title={label}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    onClick={() => {
                      playSfx('tap');
                      trackEvent('social_click', { channel: id, source: 'footer' });
                    }}
                    className="inline-flex size-11 items-center justify-center rounded-full border border-[#E7A9BA]/28 bg-white/[0.04] text-[#F7E4E9] transition-all duration-300 hover:-translate-y-1 hover:border-[#FFF7FA] hover:bg-[#FFF7FA] hover:text-[#381A27] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E7A9BA] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.65"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      focusable="false"
                      className="size-5"
                    >
                      {iconShapes[id]}
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="flex flex-col gap-2 border-t border-[#E7A9BA]/15 pt-5 md:flex-row md:items-center md:justify-between">
          <p className="text-xs text-[#E8CAD4] sm:text-sm">
            © 2026 Kathi Nails · Cali, Colombia
          </p>
          <nav aria-label="Información legal y cookies">
            <ul className="flex flex-wrap gap-x-5">
              <li>
                <Link to="/privacidad" className={textLinkClass}>
                  Privacidad
                </Link>
              </li>
              <li>
                <Link to="/terminos" className={textLinkClass}>
                  Términos y condiciones
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  className={`${textLinkClass} cursor-pointer text-left`}
                  onClick={() => {
                    playSfx('tap');
                    onOpenCookies();
                  }}
                >
                  Preferencias de cookies
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  );
}
