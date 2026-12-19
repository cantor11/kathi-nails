import { useRef, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { Link } from 'react-router-dom';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import { Magnetic } from '@/components/ui/magnetic';
import { BRAND } from '@/config/brand';
import { EDITORIAL_IMAGES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const textLink =
  'inline-flex min-h-11 max-w-full items-center rounded-sm text-left text-sm font-medium text-[#EDC3D0] underline decoration-[#C98B9F] underline-offset-4 transition-colors hover:text-[#FFF7FA] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F8D6E1]';

function SocialIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      {children}
    </svg>
  );
}

const CONTACTS = [
  {
    id: 'instagram',
    label: 'Instagram',
    href: BRAND.socials.instagram.url,
    newTab: true,
    icon: (
      <SocialIcon>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.4" cy="6.7" r="1" fill="currentColor" stroke="none" />
      </SocialIcon>
    ),
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    href: BRAND.socials.tiktok.url,
    newTab: true,
    icon: (
      <SocialIcon>
        <path
          fill="currentColor"
          stroke="none"
          d="M14.3 2.5h3a5.2 5.2 0 0 0 4.2 4.3v3a8.4 8.4 0 0 1-4.2-1.5v6.9a6 6 0 1 1-6-6c.4 0 .7 0 1 .1v3.1a3 3 0 1 0 2 2.8z"
        />
      </SocialIcon>
    ),
  },
  {
    id: 'facebook',
    label: 'Facebook',
    href: BRAND.socials.facebook.url,
    newTab: true,
    icon: (
      <SocialIcon>
        <path
          fill="currentColor"
          stroke="none"
          d="M14.4 22v-8.7h3l.5-3.4h-3.5V7.8c0-1 .3-1.7 1.8-1.7h1.9v-3c-.4-.1-1.5-.2-2.8-.2-2.8 0-4.7 1.7-4.7 4.8v2.2H7.5v3.4h3.1V22z"
        />
      </SocialIcon>
    ),
  },
  {
    id: 'threads',
    label: 'Threads',
    href: BRAND.socials.threads.url,
    newTab: true,
    icon: (
      <SocialIcon>
        <path d="M20.6 8.1C19.5 4.7 16.6 2.8 12 2.8 6.4 2.8 3.6 6.2 3.6 12s2.8 9.2 8.4 9.2c4.7 0 7.5-2.1 7.5-5.3 0-3-2.6-4.5-6.4-4.5-2.8 0-4.5 1.1-4.5 3 0 1.5 1.2 2.5 3 2.5 2.6 0 4.2-2 4.2-5.2 0-3-1.4-4.6-3.9-4.6-1.4 0-2.6.6-3.5 1.7" />
      </SocialIcon>
    ),
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    href: BRAND.whatsappUrl,
    newTab: true,
    icon: (
      <SocialIcon>
        <path d="M20.6 11.8a8.6 8.6 0 0 1-12.8 7.5L3.3 20.5l1.2-4.4a8.6 8.6 0 1 1 16.1-4.3Z" />
        <path
          fill="currentColor"
          stroke="none"
          d="M9.1 7.4c.2 0 .4.1.5.4l.9 2c.1.3.1.4-.1.6l-.7.8c.5 1 1.4 1.9 2.6 2.5l.9-.9c.2-.2.4-.2.6-.1l2 .9c.3.1.4.3.4.5-.1 1.1-.9 1.8-2 1.8-2.5 0-6.9-3.6-6.9-6.3 0-1 .7-2.2 1.8-2.2Z"
        />
      </SocialIcon>
    ),
  },
  {
    id: 'maps',
    label: 'Google Maps',
    href: BRAND.mapsUrl,
    newTab: true,
    icon: (
      <SocialIcon>
        <path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z" />
        <circle cx="12" cy="10" r="2.4" />
      </SocialIcon>
    ),
  },
  {
    id: 'email',
    label: 'Correo',
    href: `mailto:${BRAND.email}`,
    newTab: false,
    icon: (
      <SocialIcon>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </SocialIcon>
    ),
  },
] as const;

