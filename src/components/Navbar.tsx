import React, { useEffect, useRef, useState } from 'react';
import { Menu, MessageCircle, X } from 'lucide-react';
import { BRAND } from '../config/brand';
import { EDITORIAL_IMAGES } from '../data/portfolio';
import { trackEvent } from '../lib/analytics';
import type { BookingPreset } from '../types/kathi';

export interface NavbarProps {
  onOpenBooking: (preset?: BookingPreset) => void;
}

const NAV_LINKS = [
  { label: 'Historia', href: '#historia' },
  { label: 'Servicios', href: '#servicios' },
  { label: 'Galería', href: '#galeria' },
  { label: 'Angie', href: '#angie' },
] as const;

export function Navbar({ onOpenBooking }: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [supportsScrollTimeline, setSupportsScrollTimeline] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
      setSupportsScrollTimeline(
        CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)'),
      );
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (menuOpen && !dialog.open) {
      dialog.showModal();
    } else if (!menuOpen && dialog.open) {
      dialog.close();
    }
  }, [menuOpen]);

  const handleDialogBackdropClick = (
    event: React.MouseEvent<HTMLDialogElement>,
  ) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      const clickedOutside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;
      if (clickedOutside) {
        setMenuOpen(false);
      }
    }
  };

  const handleOpenBooking = (location: string) => {
    trackEvent('cta_click', { location });
    setMenuOpen(false);
    onOpenBooking();
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-[background-color,padding,box-shadow,border-color] duration-300 ease-out ${
          isScrolled
            ? 'border-b border-[#C27C92]/28 bg-[#FFF9FB]/88 py-2 shadow-[0_10px_30px_-18px_rgba(56,26,39,0.22)] backdrop-blur-md md:py-2.5'
            : 'border-b border-transparent bg-[#F7E4E9]/72 py-3.5 backdrop-blur-xs md:py-4'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#inicio"
            aria-label={`${BRAND.name}, volver al inicio`}
            className="inline-flex min-h-11 items-center rounded-xl px-1 py-0.5 transition-opacity hover:opacity-90"
          >
            <img
              src={EDITORIAL_IMAGES.logoKathi}
              width={EDITORIAL_IMAGES.logoWidth}
              height={EDITORIAL_IMAGES.logoHeight}
              alt={BRAND.name}
              decoding="async"
              className={`w-auto object-contain transition-[height] duration-300 ease-out ${
                isScrolled ? 'h-9 md:h-10' : 'h-10 md:h-11'
              }`}
            />
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-1 md:flex lg:gap-2"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-[#381A27] underline-offset-4 transition-colors hover:bg-[#F7E4E9]/85 hover:text-[#6E2D40] hover:underline"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenBooking('navbar')}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-5 py-2.5 text-sm font-semibold text-[#F7E4E9] shadow-[0_10px_24px_-12px_rgba(110,45,64,0.65)] transition-colors hover:bg-[#381A27] active:scale-[0.98]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Agendar</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#C27C92]/40 bg-[#FFF9FB]/90 text-[#381A27] transition-colors hover:border-[#6E2D40]/50 hover:bg-[#F7E4E9] md:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {supportsScrollTimeline && (
          <div
            aria-hidden="true"
            className="scroll-progress-bar pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#6E2D40]/75"
          />
        )}
      </header>

      <dialog
        id="mobile-nav-drawer"
        ref={dialogRef}
        aria-label="Menú de navegación de Kathi Nails"
        onCancel={(event) => {
          event.preventDefault();
          setMenuOpen(false);
        }}
        onClose={() => setMenuOpen(false)}
        onClick={handleDialogBackdropClick}
        {...({ closedby: 'any' } as Record<string, unknown>)}
        className="m-0 ml-auto h-dvh max-h-dvh w-[min(86vw,21rem)] border-l border-[#C27C92]/35 bg-[#FFF9FB] p-0 text-[#381A27] shadow-[-16px_0_44px_-16px_rgba(56,26,39,0.3)] backdrop:bg-[#381A27]/55 backdrop:backdrop-blur-xs"
      >
        <div className="flex h-full flex-col justify-between px-5 py-5">
          <div>
            <div className="flex items-center justify-between border-b border-[#E7A9BA]/50 pb-4">
              <a
                href="#inicio"
                onClick={() => setMenuOpen(false)}
                aria-label={`${BRAND.name}, volver al inicio`}
                className="inline-flex min-h-11 items-center"
              >
                <img
                  src={EDITORIAL_IMAGES.logoKathi}
                  width={EDITORIAL_IMAGES.logoWidth}
                  height={EDITORIAL_IMAGES.logoHeight}
                  alt={BRAND.name}
                  className="h-10 w-auto object-contain"
                />
              </a>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Cerrar menú de navegación"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#C27C92]/40 bg-[#F7E4E9] text-[#381A27] transition-colors hover:bg-[#E7A9BA]/45"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Menú móvil" className="mt-6 flex flex-col gap-1.5">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-12 items-center justify-between rounded-2xl px-4 text-base font-medium text-[#381A27] transition-colors hover:bg-[#F7E4E9] hover:text-[#6E2D40]"
                >
                  <span>{link.label}</span>
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#C27C92]"
                  />
                </a>
              ))}
            </nav>
          </div>

          <div className="space-y-4 border-t border-[#E7A9BA]/50 pt-5">
            <p className="text-xs leading-relaxed text-[#6E2D40]">
              {BRAND.owner} · {BRAND.city}
              <br />
              Estudio privado y servicio a domicilio.
            </p>
            <button
              type="button"
              onClick={() => handleOpenBooking('mobile_drawer')}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-5 py-3 text-sm font-semibold text-[#F7E4E9] shadow-[0_12px_28px_-12px_rgba(110,45,64,0.6)] transition-colors hover:bg-[#381A27]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Agendar por WhatsApp</span>
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
