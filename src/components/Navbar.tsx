import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from 'react';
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

const NAV_LINKS = [
  { href: '#historia', label: 'Esencia' },
  { href: '#galeria', label: 'Portafolio' },
  { href: '#servicios', label: 'Servicios' },
  { href: '#angie', label: 'Estudio' },
] as const;

const NAV_HREFS = NAV_LINKS.map(({ href }) => href);
const SOUND_BARS = [8, 14, 10];
const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]';

export function Navbar({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const soundOn = useSyncExternalStore(subscribeSfx, isSfxEnabled, () => false);
  const activeHref = useActiveSection(NAV_HREFS);
  const reduceMotion = useReducedMotion();
  const menuId = useId();
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const restoreTriggerFocus = useRef(true);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    closeButton.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
      }

      if (event.key !== 'Tab' || !panel.current) return;
      const controls = panel.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href]',
      );
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!first || !last) return;

      const active = document.activeElement;
      if (
        !panel.current.contains(active) ||
        active === (event.shiftKey ? first : last)
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };

    const desktop = window.matchMedia('(min-width: 768px)');
    const onDesktop = () => {
      if (desktop.matches) setMenuOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onDesktop);

    return () => {
      body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onDesktop);
      if (restoreTriggerFocus.current && !desktop.matches) {
        menuTrigger.current?.focus({ preventScroll: true });
      }
    };
  }, [menuOpen]);

  const navigate = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
    mobile = false,
  ) => {
    if (!isPlainAnchorClick(event)) return;
    event.preventDefault();
    playSfx('tap');

    if (mobile) {
      restoreTriggerFocus.current = false;
      setMenuOpen(false);
      smoothScrollToHash(href, { delayMs: 220 });
    } else {
      smoothScrollToHash(href);
    }
  };

  const openBooking = (source: 'navbar' | 'mobile_drawer') => {
    playSfx('confirm');
    trackEvent('cta_click', { location: source });
    if (source === 'mobile_drawer') {
      restoreTriggerFocus.current = false;
      setMenuOpen(false);
    }
    onOpenBooking();
  };

  const drawer = (
    <AnimatePresence>
      {menuOpen && (
        <motion.div
          key="mobile-navigation"
          className="fixed inset-0 z-[70] flex justify-end md:hidden"
        >
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-[#240D18]/55 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.28 }}
            onClick={() => setMenuOpen(false)}
          />
          <motion.div
            ref={panel}
            id={menuId}
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
            className="relative flex h-full w-full max-w-[22rem] flex-col justify-between overflow-y-auto overscroll-contain border-l border-[#C27C92]/25 bg-[#FFF8FA] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] text-[#381A27] shadow-2xl"
            initial={{ x: reduceMotion ? '0%' : '100%' }}
            animate={{ x: '0%' }}
            exit={{
              x: reduceMotion ? '0%' : '100%',
              transition: { duration: reduceMotion ? 0 : 0.24, ease: [0.32, 0.72, 0, 1] },
            }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 320, damping: 32 }
            }
          >
            <div>
              <div className="mb-8 flex items-center justify-between gap-3 border-b border-[#C27C92]/20 pb-4">
                <img
                  src={EDITORIAL_IMAGES.logoKathi}
                  alt={BRAND.name}
                  width={415}
                  height={238}
                  className="h-9 w-auto"
                />
                <button
                  ref={closeButton}
                  type="button"
                  aria-label="Cerrar menú"
                  className={`grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-full border border-[#C27C92]/30 bg-[#F7E4E9] text-[#381A27] transition hover:bg-[#381A27] hover:text-[#FFF7FA] active:scale-95 ${FOCUS_RING}`}
                  onClick={() => {
                    playSfx('tap');
                    setMenuOpen(false);
                  }}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="Secciones del sitio">
                <ul className="divide-y divide-[#C27C92]/25">
                  {NAV_LINKS.map((link, index) => {
                    const isActive = activeHref === link.href;
                    return (
                      <motion.li
                        key={link.href}
                        initial={reduceMotion ? false : { x: 28, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.34,
                          delay: reduceMotion ? 0 : 0.08 + index * 0.06,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      >
                        <motion.a
                          href={link.href}
                          aria-current={isActive ? 'location' : undefined}
                          className={`group flex min-h-14 items-center gap-3.5 rounded-xl px-2.5 py-3.5 transition-colors ${
                            isActive
                              ? 'bg-[#F7E4E9]/90 text-[#381A27]'
                              : 'text-[#381A27] hover:bg-[#F7E4E9]/55'
                          } ${FOCUS_RING}`}
                          whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                          onClick={(event) => navigate(event, link.href, true)}
                        >
                          <span
                            className="text-xs font-semibold tabular-nums text-[#6E2D40]"
                            aria-hidden="true"
                          >
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="flex-1 font-display text-3xl italic">
                            {link.label}
                          </span>
                          <ArrowUpRight
                            size={18}
                            aria-hidden="true"
                            className="text-[#6E2D40] motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
                          />
                        </motion.a>
                      </motion.li>
                    );
                  })}
                </ul>
              </nav>
            </div>

            <motion.div
              initial={reduceMotion ? false : { y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.32, delay: reduceMotion ? 0 : 0.28 }}
              className="mt-8 space-y-3 border-t border-[#C27C92]/20 pt-5"
            >
              <button
                type="button"
                onClick={() => openBooking('mobile_drawer')}
                className={`inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#6E2D40] px-5 py-3 text-sm font-semibold text-[#FFF7FA] transition hover:bg-[#381A27] active:scale-[0.98] ${FOCUS_RING}`}
              >
                Agendar cita por WhatsApp
              </button>
              <p className="text-center text-xs text-[#6E2D40]">
                {BRAND.city} · Estudio privado y domicilio
              </p>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <ScrollProgressBar />
      <header className="pointer-events-none fixed inset-x-0 top-[max(0.5rem,env(safe-area-inset-top))] z-50 px-3 sm:px-6">
        <div
          className={`pointer-events-auto mx-auto flex w-full max-w-6xl items-center justify-between gap-2 rounded-full border transition-all duration-300 backdrop-blur-xl sm:px-4 ${
            scrolled
              ? 'border-[#C27C92]/30 bg-[#FFF9FB]/92 px-2.5 py-1.5 shadow-[0_14px_38px_-16px_rgba(56,26,39,0.28)]'
              : 'border-white/55 bg-[#FFF9FB]/82 px-3 py-1.5 shadow-[0_10px_30px_-16px_rgba(56,26,39,0.22)]'
          } text-[#381A27]`}
        >
          <a
            href="#inicio"
            aria-label={`${BRAND.name} inicio`}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-1.5 ${FOCUS_RING}`}
            onClick={(event) => navigate(event, '#inicio')}
          >
            <img
              src={EDITORIAL_IMAGES.logoKathi}
              alt={BRAND.name}
              width={415}
              height={238}
              className="h-8 w-auto sm:h-9"
            />
          </a>

          <nav aria-label="Navegación principal" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = activeHref === link.href;
                return (
                  <li key={link.href}>
                    <motion.a
                      href={link.href}
                      aria-current={isActive ? 'location' : undefined}
                      className={`group relative isolate flex min-h-11 min-w-11 items-center justify-center rounded-full px-3.5 text-sm font-medium transition-colors lg:px-4 ${
                        isActive ? 'text-[#381A27]' : 'text-[#5B293C] hover:text-[#381A27]'
                      } ${FOCUS_RING}`}
                      whileHover={reduceMotion ? undefined : { y: -1 }}
                      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      onClick={(event) => navigate(event, link.href)}
                    >
                      {isActive && (
                        <motion.span
                          aria-hidden="true"
                          layoutId={reduceMotion ? undefined : 'nav-active-pill'}
                          className="absolute inset-0 -z-10 rounded-full bg-[#F7E4E9]"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        />
                      )}
                      <span>{link.label}</span>
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-3.5 bottom-2 h-px origin-left scale-x-0 bg-[#6E2D40] group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-safe:transition-transform motion-safe:duration-300"
                      />
                    </motion.a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-label={
                soundOn
                  ? 'Silenciar efectos de sonido'
                  : 'Activar efectos de sonido sutiles'
              }
              aria-pressed={soundOn}
              title={soundOn ? 'Sonido activado' : 'Activar micro-sonidos'}
              className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-[3px] rounded-full border border-transparent text-[#6E2D40] transition hover:bg-[#F7E4E9] active:scale-95 aria-pressed:border-[#C27C92]/30 aria-pressed:bg-[#F7E4E9]/80 ${FOCUS_RING}`}
              onClick={() => {
                if (toggleSfx()) playSfx('tap');
              }}
            >
              {SOUND_BARS.map((height, index) => (
                <motion.span
                  key={height}
                  aria-hidden="true"
                  className="w-0.5 rounded-full bg-current"
                  style={{ height }}
                  animate={{
                    scaleY:
                      soundOn && !reduceMotion ? [0.5, 1, 0.65, 0.5] : soundOn ? 0.85 : 0.35,
                  }}
                  transition={
                    soundOn && !reduceMotion
                      ? {
                          duration: 0.95,
                          delay: index * 0.12,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }
                      : { duration: 0.2 }
                  }
                />
              ))}
            </button>

            <button
              type="button"
              className={`min-h-11 min-w-11 cursor-pointer rounded-full bg-[#6E2D40] px-4 text-xs font-semibold text-[#FFF7FA] transition hover:bg-[#381A27] active:scale-[0.97] sm:px-5 sm:text-sm ${FOCUS_RING}`}
              onClick={() => openBooking('navbar')}
            >
              Agendar
            </button>

            <button
              ref={menuTrigger}
              type="button"
              aria-label="Abrir menú de navegación"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? menuId : undefined}
              className={`grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-full text-[#381A27] transition hover:bg-[#F7E4E9] active:scale-95 md:hidden ${FOCUS_RING}`}
              onClick={() => {
                restoreTriggerFocus.current = true;
                playSfx('tap');
                setMenuOpen(true);
              }}
            >
              <Menu size={21} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      {typeof document !== 'undefined' && createPortal(drawer, document.body)}
    </>
  );
}
