import { memo, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import {
  ChevronRight,
  Feather,
  Hand,
  Images,
  MapPin,
  Menu,
  Palette,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { createPortal } from 'react-dom';
import { ScrollProgressBar } from '@/components/ui/kinetic-text';
import { BRAND } from '@/config/brand';
import { EDITORIAL_IMAGES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { useMotionReduced } from '@/lib/motionPreference';
import {
  isPlainAnchorClick,
  smoothScrollToHash,
  useActiveSection,
} from '@/lib/smoothScroll';
import { isSfxEnabled, playSfx, subscribeSfx, toggleSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const LINKS = [
  { label: 'Esencia', href: '#historia', Icon: Feather },
  { label: 'Portafolio', href: '#galeria', Icon: Images },
  { label: 'Servicios', href: '#servicios', Icon: Palette },
  { label: 'Probador 3D', href: '#probador-3d', Icon: Hand },
  { label: 'Estudio', href: '#angie', Icon: MapPin },
] as const;

const SECTION_HREFS = LINKS.map(({ href }) => href);
const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6E2D40]';

const backdropVariants: Variants = {
  closed: {
    opacity: 0,
    backdropFilter: 'blur(0px)',
    transition: { duration: 0.3, ease: 'easeIn' },
  },
  open: {
    opacity: 1,
    backdropFilter: 'blur(12px)',
    transition: { duration: 0.36, ease: 'easeOut' },
  },
};

const drawerVariants: Variants = {
  closed: {
    x: '100%',
    opacity: 0.85,
    transition: { duration: 0.34, ease: [0.4, 0, 0.2, 1] },
  },
  open: {
    x: '0%',
    opacity: 1,
    transition: { duration: 0.44, ease: [0.22, 1, 0.36, 1] },
  },
};

const menuListVariants: Variants = {
  closed: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
  open: { transition: { delayChildren: 0.1, staggerChildren: 0.065 } },
};

const menuItemVariants: Variants = {
  closed: {
    x: 28,
    opacity: 0,
    transition: { duration: 0.2, ease: 'easeIn' },
  },
  open: {
    x: 0,
    opacity: 1,
    transition: { duration: 0.28, ease: 'easeOut' },
  },
};

const bookingButtonVariants: Variants = {
  closed: {
    y: 16,
    opacity: 0,
    transition: { duration: 0.2, ease: 'easeIn' },
  },
  open: {
    y: 0,
    opacity: 1,
    transition: { delay: 0.2, duration: 0.28, ease: 'easeOut' },
  },
};

export const Navbar = memo(function Navbar({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const soundOn = useSyncExternalStore(subscribeSfx, isSfxEnabled, () => true);
  const activeSection = useActiveSection(SECTION_HREFS);
  const reduceMotion = useMotionReduced();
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

    const desktopQuery = window.matchMedia('(min-width: 768px)');
    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    desktopQuery.addEventListener('change', handleViewportChange);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      desktopQuery.removeEventListener('change', handleViewportChange);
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
      setMenuOpen(false);
      smoothScrollToHash(href, { delayMs: 220, forceSmooth: true });
      return;
    }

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
        <div className="liquid-glass-pill pointer-events-auto mx-auto flex w-full max-w-6xl items-center justify-between gap-2 border border-white/70 px-3 py-1.5 text-[#381A27] sm:px-4">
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
              className={`inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border active:scale-95 transition-colors ${
                soundOn
                  ? 'bg-[#F7E4E9]/90 border-[#C27C92]/45 text-[#6E2D40]'
                  : 'border-transparent text-[#6E2D40]/65 hover:bg-[#F7E4E9]/60'
              } ${FOCUS_RING}`}
            >
              {soundOn ? (
                <Volume2 size={18} strokeWidth={1.85} aria-hidden="true" />
              ) : (
                <VolumeX size={18} strokeWidth={1.85} aria-hidden="true" />
              )}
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
                  className="absolute inset-0 bg-[#23131b]/55"
                  variants={backdropVariants}
                />

                <motion.aside
                  ref={dialogRef}
                  id="navbar-drawer"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Menú de navegación"
                  variants={drawerVariants}
                  className="liquid-glass relative flex h-full w-full max-w-[22rem] flex-col overflow-y-auto overscroll-contain border-l border-white/65 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] text-[#381A27]"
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
                      variants={menuListVariants}
                      className="divide-y divide-[#C27C92]/25 border-y border-[#C27C92]/25"
                    >
                      {LINKS.map((link) => {
                        const Icon = link.Icon;
                        const active = activeSection === link.href;
                        return (
                          <motion.li key={link.href} variants={menuItemVariants}>
                            <a
                              href={link.href}
                              aria-current={active ? 'location' : undefined}
                              onClick={(event) => navigate(event, link.href, true)}
                              className={`group flex min-h-14 items-center justify-between gap-3 rounded-xl px-2.5 py-3 font-display text-[1.7rem] italic transition-colors hover:bg-[#F7E4E9]/60 aria-[current=location]:bg-[#F7E4E9] ${FOCUS_RING}`}
                            >
                              <span className="flex min-w-0 items-center gap-3.5">
                                <span
                                  aria-hidden="true"
                                  className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                    active
                                      ? 'border-[#6E2D40]/30 bg-[#6E2D40] text-[#FFF7FA]'
                                      : 'border-[#C27C92]/35 bg-[#FFF7FA]/85 text-[#6E2D40] group-hover:border-[#6E2D40]/40 group-hover:bg-[#F7E4E9]'
                                  }`}
                                >
                                  <Icon size={17} strokeWidth={1.75} />
                                </span>
                                <span className="truncate">{link.label}</span>
                              </span>
                              <ChevronRight
                                size={18}
                                strokeWidth={1.75}
                                aria-hidden="true"
                                className={`shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${
                                  active
                                    ? 'text-[#6E2D40]'
                                    : 'text-[#9B5B72]/80 group-hover:text-[#6E2D40]'
                                }`}
                              />
                            </a>
                          </motion.li>
                        );
                      })}
                    </motion.ul>
                  </nav>

                  <motion.button
                    type="button"
                    onClick={() => openBooking(true)}
                    variants={bookingButtonVariants}
                    className={`mt-auto inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#6E2D40] px-5 py-3 text-sm font-semibold text-[#FFF7FA] transition-colors hover:bg-[#381A27] ${FOCUS_RING}`}
                  >
                    Agendar cita por WhatsApp
                  </motion.button>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
});
