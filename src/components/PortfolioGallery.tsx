import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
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
const DECK_PHOTOS = PHOTOS.slice(0, 4);
const POLAROID_ANGLES = [-5, 4, -3, 6];
const FILM_ROWS = [PHOTOS.slice(0, 6), PHOTOS.slice(6, 12)] as const;

const FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: '3d-floral', label: '3D Floral' },
  { value: 'chrome-gold', label: 'Chrome & Gold' },
  { value: 'coquette-arte', label: 'Coquette & Arte' },
] as const;

type Filter = (typeof FILTERS)[number]['value'];
type LightboxSelection = { items: readonly PortfolioItem[]; index: number };

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#70243F]';
const action = `inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#A45D76] bg-[#FFF1F5] px-4 py-2 font-medium text-[#582238] transition hover:bg-[#381A27] hover:text-[#FFF7FA] active:scale-95 ${focusRing}`;

function photoSrcSet(item: PortfolioItem) {
  return (
    [item.src480 && `${item.src480} 480w`, item.src960 && `${item.src960} 960w`]
      .filter(Boolean)
      .join(', ') || undefined
  );
}

const ringItems: CarouselCardItem[] = RING_PHOTOS.map((item) => ({
  id: item.id,
  src: item.src480 ?? item.src960 ?? item.src ?? '',
  srcSet: photoSrcSet(item),
  alt: item.alt,
  title: item.title,
  styleTag: item.styleTag,
}));

