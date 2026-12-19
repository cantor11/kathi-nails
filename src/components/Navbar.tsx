import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { BRAND } from '../config/brand';
import { EDITORIAL_IMAGES } from '../data/services';
import { trackEvent } from '../lib/analytics';
import type { BookingPreset } from '../types/kathi';

const NAV_LINKS = [
  { href: '#historia', label: 'Atelier' },
  { href: '#servicios', label: 'Servicios' },
  { href: '#galeria', label: 'Lookbook' },
  { href: '#angie', label: 'Cali' },
] as const;

export function Navbar({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [supportsScrollProgress, setSupportsScrollProgress] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    setSupportsScrollProgress(
      typeof CSS !== 'undefined' &&
        CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)'),
    );

    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  const handleBackdropClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      const outside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;
      if (outside) setDrawerOpen(false);
    }
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-30 transition-all duration-300 ${
          scrolled
            ? 'border-b border-[#E7A9BA]/18 bg-[#18080F]/86 py-2.5 backdrop-blur-xl'
            : 'border-b border-[#E7A9BA]/10 bg-[#18080F]/45 py-3.5 backdrop-blur-md'
        }`}
      >
        {supportsScrollProgress && (
          <div
            aria-hidden="true"
            className="scroll-progress-bar pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#6E2D40] via-[#E7A9BA] to-[#F7E4E9]"
          />
        )}

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <a
            href="#inicio"
            aria-label={`${BRAND.name} inicio`}
            className="inline-flex min-h-11 items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E7A9BA]"
          >
            <img
              src={EDITORIAL_IMAGES.logoKathiDark}
              alt={BRAND.name}
              width={415}
              height={238}
              className={`w-auto transition-all duration-300 ${
                scrolled ? 'h-8 sm:h-9' : 'h-9 sm:h-11'
              }`}
            />
          </a>

          <nav aria-label="Navegación principal" className="hidden items-center gap-9 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-normal tracking-wide text-[#E5C6D0] transition-colors hover:text-[#F7E4E9]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                trackEvent('cta_click', { location: 'navbar' });
                onOpenBooking();
              }}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-[#E7A9BA]/45 bg-[#2A101C]/75 px-5 py-2 text-xs font-medium tracking-wide text-[#F7E4E9] transition-colors hover:border-[#6E2D40] hover:bg-[#6E2D40] sm:px-6 sm:text-sm"
            >
              Agendar
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-expanded={drawerOpen}
              className="inline-flex h-11 w-11 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-full text-[#F7E4E9] transition hover:bg-[#E7A9BA]/15 md:hidden"
            >
              <span className="h-[1.5px] w-5 bg-[#E7A9BA]" />
              <span className="h-[1.5px] w-5 bg-[#E7A9BA]" />
            </button>
          </div>
        </div>
      </header>

      <dialog
        ref={dialogRef}
        aria-label="Menú de navegación"
        {...({ closedby: 'any' } as Record<string, unknown>)}
        onCancel={(e) => {
          e.preventDefault();
          setDrawerOpen(false);
        }}
        onClose={() => setDrawerOpen(false)}
        onClick={handleBackdropClick}
        className="m-0 ml-auto h-dvh max-h-none w-[min(86vw,21rem)] border-l border-[#E7A9BA]/20 bg-[#18080F] p-0 text-[#F7E4E9] shadow-2xl backdrop:bg-[#0D0408]/70 backdrop:backdrop-blur-md"
      >
        <div className="flex h-full flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between border-b border-[#E7A9BA]/15 pb-5">
              <img
                src={EDITORIAL_IMAGES.logoKathiDark}
                alt={BRAND.name}
                width={415}
                height={238}
                className="h-9 w-auto"
              />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar menú"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#E7A9BA]/30 text-[#F7E4E9] hover:bg-[#6E2D40]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Menú móvil" className="mt-8 flex flex-col divide-y divide-[#E7A9BA]/15">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-14 items-center font-display text-3xl italic text-[#F7E4E9] transition hover:text-[#E7A9BA]"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="space-y-4 border-t border-[#E7A9BA]/15 pt-6">
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                trackEvent('cta_click', { location: 'mobile_drawer' });
                onOpenBooking();
              }}
              className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#6E2D40] px-6 py-3 text-sm font-medium text-[#F7E4E9] hover:bg-[#98546D]"
            >
              Agendar cita por WhatsApp
            </button>
            <p className="text-center text-xs text-[#DFB9C5]">
              {BRAND.city} · Estudio y domicilio
            </p>
          </div>
        </div>
      </dialog>
    </>
  );
}
