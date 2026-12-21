import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { getLenis } from '@/lib/smoothScroll';
import { playSfx } from '@/lib/soundFx';
import type { PortfolioItem } from '@/types/kathi';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export interface LookbookCarouselProps {
  items: readonly PortfolioItem[];
  categoryKey: string;
  onSelectItem: (index: number) => void;
}

const CONTROL_CLASS =
  'inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-[#6E2D40] ring-1 ring-inset ring-[#D7A9BC] transition-colors duration-300 ease-out enabled:hover:bg-[#6E2D40] enabled:hover:text-[#FFF8FA] enabled:active:bg-[#381A27] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#823B5D] disabled:cursor-default disabled:opacity-35';

const DRAG_THRESHOLD = 8;

interface DragState {
  pointerId: number;
  startX: number;
  scrollLeft: number;
}

interface TouchGesture {
  startX: number;
  startY: number;
  startScrollLeft: number;
  currentIndex: number;
  lastX: number;
  lastTime: number;
  velocityX: number;
  axis: 'x' | 'y' | null;
}

export function LookbookCarousel({
  items,
  categoryKey,
  onSelectItem,
}: LookbookCarouselProps) {
  const reducedMotion = useMotionReduced();
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const draggedRef = useRef(false);
  const frameRef = useRef<number | null>(null);
  const cancelScrollAnimRef = useRef<(() => void) | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const count = items.length;
  const currentIndex = Math.min(activeIndex, Math.max(0, count - 1));
  const progress = count ? ((currentIndex + 1) / count) * 100 : 0;

  const getNearestIndex = useCallback(() => {
    const track = trackRef.current;

    if (!track || !track.children.length) return 0;

    const alignStart = track.clientWidth >= 700;
    const anchor = alignStart
      ? track.scrollLeft
      : track.scrollLeft + track.clientWidth / 2;
    let nearestIndex = 0;
    let nearestDistance = Infinity;

    for (let index = 0; index < track.children.length; index += 1) {
      const slide = track.children.item(index) as HTMLElement | null;

      if (!slide) continue;

      const slideAnchor = alignStart
        ? slide.offsetLeft
        : slide.offsetLeft + slide.offsetWidth / 2;
      const distance = Math.abs(slideAnchor - anchor);

      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    }

    return nearestIndex;
  }, []);

  const syncActiveIndex = useCallback(() => {
    if (frameRef.current !== null) return;

    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      setActiveIndex(getNearestIndex());
    });
  }, [getNearestIndex]);

  const scrollToIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;

      if (!track || count === 0) return;

      const targetIndex = Math.max(0, Math.min(index, count - 1));
      const slide = track.children.item(targetIndex) as HTMLElement | null;

      if (!slide) return;

      const alignStart = track.clientWidth >= 700;
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const rawTarget = alignStart
        ? slide.offsetLeft
        : slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
      const targetLeft = Math.max(0, Math.min(rawTarget, maxScroll));

      cancelScrollAnimRef.current?.();
      setActiveIndex(targetIndex);

      const from = track.scrollLeft;
      const distance = targetLeft - from;

      if (reducedMotion || Math.abs(distance) < 1) {
        track.scrollLeft = targetLeft;
        syncActiveIndex();
        return;
      }

      const previousSnap = track.style.scrollSnapType;
      const previousBehavior = track.style.scrollBehavior;
      track.style.scrollSnapType = 'none';
      track.style.scrollBehavior = 'auto';

      const controller = new AbortController();
      const listenerOpts = { passive: true, signal: controller.signal };
      let rafId = 0;
      let startTime: number | undefined;
      const duration = Math.min(540, Math.max(360, 340 + Math.abs(distance) * 0.25));

      const cleanup = () => {
        cancelAnimationFrame(rafId);
        controller.abort();
        track.style.scrollSnapType = previousSnap;
        track.style.scrollBehavior = previousBehavior;
        if (cancelScrollAnimRef.current === cleanup) {
          cancelScrollAnimRef.current = null;
        }
      };

      cancelScrollAnimRef.current = cleanup;
      track.addEventListener('pointerdown', cleanup, listenerOpts);
      track.addEventListener('touchstart', cleanup, listenerOpts);
      track.addEventListener('wheel', cleanup, listenerOpts);
      window.addEventListener('resize', cleanup, listenerOpts);

      const tick = (now: number) => {
        startTime ??= now;
        const t = Math.min((now - startTime) / duration, 1);
        track.scrollLeft = from + distance * easeInOutCubic(t);

        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          track.scrollLeft = targetLeft;
          rafId = requestAnimationFrame(() => {
            cleanup();
            syncActiveIndex();
          });
        }
      };

      rafId = requestAnimationFrame(tick);
    },
    [count, reducedMotion, syncActiveIndex],
  );

  useLayoutEffect(() => {
    return () => {
      cancelScrollAnimRef.current?.();
    };
  }, [categoryKey, reducedMotion]);

  useEffect(() => {
    const track = trackRef.current;

    if (!track) return;

    cancelScrollAnimRef.current?.();
    dragRef.current = null;
    draggedRef.current = false;
    track.style.removeProperty('scroll-snap-type');
    setIsDragging(false);
    setActiveIndex(0);
    track.scrollLeft = 0;
  }, [categoryKey]);

  useEffect(() => {
    const track = trackRef.current;

    if (!track || count < 2) return;

    let gesture: TouchGesture | null = null;

    function restoreScroll(track: HTMLDivElement) {
      track.style.removeProperty('scroll-snap-type');
      getLenis()?.start();
    }

    const handleTouchEnd = (event: TouchEvent) => {
      const finished = gesture;
      gesture = null;

      if (finished?.axis !== 'x') return;

      if (event.cancelable) event.preventDefault();
      event.stopPropagation();

      const dx = finished.lastX - finished.startX;
      const nearestIndex = getNearestIndex();
      const velocityX =
        event.timeStamp - finished.lastTime <= 100 ? finished.velocityX : 0;
      const targetIndex =
        Math.abs(dx) > 42 || Math.abs(velocityX) > 0.35
          ? Math.max(
              0,
              Math.min(
                finished.currentIndex + (dx < 0 ? 1 : -1),
                count - 1,
              ),
            )
          : nearestIndex;

      restoreScroll(track);
      if (targetIndex !== finished.currentIndex) playSfx('tap');
      scrollToIndex(targetIndex);
    };

    const handleTouchStart = (event: TouchEvent) => {
      const touch = event.touches.item(0);

      if (event.touches.length !== 1 || !touch) {
        if (gesture?.axis === 'x') {
          const nearestIndex = getNearestIndex();
          restoreScroll(track);
          scrollToIndex(nearestIndex);
        }

        gesture = null;
        return;
      }

      draggedRef.current = false;
      gesture = {
        startX: touch.clientX,
        startY: touch.clientY,
        startScrollLeft: track.scrollLeft,
        currentIndex: getNearestIndex(),
        lastX: touch.clientX,
        lastTime: event.timeStamp,
        velocityX: 0,
        axis: null,
      };
    };

    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches.item(0);

      if (!gesture || event.touches.length !== 1 || !touch) return;

      const dx = touch.clientX - gesture.startX;
      const dy = touch.clientY - gesture.startY;
      const elapsed = event.timeStamp - gesture.lastTime;

      if (elapsed > 0) {
        gesture.velocityX = (touch.clientX - gesture.lastX) / elapsed;
      }

      gesture.lastX = touch.clientX;
      gesture.lastTime = event.timeStamp;

      if (gesture.axis === null && Math.hypot(dx, dy) > 6) {
        if (Math.abs(dx) >= Math.abs(dy) * 0.72) {
          gesture.axis = 'x';
          draggedRef.current = true;
          getLenis()?.stop();
          track.style.scrollSnapType = 'none';
        } else {
          gesture.axis = 'y';
        }
      }

      if (gesture.axis === 'x') {
        if (event.cancelable) event.preventDefault();
        event.stopPropagation();
        track.scrollLeft = gesture.startScrollLeft - dx;
      }
    };

    const options = { passive: false };

    track.addEventListener('touchstart', handleTouchStart, options);
    track.addEventListener('touchmove', handleTouchMove, options);
    track.addEventListener('touchend', handleTouchEnd, options);
    track.addEventListener('touchcancel', handleTouchEnd, options);

    return () => {
      track.removeEventListener('touchstart', handleTouchStart);
      track.removeEventListener('touchmove', handleTouchMove);
      track.removeEventListener('touchend', handleTouchEnd);
      track.removeEventListener('touchcancel', handleTouchEnd);
      restoreScroll(track);
    };
  }, [categoryKey, count, getNearestIndex, scrollToIndex]);

  useEffect(() => {
    const track = trackRef.current;

    if (!track) return;

    const observer = new ResizeObserver(syncActiveIndex);

    observer.observe(track);
    syncActiveIndex();

    return () => {
      observer.disconnect();

      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [count, syncActiveIndex]);

  function navigate(index: number) {
    if (index < 0 || index >= count) return;

    playSfx('tap');
    scrollToIndex(index);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    draggedRef.current = false;

    if (
      event.pointerType !== 'mouse' ||
      event.button !== 0 ||
      !event.isPrimary ||
      count < 2
    ) {
      return;
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      scrollLeft: event.currentTarget.scrollLeft,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;

    if (
      event.pointerType !== 'mouse' ||
      !drag ||
      drag.pointerId !== event.pointerId
    ) {
      return;
    }

    const track = event.currentTarget;
    const delta = event.clientX - drag.startX;

    if (!draggedRef.current) {
      if (Math.abs(delta) <= DRAG_THRESHOLD) return;

      draggedRef.current = true;
      track.setPointerCapture(event.pointerId);
      track.style.scrollSnapType = 'none';
      setIsDragging(true);
    }

    event.preventDefault();
    track.scrollLeft = drag.scrollLeft - delta;
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;

    if (
      event.pointerType !== 'mouse' ||
      !drag ||
      drag.pointerId !== event.pointerId
    ) {
      return;
    }

    const track = event.currentTarget;

    dragRef.current = null;

    if (!draggedRef.current) return;

    const nearestIndex = getNearestIndex();

    if (track.hasPointerCapture(event.pointerId)) {
      track.releasePointerCapture(event.pointerId);
    }

    track.style.removeProperty('scroll-snap-type');
    setIsDragging(false);
    scrollToIndex(nearestIndex);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      count < 2
    ) {
      return;
    }

    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();

    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = Math.max(
      0,
      Math.min(currentIndex + direction, count - 1),
    );

    if (nextIndex === currentIndex) return;

    navigate(nextIndex);

    const track = trackRef.current;

    if (track?.contains(event.target as Node)) {
      const slide = track.children.item(nextIndex) as HTMLButtonElement | null;

      slide?.focus({ preventScroll: true });
    }
  }

  return (
    <section
      aria-label="Colección completa de diseños"
      aria-roledescription="carrusel"
      onKeyDown={handleKeyDown}
      className="relative min-w-0"
    >
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={categoryKey}
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: {
              duration: reducedMotion ? 0 : 0.22,
              ease: [0.22, 1, 0.36, 1],
            },
          }}
          exit={{
            opacity: 0,
            y: reducedMotion ? 0 : -4,
            transition: {
              duration: reducedMotion ? 0 : 0.14,
              ease: 'easeIn',
            },
          }}
        >
          <div
            ref={trackRef}
            id="galeria-lookbook-grid"
            data-testid="lookbook-grid"
            onScroll={syncActiveIndex}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            onPointerLeave={(event) => {
              if (!draggedRef.current) handlePointerEnd(event);
            }}
            onClickCapture={(event) => {
              if (draggedRef.current && event.detail !== 0) {
                event.preventDefault();
                event.stopPropagation();
                draggedRef.current = false;
              }
            }}
            className={`relative flex items-start gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory py-2 select-none [scrollbar-width:none] [touch-action:pan-y_pinch-zoom] [&::-webkit-scrollbar]:hidden sm:gap-5 lg:gap-7 ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {items.map((item, index) => {
              const isActive = index === currentIndex;

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={`Ampliar diseño: ${item.title} ${item.categoryLabel}`}
                  aria-current={isActive ? 'true' : undefined}
                  onClick={() => onSelectItem(index)}
                  className={`group w-[78vw] max-w-[300px] shrink-0 snap-center text-left first:ml-[max(0px,calc(50%_-_min(39vw,150px)))] last:mr-[max(0px,calc(50%_-_min(39vw,150px)))] focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#823B5D] sm:w-[310px] sm:max-w-none sm:first:ml-[max(0px,calc(50%_-_155px))] sm:last:mr-[max(0px,calc(50%_-_155px))] md:w-[270px] md:snap-start md:first:ml-0 md:last:mr-0 lg:w-[290px] xl:w-[305px] ${
                    isDragging ? 'cursor-grabbing' : 'cursor-zoom-in'
                  }`}
                >
                  <span
                    className={`block origin-center transition-[transform,opacity] duration-300 ease-out ${
                      isActive
                        ? 'scale-100 opacity-100'
                        : 'scale-[0.96] opacity-85 hover:scale-100 hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 md:scale-100 md:opacity-95'
                    }`}
                  >
                    <span className="block aspect-[4/5] overflow-hidden rounded-2xl bg-[#EBC1D0]">
                      <img
                        src={item.src480 ?? item.src960 ?? item.src}
                        srcSet={
                          [
                            item.src480 && `${item.src480} 480w`,
                            item.src960 && `${item.src960} 960w`,
                          ]
                            .filter(Boolean)
                            .join(', ') || undefined
                        }
                        sizes="(min-width: 1024px) 370px, (min-width: 768px) 340px, (min-width: 640px) 310px, (min-width: 385px) 300px, 78vw"
                        alt={item.alt}
                        width={item.width}
                        height={item.height}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className="pointer-events-none size-full object-cover"
                      />
                    </span>

                    <span className="mt-4 block space-y-1 px-0.5 sm:mt-4">
                      <span className="font-display block text-xl leading-tight font-medium text-[#381A27] sm:text-xl lg:text-[1.2rem]">
                        {item.title}
                      </span>
                      <span className="block text-xs font-medium text-[#753B57]">
                        {item.categoryLabel}
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>

      {count > 0 && (
        <div className="mx-auto mt-5 flex max-w-5xl items-center justify-between gap-5 px-1 sm:mt-8 sm:gap-10">
          <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">
            <p
              aria-live="polite"
              aria-atomic="true"
              className="shrink-0 text-sm font-medium whitespace-nowrap text-[#6E2D40] tabular-nums"
            >
              {currentIndex + 1} de {count}
            </p>

            <div className="relative flex h-11 min-w-0 max-w-xs flex-1 items-center">
              <div
                aria-hidden="true"
                className="pointer-events-none relative h-1 w-full overflow-hidden rounded-full bg-[#D7A9BC]/55"
              >
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[#6E2D40] transition-[width] duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <input
                type="range"
                min={0}
                max={Math.max(0, count - 1)}
                step={1}
                value={currentIndex}
                disabled={count < 2}
                aria-label="Explorar diseños de la colección"
                aria-valuetext={`Diseño ${currentIndex + 1} de ${count}`}
                aria-controls="galeria-lookbook-grid"
                onChange={(event) => {
                  const index = Number(event.currentTarget.value);

                  if (index !== currentIndex) scrollToIndex(index);
                }}
                className="absolute inset-0 h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#823B5D] disabled:cursor-default [&::-moz-range-thumb]:size-2 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#6E2D40] [&::-webkit-slider-thumb]:size-2 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#6E2D40]"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-label="Diseño anterior en colección"
              aria-controls="galeria-lookbook-grid"
              disabled={currentIndex === 0}
              onClick={() => navigate(currentIndex - 1)}
              className={CONTROL_CLASS}
            >
              <ChevronLeft size={20} strokeWidth={1.6} aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Siguiente diseño en colección"
              aria-controls="galeria-lookbook-grid"
              disabled={currentIndex >= count - 1}
              onClick={() => navigate(currentIndex + 1)}
              className={CONTROL_CLASS}
            >
              <ChevronRight size={20} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
