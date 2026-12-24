import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type SyntheticEvent,
} from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Film, MessageCircle, Pause, Play, RotateCcw, X } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  DraggableCardBody,
  DraggableCardContainer,
} from '@/components/ui/draggable-card';
import { ExpandingStyleAccordion } from '@/components/ui/expanding-style-accordion';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import { LookbookCarousel } from '@/components/ui/lookbook-carousel';
import { InstagramPanel, type InstagramItem } from './StudioLinks';
import { PORTFOLIO_ITEMS } from '@/data/portfolio';
import { trackEvent } from '@/lib/analytics';
import { useMotionReduced } from '@/lib/motionPreference';
import { saveData } from '@/lib/pageMedia';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset, PortfolioItem } from '@/types/kathi';

const PHOTOS = PORTFOLIO_ITEMS.filter((item) => item.type === 'image');
const REELS = PORTFOLIO_ITEMS.filter(
  (item) => item.type === 'video' && item.src,
).slice(0, 2);
const FILM_ROWS = [PHOTOS.slice(0, 6), PHOTOS.slice(6, 12)] as const;
const ACCORDION_PHOTOS = [
  'orquideas-3d-french-rosa',
  'ojo-de-gato-perla-oro-3d',
  'coquette-pastel-conejito-lazo-3d',
  'vino-cromo-dorado-lazos',
  'encaje-nupcial-flor-3d',
].flatMap((id) => PHOTOS.filter((item) => item.id === id));
const TABLE_PHOTOS = [
  'plumeria-blanca-rosa-3d',
  'aura-celeste-destellos-plata',
  'french-vino-mini-lazos-blancos',
  'coquette-pastel-conejito-lazo-3d',
].flatMap((id) => PHOTOS.filter((item) => item.id === id));
const POLAROID_ANGLES = [-5, 4, -3, 6];

const FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: '3d-floral', label: 'Relieve floral' },
  { value: 'chrome-gold', label: 'Chrome & oro' },
  { value: 'coquette-arte', label: 'Coquette & arte' },
] as const;

type Filter = (typeof FILTERS)[number]['value'];
type GalleryItem = PortfolioItem | InstagramItem;
type Selection = { items: readonly GalleryItem[]; index: number };

function photoSource(item: GalleryItem) {
  return item.src960 ?? item.src480 ?? item.src;
}

function photoSrcSet(item: GalleryItem) {
  return (
    [item.src480 && `${item.src480} 480w`, item.src960 && `${item.src960} 960w`]
      .filter(Boolean)
      .join(', ') || undefined
  );
}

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

