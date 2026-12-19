import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { createPortal } from 'react-dom';
import { ScrollProgressBar } from '@/components/ui/kinetic-text';
import { BRAND } from '@/config/brand';
import { EDITORIAL_IMAGES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import {
  isPlainAnchorClick,
  smoothScrollToHash,
  useActiveSection,
} from '@/lib/smoothScroll';
import { isSfxEnabled, playSfx, subscribeSfx, toggleSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const LINKS = [
  { label: 'Esencia', href: '#historia' },
  { label: 'Portafolio', href: '#galeria' },
  { label: 'Servicios', href: '#servicios' },
  { label: 'Estudio', href: '#angie' },
] as const;

const SECTION_HREFS = LINKS.map(({ href }) => href);
const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6E2D40]';

export function Navbar({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const soundOn = useSyncExternalStore(subscribeSfx, isSfxEnabled, () => true);
  const activeSection = useActiveSection(SECTION_HREFS);
  const reduceMotion = useReducedMotion();
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const releaseScrollRef = useRef(false);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const trigger = menuTriggerRef.current;
    closeButtonRef.current?.focus({ preventScroll: true });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        playSfx('close');
        setMenuOpen(false);
        return;
      }

      if (event.key !== 'Tab') return;
      const controls = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      const focused = document.activeElement;

      if (!dialogRef.current?.contains(focused)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && focused === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && focused === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (document.body.style.overflow === 'hidden') {
        document.body.style.overflow = previousOverflow;
      }
      if (!releaseScrollRef.current && trigger?.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [menuOpen]);

  function openMenu() {
    releaseScrollRef.current = false;
    playSfx('open');
    setMenuOpen(true);
  }

  function closeMenu() {
    playSfx('close');
    setMenuOpen(false);
  }

  function navigate(
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
    fromDrawer = false,
  ) {
    if (!isPlainAnchorClick(event)) return;
    event.preventDefault();

    if (fromDrawer) {
      document.body.style.overflow = '';
      releaseScrollRef.current = true;
      playSfx('whoosh');
      setMenuOpen(false);
      smoothScrollToHash(href, { delayMs: 240, forceSmooth: true });
      return;
    }

    playSfx('whoosh');
    smoothScrollToHash(href, { forceSmooth: true });
  }

  function openBooking(fromDrawer = false) {
    if (fromDrawer) {
      document.body.style.overflow = '';
      releaseScrollRef.current = true;
      setMenuOpen(false);
    }
    onOpenBooking();
    trackEvent('booking_open', {
      source: fromDrawer ? 'mobile_nav' : 'desktop_nav',
    });
  }

  return (
    <>
      <ScrollProgressBar />
      <header className="pointer-events-none fixed inset-x-0 top-[max(0.5rem,env(safe-area-inset-top))] z-50 px-3 sm:px-6">
        <div className="pointer-events-auto mx-auto flex w-full max-w-6xl items-center justify-between gap-2 rounded-full border border-[#C27C92]/30 bg-[#FFF9FB]/92 px-3 py-1.5 text-[#381A27] shadow-[0_12px_36px_-16px_rgba(56,26,39,0.26)] backdrop-blur-xl sm:px-4">
          <a
            href="#inicio"
            aria-label={`${BRAND.name} inicio`}
            onClick={(event) => navigate(event, '#inicio')}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-1.5 ${FOCUS_RING}`}
          >
            <img
              src={EDITORIAL_IMAGES.logoKathi}
              alt={BRAND.name}
              width={415}
              height={238}
              className="h-8 w-auto sm:h-9"
            />
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-1 md:flex"
          >
            {LINKS.map((link) => {
              const active = activeSection === link.href;
              return (
                <motion.a
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'location' : undefined}
                  onClick={(event) => navigate(event, link.href)}
                  onMouseEnter={() => playSfx('hover')}
                  whileHover={reduceMotion ? undefined : { y: -1.5 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  className={`group relative isolate inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors ${
                    active
                      ? 'text-[#381A27]'
                      : 'text-[#5B293C] hover:text-[#381A27]'
                  } ${FOCUS_RING}`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-full bg-[#F7E4E9]"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 400, damping: 32 }
                      }
                    />
                  )}
                  <span className="relative">
                    {link.label}
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-1 h-px origin-left scale-x-0 bg-[#6E2D40] transition-transform duration-300 group-hover:scale-x-100 group-focus-visible:scale-x-100"
                    />
                  </span>
                </motion.a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-label={
                soundOn
                  ? 'Silenciar efectos de sonido'
                  : 'Activar efectos de sonido'
              }
              aria-pressed={soundOn}
              title={soundOn ? 'Sonido activado' : 'Activar sonido'}
              onClick={() => toggleSfx()}
              className={`inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent text-[#6E2D40] transition hover:bg-[#F7E4E9] active:scale-95 aria-pressed:border-[#C27C92]/35 aria-pressed:bg-[#F7E4E9]/85 ${FOCUS_RING}`}
            >
              <span aria-hidden="true" className="flex h-4 items-center gap-[3px]">
                {[0.55, 1, 0.72].map((height, index) => (
                  <motion.span
                    key={height}
                    className="h-4 w-[2.5px] origin-center rounded-full bg-current"
                    initial={false}
                    animate={{
                      scaleY: soundOn
                        ? reduceMotion
                          ? height
                          : [height, 0.3, height]
                        : 0.22,
                    }}
                    transition={
                      soundOn && !reduceMotion
                        ? {
                            duration: 0.85,
                            delay: index * 0.12,
                            ease: 'easeInOut',
                            repeat: Infinity,
                          }
                        : { duration: 0.18 }
                    }
                  />
                ))}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openBooking(false)}
              onMouseEnter={() => playSfx('hover')}
              className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full bg-[#6E2D40] px-4 text-xs font-semibold text-[#FFF7FA] transition hover:bg-[#381A27] active:scale-[0.97] sm:px-5 sm:text-sm ${FOCUS_RING}`}
            >
              Agendar
            </button>

            <button
              ref={menuTriggerRef}
              type="button"
              aria-label="Abrir menú de navegación"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? 'navbar-drawer' : undefined}
              onClick={openMenu}
              className={`inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-[#381A27] transition hover:bg-[#F7E4E9] active:scale-95 md:hidden ${FOCUS_RING}`}
            >
              <Menu size={21} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                key="navigation-drawer"
                className="fixed inset-0 z-[70] flex justify-end md:hidden"
                initial="closed"
                animate="open"
                exit="closed"
              >
                <motion.div
                  aria-hidden="true"
                  onClick={closeMenu}
                  className="absolute inset-0 bg-[#23131b]/55 backdrop-blur-md"
                  variants={{ closed: { opacity: 0 }, open: { opacity: 1 } }}
                  transition={{ duration: reduceMotion ? 0 : 0.28 }}
                />

                <motion.aside
                  ref={dialogRef}
                  id="navbar-drawer"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Menú de navegación"
                  variants={{
                    closed: { x: reduceMotion ? '0%' : '100%' },
                    open: { x: '0%' },
                  }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 320, damping: 32 }
                  }
                  className="relative flex h-full w-full max-w-[22rem] flex-col overflow-y-auto overscroll-contain border-l border-[#C27C92]/25 bg-[#FFF8FA] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] text-[#381A27] shadow-2xl"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-[#C27C92]/25 pb-4">
                    <img
                      src={EDITORIAL_IMAGES.logoKathi}
                      alt={BRAND.name}
                      width={415}
                      height={238}
                      className="h-9 w-auto object-contain"
                    />
                    <button
                      ref={closeButtonRef}
                      type="button"
                      aria-label="Cerrar menú de navegación"
                      onClick={closeMenu}
                      className={`inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-[#F7E4E9] text-[#381A27] transition hover:bg-[#381A27] hover:text-[#FFF8FA] ${FOCUS_RING}`}
                    >
                      <X size={20} aria-hidden="true" />
                    </button>
                  </div>

                  <nav aria-label="Secciones" className="my-8">
                    <motion.ul
                      variants={{
                        closed: { transition: { staggerChildren: 0 } },
                        open: {
                          transition: {
                            delayChildren: reduceMotion ? 0 : 0.08,
                            staggerChildren: reduceMotion ? 0 : 0.06,
                          },
                        },
                      }}
                      className="divide-y divide-[#C27C92]/25 border-y border-[#C27C92]/25"
                    >
                      {LINKS.map((link, index) => (
                        <motion.li
                          key={link.href}
                          variants={{
                            closed: {
                              opacity: 0,
                              x: reduceMotion ? 0 : 24,
                              transition: { duration: reduceMotion ? 0 : 0.14 },
                            },
                            open: {
                              opacity: 1,
                              x: 0,
                              transition: { duration: reduceMotion ? 0 : 0.28 },
                            },
                          }}
                        >
                          <a
                            href={link.href}
                            aria-current={
                              activeSection === link.href ? 'location' : undefined
                            }
                            onClick={(event) => navigate(event, link.href, true)}
                            className={`flex min-h-14 items-center gap-3.5 rounded-xl px-2.5 py-3.5 font-display text-3xl italic transition-colors hover:bg-[#F7E4E9]/60 aria-[current=location]:bg-[#F7E4E9] ${FOCUS_RING}`}
                          >
                            <span
                              aria-hidden="true"
                              className="font-sans text-xs font-semibold not-italic tabular-nums text-[#6E2D40]"
                            >
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            {link.label}
                            <ArrowUpRight
                              className="ml-auto shrink-0 text-[#6E2D40]"
                              size={18}
                              aria-hidden="true"
                            />
                          </a>
                        </motion.li>
                      ))}
                    </motion.ul>
                  </nav>

                  <button
                    type="button"
                    onClick={() => openBooking(true)}
                    className={`mt-auto inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-5 py-3 text-sm font-semibold text-[#FFF7FA] transition hover:bg-[#381A27] ${FOCUS_RING}`}
                  >
                    Agendar cita por WhatsApp
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </button>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
