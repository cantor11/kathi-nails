import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type TouchEvent,
} from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { motion } from 'motion/react';
import { ProgressiveBlur } from '@/components/ui/progressive-blur';
import {
  ScrollVelocityContainer,
  ScrollVelocityRow,
} from '@/components/ui/scroll-based-velocity';
import { PORTFOLIO_ITEMS } from '@/data/portfolio';
import { trackEvent } from '@/lib/analytics';
import type { BookingPreset, PortfolioItem } from '@/types/kathi';

const FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: '3d-floral', label: '3D Floral' },
  { id: 'chrome-gold', label: 'Chrome & Gold' },
  { id: 'coquette-arte', label: 'Coquette & Arte' },
] as const;

type GalleryFilter = (typeof FILTERS)[number]['id'];

interface LightboxSelection {
  items: readonly PortfolioItem[];
  index: number;
}

const PHOTOS = PORTFOLIO_ITEMS.filter((item) => item.type === 'image');
const STRIP_PHOTOS = PHOTOS.slice(0, 10);
const REELS = PORTFOLIO_ITEMS.filter((item) => item.type === 'video');
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#6E2D40]';

const LIGHTBOX_CONTROL =
  'absolute z-10 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/60 bg-[#18080F]/60 text-white backdrop-blur-sm hover:bg-[#6E2D40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

function getPhotoSrcSet(item: PortfolioItem) {
  return item.src480 && item.src960
    ? `${item.src480} 480w, ${item.src960} 960w`
    : undefined;
}

function getPhotoLayout(index: number, count: number) {
  const wideOnMobile = count % 2 === 1 && index === 0;
  const extraTabletColumns = (3 - (count % 3)) % 3;
  const wideOnTablet = index % 2 === 0 && index / 2 < extraTabletColumns;
  const extraDesktopColumns = (4 - (count % 4)) % 4;
  const wideOnDesktop = index < extraDesktopColumns;

  return {
    className: [
      wideOnMobile
        ? 'col-span-2 aspect-[16/10] sm:aspect-square'
        : 'col-span-1 aspect-square',
      wideOnTablet
        ? 'md:col-span-2 md:aspect-[2/1]'
        : 'md:col-span-1 md:aspect-square',
      wideOnDesktop
        ? 'lg:col-span-2 lg:aspect-[2/1]'
        : 'lg:col-span-1 lg:aspect-square',
    ].join(' '),
    sizes: [
      `(min-width: 80rem) ${wideOnDesktop ? '37rem' : '18rem'}`,
      `(min-width: 64rem) ${wideOnDesktop ? '50vw' : '25vw'}`,
      `(min-width: 48rem) ${wideOnTablet ? '67vw' : '33vw'}`,
      wideOnMobile ? '100vw' : '50vw',
    ].join(', '),
  };
}