function Photo({
  item,
  sizes,
  className,
  expanded = false,
}: {
  item: PortfolioItem;
  sizes: string;
  className: string;
  expanded?: boolean;
}) {
  const src = expanded
    ? item.src960 ?? item.src ?? item.src480 ?? item.poster
    : item.src480 ?? item.src960 ?? item.src ?? item.poster;
  const srcSet = photoSrcSet(item);

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      width={item.width}
      height={item.height}
      alt={item.alt}
      loading={expanded ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      className={className}
    />
  );
}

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
      ([entry]) =>
        setInView(Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.5)),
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
      <div className="relative aspect-[9/14] overflow-hidden rounded-2xl border border-[#D59BAF] bg-gradient-to-br from-[#F2CCD9] to-[#DDA3B8] shadow-[0_18px_40px_-24px_rgba(56,26,39,0.3)]">
        <video
          ref={videoRef}
          src={item.src}
          poster={item.poster}
          width={item.width}
          height={item.height}
          muted
          playsInline
          loop
          preload="none"
          aria-hidden="true"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="h-full w-full object-cover"
        />
        <button
          type="button"
          aria-label={`Ampliar reel: ${item.title}`}
          aria-haspopup="dialog"
          onClick={onOpen}
          className={`absolute inset-0 cursor-pointer rounded-2xl ${focusRing}`}
        />
        <button
          type="button"
          aria-label={`${playing ? 'Pausar' : 'Reproducir'} ${item.title}`}
          aria-pressed={playing}
          disabled={lightboxOpen}
          onClick={togglePlayback}
          className={`${action} absolute right-2.5 bottom-2.5 !px-0 border-white/60 bg-[#381A27]/85 text-[#FFF7FA] hover:bg-[#6E2D40]`}
        >
          {playing ? (
            <Pause size={17} aria-hidden="true" />
          ) : (
            <Play size={17} className="ml-0.5" aria-hidden="true" />
          )}
        </button>
      </div>
      <figcaption className="mt-2.5 text-xs font-medium text-[#522236] sm:text-sm">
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
  const filmstripRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const studioRef = useRef<HTMLDivElement>(null);
  const lookbookRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const swipeRef = useRef<{ id: number; x: number; y: number } | null>(null);

  const [filter, setFilter] = useState<Filter>('all');
  const [deckOrder, setDeckOrder] = useState(0);
  const [lightbox, setLightbox] = useState<LightboxSelection | null>(null);
  const reduced = Boolean(useReducedMotion());

  const { scrollYProgress: filmProgress } = useScroll({
    target: filmstripRef,
    offset: ['start end', 'end start'],
  });
  const filmSpring = useSpring(filmProgress, { stiffness: 90, damping: 24 });
  const firstX = useTransform(filmSpring, [0, 1], ['4%', '-18%']);
  const secondX = useTransform(filmSpring, [0, 1], ['-18%', '4%']);

  const { scrollYProgress: ringProgress } = useScroll({
    target: ringRef,
    offset: ['start end', 'center center'],
  });
  const ringScale = useTransform(ringProgress, [0, 1], [0.92, 1]);
  const ringY = useTransform(ringProgress, [0, 1], [52, 0]);

  const { scrollYProgress: studioProgress } = useScroll({
    target: studioRef,
    offset: ['start end', 'end start'],
  });
  const reelsY = useTransform(studioProgress, [0, 1], [48, -36]);
  const deckY = useTransform(studioProgress, [0, 1], [72, -32]);

  const { scrollYProgress: lookbookProgress } = useScroll({
    target: lookbookRef,
    offset: ['start end', 'end start'],
  });
  const oddY = useTransform(lookbookProgress, [0, 1], [-42, 42]);
  const evenY = useTransform(lookbookProgress, [0, 1], [42, -42]);

  const shown =
    filter === 'all' ? PHOTOS : PHOTOS.filter((item) => item.category === filter);
  const active = lightbox?.items[lightbox.index];
  const isOpen = lightbox !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && dialog && !dialog.open) {
      dialog.showModal();
      closeRef.current?.focus();
    }
  }, [isOpen]);

  function openLightbox(items: readonly PortfolioItem[], index: number) {
    const item = items[index];
    if (!item) return;
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setLightbox({ items, index });
    trackEvent('portfolio_open', { item_id: item.id, category: item.category });
    playSfx('tap');
  }

  function moveLightbox(direction: number) {
    playSfx('whoosh');
    setLightbox((current) => {
      if (!current || current.items.length < 2) return current;
      const count = current.items.length;
      return { ...current, index: (current.index + direction + count) % count };
    });
  }

  function onSwipeEnd(event: PointerEvent<HTMLDivElement>) {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      moveLightbox(dx < 0 ? 1 : -1);
    }
  }

  function bookActiveDesign() {
    if (!active) return;
    dialogRef.current?.close();
    playSfx('confirm');
    trackEvent('portfolio_booking', {
      item_id: active.id,
      category: active.category,
    });
    onOpenBooking({
      notes: `Me gustaría un diseño similar a «${active.title}» (${active.categoryLabel}).`,
    });
  }

  return (
    <section
      id="galeria"
      aria-labelledby="galeria-heading"
      className="scroll-mt-24 overflow-x-clip bg-gradient-to-b from-[#F7E4E9] via-[#FDF2F6] to-[#F5DDE6] py-16 text-[#381A27] sm:py-24"
    >
      <header className="mx-auto mb-9 max-w-6xl px-4 sm:px-8">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#6E2D40]">
          Portafolio · Trabajos reales en Cali
        </p>
        <div id="galeria-heading">
          <MaskedSplitText
            as="h2"
            text="Galería"
            accentText="de diseños"
            className="font-display text-4xl font-medium leading-tight sm:text-6xl"
            accentClassName="italic text-[#6E2D40]"
          />
        </div>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#582238] sm:text-base">
          Desliza para mover la cinta fotográfica, gira el anillo 3D o explora la colección completa.
        </p>
      </header>

      {/* ACT 1 — Scroll-Scrubbed Opposing Dual Photo Filmstrip */}
      <div ref={filmstripRef} className="grid gap-3 overflow-clip py-3 sm:gap-5">
        {FILM_ROWS.map((row, rowIndex) => (
          <motion.div
            key={rowIndex}
            className={`flex gap-3 sm:gap-5 will-change-transform ${
              reduced
                ? 'w-full flex-wrap justify-center px-4'
                : 'relative -left-[14%] w-[145%]'
            }`}
            style={reduced ? undefined : { x: rowIndex === 0 ? firstX : secondX }}
          >
            {row.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Ampliar diseño: ${item.title}`}
                onFocus={(event) => {
                  if (event.currentTarget.matches(':focus-visible')) {
                    event.currentTarget.scrollIntoView({
                      block: 'nearest',
                      inline: 'nearest',
                    });
                  }
                }}
                onClick={() => openLightbox(PHOTOS, PHOTOS.indexOf(item))}
                className={`group relative aspect-[4/5] min-h-11 min-w-11 cursor-pointer overflow-hidden rounded-2xl border border-[#D59BAF]/60 bg-[#EBC1D0] shadow-[0_14px_34px_-18px_rgba(56,26,39,0.35)] ${focusRing} ${
                  reduced ? 'w-[28%] sm:w-[14%]' : 'flex-1'
                }`}
              >
                <Photo
                  item={item}
                  sizes="(min-width: 768px) 25vw, 34vw"
                  className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                />
              </button>
            ))}
          </motion.div>
        ))}
      </div>

      <div className="mx-auto max-w-7xl space-y-20 px-4 pt-16 sm:space-y-28 sm:px-8 sm:pt-24">
        {/* ACT 2 — Warm Rose Interactive 3D Cylindrical Showcase */}
        <div ref={ringRef} className="min-w-0">
          <motion.div
            style={reduced ? undefined : { scale: ringScale, y: ringY }}
            className="overflow-hidden rounded-[2rem] border border-[#D59BAF] bg-gradient-to-br from-[#FBE6ED] via-[#F3D0DD] to-[#E9B8CB] px-3 py-7 shadow-[0_24px_60px_-28px_rgba(56,26,39,0.28)] sm:px-8 sm:py-10 will-change-transform"
          >
            <div className="px-2 text-center sm:text-left">
              <h3 className="font-display text-3xl italic text-[#381A27] sm:text-4xl">
                Diseños destacados en 3D
              </h3>
              <p className="mt-1 text-xs text-[#582238] sm:text-sm">
                Arrastra con el dedo o usa las flechas para recorrer los sets en perspectiva.
              </p>
            </div>
            <div className="mt-4">
              <ThreeDPhotoCarousel
                items={ringItems}
                onSelectItem={(index) => openLightbox(RING_PHOTOS, index)}
              />
            </div>
          </motion.div>
        </div>

        {/* ACT 3 — Reels del estudio + Mesa creativa with Opposing Scroll Parallax */}
        <div
          ref={studioRef}
          className="grid items-start gap-14 pt-4 lg:grid-cols-12 lg:gap-10"
        >
          <motion.div
            className="min-w-0 lg:col-span-5 will-change-transform"
            style={reduced ? undefined : { y: reelsY }}
          >
            <h3 className="font-display text-3xl italic sm:text-4xl">
              Reels del estudio
            </h3>
            <p className="mt-1 mb-5 text-sm text-[#582238]">
              Brillo espejo y relieve 3D en movimiento real.
            </p>
            <div className="grid grid-cols-2 items-start gap-3 sm:gap-5">
              {REELS.map((item, index) => (
                <div
                  key={item.id}
                  className={index === 1 ? 'mt-8 min-w-0' : 'min-w-0'}
                >
                  <ReelPreview
                    item={item}
                    lightboxOpen={isOpen}
                    prefersReducedMotion={reduced}
                    onOpen={() => openLightbox(REELS, index)}
                  />
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            className="min-w-0 lg:col-span-7 will-change-transform"
            style={reduced ? undefined : { y: deckY }}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-3xl italic sm:text-4xl">
                  Mesa creativa
                </h3>
                <p className="mt-1 text-sm text-[#582238]">
                  Arrastra e inclina las postales o tócalas para ampliar.
                </p>
              </div>
              <button
                type="button"
                className={`${action} text-xs sm:text-sm`}
                disabled={DECK_PHOTOS.length < 2}
                onClick={() => {
                  setDeckOrder((order) => order + 1);
                  playSfx('tap');
                }}
              >
                <RotateCcw size={16} aria-hidden="true" />
                Reordenar fotos
              </button>
            </div>

            <div className="overflow-hidden rounded-[2rem] border border-[#D59BAF] bg-[#F0D1DC]/75 p-4 sm:p-6">
              <DraggableCardContainer className="relative grid min-w-0 grid-cols-2 gap-3.5 sm:gap-5">
                {DECK_PHOTOS.map((item, index) => (
                  <DraggableCardBody
                    key={item.id}
                    resetSignal={deckOrder}
                    initialRotate={POLAROID_ANGLES[index]}
                    onCardClick={() => openLightbox(DECK_PHOTOS, index)}
                    className="relative flex !min-h-0 !w-full min-w-0 flex-col !rounded-xl !bg-[#FFFCFD] !p-2 shadow-md sm:!p-2.5"
                  >
                    <button
                      type="button"
                      aria-label={`Ampliar diseño: ${item.title}`}
                      aria-haspopup="dialog"
                      onClick={(event) => {
                        if (event.detail === 0) openLightbox(DECK_PHOTOS, index);
                      }}
                      className={`block w-full cursor-grab text-left active:cursor-grabbing ${focusRing}`}
                    >
                      <Photo
                        item={item}
                        sizes="(min-width: 768px) 220px, 42vw"
                        className="pointer-events-none aspect-square w-full rounded-lg object-cover"
                      />
                      <span className="mt-2 block truncate px-1 text-center font-display text-sm italic text-[#381A27]">
                        {item.title}
                      </span>
                    </button>
                  </DraggableCardBody>
                ))}
              </DraggableCardContainer>
            </div>
          </motion.div>
        </div>

        {/* ACT 4 — Colección completa with Alternating Scroll Parallax + Curtain Unmask */}
        <div id="galeria-lookbook" ref={lookbookRef} className="scroll-mt-24 pt-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D59BAF] pb-2">
            <h3 className="font-display text-3xl italic sm:text-5xl">
              Colección completa
            </h3>
            <div
              role="group"
              aria-label="Filtrar diseños"
              className="flex flex-wrap gap-x-2 gap-y-1 sm:gap-x-4"
            >
              {FILTERS.map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => {
                    playSfx('tap');
                    setFilter(value);
                  }}
                  className={`relative min-h-11 min-w-11 cursor-pointer rounded-md px-2 pb-2 pt-1 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                    filter === value
                      ? 'text-[#381A27]'
                      : 'text-[#6E2D40]/80 hover:text-[#381A27]'
                  } ${focusRing}`}
                >
                  {label}
                  {filter === value && (
                    <motion.span
                      aria-hidden="true"
                      layoutId={reduced ? undefined : 'lookbook-tab-underline'}
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-x-1 -bottom-[9px] h-[2.5px] rounded-full bg-[#6E2D40]"
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div
            data-testid="lookbook-grid"
            className="grid grid-cols-2 gap-x-3 gap-y-5 py-10 md:grid-cols-4 md:gap-x-5"
          >
            {shown.map((item, index) => (
              <motion.div
                key={`${filter}-${item.id}`}
                className="min-w-0 will-change-transform"
                style={reduced ? undefined : { y: index % 2 === 0 ? oddY : evenY }}
              >
                <motion.button
                  type="button"
                  aria-label={`Ampliar diseño: ${item.title}`}
                  onClick={() => openLightbox(shown, index)}
                  initial={
                    reduced
                      ? false
                      : {
                          opacity: 0,
                          y: 36,
                          clipPath: 'inset(14% 0% 0% 0% round 16px)',
                        }
                  }
                  whileInView={{
                    opacity: 1,
                    y: 0,
                    clipPath: 'inset(0% 0% 0% 0% round 16px)',
                  }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{
                    duration: reduced ? 0 : 0.48,
                    delay: reduced ? 0 : (index % 4) * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`group block min-h-11 w-full cursor-pointer overflow-hidden rounded-2xl border border-[#DFBAC8] bg-[#FFF8FA] text-left shadow-[0_14px_34px_-20px_rgba(56,26,39,0.28)] ${focusRing}`}
                >
                  <div className="aspect-[4/5] overflow-hidden bg-[#EBC1D0]">
                    <Photo
                      item={item}
                      sizes="(min-width: 768px) 25vw, 50vw"
                      className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                    />
                  </div>
                  <span className="block break-words px-3 pb-3 pt-2.5 text-xs font-semibold text-[#381A27] sm:text-sm">
                    {item.title}
                  </span>
                </motion.button>
              </motion.div>
            ))}
          </div>
          {shown.length === 0 && (
            <p role="status">No hay diseños en esta categoría.</p>
          )}
        </div>
      </div>

      {/* Native <dialog closedby="any"> Lightbox */}
      <dialog
        {...({ closedby: 'any' } as Record<string, unknown>)}
        ref={dialogRef}
        aria-labelledby="galeria-lightbox-heading"
        onClose={() => {
          setLightbox(null);
          swipeRef.current = null;
          const opener = openerRef.current;
          openerRef.current = null;
          if (document.activeElement === document.body) {
            opener?.focus({ preventScroll: true });
          }
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          ) {
            event.currentTarget.close();
          }
        }}
        onKeyDown={(event) => {
          if (event.target instanceof HTMLVideoElement) return;
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            moveLightbox(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto rounded-3xl border border-[#D59BAF] bg-gradient-to-br from-[#FFF1F5] to-[#F3D3DF] p-0 text-[#381A27] shadow-2xl backdrop:bg-[#240D18]/80 backdrop:backdrop-blur-md"
      >
        {active && lightbox && (
          <div className="grid gap-3 p-3.5 sm:gap-4 sm:p-5">
            <div className="flex min-w-0 items-center justify-between gap-3">
              <div aria-live="polite" aria-atomic="true" className="min-w-0">
                <p className="text-xs font-semibold text-[#6E2D40]">
                  {active.categoryLabel} · {lightbox.index + 1} de{' '}
                  {lightbox.items.length}
                </p>
                <h3
                  id="galeria-lightbox-heading"
                  className="break-words font-display text-2xl italic sm:text-3xl"
                >
                  {active.title}
                </h3>
              </div>
              <button
                ref={closeRef}
                type="button"
                aria-label="Cerrar vista ampliada"
                onClick={() => dialogRef.current?.close()}
                className={`${action} shrink-0 !px-0`}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div
              className="flex touch-pan-y justify-center overflow-hidden rounded-2xl bg-[#1E0A14]"
              onPointerDown={(event) => {
                if (event.pointerType !== 'touch' || !event.isPrimary) return;
                swipeRef.current = {
                  id: event.pointerId,
                  x: event.clientX,
                  y: event.clientY,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerUp={onSwipeEnd}
              onPointerCancel={() => {
                swipeRef.current = null;
              }}
            >
              {active.type === 'video' ? (
                <video
                  key={active.id}
                  src={active.src}
                  poster={active.poster}
                  aria-label={active.alt || active.title}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-[58dvh] max-w-full object-contain"
                />
              ) : (
                <Photo
                  key={active.id}
                  item={active}
                  expanded
                  sizes="(min-width: 768px) 720px, 92vw"
                  className="mx-auto block max-h-[58dvh] w-full select-none object-contain"
                />
              )}
            </div>

            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-stretch gap-2">
              <button
                type="button"
                aria-label="Diseño anterior"
                disabled={lightbox.items.length < 2}
                onClick={() => moveLightbox(-1)}
                className={`${action} !px-0 disabled:opacity-50`}
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={bookActiveDesign}
                className="min-h-11 cursor-pointer rounded-full bg-[#6E2D40] px-4 text-center text-sm font-semibold text-[#FFF7FA] transition hover:bg-[#381A27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
              >
                Quiero un diseño similar por WhatsApp
              </button>
              <button
                type="button"
                aria-label="Siguiente diseño"
                disabled={lightbox.items.length < 2}
                onClick={() => moveLightbox(1)}
                className={`${action} !px-0 disabled:opacity-50`}
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