const Filmstrip = memo(function Filmstrip({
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
  const track = useSpring(scrollYProgress, {
    stiffness: 108,
    damping: 21,
    restDelta: 0.00015,
    restSpeed: 0.002,
  });
  const firstX = useTransform(track, [0, 1], ['3%', '-20%']);
  const secondX = useTransform(track, [0, 1], ['-20%', '3%']);

  return (
    <div
      ref={ref}
      className="grid gap-3 overflow-clip py-2 sm:gap-5 lg:mx-auto lg:w-[calc(100%-4rem)] lg:max-w-6xl lg:gap-4"
    >
      {FILM_ROWS.map((row, rowIndex) => (
        <motion.div
          key={rowIndex}
          style={reducedMotion ? undefined : { x: rowIndex === 0 ? firstX : secondX }}
          className={`flex gap-3 sm:gap-5 lg:gap-4 ${
            reducedMotion
              ? 'w-full flex-wrap justify-center px-4'
              : 'relative -left-[6%] w-[148%] lg:-left-[5%] lg:w-[134%]'
          }`}
        >
          {row.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Ampliar diseño: ${item.title}`}
              aria-haspopup="dialog"
              onMouseEnter={() => playSfx('hover')}
              onClick={() => onSelectPhoto(PHOTOS.indexOf(item))}
              className={`group aspect-[4/5] min-h-11 min-w-11 cursor-pointer overflow-hidden rounded-xl bg-[#EBC1D0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40] lg:aspect-auto lg:h-52 ${
                reducedMotion
                  ? 'w-[28%] sm:w-[14%] lg:w-[min(13.5rem,calc((100%-5rem)/6))]'
                  : 'flex-1'
              }`}
            >
              <Photo
                item={item}
                sizes="(min-width: 1024px) 15.25rem, (max-width: 640px) 32vw, 25vw"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </button>
          ))}
        </motion.div>
      ))}
    </div>
  );
});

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
  const nearViewport = useInView(videoRef, { once: true, margin: saveData ? '500px 0px' : '1400px 0px' });
  const [visibility, setVisibility] = useState<'hidden' | 'partial' | 'visible'>('hidden');
  const [pageVisible, setPageVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState === 'visible',
  );
  const [playing, setPlaying] = useState(false);
  const [intent, setIntent] = useState<'auto' | 'play' | 'pause'>('auto');

  useEffect(() => {
    const onVisibility = () => {
      setPageVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibility, { passive: true });
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setVisibility('hidden');
      else setVisibility(entry.intersectionRatio >= 0.5 ? 'visible' : 'partial');
    }, { threshold: [0, 0.5] });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !item.src) return;
    const autoplay = intent === 'auto' && !reducedMotion && !saveData;
    const shouldPlay = autoplay ? visibility === 'visible' : intent === 'play' && visibility !== 'hidden';
    if (!pageVisible || lightboxOpen || !shouldPlay) {
      video.pause();
      return;
    }
    const timer = window.setTimeout(() => {
      void video.play().catch(() => {});
    }, autoplay ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [visibility, intent, lightboxOpen, pageVisible, reducedMotion, item.src]);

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
    <figure
      data-reveal=""
      className={`min-w-0 ${index === 1 ? 'pt-8 sm:pt-12 lg:pt-7' : ''}`}
    >
      <div className="relative aspect-[9/14] overflow-hidden rounded-2xl bg-[#542D40] shadow-[0_18px_38px_-22px_rgba(56,26,39,0.34)] lg:aspect-[2/3]">
        <video
          ref={videoRef}
          src={item.src}
          poster={nearViewport ? item.poster : undefined}
          width={item.width}
          height={item.height}
          aria-hidden="true"
          muted
          loop
          playsInline
          preload={nearViewport && !saveData ? 'auto' : 'none'}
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
          className="absolute right-2.5 bottom-2.5 inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/35 bg-[#1E0A14]/88 text-[#FFF8FA] shadow-md transition hover:bg-[#6E2D40] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF8FA] disabled:pointer-events-none disabled:opacity-40"
        >
          {playing ? (
            <Pause size={17} aria-hidden="true" />
          ) : (
            <Play size={17} className="ml-0.5" aria-hidden="true" />
          )}
        </button>
      </div>
      <figcaption className="mt-3 text-pretty font-display text-lg font-medium italic leading-tight text-[#542D40] sm:text-xl">
        {item.title.replace(/^Reel: /, '')}
      </figcaption>
    </figure>
  );
}

const CreativeTable = memo(function CreativeTable({
  onSelect,
  onQuote,
}: {
  onQuote: () => void;
  onSelect: (index: number) => void;
}) {
  const [revision, setRevision] = useState(0);

  return (
    <section
      id="mesa-creativa"
      aria-labelledby="mesa-heading"
      className="mx-auto grid max-w-5xl min-w-0 scroll-mt-24 gap-5 border-t border-[#D7A9BC] pt-10 md:grid-cols-2 md:items-center md:gap-x-10 lg:max-w-none lg:gap-x-16 lg:gap-y-9"
    >
      <div data-reveal="" className="flex flex-wrap items-center justify-between gap-3 md:flex-col md:items-start md:self-end">
        <div>
          <h3 id="mesa-heading" className="font-display text-3xl italic tracking-tight sm:text-4xl lg:text-[2.5rem]">
            Mesa creativa
          </h3>
          <p className="mt-2 max-w-[38ch] text-sm leading-relaxed text-[#6B3A4E]">
            Junta las fotos para comparar colores y detalles. Toca una para verla de cerca.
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

      <DraggableCardContainer className="mx-auto grid w-full max-w-[28rem] min-w-0 grid-cols-2 md:col-start-2 md:row-span-2 md:row-start-1 gap-x-5 gap-y-6 p-[3.25%] sm:gap-x-8 sm:gap-y-9 lg:mr-0 lg:max-w-[30rem] lg:gap-x-6 lg:gap-y-6 lg:p-4">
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
              className="block w-full cursor-grab text-left active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
            >
              <Photo
                item={item}
                sizes="(max-width: 767px) 44vw, 230px"
                className="pointer-events-none aspect-square w-full rounded-lg object-cover"
              />
              <span className="mt-2 block truncate px-1 text-center font-display text-sm italic text-[#381A27] lg:whitespace-normal lg:text-balance lg:leading-tight">
                {item.title}
              </span>
            </button>
          </DraggableCardBody>
        ))}
      </DraggableCardContainer>

      <div data-reveal="" className="flex flex-col items-center text-center md:self-start lg:items-start lg:text-left">
        <p className="font-display text-2xl font-medium leading-tight sm:text-3xl">¿Ya tienes una referencia?</p>
        <button
          type="button"
          onClick={onQuote}
          className="cta cta--wine mt-4 inline-flex min-h-12 max-w-full cursor-pointer items-center justify-center rounded-full bg-[#6E2D40] px-5 py-3 text-center text-sm font-semibold text-[#FFF7FA] focus-visible:outline-offset-4"
        >
          Cotizar mi diseño por WhatsApp
        </button>
      </div>
    </section>
  );
});

export const PortfolioGallery = memo(function PortfolioGallery({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardPress = useRef<Animation | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const closingRef = useRef(false);
  const pendingPresetRef = useRef<BookingPreset | null>(null);
  const backdropPointerRef = useRef(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [selection, setSelection] = useState<Selection | null>(null);
  const reducedMotion = useMotionReduced();

  const visibleItems = useMemo(
    () => filter === 'all' ? PHOTOS : PHOTOS.filter((item) => item.category === filter),
    [filter],
  );
  const selectedItem = selection?.items[selection.index];

  useEffect(() => {
    if (selection && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, [selection]);

  useEffect(() => () => cardPress.current?.cancel(), []);

  const openLightbox = useCallback((items: readonly GalleryItem[], index: number, trigger?: HTMLElement) => {
    const item = items[index];
    if (!item || dialogRef.current?.open) return;

    cardPress.current?.cancel();
    cardPress.current = null;
    returnFocusRef.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    playSfx('open');
    const show = () => {
      setSelection({ items, index });
      trackEvent('portfolio_open', { item_id: item.id, category: item.category });
    };

    if (!trigger?.animate || reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show();
      return;
    }

    const press = trigger.animate(
      [{ scale: '1' }, { scale: '0.975', offset: 0.4 }, { scale: '1' }],
      { duration: 200, easing: 'ease-in-out' },
    );
    cardPress.current = press;
    press.onfinish = () => {
      if (cardPress.current !== press) return;
      cardPress.current = null;
      if (trigger.isConnected) show();
    };
  }, [reducedMotion]);

  const openPhoto = useCallback((index: number) => openLightbox(PHOTOS, index), [openLightbox]);
  const openStyle = useCallback((item: PortfolioItem, trigger: HTMLButtonElement) =>
    openLightbox(PHOTOS, PHOTOS.indexOf(item), trigger), [openLightbox]);
  const openDesign = useCallback((index: number) => openLightbox(visibleItems, index), [openLightbox, visibleItems]);
  const openTablePhoto = useCallback((index: number) => openLightbox(TABLE_PHOTOS, index), [openLightbox]);
  const quoteReference = useCallback(() => {
    playSfx('confirm');
    trackEvent('cta_click', { location: 'creative_table' });
    onOpenBooking();
  }, [onOpenBooking]);

  function requestClose() {
    const dialog = dialogRef.current;
    if (!dialog?.open || closingRef.current) return;

    closingRef.current = true;
    touchStartRef.current = null;
    dialog.querySelector('video')?.pause();
    playSfx('close');
    setSelection(null);
    if (reducedMotion) dialog.close();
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

    if (!cardPress.current) {
      const trigger = returnFocusRef.current;
      returnFocusRef.current = null;
      if (trigger?.isConnected && document.activeElement === document.body) {
        trigger.focus({ preventScroll: true });
      }
    }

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
      className="relative isolate scroll-mt-24 overflow-x-clip bg-[#F6E2EA] pt-10 pb-14 text-[#381A27] sm:pt-14 sm:pb-16"
    >
      <header data-reveal="" className="mx-auto mb-6 max-w-6xl px-4 sm:mb-9 sm:px-8 lg:max-w-[76rem]">
        <div id="galeria-heading">
          <p className="studio-kicker mb-2 text-xs font-semibold tracking-wide text-[#6E2D40]">Trabajos reales</p>
          <MaskedSplitText
            as="h2"
            text="Portafolio"
            accentText="artesanal"
            className="font-display text-4xl font-medium leading-tight tracking-tight sm:text-6xl md:text-5xl lg:text-[3.25rem]"
            accentClassName="italic text-[#6E2D40]"
          />
        </div>
      </header>

      <Filmstrip onSelectPhoto={openPhoto} />

      <div className="mx-auto max-w-6xl space-y-12 px-4 pt-12 sm:space-y-16 sm:px-8 sm:pt-16 lg:max-w-[76rem]">
        <section
          aria-labelledby="galeria-signature-heading"
          className="min-w-0"
        >
          <h3
            data-reveal=""
            id="galeria-signature-heading"
            className="mb-5 font-display text-3xl italic tracking-tight sm:text-4xl lg:text-[2.25rem]"
          >
            Estilos de firma
          </h3>
          <ExpandingStyleAccordion items={ACCORDION_PHOTOS} onSelectItem={openStyle} />
        </section>

        <section
          id="coleccion"
          aria-labelledby="galeria-lookbook-heading"
          className="scroll-mt-24 bg-[#F6E2EA]"
        >
          <div
            data-reveal=""
            className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D7A9BC] pb-2"
          >
            <h3
              id="galeria-lookbook-heading"
              className="font-display text-3xl italic tracking-tight sm:text-5xl md:text-4xl lg:text-[2.25rem]"
            >
              Colección completa
            </h3>

            <div
              role="group"
              aria-label="Filtrar diseños"
              className="flex flex-nowrap gap-x-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-x-4"
            >
              {FILTERS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  aria-controls="galeria-lookbook-grid"
                  onMouseEnter={() => playSfx('hover')}
                  onClick={(event) => {
                    if (filter === value) return;
                    playSfx('tap');
                    setFilter(value);
                    trackEvent('portfolio_filter', { category: value });
                    event.currentTarget.scrollIntoView({
                      inline: 'center',
                      block: 'nearest',
                      behavior: reducedMotion ? 'auto' : 'smooth',
                    });
                  }}
                  className={`relative min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-md px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40] sm:px-3 sm:text-sm ${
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
                      className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#6E2D40]"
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

          <div data-reveal="" className="pt-6 sm:pt-8">
            <AnimatePresence initial={false} mode="wait">
              <motion.div
                key={filter}
                initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                exit={{
                  opacity: 0,
                  y: reducedMotion ? 0 : -4,
                  transition: { duration: reducedMotion ? 0 : 0.14, ease: 'easeIn' },
                }}
              >
                <LookbookCarousel items={visibleItems} onSelectItem={openDesign} />
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        <div className="mx-auto grid max-w-5xl items-start gap-12 border-t border-[#D7A9BC] pt-10 md:grid-cols-2 md:gap-10 lg:max-w-none lg:gap-16">
          <section aria-labelledby="galeria-reels-heading" className="mx-auto w-full max-w-[480px] min-w-0 lg:max-w-none">
            <header data-reveal="" className="mb-5 min-h-[4.25rem] space-y-1">
              <h3
                id="galeria-reels-heading"
                className="font-display text-3xl italic tracking-tight sm:text-4xl lg:text-[2.25rem]"
              >
                Reels del estudio
              </h3>
              <p className="text-sm text-[#6B3A4E]">
                Mira cómo cambia el brillo al mover la mano.
              </p>
            </header>
            <div className="grid grid-cols-2 gap-3 sm:gap-5">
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
          </section>
          <InstagramPanel onPreview={openLightbox} />
        </div>

        <CreativeTable onSelect={openTablePhoto} onQuote={quoteReference} />
      </div>

      <dialog
        ref={dialogRef}
        data-lenis-prevent=""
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
        className="media-dialog fixed inset-0 m-auto max-w-none overflow-x-hidden overflow-y-auto overscroll-contain border-0 bg-transparent p-0 text-[#381A27] backdrop:bg-[#210C17]/75 backdrop:backdrop-blur-sm"
      >
        <AnimatePresence initial={false} onExitComplete={finishClose}>
          {selection && selectedItem && (
            <motion.div
              key="lightbox-shell"
              initial={reducedMotion ? false : { opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                reducedMotion
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, scale: 0.98, y: 8, transition: { duration: 0.16 } }
              }
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="dialog-surface relative grid min-w-0 gap-0 p-1.5 md:grid-cols-[1.15fr_1fr] md:p-2"
            >
              <button
                type="button"
                autoFocus
                aria-label="Cerrar vista ampliada"
                onClick={requestClose}
                className="dialog-control absolute top-4 right-4 z-10"
              >
                <X size={20} aria-hidden="true" />
              </button>
              <div className="relative min-w-0 self-center overflow-hidden rounded-[1.35rem] bg-[#200D17]">
                <span
                  aria-live="polite"
                  aria-atomic="true"
                  className="pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#210C17]/75 px-3 py-1.5 text-xs font-semibold text-white tabular-nums"
                >
                  {selectedItem.type === 'video' && <Film size={14} aria-hidden="true" />}
                  {selection.index + 1} / {selection.items.length}
                </span>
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
                  className="media-frame grid touch-pan-y place-items-center"
                  style={{ aspectRatio: `${selectedItem.width} / ${selectedItem.height}` }}
                >
                  {selectedItem.type === 'video' ? (
                    <video
                      src={selectedItem.src}
                      poster={selectedItem.poster}
                      aria-label={selectedItem.title}
                      width={selectedItem.width}
                      height={selectedItem.height}
                      controls
                      playsInline
                      preload="metadata"
                      className="block size-full min-h-0 object-contain"
                    />
                  ) : (
                    <img
                      src={photoSource(selectedItem)}
                      srcSet={photoSrcSet(selectedItem)}
                      sizes="(min-width: 768px) 465px, 95vw"
                      alt={selectedItem.alt}
                      width={selectedItem.width}
                      height={selectedItem.height}
                      draggable={false}
                      className="block size-full min-h-0 object-contain"
                    />
                  )}
                </motion.div>
              </div>

              <div className="media-caption flex min-w-0 flex-col justify-between px-3 pt-4 pb-3 sm:px-5 md:p-7">
                <div aria-hidden="true" className="hidden h-16 w-20 bg-[url(/media/editorial/flor-trazo.svg)] bg-contain bg-left bg-no-repeat md:block [@media(max-height:32rem)]:hidden" />
                <header aria-live="polite" aria-atomic="true" className="md:py-6">
                  <p className="studio-kicker text-xs font-semibold text-[#80364E]">
                    {selectedItem.category === 'instagram' ? (
                      <a
                        href={selectedItem.postUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        Ver en Instagram <ArrowUpRight size={15} aria-hidden="true" />
                      </a>
                    ) : selectedItem.type === 'video' ? 'Reel del estudio' : selectedItem.categoryLabel}
                  </p>
                  <h3
                    id="galeria-lightbox-heading"
                    className="mt-1.5 text-balance font-display text-[1.7rem] font-medium italic leading-[1.06] tracking-tight sm:text-3xl lg:text-[2.4rem]"
                  >
                    {selectedItem.title.replace(/^Reel: /, '')}
                  </h3>
                </header>
                <footer className="mt-4 flex items-center gap-3 border-t border-[#D7A9BC]/55 pt-4 md:flex-col md:items-stretch md:gap-5">
                  {selection.items.length > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Diseño anterior"
                        onClick={() => step(-1)}
                        className="dialog-control"
                      >
                        <ChevronLeft size={20} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Siguiente diseño"
                        onClick={() => step(1)}
                        className="dialog-control"
                      >
                        <ChevronRight size={20} aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      pendingPresetRef.current = {
                        notes: selectedItem.category === 'instagram'
                          ? `Me gustaría un diseño similar al de esta publicación: ${selectedItem.postUrl}`
                          : `Me gustaría un diseño similar a «${selectedItem.title}» (${selectedItem.categoryLabel}).`,
                      };
                      playSfx('confirm');
                      trackEvent('portfolio_booking', {
                        item_id: selectedItem.id,
                        category: selectedItem.category,
                      });
                      requestClose();
                    }}
                    className="cta cta--wine inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-2.5 py-3 text-center text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40] max-[360px]:text-xs md:flex-none"
                  >
                    <MessageCircle className="size-4 shrink-0 max-[380px]:hidden" aria-hidden="true" />
                    Cotizar este diseño
                  </button>
                </footer>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </dialog>
    </section>
  );
});
