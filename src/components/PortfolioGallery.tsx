import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type SyntheticEvent,
} from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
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
const REELS = PORTFOLIO_ITEMS.filter(
  (item) => item.type === 'video' && item.src,
).slice(0, 2);
const FILM_ROWS = [PHOTOS.slice(0, 6), PHOTOS.slice(6, 12)] as const;
const RING_PHOTOS = PHOTOS.slice(0, 10);
const TABLE_PHOTOS = PHOTOS.slice(0, 4);
const POLAROID_ANGLES = [-5, 4, -3, 6];

const FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: '3d-floral', label: 'Relieve Floral' },
  { value: 'chrome-gold', label: 'Chrome & Gold' },
  { value: 'coquette-arte', label: 'Coquette & Arte' },
] as const;

type Filter = (typeof FILTERS)[number]['value'];
type Selection = { items: readonly PortfolioItem[]; index: number };

const ICON_BUTTON =
  'inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-[#FFF8FA] text-[#542D40] ring-1 ring-inset ring-[#D7A9BC] transition-colors hover:bg-[#381A27] hover:text-[#FFF8FA] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#823B5D] disabled:opacity-40';

function photoSource(item: PortfolioItem) {
  return item.src960 ?? item.src480 ?? item.src;
}

function photoSrcSet(item: PortfolioItem) {
  return (
    [item.src480 && `${item.src480} 480w`, item.src960 && `${item.src960} 960w`]
      .filter(Boolean)
      .join(', ') || undefined
  );
}

const ringItems: CarouselCardItem[] = RING_PHOTOS.map((item) => ({
  id: item.id,
  src: item.src480 ?? photoSource(item) ?? '',
  srcSet: photoSrcSet(item),
  alt: item.alt,
  title: item.title,
  styleTag: item.styleTag,
  width: item.width,
  height: item.height,
}));

function Photo({
  item,
  sizes,
  className,
}: {
  item: PortfolioItem;
  sizes: string;
  className: string;
}) {
  return (
    <img
      src={item.src480 ?? photoSource(item)}
      srcSet={photoSrcSet(item)}
      sizes={sizes}
      alt={item.alt}
      width={item.width}
      height={item.height}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={className}
    />
  );
}

