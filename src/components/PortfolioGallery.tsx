import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  ThreeDPhotoCarousel,
  type CarouselCardItem,
} from '@/components/ui/3d-carousel';
import {
  DraggableCardBody,
  DraggableCardContainer,
} from '@/components/ui/draggable-card';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import { PORTFOLIO_ITEMS } from '@/data/portfolio';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset, PortfolioItem } from '@/types/kathi';

const PHOTOS = PORTFOLIO_ITEMS.filter((item) => item.type === 'image');
const RING_PHOTOS = PHOTOS.slice(0, 10);
const REELS = PORTFOLIO_ITEMS.filter((item) => item.type === 'video' && item.src).slice(
  0,
  2,
);
const DECK = PHOTOS.slice(0, 4);
const POLAROID_ANGLES = [-5, 4, -3, 6];

const FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: '3d-floral', label: '3D Floral' },
  { id: 'chrome-gold', label: 'Chrome & Gold' },
  { id: 'coquette-arte', label: 'Coquette & Arte' },
] as const;

type Filter = (typeof FILTERS)[number]['id'];
type LightboxSelection = { items: readonly PortfolioItem[]; index: number };

const iconButton =
  'inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#DDBFCB] bg-[#FFF8FA] text-[#482333] transition hover:bg-[#381A27] hover:text-[#FFF7FA] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40] disabled:opacity-60';

function photoSrcSet(item: PortfolioItem) {
  return (
    [item.src480 && `${item.src480} 480w`, item.src960 && `${item.src960} 960w`]
      .filter(Boolean)
      .join(', ') || undefined
  );
}

const ringItems: CarouselCardItem[] = RING_PHOTOS.map((item) => ({
  id: item.id,
  src: item.src960 || item.src480 || item.src || '',
  srcSet: photoSrcSet(item),
  alt: item.alt,
  title: item.title,
  styleTag: item.styleTag,
}));

function ReelPreview({
  item,
  lightboxOpen,
  prefersReducedMotion,
  onOpen,
}: {
  item: PortfolioItem;
  lightboxOpen: boolean;
  prefersReducedMotion: boolean;
  onOpen: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [intent, setIntent] = useState<'auto' | 'play' | 'pause'>('auto');

  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.5)),
      { threshold: 0.5 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const shouldPlay =
      !lightboxOpen &&
      (intent === 'play' || (intent === 'auto' && inView && !prefersReducedMotion));

    if (shouldPlay) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [inView, intent, lightboxOpen, prefersReducedMotion]);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video || lightboxOpen) return;
    playSfx('tap');
    if (video.paused) {
      setIntent('play');
      void video.play().catch(() => {});
    } else {
      setIntent('pause');
      video.pause();
    }
  }

  return (
    <figure className="min-w-0">
      <div className="relative aspect-[9/14] overflow-hidden rounded-2xl border border-[#E4C8D2] bg-[#F1DFE6] shadow-[0_18px_40px_-24px_rgba(56,26,39,0.28)]">
        <video
          ref={videoRef}
          aria-hidden="true"
          className="h-full w-full object-cover"
          src={item.src}
          poster={item.poster}
          width={item.width}
          height={item.height}
          preload="none"
          muted
          loop
          playsInline
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
        <button
          type="button"
          aria-label={`Ampliar reel: ${item.title}`}
          aria-haspopup="dialog"
          onClick={onOpen}
          className="absolute inset-0 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
        />
        <button
          type="button"
          className={`${iconButton} absolute right-2.5 bottom-2.5 border-white/60 bg-[#381A27]/85 text-[#FFF7FA] hover:bg-[#6E2D40]`}
          aria-label={`${playing ? 'Pausar' : 'Reproducir'}: ${item.title}`}
          aria-pressed={playing}
          disabled={lightboxOpen}
          onClick={togglePlayback}
        >
          {playing ? (
            <Pause size={17} aria-hidden="true" />
          ) : (
            <Play size={17} className="ml-0.5" aria-hidden="true" />
          )}
        </button>
      </div>
      <figcaption className="mt-2.5 break-words text-xs font-medium text-[#593443] sm:text-sm">
        {item.title}
      </figcaption>
    </figure>
  );
}