export function FinalCtaFooter({
  onOpenBooking,
  onOpenCookies,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
  onOpenCookies: () => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useMotionReduced();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'center center'],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.45,
  });
  const scale = useTransform(progress, [0, 1], [0.88, 1]);
  const y = useTransform(progress, [0, 1], [72, 0]);
  const borderRadius = useTransform(progress, [0, 1], ['48px', '32px']);
  const headlineY = useTransform(progress, [0, 0.92], [32, 0]);
  const headlineOpacity = useTransform(progress, [0, 0.88], [0.65, 1]);

  return (
    <div className="overflow-x-clip bg-[#18080F] pb-36 text-[#FFF2F6] md:pb-10">
      <section
        ref={sectionRef}
        aria-labelledby="final-cta-heading"
        className="px-5 pb-14 pt-12 sm:px-8 sm:pb-20 sm:pt-16"
      >
        <motion.div
          className="relative isolate mx-auto flex min-h-[24rem] max-w-6xl flex-col items-center justify-center overflow-hidden rounded-[32px] border border-[#B9768D]/60 bg-[#411B2D] px-5 py-14 text-center shadow-2xl shadow-[#12060B]/50 sm:px-10 sm:py-20 will-change-transform"
          style={reduceMotion ? undefined : { scale, y, borderRadius }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,#78334D_0%,#502138_48%,#321322_100%)]"
          />

          <motion.div
            id="final-cta-heading"
            className="mx-auto max-w-3xl text-balance"
            style={
              reduceMotion ? undefined : { y: headlineY, opacity: headlineOpacity }
            }
          >
            <MaskedSplitText
              as="h2"
              text="Tu próximo set"
              accentText="empieza aquí."
              className="font-display text-4xl font-normal leading-[1.02] tracking-tight text-[#FFF7FA] sm:text-6xl lg:text-7xl"
              accentClassName="italic text-[#F1BDC9]"
            />
          </motion.div>

          <div className="mt-8 flex w-full min-w-0 flex-col flex-wrap items-center justify-center gap-x-6 gap-y-3 sm:flex-row">
            <Magnetic>
              <button
                type="button"
                onClick={() => {
                  playSfx('confirm');
                  trackEvent('booking_open', { source: 'final_cta' });
                  onOpenBooking();
                }}
                className="inline-flex min-h-12 max-w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-[#FFF7FA] px-6 py-3 text-center text-sm font-semibold text-[#381A27] transition-colors hover:bg-[#F8D6E1] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F8D6E1] sm:px-7"
              >
                Agendar mi cita por WhatsApp
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </button>
            </Magnetic>
            <a
              href={BRAND.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${textLink} text-center`}
              onClick={() => {
                playSfx('tap');
                trackEvent('whatsapp_click', { source: 'final_cta_direct' });
              }}
            >
              WhatsApp directo · {BRAND.whatsappDisplay}
            </a>
          </div>
        </motion.div>
      </section>

      <footer className="px-5 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 border-t border-[#986072]/45 py-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div data-reveal="" className="min-w-0">
              <img
                src={EDITORIAL_IMAGES.logoKathiDark}
                alt={BRAND.name}
                width={415}
                height={238}
                loading="lazy"
                decoding="async"
                className="h-11 w-auto max-w-full"
              />
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#EDC3D0]">
                {BRAND.locationCopy}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-5">
                <a
                  href={BRAND.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={textLink}
                >
                  Ver zona en Google Maps
                </a>
                <a href={`mailto:${BRAND.email}`} className={textLink}>
                  <span className="[overflow-wrap:anywhere]">{BRAND.email}</span>
                </a>
              </div>
            </div>

            <nav data-reveal="" aria-label="Redes sociales y contacto">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#F1BDC9] lg:text-right">
                Síguenos y contáctanos
              </p>
              <ul className="flex list-none flex-wrap items-center gap-2 lg:justify-end">
                {CONTACTS.map(({ id, label, href, newTab, icon }) => (
                  <li key={id} className="shrink-0">
                    <Magnetic>
                      <a
                        href={href}
                        aria-label={label}
                        title={label}
                        target={newTab ? '_blank' : undefined}
                        rel={newTab ? 'noopener noreferrer' : undefined}
                        onClick={() => {
                          playSfx('tap');
                          trackEvent('social_click', {
                            channel: id,
                            source: 'footer',
                          });
                        }}
                        className="inline-flex size-11 items-center justify-center rounded-full border border-[#AD7588] bg-[#381A27] text-[#FFF7FA] transition-all duration-300 hover:-translate-y-1 hover:border-[#FFF7FA] hover:bg-[#FFF7FA] hover:text-[#381A27] focus-visible:bg-[#FFF7FA] focus-visible:text-[#381A27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F8D6E1]"
                      >
                        {icon}
                      </a>
                    </Magnetic>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div data-reveal="" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-[#986072]/45 pt-4">
            <p className="text-xs text-[#EDC3D0] sm:text-sm">
              © 2026 {BRAND.name} · Cali, Colombia
            </p>
            <nav
              aria-label="Información legal"
              className="flex flex-wrap items-center gap-x-5"
            >
              <Link to="/privacidad" className={textLink}>
                Privacidad
              </Link>
              <Link to="/terminos" className={textLink}>
                Términos y condiciones
              </Link>
              <button
                type="button"
                onClick={() => {
                  playSfx('tap');
                  onOpenCookies();
                }}
                className={`${textLink} cursor-pointer`}
              >
                Preferencias de cookies
              </button>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
