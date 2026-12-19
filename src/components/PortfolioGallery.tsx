import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  MessageCircle,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { PORTFOLIO_CATEGORIES, PORTFOLIO_ITEMS } from '../data/portfolio';
import type {
  BookingPreset,
  PortfolioCategory,
  PortfolioItem,
} from '../types/kathi';
import { trackEvent } from '../lib/analytics';

export interface PortfolioGalleryProps {
  onOpenBooking: (preset?: BookingPreset) => void;
}

type GalleryFilter = 'all' | PortfolioCategory;

const SHORT_TAB_LABELS: Record<PortfolioCategory, string> = {
  '3d-floral': '3D Floral',
  'chrome-gold': 'Chrome & Gold',
  'coquette-arte': 'Coquette & Arte',
  reels: 'Reels',
};

function getPhotoTileClasses(index: number, totalPhotos: number): {
  spanClass: string;
  sizes: string;
} {
  // Guarantee zero orphan tiles across 2-col mobile, 3-col tablet, and 4-col desktop:
  // - 19 photos (Todos): item 0 spans 2 cols on mobile & desktop (2 + 18 = 20 -> 10 mobile rows, 5 desktop rows),
  //   and items 0 & 1 span 2 cols on md 3-col (2 + 2 + 17 = 21 -> 7 tablet rows).
  // - 8 photos (3D Floral): 8 is divisible by 2 and 4; on md 3-col item 0 spans 2 cols (9 -> 3 rows).
  // - 6 photos (Coquette): 6 is divisible by 2 and 3; on lg 4-col items 0 & 1 span 2 cols (8 -> 2 rows).
  // - 5 photos (Chrome & Gold): item 0 spans 2 cols on mobile (6 -> 3 rows), item 0 spans 2 cols on md (6 -> 2 rows),
  //   and items 0, 1, 2 span 2 cols on lg 4-col (8 -> 2 rows).
  if (totalPhotos === 19) {
    if (index === 0) {
      return {
        spanClass:
          'col-span-2 aspect-[16/10] md:col-span-2 md:aspect-auto md:min-h-[19rem] lg:col-span-2',
        sizes: '(max-width: 767px) 92vw, (max-width: 1023px) 62vw, 47vw',
      };
    }
    if (index === 1) {
      return {
        spanClass:
          'col-span-1 aspect-[4/5] md:col-span-2 md:aspect-auto md:min-h-[19rem] lg:col-span-1 lg:aspect-[4/5] lg:min-h-0',
        sizes: '(max-width: 767px) 46vw, (max-width: 1023px) 62vw, 23vw',
      };
    }
  } else if (totalPhotos === 8) {
    if (index === 0) {
      return {
        spanClass:
          'col-span-1 aspect-[4/5] md:col-span-2 md:aspect-auto md:min-h-[19rem] lg:col-span-1 lg:aspect-[4/5] lg:min-h-0',
        sizes: '(max-width: 767px) 46vw, (max-width: 1023px) 62vw, 23vw',
      };
    }
  } else if (totalPhotos === 6) {
    if (index === 0 || index === 1) {
      return {
        spanClass:
          'col-span-1 aspect-[4/5] lg:col-span-2 lg:aspect-[16/10]',
        sizes: '(max-width: 767px) 46vw, (max-width: 1023px) 31vw, 47vw',
      };
    }
  } else if (totalPhotos === 5) {
    if (index === 0) {
      return {
        spanClass:
          'col-span-2 aspect-[16/10] md:col-span-2 lg:col-span-2',
        sizes: '(max-width: 767px) 92vw, (max-width: 1023px) 62vw, 47vw',
      };
    }
    if (index === 1 || index === 2) {
      return {
        spanClass:
          'col-span-1 aspect-[4/5] lg:col-span-2 lg:aspect-[16/10]',
        sizes: '(max-width: 767px) 46vw, (max-width: 1023px) 31vw, 47vw',
      };
    }
  }

  return {
    spanClass: 'col-span-1 aspect-[4/5]',
    sizes: '(max-width: 767px) 46vw, (max-width: 1023px) 31vw, 23vw',
  };
}

interface ReelTileProps {
  item: PortfolioItem;
  prefersReducedMotion: boolean;
  onOpenLightbox: (item: PortfolioItem) => void;
}