export function PortfolioGallery({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [filter, setFilter] = useState<Filter>('all');
  const [deckVersion, setDeckVersion] = useState(0);
  const [selection, setSelection] = useState<LightboxSelection | null>(null);
  const showcaseRef = useRef<HTMLDivElement>(null);
  const studioRef = useRef<HTMLDivElement>(null);
  const collectionRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const { scrollYProgress: showcaseProgress } = useScroll({
    target: showcaseRef,
    offset: ['start end', 'start 0.55'],
  });
  const showcaseY = useTransform(showcaseProgress, [0, 1], [44, 0]);
  const showcaseOpacity = useTransform(showcaseProgress, [0, 1], [0.35, 1]);

  const { scrollYProgress: studioProgress } = useScroll({
    target: studioRef,
    offset: ['start end', 'end start'],
  });
  const reelsY = useTransform(studioProgress, [0, 1], [36, -24]);
  const deckY = useTransform(studioProgress, [0, 1], [54, -20]);

  const { scrollYProgress: collectionProgress } = useScroll({
    target: collectionRef,
    offset: ['start end', 'end start'],
  });
  const oddY = useTransform(collectionProgress, [0, 1], [-30, 30]);
  const evenY = useTransform(collectionProgress, [0, 1], [30, -30]);

  const visiblePhotos =
    filter === 'all' ? PHOTOS : PHOTOS.filter((item) => item.category === filter);
  const activeItem = selection?.items[selection.index];
  const lightboxOpen = Boolean(activeItem);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (lightboxOpen && dialog && !dialog.open) dialog.showModal();
  }, [lightboxOpen]);

  function openLightbox(items: readonly PortfolioItem[], index: number) {
    const item = items[index];
    if (!item) return;
    if (!dialogRef.current?.open) {
      triggerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    setSelection({ items, index });
    playSfx('tap');
    trackEvent('portfolio_open', { item_id: item.id, category: item.category });
  }

  function navigateLightbox(direction: number) {
    playSfx('whoosh');
    setSelection((current) => {
      if (!current || current.items.length < 2) return current;
      const index =
        (current.index + direction + current.items.length) % current.items.length;
      return { ...current, index };
    });
  }

  function clearLightbox() {
    touchStart.current = null;
    setSelection(null);
    triggerRef.current?.focus({ preventScroll: true });
    triggerRef.current = null;
  }

  function selectFilter(nextFilter: Filter) {
    if (nextFilter === filter) return;
    setFilter(nextFilter);
    playSfx('tap');
    trackEvent('portfolio_filter', { category: nextFilter });
  }

  function bookDesign(item: PortfolioItem) {
    dialogRef.current?.close();
    clearLightbox();
    playSfx('confirm');
    trackEvent('portfolio_booking', { item_id: item.id, category: item.category });
    onOpenBooking({
      notes: `Me gustaría un diseño similar a «${item.title}» (${item.categoryLabel}).`,
    });
  }

  return (
    <section
      id="galeria"
      aria-labelledby="galeria-heading"
      className="scroll-mt-20 overflow-x-clip bg-gradient-to-b from-[#FFF8FA] via-[#FAF0F4] to-[#FFF8FA] py-16 text-[#381A27] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        <header className="mb-10 max-w-2xl sm:mb-14">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#6E2D40]">
            Portafolio · Trabajos reales en Cali
          </p>
          <div id="galeria-heading">
            <MaskedSplitText
              as="h2"
              text="Galería"
              accentText="de diseños"
              className="font-display text-4xl font-medium leading-tight text-[#381A27] sm:text-6xl"
              accentClassName="italic text-[#6E2D40]"
            />
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#5B293C] sm:text-base">
            Explora acabados, texturas y detalles hechos a mano para inspirar tu próxima cita.
          </p>
        </header>

        {/* Act 1 — Cleanly Framed 3D Interactive Showcase */}
        <div ref={showcaseRef}>
          <motion.div
            style={
              prefersReducedMotion
                ? undefined
                : { y: showcaseY, opacity: showcaseOpacity }
            }
            className="relative min-w-0 overflow-hidden rounded-[2rem] border border-[#E8D1DA] bg-[#FFFCFD] px-3 py-6 shadow-[0_20px_52px_-28px_rgba(56,26,39,0.2)] sm:px-8 sm:py-9 will-change-transform"
          >
            <div className="px-2 text-center sm:text-left">
              <h3 className="font-display text-2xl italic text-[#381A27] sm:text-3xl">
                Diseños destacados
              </h3>
              <p className="mt-1 text-xs text-[#6B3A4E] sm:text-sm">
                Arrastra o usa las flechas para recorrer los sets en perspectiva.
              </p>
            </div>
            <div className="mt-4 min-w-0">
              <ThreeDPhotoCarousel
                items={ringItems}
                onSelectItem={(index) => openLightbox(RING_PHOTOS, index)}
              />
            </div>
          </motion.div>
        </div>

        {/* Act 2 — Studio Reels + Mesa Creativa with Opposing Scroll Parallax */}
        <div
          ref={studioRef}
          className="grid min-w-0 items-start gap-x-10 gap-y-14 py-16 sm:py-24 lg:grid-cols-12"
        >
          <motion.div
            className="min-w-0 lg:col-span-5 will-change-transform"
            style={prefersReducedMotion ? undefined : { y: reelsY }}
          >
            <h3 className="font-display text-3xl italic text-[#381A27]">
              Reels del estudio
            </h3>
            <p className="mt-1 mb-5 text-sm text-[#5B293C]">
              Brillo espejo y relieve 3D en movimiento real.
            </p>
            <div className="grid grid-cols-2 items-start gap-3 sm:gap-5">
              {REELS.map((item, index) => (
                <div
                  key={item.id}
                  className={index === 1 ? 'min-w-0 pt-8 sm:pt-10' : 'min-w-0'}
                >
                  <ReelPreview
                    item={item}
                    lightboxOpen={lightboxOpen}
                    prefersReducedMotion={prefersReducedMotion}
                    onOpen={() => openLightbox(REELS, index)}
                  />
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            className="min-w-0 lg:col-span-7 will-change-transform"
            style={prefersReducedMotion ? undefined : { y: deckY }}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-3xl italic text-[#381A27]">
                  Mesa creativa
                </h3>
                <p className="mt-1 text-sm text-[#5B293C]">
                  Arrastra las postales o tócalas para ver el detalle.
                </p>
              </div>
              <button
                type="button"
                className={`${iconButton} gap-2 px-4 text-xs font-semibold sm:text-sm`}
                onClick={() => {
                  setDeckVersion((version) => version + 1);
                  playSfx('tap');
                }}
              >
                <RotateCcw size={15} aria-hidden="true" />
                Reordenar fotos
              </button>
            </div>
            <div className="overflow-hidden rounded-[2rem] border border-[#E4CAD5] bg-[#F5E6EC]/85 p-4 sm:p-6">
              <DraggableCardContainer className="relative grid min-w-0 grid-cols-2 gap-3.5 sm:gap-5">
                {DECK.map((item, index) => (
                  <DraggableCardBody
                    key={item.id}
                    resetSignal={deckVersion}
                    initialRotate={POLAROID_ANGLES[index]}
                    onCardClick={() => openLightbox(DECK, index)}
                    className="relative flex !min-h-0 !w-full min-w-0 flex-col !rounded-xl !bg-[#FFFCFD] !p-2 shadow-md sm:!p-2.5"
                  >
                    <button
                      type="button"
                      aria-label={`Ampliar diseño: ${item.title}`}
                      aria-haspopup="dialog"
                      onClick={(event) => {
                        if (event.detail === 0) openLightbox(DECK, index);
                      }}
                      className="block w-full cursor-grab text-left active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
                    >
                      <img
                        src={item.src480 || item.src960 || item.src}
                        srcSet={photoSrcSet(item)}
                        sizes="(min-width: 640px) 240px, 42vw"
                        alt={item.alt}
                        width={item.width}
                        height={item.height}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className="pointer-events-none aspect-square w-full rounded-lg object-cover"
                      />
                      <span className="mt-2 block line-clamp-1 px-1 text-center font-display text-sm italic text-[#381A27]">
                        {item.title}
                      </span>
                    </button>
                  </DraggableCardBody>
                ))}
              </DraggableCardContainer>
            </div>
          </motion.div>
        </div>

        {/* Act 3 — Complete Portfolio Lookbook with Opposing Scroll Parallax */}
        <div ref={collectionRef}>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4C8D2] pb-2">
            <h3 className="font-display text-3xl italic text-[#381A27] sm:text-4xl">
              Colección completa
            </h3>
            <div
              role="tablist"
              aria-label="Filtrar diseños"
              className="flex flex-wrap gap-x-3 gap-y-1 sm:gap-x-5"
            >
              {FILTERS.map((tab, index) => (
                <button
                  key={tab.id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  id={`lookbook-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  aria-controls="galeria-lookbook"
                  tabIndex={filter === tab.id ? 0 : -1}
                  className={`relative min-h-11 cursor-pointer px-2 text-xs font-semibold transition-colors sm:text-sm focus-visible:outline-2 focus-visible:outline-[#6E2D40] ${
                    filter === tab.id
                      ? 'text-[#381A27]'
                      : 'text-[#6E2D40]/75 hover:text-[#381A27]'
                  }`}
                  onClick={() => selectFilter(tab.id)}
                  onKeyDown={(event) => {
                    const last = FILTERS.length - 1;
                    let next = index;
                    switch (event.key) {
                      case 'ArrowLeft':
                        next = (index + last) % FILTERS.length;
                        break;
                      case 'ArrowRight':
                        next = (index + 1) % FILTERS.length;
                        break;
                      case 'Home':
                        next = 0;
                        break;
                      case 'End':
                        next = last;
                        break;
                      default:
                        return;
                    }
                    event.preventDefault();
                    selectFilter(FILTERS[next].id);
                    tabRefs.current[next]?.focus();
                  }}
                >
                  {tab.label}
                  {filter === tab.id && (
                    <motion.span
                      layoutId="lookbook-tab-underline"
                      className="absolute inset-x-1 -bottom-[9px] h-[2.5px] rounded-full bg-[#6E2D40]"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 450, damping: 32 }
                      }
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div
            id="galeria-lookbook"
            data-testid="lookbook-grid"
            role="tabpanel"
            aria-labelledby={`lookbook-tab-${filter}`}
            className="grid min-w-0 grid-cols-2 items-start gap-3 py-10 sm:gap-5 md:grid-cols-4"
          >
            {visiblePhotos.length === 0 && (
              <p className="col-span-full text-[#654051]">
                Todavía no hay diseños en esta categoría.
              </p>
            )}
            {visiblePhotos.map((item, index) => (
              <motion.div
                key={`${filter}-${item.id}`}
                className="min-w-0 will-change-transform"
                style={
                  prefersReducedMotion
                    ? undefined
                    : { y: index % 2 === 0 ? oddY : evenY }
                }
              >
                <motion.button
                  type="button"
                  aria-label={`Ampliar diseño: ${item.title}`}
                  onClick={() => openLightbox(visiblePhotos, index)}
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, y: 32, scale: 0.96 }
                  }
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.42,
                    delay: prefersReducedMotion ? 0 : (index % 4) * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="group block min-h-11 w-full cursor-pointer overflow-hidden rounded-2xl border border-[#E8D1DA] bg-[#FFFCFD] text-left shadow-[0_14px_34px_-22px_rgba(56,26,39,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
                >
                  <div className="aspect-square overflow-hidden bg-[#F1DFE6]">
                    <img
                      src={item.src480 || item.src960 || item.src}
                      srcSet={photoSrcSet(item)}
                      sizes="(min-width: 768px) 24vw, 48vw"
                      alt={item.alt}
                      width={item.width}
                      height={item.height}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                    />
                  </div>
                  <div className="space-y-0.5 px-3 py-2.5 sm:px-3.5 sm:py-3">
                    <p className="break-words text-[11px] font-semibold tracking-wide text-[#794057] uppercase">
                      {item.categoryLabel}
                    </p>
                    <h4 className="break-words text-xs font-medium text-[#381A27] sm:text-sm">
                      {item.title}
                    </h4>
                  </div>
                </motion.button>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Native <dialog closedby="any"> Lightbox */}
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, unknown>)}
        aria-labelledby="portfolio-lightbox-title"
        onClose={() => {
          if (selection) clearLightbox();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onKeyDown={(event) => {
          if (event.target instanceof HTMLVideoElement) return;
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            navigateLightbox(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-[#E8D1DA] bg-[#FFFCFD] p-0 text-[#381A27] shadow-2xl backdrop:bg-[#240D18]/80 backdrop:backdrop-blur-md"
      >
        {activeItem && selection && (
          <div className="min-w-0 p-4 sm:p-6">
            <header className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0" aria-live="polite">
                <p className="text-xs font-semibold text-[#794057]">
                  {activeItem.categoryLabel} · {selection.index + 1} de{' '}
                  {selection.items.length}
                </p>
                <h3
                  id="portfolio-lightbox-title"
                  className="mt-1 break-words font-display text-2xl italic leading-tight sm:text-3xl"
                >
                  {activeItem.title}
                </h3>
              </div>
              <button
                type="button"
                autoFocus
                className={iconButton}
                aria-label="Cerrar vista ampliada"
                onClick={() => dialogRef.current?.close()}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <div
              className="flex touch-pan-y justify-center overflow-hidden rounded-xl bg-[#1E0A14]"
              onTouchStart={(event) => {
                const touch = event.touches[0];
                touchStart.current =
                  event.touches.length === 1 && touch
                    ? { x: touch.clientX, y: touch.clientY }
                    : null;
              }}
              onTouchCancel={() => {
                touchStart.current = null;
              }}
              onTouchEnd={(event) => {
                const start = touchStart.current;
                touchStart.current = null;
                const touch = event.changedTouches[0];
                if (!start || !touch) return;
                const dx = touch.clientX - start.x;
                const dy = touch.clientY - start.y;
                if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                  navigateLightbox(dx < 0 ? 1 : -1);
                }
              }}
            >
              {activeItem.type === 'video' ? (
                <video
                  key={activeItem.id}
                  src={activeItem.src}
                  poster={activeItem.poster}
                  aria-label={activeItem.alt || activeItem.title}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-[55dvh] max-w-full object-contain"
                />
              ) : (
                <img
                  key={activeItem.id}
                  src={activeItem.src960 || activeItem.src || activeItem.src480}
                  srcSet={photoSrcSet(activeItem)}
                  sizes="(min-width: 800px) 728px, 90vw"
                  alt={activeItem.alt}
                  width={activeItem.width}
                  height={activeItem.height}
                  className="h-auto max-h-[55dvh] w-full object-contain"
                />
              )}
            </div>
            <footer className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  className={iconButton}
                  aria-label="Diseño anterior"
                  disabled={selection.items.length < 2}
                  onClick={() => navigateLightbox(-1)}
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={iconButton}
                  aria-label="Siguiente diseño"
                  disabled={selection.items.length < 2}
                  onClick={() => navigateLightbox(1)}
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                className="min-h-11 max-w-full cursor-pointer rounded-full bg-[#6E2D40] px-5 py-2.5 text-sm font-semibold text-[#FFF7FA] transition hover:bg-[#381A27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
                onClick={() => bookDesign(activeItem)}
              >
                Quiero un diseño similar por WhatsApp
              </button>
            </footer>
          </div>
        )}
      </dialog>
    </section>
  );
}