function ReelTile({
  item,
  staggered,
  prefersReducedMotion,
  lightboxOpen,
  onOpen,
}: {
  item: PortfolioItem;
  staggered: boolean;
  prefersReducedMotion: boolean;
  lightboxOpen: boolean;
  onOpen: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (lightboxOpen || prefersReducedMotion) video.pause();
    if (lightboxOpen || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;

        if (entry.intersectionRatio < 0.5) {
          video.pause();
        } else if (!prefersReducedMotion && !userPaused.current) {
          void video.play().catch(() => {});
        }
      },
      { threshold: 0.5 },
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [lightboxOpen, prefersReducedMotion]);

  function togglePlayback(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    const video = videoRef.current;
    if (!video) return;

    userPaused.current = !video.paused;
    if (userPaused.current) {
      video.pause();
    } else {
      void video.play().catch(() => {});
    }
  }

  return (
    <div
      className={`relative aspect-[9/14] overflow-hidden rounded-2xl bg-[#EAD9DF] shadow-[0_24px_50px_-20px_rgba(56,26,39,0.35)] ${
        staggered ? 'mt-8 sm:mt-14' : ''
      }`}
    >
      <video
        ref={videoRef}
        src={item.src}
        poster={item.poster}
        width={item.width}
        height={item.height}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlaying={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => setIsPlaying(false)}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <button
        type="button"
        aria-label={`Ampliar video: ${item.title}`}
        aria-haspopup="dialog"
        onClick={onOpen}
        className={`absolute inset-0 cursor-pointer rounded-2xl ${FOCUS_RING}`}
      />
      <button
        type="button"
        aria-label={`${isPlaying ? 'Pausar' : 'Reproducir'} video: ${item.title}`}
        onClick={togglePlayback}
        className="absolute top-1/2 left-1/2 z-10 inline-flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/65 bg-[#18080F]/45 text-white backdrop-blur-sm transition hover:bg-[#18080F]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {isPlaying ? (
          <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
        ) : (
          <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export function PortfolioGallery({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [selection, setSelection] = useState<LightboxSelection | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia(REDUCED_MOTION_QUERY).matches,
  );

  const dialogRef = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const filteredPhotos =
    filter === 'all'
      ? PHOTOS
      : PHOTOS.filter((item) => item.category === filter);
  const activeItem = selection?.items[selection.index];
  const lightboxOpen = Boolean(activeItem);

  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const update = () => setPrefersReducedMotion(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (lightboxOpen && dialog && !dialog.open) dialog.showModal();
  }, [lightboxOpen]);

  function openLightbox(items: readonly PortfolioItem[], index: number) {
    const item = items[index];
    trackEvent('portfolio_item_open', {
      item: item.id,
      category: item.category,
    });
    setSelection({ items, index });
  }

  function closeLightbox() {
    swipeStart.current = null;
    dialogRef.current?.close();
    setSelection(null);
  }

  function navigate(step: -1 | 1) {
    setSelection((current) => {
      if (!current || current.items.length < 2) return current;
      const length = current.items.length;
      return { ...current, index: (current.index + step + length) % length };
    });
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.target instanceof HTMLVideoElement) return;
    event.preventDefault();
    navigate(event.key === 'ArrowLeft' ? -1 : 1);
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    const dialog = event.currentTarget;
    if (
      !('closedBy' in HTMLDialogElement.prototype) &&
      event.target === dialog
    ) {
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      const { clientX, clientY } = event;
      if (
        clientX < left ||
        clientX > right ||
        clientY < top ||
        clientY > bottom
      ) {
        closeLightbox();
      }
    }
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    swipeStart.current =
      event.touches.length === 1 && touch
        ? { x: touch.clientX, y: touch.clientY }
        : null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    const touch = event.changedTouches[0];
    swipeStart.current = null;
    if (!start || !touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY)) {
      navigate(deltaX < 0 ? 1 : -1);
    }
  }

  return (
    <section
      id="galeria"
      aria-labelledby="galeria-heading"
      className="scroll-mt-24 bg-[#FAF3F5] pt-8 pb-20 text-[#2A121C] sm:pt-12 sm:pb-28"
    >
      <div className="mx-auto max-w-7xl px-5 pb-8 text-center sm:px-8 sm:pb-10">
        <h2
          id="galeria-heading"
          className="font-display text-[clamp(2.35rem,7vw,4.5rem)] font-medium italic leading-[0.98] tracking-[-0.03em] text-[#2A121C]"
        >
          Lookbook Real
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-[#7B455B]">
          Manos reales trabajadas en estudio y a domicilio en Cali. Desliza o
          toca cualquier set para verlo en detalle.
        </p>
      </div>

      <ScrollVelocityContainer className="py-2">
        <ScrollVelocityRow baseVelocity={3.2} direction={1} pauseOnHover>
          <div className="flex shrink-0 gap-1.5 pr-1.5">
            {STRIP_PHOTOS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                tabIndex={-1}
                aria-label={`Ampliar diseño: ${item.title}`}
                aria-haspopup="dialog"
                onClick={() => openLightbox(STRIP_PHOTOS, index)}
                className={`block shrink-0 cursor-pointer ${FOCUS_RING}`}
              >
                <img
                  src={item.src480 ?? item.src960}
                  srcSet={getPhotoSrcSet(item)}
                  sizes="(min-width: 40rem) 224px, 176px"
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="block h-56 w-44 object-cover sm:h-72 sm:w-56"
                />
              </button>
            ))}
          </div>
        </ScrollVelocityRow>
        <ProgressiveBlur
          direction="left"
          blurLayers={4}
          blurIntensity={0.3}
          className="absolute inset-y-0 left-0 w-4 sm:w-8"
        />
        <ProgressiveBlur
          direction="right"
          blurLayers={4}
          blurIntensity={0.3}
          className="absolute inset-y-0 right-0 w-4 sm:w-8"
        />
      </ScrollVelocityContainer>

      <div
        role="group"
        aria-label="Videos de manicura"
        className="mx-auto grid max-w-2xl grid-cols-2 items-start gap-4 px-5 py-14 sm:gap-8 sm:px-10 sm:py-20"
      >
        {REELS.map((item, index) => (
          <ReelTile
            key={item.id}
            item={item}
            staggered={index === 1}
            prefersReducedMotion={prefersReducedMotion}
            lightboxOpen={lightboxOpen}
            onOpen={() => openLightbox(REELS, index)}
          />
        ))}
      </div>

      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div
          role="group"
          aria-label="Filtrar fotografías por estilo"
          className="mb-5 flex flex-wrap justify-center gap-x-5 border-b border-[#C27C92]/35 sm:mb-7 sm:gap-x-9"
        >
          {FILTERS.map(({ id, label }) => {
            const isActive = filter === id;

            return (
              <button
                key={id}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  if (isActive) return;
                  setFilter(id);
                  trackEvent('portfolio_filter_change', { category: id });
                }}
                className={`relative min-h-11 cursor-pointer px-0.5 text-xs font-medium whitespace-nowrap transition-colors hover:text-[#6E2D40] sm:text-sm ${FOCUS_RING} ${
                  isActive ? 'text-[#381A27]' : 'text-[#7B455B]'
                }`}
              >
                {label}
                {isActive && (
                  <motion.span
                    aria-hidden="true"
                    layoutId="lookbook-tab-underline"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34 }
                    }
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#381A27]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div
          data-testid="lookbook-grid"
          className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 [@media(hover:hover)_and_(min-width:48rem)]:[&:has(>button:hover)>button:not(:hover):not(:focus-visible)]:opacity-70"
        >
          {filteredPhotos.map((item, index) => {
            const { className, sizes } = getPhotoLayout(
              index,
              filteredPhotos.length,
            );

            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Ampliar diseño: ${item.title}`}
                aria-haspopup="dialog"
                onClick={() => openLightbox(filteredPhotos, index)}
                className={`group relative block min-w-0 cursor-pointer overflow-hidden bg-[#EAD9DF] text-left motion-safe:transition-all motion-safe:duration-300 md:hover:scale-[1.015] ${FOCUS_RING} ${className}`}
              >
                <img
                  src={item.src480 ?? item.src960}
                  srcSet={getPhotoSrcSet(item)}
                  sizes={sizes}
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#18080F]/80 to-transparent px-3 pt-10 pb-3 text-sm leading-snug text-[#F7E4E9] opacity-0 group-focus-visible:opacity-100 motion-safe:transition-opacity md:group-hover:opacity-100 sm:px-4 sm:pb-4"
                >
                  {item.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-label={
          activeItem
            ? `Detalle del diseño: ${activeItem.title}`
            : 'Vista ampliada del portafolio'
        }
        {...({ closedby: 'any' } as Record<string, unknown>)}
        onClick={handleBackdropClick}
        onKeyDown={handleDialogKeyDown}
        onCancel={(event) => {
          event.preventDefault();
          closeLightbox();
        }}
        onClose={(event) => {
          if (!event.currentTarget.open) {
            swipeStart.current = null;
            setSelection(null);
          }
        }}
        className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-4xl overflow-y-auto rounded-2xl bg-[#FAF3F5] p-0 text-[#2A121C] shadow-2xl backdrop:bg-[#18080F]/78 backdrop:backdrop-blur-md"
      >
        {activeItem && selection && (
          <div className="relative grid md:grid-cols-[3fr_2fr]">
            <button
              type="button"
              aria-label="Cerrar vista ampliada"
              onClick={closeLightbox}
              className={`${LIGHTBOX_CONTROL} top-3 right-3`}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={() => {
                swipeStart.current = null;
              }}
              className="relative grid touch-pan-y place-items-center bg-[#18080F]"
            >
              {activeItem.type === 'video' ? (
                <video
                  key={activeItem.id}
                  src={activeItem.src}
                  poster={activeItem.poster}
                  width={activeItem.width}
                  height={activeItem.height}
                  aria-label={activeItem.alt}
                  controls
                  muted
                  loop
                  playsInline
                  autoPlay={!prefersReducedMotion}
                  className="max-h-[58dvh] w-full object-contain md:max-h-[82dvh]"
                />
              ) : (
                <img
                  key={activeItem.id}
                  src={activeItem.src960 ?? activeItem.src480}
                  srcSet={getPhotoSrcSet(activeItem)}
                  sizes="(min-width: 56rem) 34rem, (min-width: 48rem) 60vw, 100vw"
                  alt={activeItem.alt}
                  width={activeItem.width}
                  height={activeItem.height}
                  className="max-h-[58dvh] w-full object-contain md:max-h-[82dvh]"
                />
              )}

              {selection.items.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Diseño anterior"
                    onClick={() => navigate(-1)}
                    className={`${LIGHTBOX_CONTROL} top-1/2 left-3 -translate-y-1/2`}
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Siguiente diseño"
                    onClick={() => navigate(1)}
                    className={`${LIGHTBOX_CONTROL} top-1/2 right-3 -translate-y-1/2`}
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-col justify-center gap-5 p-5 sm:p-7 md:pt-16">
              <div aria-live="polite" aria-atomic="true">
                <p className="text-xs font-medium text-[#6E2D40]">
                  {activeItem.categoryLabel}
                </p>
                <h3 className="mt-2 font-display text-2xl leading-tight text-balance sm:text-3xl">
                  {activeItem.title}
                </h3>
                <p className="mt-2 text-sm text-[#2A121C]/80">
                  {activeItem.styleTag}
                </p>
                <p className="mt-3 text-xs tabular-nums text-[#6E2D40]">
                  {selection.index + 1} de {selection.items.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  trackEvent('portfolio_whatsapp_cta', {
                    item: activeItem.id,
                    title: activeItem.title,
                  });
                  closeLightbox();
                  onOpenBooking({
                    notes: `Me encantó el diseño: ${activeItem.title}`,
                  });
                }}
                className="min-h-12 cursor-pointer rounded-full bg-[#6E2D40] px-5 py-3 text-sm font-medium text-[#F7E4E9] transition hover:bg-[#2A121C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
              >
                Quiero un diseño similar por WhatsApp
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