function ReelTile({
  item,
  prefersReducedMotion,
  onOpenLightbox,
}: ReelTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const userPausedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (prefersReducedMotion) {
      video.pause();
      setIsPlaying(false);
      return;
    }

    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !prefersReducedMotion && !userPausedRef.current) {
            const playPromise = video.play();
            if (playPromise !== undefined) {
              playPromise
                .then(() => setIsPlaying(true))
                .catch(() => setIsPlaying(false));
            }
          } else {
            video.pause();
            setIsPlaying(false);
          }
        }
      },
      { threshold: 0.45 },
    );

    observer.observe(video);

    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [prefersReducedMotion]);

  const handleTogglePlayback = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      userPausedRef.current = false;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    } else {
      userPausedRef.current = true;
      video.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div className="group relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#E7A9BA]/55 bg-[#381A27] shadow-[0_14px_34px_-16px_rgba(56,26,39,0.2)] sm:aspect-[16/11] sm:rounded-3xl">
      <button
        type="button"
        onClick={() => onOpenLightbox(item)}
        aria-label={`Ampliar video: ${item.title}`}
        className="block h-full w-full text-left focus:outline-none"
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
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          {...({ loading: 'lazy' } as Record<string, unknown>)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out md:group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#381A27]/95 via-[#381A27]/40 to-transparent" />
        <div className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5">
          <span className="inline-flex items-center rounded-full bg-[#381A27]/88 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#FFF9FB]">
            Reel real
          </span>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 sm:p-5">
          <p className="text-[11px] font-medium text-[#F7E4E9]">{item.styleTag}</p>
          <p className="mt-0.5 font-display text-[0.98rem] font-semibold leading-[1.22] text-[#FFF9FB] sm:text-xl sm:leading-snug">
            {item.title}
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={handleTogglePlayback}
        aria-label={
          isPlaying ? `Pausar video ${item.title}` : `Reproducir video ${item.title}`
        }
        aria-pressed={isPlaying}
        className="absolute top-2.5 right-2.5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#F7E4E9]/40 bg-[#381A27]/88 text-[#FFF9FB] shadow-[0_8px_20px_-6px_rgba(56,26,39,0.5)] transition-colors hover:bg-[#6E2D40] sm:top-3.5 sm:right-3.5"
      >
        {isPlaying ? (
          <Pause className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Play className="h-4 w-4 translate-x-0.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export function PortfolioGallery({ onOpenBooking }: PortfolioGalleryProps) {
  const [activeFilter, setActiveFilter] = useState<GalleryFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const filteredItems: PortfolioItem[] =
    activeFilter === 'all'
      ? PORTFOLIO_ITEMS
      : PORTFOLIO_ITEMS.filter((item) => item.category === activeFilter);

  const photoItems = filteredItems.filter((item) => item.type === 'image');
  const reelItems = filteredItems.filter((item) => item.type === 'video');

  const selectedIndex =
    selectedId === null
      ? -1
      : filteredItems.findIndex((item) => item.id === selectedId);

  const activeItem: PortfolioItem | null =
    selectedIndex >= 0
      ? filteredItems[selectedIndex]
      : selectedId !== null
        ? (PORTFOLIO_ITEMS.find((item) => item.id === selectedId) ?? null)
        : null;

  const navigationList = selectedIndex >= 0 ? filteredItems : PORTFOLIO_ITEMS;
  const currentNavIndex =
    activeItem !== null
      ? navigationList.findIndex((item) => item.id === activeItem.id)
      : -1;

  const closeLightbox = useCallback(() => {
    setSelectedId(null);
  }, []);

  const goPrev = useCallback(() => {
    if (currentNavIndex < 0 || navigationList.length === 0) return;
    const nextIdx =
      (currentNavIndex - 1 + navigationList.length) % navigationList.length;
    setSelectedId(navigationList[nextIdx].id);
  }, [currentNavIndex, navigationList]);

  const goNext = useCallback(() => {
    if (currentNavIndex < 0 || navigationList.length === 0) return;
    const nextIdx = (currentNavIndex + 1) % navigationList.length;
    setSelectedId(navigationList[nextIdx].id);
  }, [currentNavIndex, navigationList]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeItem && !dialog.open) {
      dialog.showModal();
    } else if (!activeItem && dialog.open) {
      dialog.close();
    }
  }, [activeItem]);

  useEffect(() => {
    if (!activeItem) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeItem, goNext, goPrev]);

  const handleBackdropClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      const isDialogContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;

      if (!isDialogContent) {
        dialog.close();
      }
    }
  };

  const handleOpenLightbox = (item: PortfolioItem) => {
    trackEvent('portfolio_item_open', { item: item.id, category: item.category });
    setSelectedId(item.id);
  };

  const handleRequestSimilarDesign = (item: PortfolioItem) => {
    trackEvent('portfolio_whatsapp_cta', { item: item.id, title: item.title });
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setSelectedId(null);
    onOpenBooking({ notes: 'Me encantó el diseño: ' + item.title });
  };

  const filterTabs: { id: GalleryFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Todos', count: PORTFOLIO_ITEMS.length },
    ...PORTFOLIO_CATEGORIES.map((category) => ({
      id: category.id,
      label: SHORT_TAB_LABELS[category.id],
      count: PORTFOLIO_ITEMS.filter((item) => item.category === category.id).length,
    })),
  ];

  const activeCategoryMeta =
    activeFilter === 'all'
      ? null
      : PORTFOLIO_CATEGORIES.find((cat) => cat.id === activeFilter) ?? null;

  return (
    <section
      id="galeria"
      aria-labelledby="galeria-heading"
      className="scroll-mt-24 bg-[#FFF9FB]/70 px-4 py-20 sm:px-6 sm:py-28 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <h2
            id="galeria-heading"
            className="font-display text-[length:var(--text-h2)] font-semibold leading-[1.08] tracking-[-0.02em] text-balance text-[#381A27]"
          >
            Portafolio real de sets esculpidos y acabados en estudio
          </h2>
          <p className="mt-4 max-w-[66ch] text-[length:var(--text-body)] leading-relaxed text-[#381A27]/85">
            Cada fotografía y video corresponde a manos reales trabajadas por Angie Diaz en
            Cali: relieves florales esculpidos pétalo a pétalo, cromo dorado, ojo de gato y
            arte pintado a mano.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filtrar portafolio por estilo"
          className="mt-8 flex flex-wrap items-center gap-2"
        >
          {filterTabs.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveFilter(tab.id);
                  trackEvent('portfolio_filter_change', { category: tab.id });
                }}
                className={`relative inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#F7E4E9]'
                    : 'border border-[#C27C92]/40 bg-[#FFF9FB] text-[#381A27] hover:border-[#6E2D40]/45'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="portfolio-active-pill"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34 }
                    }
                    className="absolute inset-0 rounded-full bg-[#6E2D40] shadow-[0_10px_24px_-10px_rgba(110,45,64,0.5)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span
                  className={`relative z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums ${
                    isActive
                      ? 'bg-[#F7E4E9]/20 text-[#F7E4E9]'
                      : 'bg-[#F7E4E9] text-[#6E2D40]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {activeCategoryMeta && (
          <p className="mt-4 max-w-[68ch] text-sm leading-relaxed text-[#6E2D40]">
            {activeCategoryMeta.description}
          </p>
        )}

        {photoItems.length > 0 && (
          <div className="mt-9 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {photoItems.map((item, index) => {
              const srcSet =
                item.src480 && item.src960
                  ? `${item.src480} 480w, ${item.src960} 960w`
                  : undefined;
              const { spanClass, sizes } = getPhotoTileClasses(
                index,
                photoItems.length,
              );

              return (
                <motion.div
                  key={item.id}
                  layout={!shouldReduceMotion}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
                  }
                  className={`group relative w-full overflow-hidden rounded-2xl border border-[#E7A9BA]/55 bg-[#F7E4E9] shadow-[0_14px_34px_-16px_rgba(56,26,39,0.18)] sm:rounded-3xl ${spanClass}`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenLightbox(item)}
                    aria-label={`Ver diseño en detalle: ${item.title}`}
                    className="block h-full w-full text-left focus:outline-none"
                  >
                    <img
                      src={item.src960 ?? item.src480}
                      srcSet={srcSet}
                      sizes={sizes}
                      alt={item.alt}
                      width={item.width}
                      height={item.height}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out md:group-hover:scale-[1.04]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#381A27]/95 via-[#381A27]/40 to-transparent opacity-95 transition-opacity md:opacity-90 md:group-hover:opacity-100" />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-2.5 right-2.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF9FB]/92 text-[#381A27] opacity-0 shadow-sm transition-opacity md:group-hover:opacity-100 sm:top-3.5 sm:right-3.5"
                    >
                      <Expand className="h-4 w-4" />
                    </span>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 sm:p-4">
                      <p className="text-[11px] font-medium text-[#F7E4E9]">
                        {item.styleTag}
                      </p>
                      <p className="mt-0.5 font-display text-[0.96rem] font-semibold leading-[1.2] text-[#FFF9FB] sm:text-lg sm:leading-snug">
                        {item.title}
                      </p>
                    </div>
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}

        {reelItems.length > 0 && (
          <div
            className={`${
              photoItems.length > 0 ? 'mt-4 sm:mt-5' : 'mt-9'
            } grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5`}
          >
            {reelItems.map((item) => (
              <ReelTile
                key={item.id}
                item={item}
                prefersReducedMotion={Boolean(
                  prefersReducedMotion || shouldReduceMotion,
                )}
                onOpenLightbox={handleOpenLightbox}
              />
            ))}
          </div>
        )}
      </div>

      <dialog
        ref={dialogRef}
        aria-label={
          activeItem
            ? `Detalle del diseño: ${activeItem.title}`
            : 'Vista ampliada del portafolio de Kathi Nails'
        }
        onCancel={(event) => {
          event.preventDefault();
          closeLightbox();
        }}
        onClose={closeLightbox}
        onClick={handleBackdropClick}
        {...({ closedby: 'any' } as Record<string, unknown>)}
        className="m-auto w-[min(100%-1.25rem,52rem)] overflow-hidden rounded-3xl border border-[#C27C92]/40 bg-[#FFF9FB] p-0 text-[#381A27] shadow-[0_28px_70px_-15px_rgba(56,26,39,0.45)] backdrop:bg-[#381A27]/75 backdrop:backdrop-blur-xs"
      >
        {activeItem && (
          <div className="grid grid-cols-1 md:grid-cols-12">
            <div className="relative flex items-center justify-center bg-[#381A27] md:col-span-7">
              {activeItem.type === 'video' ? (
                <video
                  key={activeItem.id}
                  src={activeItem.src}
                  poster={activeItem.poster}
                  width={activeItem.width}
                  height={activeItem.height}
                  controls
                  loop
                  muted
                  playsInline
                  autoPlay={!prefersReducedMotion && !shouldReduceMotion}
                  className="max-h-[62dvh] w-full object-contain md:max-h-[76dvh]"
                />
              ) : (
                <img
                  key={activeItem.id}
                  src={activeItem.src960 ?? activeItem.src480}
                  srcSet={
                    activeItem.src480 && activeItem.src960
                      ? `${activeItem.src480} 480w, ${activeItem.src960} 960w`
                      : undefined
                  }
                  sizes="(max-width: 767px) 95vw, 560px"
                  alt={activeItem.alt}
                  width={activeItem.width}
                  height={activeItem.height}
                  decoding="async"
                  className="max-h-[62dvh] w-full object-contain md:max-h-[76dvh]"
                />
              )}

              {navigationList.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Diseño anterior"
                    className="absolute top-1/2 left-3 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#F7E4E9]/35 bg-[#381A27]/80 text-[#FFF9FB] transition-colors hover:bg-[#6E2D40]"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Siguiente diseño"
                    className="absolute top-1/2 right-3 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#F7E4E9]/35 bg-[#381A27]/80 text-[#FFF9FB] transition-colors hover:bg-[#6E2D40]"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-col justify-between p-5 sm:p-6 md:col-span-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex items-center rounded-full bg-[#F7E4E9] px-3 py-1 text-xs font-semibold text-[#6E2D40]">
                    {activeItem.categoryLabel}
                  </span>
                  <button
                    type="button"
                    onClick={closeLightbox}
                    aria-label="Cerrar vista ampliada"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C27C92]/40 bg-[#F7E4E9] text-[#381A27] transition-colors hover:bg-[#E7A9BA]/50"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <h3 className="mt-4 font-display text-2xl font-semibold leading-tight text-[#381A27] sm:text-3xl">
                  {activeItem.title}
                </h3>
                <p className="mt-2 text-sm font-medium text-[#6E2D40]">
                  {activeItem.styleTag}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#381A27]/85">
                  {activeItem.alt}
                </p>
              </div>

              <div className="mt-6 border-t border-[#E7A9BA]/45 pt-5">
                {currentNavIndex >= 0 && (
                  <p className="mb-3 text-xs font-medium tabular-nums text-[#6E2D40]">
                    Diseño {currentNavIndex + 1} de {navigationList.length}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => handleRequestSimilarDesign(activeItem)}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-5 py-3 text-sm font-semibold text-[#F7E4E9] shadow-[0_12px_28px_-12px_rgba(110,45,64,0.55)] transition-colors hover:bg-[#381A27]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Quiero un diseño similar por WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