function Filmstrip({
  onSelectPhoto,
}: {
  onSelectPhoto: (index: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useMotionReduced();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const firstX = useTransform(smooth, [0, 1], ['3%', '-20%']);
  const secondX = useTransform(smooth, [0, 1], ['-20%', '3%']);

  return (
    <div ref={ref} className="grid gap-3 overflow-clip py-2 sm:gap-5">
      {FILM_ROWS.map((row, rowIndex) => (
        <motion.div
          key={rowIndex}
          style={reducedMotion ? undefined : { x: rowIndex === 0 ? firstX : secondX }}
          className={`flex gap-3 sm:gap-5 will-change-transform ${
            reducedMotion
              ? 'w-full flex-wrap justify-center px-4'
              : 'relative -left-[12%] w-[142%]'
          }`}
        >
          {row.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Ampliar diseño: ${item.title}`}
              onMouseEnter={() => playSfx('hover')}
              onClick={() => onSelectPhoto(PHOTOS.indexOf(item))}
              className={`group aspect-[4/5] min-h-11 min-w-11 cursor-pointer overflow-hidden rounded-2xl border border-[#D7A9BC]/70 bg-[#FFF8FA] shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40] ${
                reducedMotion ? 'w-[28%] sm:w-[14%]' : 'flex-1'
              }`}
            >
              <Photo
                item={item}
                sizes="(max-width: 640px) 32vw, 22vw"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </button>
          ))}
        </motion.div>
      ))}
    </div>
  );
}

function ReelPreview({
  item,
  index,
  lightboxOpen,
  reducedMotion,
  onOpen,
}: {
  item: PortfolioItem;
  index: number;
  lightboxOpen: boolean;
  reducedMotion: boolean;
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
      (intent === 'play' || (intent === 'auto' && inView && !reducedMotion));
    if (shouldPlay) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [inView, intent, lightboxOpen, reducedMotion]);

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
    <figure className={index === 1 ? 'min-w-0 pt-8 sm:pt-12' : 'min-w-0'}>
      <div className="relative aspect-[9/14] overflow-hidden rounded-2xl border border-[#D7A9BC] bg-[#542D40] shadow-[0_18px_38px_-22px_rgba(56,26,39,0.34)]">
        <video
          ref={videoRef}
          src={item.src}
          poster={item.poster}
          width={item.width}
          height={item.height}
          aria-hidden="true"
          muted
          loop
          playsInline
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="size-full object-cover"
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
          onClick={togglePlayback}
          disabled={lightboxOpen}
          aria-pressed={playing}
          aria-label={`${playing ? 'Pausar' : 'Reproducir'} ${item.title}`}
          className={`${ICON_BUTTON} absolute right-2.5 bottom-2.5 bg-[#381A27]/88 text-[#FFF8FA] ring-white/50 hover:bg-[#6E2D40]`}
        >
          {playing ? (
            <Pause size={17} aria-hidden="true" />
          ) : (
            <Play size={17} className="ml-0.5" aria-hidden="true" />
          )}
        </button>
      </div>
      <figcaption className="mt-2.5 break-words text-xs font-medium text-[#542D40] sm:text-sm">
        {item.title}
      </figcaption>
    </figure>
  );
}

function CreativeTable({
  onSelect,
}: {
  onSelect: (index: number) => void;
}) {
  const [revision, setRevision] = useState(0);

  return (
    <div className="min-w-0">
      <div
        data-reveal=""
        className="mb-5 flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <h3 className="font-display text-3xl italic tracking-tight sm:text-4xl">
            Mesa creativa
          </h3>
          <p className="mt-1 text-sm text-[#6B3A4E]">
            Arrastra las postales o tócalas para abrir la vista ampliada.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            playSfx('whoosh');
            setRevision((value) => value + 1);
          }}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[#FFF8FA] px-4 text-xs font-semibold text-[#542D40] ring-1 ring-inset ring-[#D7A9BC] transition hover:bg-[#381A27] hover:text-[#FFF8FA] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#823B5D] sm:text-sm"
        >
          <RotateCcw size={16} aria-hidden="true" />
          Reordenar fotos
        </button>
      </div>

      <div data-reveal="" className="overflow-hidden rounded-[2rem] border border-[#D7A9BC] bg-[#EED1DD] p-4 sm:p-6">
        <DraggableCardContainer className="relative grid min-w-0 grid-cols-2 gap-3.5 sm:gap-5">
          {TABLE_PHOTOS.map((item, index) => (
            <DraggableCardBody
              key={item.id}
              resetSignal={revision}
              initialRotate={POLAROID_ANGLES[index]}
              onCardClick={() => onSelect(index)}
              className="relative flex !min-h-0 !w-full min-w-0 flex-col !rounded-xl !bg-[#FFF8FA] !p-2 shadow-md sm:!p-2.5"
            >
              <button
                type="button"
                aria-label={`Ampliar diseño: ${item.title}`}
                aria-haspopup="dialog"
                onClick={(event) => {
                  if (event.detail === 0) onSelect(index);
                }}
                className="block w-full cursor-grab text-left active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
              >
                <Photo
                  item={item}
                  sizes="(max-width: 767px) 44vw, 230px"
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
    </div>
  );
}

export function PortfolioGallery({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const lookbookRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const closingRef = useRef(false);
  const pendingPresetRef = useRef<BookingPreset | null>(null);
  const backdropPointerRef = useRef(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [selection, setSelection] = useState<Selection | null>(null);
  const reducedMotion = useMotionReduced();

  const { scrollYProgress: lookbookProgress } = useScroll({
    target: lookbookRef,
    offset: ['start end', 'end start'],
  });
  const oddY = useTransform(lookbookProgress, [0, 1], [-32, 32]);
  const evenY = useTransform(lookbookProgress, [0, 1], [32, -32]);

  const visibleItems =
    filter === 'all'
      ? PHOTOS
      : PHOTOS.filter((item) => item.category === filter);
  const selectedItem = selection?.items[selection.index];

  useEffect(() => {
    if (selection && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, [selection]);

  function openLightbox(items: readonly PortfolioItem[], index: number) {
    const item = items[index];
    if (!item || closingRef.current || dialogRef.current?.open) return;

    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    playSfx('open');
    setSelection({ items, index });
    trackEvent('portfolio_open', { item_id: item.id, category: item.category });
  }

  function requestClose() {
    if (!dialogRef.current?.open || closingRef.current) return;

    closingRef.current = true;
    touchStartRef.current = null;
    dialogRef.current.querySelector('video')?.pause();
    playSfx('close');
    setSelection(null);
    if (reducedMotion && dialogRef.current.open) {
      dialogRef.current.close();
    }
  }

  function finishClose() {
    const dialog = dialogRef.current;
    if (closingRef.current && dialog?.open) dialog.close();
  }

  function handleNativeClose() {
    if (dialogRef.current?.open) return;

    if (!closingRef.current) playSfx('close');
    closingRef.current = false;
    touchStartRef.current = null;
    backdropPointerRef.current = false;
    setSelection(null);

    const trigger = returnFocusRef.current;
    returnFocusRef.current = null;
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });

    if (pendingPresetRef.current) {
      const nextPreset = pendingPresetRef.current;
      pendingPresetRef.current = null;
      onOpenBooking(nextPreset);
    }
  }

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    requestClose();
  }

  function step(direction: -1 | 1) {
    if (!selection || selection.items.length < 2 || closingRef.current) return;
    dialogRef.current?.querySelector('video')?.pause();
    playSfx('whoosh');
    setSelection((current) => {
      if (!current) return current;
      const count = current.items.length;
      return {
        ...current,
        index: (current.index + direction + count) % count,
      };
    });
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    touchStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      id: event.pointerId,
    };
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = touchStartRef.current;
    if (!start || start.id !== event.pointerId) return;
    touchStartRef.current = null;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.abs(x) >= 56 && Math.abs(x) > Math.abs(y) * 1.35) {
      step(x < 0 ? 1 : -1);
    }
  }

  return (
    <section
      id="galeria"
      aria-labelledby="galeria-heading"
      className="relative isolate scroll-mt-24 overflow-x-clip bg-[#F6E2EA] py-16 text-[#381A27] sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] bg-[radial-gradient(ellipse_at_50%_0%,#FFF4F8_0%,transparent_72%)]"
      />

      <header
        data-reveal=""
        className="mx-auto mb-9 max-w-6xl px-4 sm:px-8"
      >
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#6E2D40]">
          Portafolio · Trabajos reales en Cali
        </p>
        <div id="galeria-heading">
          <MaskedSplitText
            as="h2"
            text="Galería"
            accentText="de diseños"
            className="font-display text-4xl font-medium leading-tight tracking-tight sm:text-6xl"
            accentClassName="italic text-[#6E2D40]"
          />
        </div>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#582238] sm:text-base">
          Desliza para mover la cinta fotográfica, gira el carrusel interactivo o abre cualquier set en detalle.
        </p>
      </header>

      {/* ACT 1 — Scroll-Scrubbed Opposing Dual Photo Filmstrip */}
      <Filmstrip onSelectPhoto={(index) => openLightbox(PHOTOS, index)} />

      <div className="mx-auto max-w-7xl space-y-20 px-4 pt-16 sm:space-y-24 sm:px-8 sm:pt-20">
        {/* ACT 2 — Interactive Cylindrical Showcase */}
        <section aria-labelledby="galeria-ring-heading">
          <div data-reveal="" className="mb-5">
            <h3
              id="galeria-ring-heading"
              className="font-display text-3xl italic tracking-tight sm:text-4xl"
            >
              Carrusel interactivo en relieve
            </h3>
            <p className="mt-1 text-sm text-[#6B3A4E]">
              Arrastra con el dedo o usa las flechas para recorrer los sets.
            </p>
          </div>
          <div data-reveal="" className="min-w-0 overflow-hidden rounded-[2rem] border border-[#D7A9BC] bg-[#EED1DD]/90 px-3 py-6 sm:px-6 sm:py-8">
            <ThreeDPhotoCarousel
              items={ringItems}
              onSelectItem={(index) => openLightbox(RING_PHOTOS, index)}
            />
          </div>
        </section>

        {/* ACT 3 — Reels + Mesa Creativa */}
        <section
          aria-labelledby="galeria-reels-heading"
          className="grid items-start gap-12 lg:grid-cols-12 lg:gap-10"
        >
          <div className="min-w-0 lg:col-span-5">
            <header data-reveal="" className="mb-5 space-y-1">
              <h3
                id="galeria-reels-heading"
                className="font-display text-3xl italic tracking-tight sm:text-4xl"
              >
                Reels del estudio
              </h3>
              <p className="text-sm text-[#6B3A4E]">
                Brillo espejo y relieve escultórico en movimiento real.
              </p>
            </header>
            <div data-reveal-stagger="" className="grid grid-cols-2 gap-3 sm:gap-5">
              {REELS.map((item, index) => (
                <ReelPreview
                  key={item.id}
                  item={item}
                  index={index}
                  lightboxOpen={Boolean(selection)}
                  reducedMotion={reducedMotion}
                  onOpen={() => openLightbox(REELS, index)}
                />
              ))}
            </div>
          </div>
          <div className="min-w-0 lg:col-span-7">
            <CreativeTable
              onSelect={(index) => openLightbox(TABLE_PHOTOS, index)}
            />
          </div>
        </section>

        {/* ACT 4 — Colección Completa (Uniform solid surface: zero tab color shift!) */}
        <section
          ref={lookbookRef}
          aria-labelledby="galeria-lookbook-heading"
          className="scroll-mt-24 bg-[#F6E2EA]"
        >
          <div
            data-reveal=""
            className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D7A9BC] pb-2"
          >
            <h3
              id="galeria-lookbook-heading"
              className="font-display text-3xl italic tracking-tight sm:text-5xl"
            >
              Colección completa
            </h3>

            <div
              role="group"
              aria-label="Filtrar diseños"
              className="flex flex-wrap gap-x-2 gap-y-1 sm:gap-x-4"
            >
              {FILTERS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  aria-controls="galeria-lookbook-grid"
                  onMouseEnter={() => playSfx('hover')}
                  onClick={() => {
                    if (filter === value) return;
                    playSfx('tap');
                    setFilter(value);
                    trackEvent('portfolio_filter', { category: value });
                  }}
                  className={`relative min-h-11 cursor-pointer rounded-md px-2.5 py-2 text-xs font-semibold transition-colors sm:px-3 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40] ${
                    filter === value
                      ? 'text-[#381A27]'
                      : 'text-[#6E2D40]/80 hover:text-[#381A27]'
                  }`}
                >
                  {label}
                  {filter === value && (
                    <motion.span
                      layoutId="lookbook-tab-underline"
                      aria-hidden="true"
                      className="absolute inset-x-1 -bottom-[9px] h-[2.5px] rounded-full bg-[#6E2D40]"
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 33 }
                      }
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div
            id="galeria-lookbook-grid"
            data-testid="lookbook-grid"
            className="grid grid-cols-2 gap-x-3 gap-y-5 py-10 md:grid-cols-4 md:gap-x-5"
          >
            {visibleItems.map((item, index) => (
              <div key={item.id} data-reveal-card="" className="min-w-0">
              <motion.div
                layout={!reducedMotion}
                className="min-w-0 will-change-transform"
                style={
                  reducedMotion
                    ? undefined
                    : { y: index % 2 === 0 ? oddY : evenY }
                }
              >
                <motion.button
                  type="button"
                  aria-label={`Ampliar diseño: ${item.title}`}
                  onHoverStart={() => playSfx('hover')}
                  whileHover={reducedMotion ? undefined : { y: -4 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                  onClick={() => openLightbox(visibleItems, index)}
                  className="group block min-h-11 w-full cursor-pointer overflow-hidden rounded-2xl border border-[#DFBAC8] bg-[#FFF8FA] text-left shadow-[0_14px_32px_-20px_rgba(56,26,39,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
                >
                  <div className="aspect-[4/5] overflow-hidden bg-[#EBC1D0]">
                    <Photo
                      item={item}
                      sizes="(min-width: 768px) 24vw, 48vw"
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="space-y-0.5 px-3 py-3 sm:px-3.5">
                    <p className="break-words text-[11px] font-semibold uppercase tracking-wide text-[#753B57]">
                      {item.categoryLabel}
                    </p>
                    <span className="block break-words text-xs font-semibold text-[#381A27] sm:text-sm">
                      {item.title}
                    </span>
                  </div>
                </motion.button>
              </motion.div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Animated Native <dialog closedby="any"> Lightbox */}
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, unknown>)}
        aria-labelledby="galeria-lightbox-heading"
        onCancel={handleCancel}
        onClose={handleNativeClose}
        onPointerDown={(event) => {
          backdropPointerRef.current = event.target === event.currentTarget;
        }}
        onClick={(event) => {
          if (backdropPointerRef.current && event.target === event.currentTarget) {
            requestClose();
          }
          backdropPointerRef.current = false;
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            requestClose();
            return;
          }
          if (event.target instanceof HTMLVideoElement) return;
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            step(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-1.25rem)] w-[min(calc(100%-1.25rem),50rem)] max-w-none overflow-x-hidden overflow-y-auto overscroll-contain border-0 bg-transparent p-0 text-[#381A27] backdrop:bg-[#240D18]/80 backdrop:backdrop-blur-md"
      >
        <AnimatePresence initial={false} onExitComplete={finishClose}>
          {selection && selectedItem && (
            <motion.div
              key="lightbox-shell"
              initial={reducedMotion ? false : { opacity: 0, scale: 0.9, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                reducedMotion
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, scale: 0.94, y: 14, transition: { duration: 0.16 } }
              }
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="overflow-hidden rounded-3xl border border-[#D7A9BC] bg-[#FFF8FA] shadow-2xl"
            >
              <header className="flex min-w-0 items-start justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
                <div className="min-w-0" aria-live="polite" aria-atomic="true">
                  <p className="text-xs font-semibold text-[#6E2D40]">
                    {selectedItem.categoryLabel} · {selection.index + 1} de{' '}
                    {selection.items.length}
                  </p>
                  <h3
                    id="galeria-lightbox-heading"
                    className="mt-0.5 min-w-0 break-words font-display text-2xl italic leading-tight sm:text-3xl"
                  >
                    {selectedItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  autoFocus
                  aria-label="Cerrar vista ampliada"
                  onClick={requestClose}
                  className={ICON_BUTTON}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </header>

              <div className="px-4 pb-4 sm:px-6 sm:pb-5">
                <motion.div
                  key={selectedItem.id}
                  initial={reducedMotion ? false : { opacity: 0.45, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: reducedMotion ? 0 : 0.16 }}
                  onPointerDown={startSwipe}
                  onPointerUp={endSwipe}
                  onPointerCancel={() => {
                    touchStartRef.current = null;
                  }}
                  className="grid touch-pan-y place-items-center overflow-hidden rounded-2xl bg-[#1E0A14]"
                >
                  {selectedItem.type === 'video' ? (
                    <video
                      src={selectedItem.src}
                      poster={selectedItem.poster}
                      aria-label={selectedItem.title}
                      controls
                      playsInline
                      preload="metadata"
                      className="block max-h-[58dvh] max-w-full"
                    />
                  ) : (
                    <img
                      src={photoSource(selectedItem)}
                      srcSet={photoSrcSet(selectedItem)}
                      sizes="(min-width: 800px) 740px, 92vw"
                      alt={selectedItem.alt}
                      width={selectedItem.width}
                      height={selectedItem.height}
                      draggable={false}
                      className="block h-auto max-h-[58dvh] w-auto max-w-full object-contain"
                    />
                  )}
                </motion.div>

                <footer className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Diseño anterior"
                      disabled={selection.items.length < 2}
                      onClick={() => step(-1)}
                      className={ICON_BUTTON}
                    >
                      <ChevronLeft size={20} aria-hidden="true" />
                    </button>
                    <p
                      aria-live="polite"
                      aria-atomic="true"
                      className="min-w-14 text-center text-xs font-semibold tabular-nums text-[#6B3A4E] sm:text-sm"
                    >
                      {selection.index + 1} / {selection.items.length}
                    </p>
                    <button
                      type="button"
                      aria-label="Siguiente diseño"
                      disabled={selection.items.length < 2}
                      onClick={() => step(1)}
                      className={ICON_BUTTON}
                    >
                      <ChevronRight size={20} aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      pendingPresetRef.current = {
                        notes: `Me gustaría un diseño similar a «${selectedItem.title}» (${selectedItem.categoryLabel}).`,
                      };
                      playSfx('confirm');
                      trackEvent('portfolio_booking', {
                        item_id: selectedItem.id,
                        category: selectedItem.category,
                      });
                      requestClose();
                    }}
                    className="inline-flex min-h-11 max-w-full cursor-pointer items-center justify-center rounded-full bg-[#6E2D40] px-5 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-[#381A27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
                  >
                    Quiero un diseño similar por WhatsApp
                  </button>
                </footer>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </dialog>
    </section>
  );
}
