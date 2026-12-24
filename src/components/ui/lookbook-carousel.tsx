import {
  memo,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { playSfx } from '@/lib/soundFx';
import type { PortfolioItem } from '@/types/kathi';

export interface LookbookCarouselProps {
  items: readonly PortfolioItem[];
  onSelectItem: (index: number) => void;
}

const CONTROL_CLASS =
  'inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-[#6E2D40] ring-1 ring-inset ring-[#D7A9BC] transition-colors duration-300 ease-out enabled:hover:bg-[#6E2D40] enabled:hover:text-[#FFF8FA] enabled:active:bg-[#381A27] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#823B5D] disabled:cursor-default disabled:opacity-35';

const DRAG_THRESHOLD = 8;

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startPosition: number;
  lastX: number;
  lastTime: number;
  velocity: number;
}

export const LookbookCarousel = memo(function LookbookCarousel({
  items,
  onSelectItem,
}: LookbookCarouselProps) {
  const reducedMotion = useMotionReduced();
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const draggedRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const targetRef = useRef(0);
  const position = useMotionValue(0);
  const count = items.length;
  const lastIndex = Math.max(0, count - 1);
  const progress = useTransform(position, [0, lastIndex || 1], [0, 1]);
  const thumbX = useTransform(progress, [0, 1], ['0%', '100%']);
  const stepRef = useRef(0);

  const scrollToIndex = useCallback((index: number) => {
    const target = Math.max(0, Math.min(index, lastIndex));
    targetRef.current = target;
    setCurrentIndex(target);

    if (reducedMotion) {
      position.jump(target);
    } else {
      animate(position, target, {
        type: 'spring',
        stiffness: 260,
        damping: 33,
        restDelta: 0.001,
        restSpeed: 0.01,
      });
    }
  }, [lastIndex, position, reducedMotion]);

  const navigate = useCallback((direction: number) => {
    const next = targetRef.current + direction;
    if (next < 0 || next > lastIndex) return;

    playSfx('tap');
    scrollToIndex(next);
  }, [lastIndex, scrollToIndex]);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || !lastIndex) return;

    const measure = () => {
      stepRef.current = (track.scrollWidth - track.clientWidth) / lastIndex;
      track.scrollLeft = position.get() * stepRef.current;
    };
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    observer.observe(track.children[0]);
    measure();
    const unsubscribe = position.on('change', (value) => {
      track.scrollLeft = value * stepRef.current;
    });

    return () => {
      observer.disconnect();
      unsubscribe();
      position.stop();
    };
  }, [lastIndex, position]);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || !lastIndex) return;

    let lastWheelTime = -Infinity;
    const handleWheel = (event: WheelEvent) => {
      const delta = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      if (event.ctrlKey || !delta || (!event.shiftKey && Math.abs(delta) <= Math.abs(event.deltaY))) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const newGesture = event.timeStamp - lastWheelTime > 140;
      lastWheelTime = event.timeStamp;
      if (newGesture) navigate(Math.sign(delta));
    };

    // Prevent touch inertia from swallowing the next tap after a horizontal swipe.
    const handleTouchMove = (event: TouchEvent) => {
      if (draggedRef.current && event.touches.length === 1 && event.cancelable) {
        event.preventDefault();
      }
    };

    track.addEventListener('touchmove', handleTouchMove, { passive: false });
    track.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      track.removeEventListener('touchmove', handleTouchMove);
      track.removeEventListener('wheel', handleWheel);
    };
  }, [lastIndex, navigate]);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || !lastIndex) return;

    draggedRef.current = false;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPosition: position.get(),
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    if (!draggedRef.current) {
      const dy = event.clientY - drag.startY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= DRAG_THRESHOLD) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        dragRef.current = null;
        return;
      }

      draggedRef.current = true;
      drag.startPosition = position.get();
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsDragging(true);
    }

    const elapsed = event.timeStamp - drag.lastTime;
    if (elapsed > 0) drag.velocity = (event.clientX - drag.lastX) / elapsed;
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;

    const start = Math.round(drag.startPosition);
    const min = Math.max(0, start - 1);
    const max = Math.min(lastIndex, start + 1);
    const next = drag.startPosition - dx / Math.max(1, stepRef.current);
    position.jump(Math.max(min, Math.min(max, next)));
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;
    if (!draggedRef.current) return;
    setIsDragging(false);

    const start = Math.round(drag.startPosition);
    const dx = drag.lastX - drag.startX;
    const isFlick = event.timeStamp - drag.lastTime < 100 && Math.abs(drag.velocity) > 0.35;
    const advance = event.type === 'pointerup' && (Math.abs(dx) > 42 || isFlick);
    const target = advance ? start - Math.sign(dx) : start;
    if (target !== start && target >= 0 && target <= lastIndex) playSfx('tap');
    scrollToIndex(target);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.target instanceof HTMLInputElement ||
      !lastIndex
    ) return;

    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    navigate(event.key === 'ArrowRight' ? 1 : -1);

    const track = trackRef.current;
    if (track?.contains(event.target as Node)) {
      const slide = track.children.item(targetRef.current) as HTMLButtonElement;
      slide.focus({ preventScroll: true });
    }
  }

  return (
    <section
      aria-label="Colección completa de diseños"
      aria-roledescription="carrusel"
      onKeyDown={handleKeyDown}
      className="relative min-w-0"
    >
      <div
        ref={trackRef}
        id="galeria-lookbook-grid"
        data-testid="lookbook-grid"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={(event) => {
          if (event.target === event.currentTarget) handlePointerEnd(event);
        }}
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
        className={`relative flex items-start gap-3 overflow-x-hidden overscroll-x-contain py-2 select-none [scrollbar-width:none] [touch-action:pan-y_pinch-zoom] [&::-webkit-scrollbar]:hidden sm:gap-5 lg:gap-7 ${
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
              onFocus={(event) => {
                if (event.currentTarget.matches(':focus-visible') && index !== targetRef.current) {
                  scrollToIndex(index);
                }
              }}
              onClick={() => onSelectItem(index)}
              className={`group w-[78vw] max-w-[300px] shrink-0 text-left first:ml-[max(0px,calc(50%_-_min(39vw,150px)))] last:mr-[max(0px,calc(50%_-_min(39vw,150px)))] focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#823B5D] sm:w-[310px] sm:max-w-none sm:first:ml-[max(0px,calc(50%_-_155px))] sm:last:mr-[max(0px,calc(50%_-_155px))] md:w-[270px] md:first:ml-0 md:last:mr-0 lg:w-[calc((100%-5.25rem)/4)] ${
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
                  <span className="font-display block text-xl leading-tight font-medium text-[#381A27] sm:text-xl lg:min-h-[2lh] lg:text-[1.2rem]">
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

      {count > 0 && (
        <div className="mx-auto mt-5 flex max-w-5xl items-center justify-between gap-5 px-1 sm:mt-8 sm:gap-10 lg:max-w-none lg:px-0">
          <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">
            <p
              aria-live="polite"
              aria-atomic="true"
              className="shrink-0 text-sm font-medium whitespace-nowrap text-[#6E2D40] tabular-nums"
            >
              {currentIndex + 1} de {count}
            </p>

            <div className="relative flex h-11 min-w-0 max-w-xs flex-1 items-center">
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-1 h-1 rounded-full bg-[#D7A9BC]/55">
                <motion.div
                  className="absolute inset-0 origin-left rounded-full bg-[#6E2D40]"
                  style={{ scaleX: progress }}
                />
                <motion.div className="absolute inset-0" style={{ x: thumbX }}>
                  <span className="absolute -top-0.5 -left-1 size-2 rounded-full bg-[#6E2D40]" />
                </motion.div>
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
                className="absolute inset-0 h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#823B5D] disabled:cursor-default [&::-moz-range-thumb]:size-2 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:size-2 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-transparent"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-label="Diseño anterior en colección"
              aria-controls="galeria-lookbook-grid"
              disabled={currentIndex === 0}
              onClick={() => navigate(-1)}
              className={CONTROL_CLASS}
            >
              <ChevronLeft size={20} strokeWidth={1.6} aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Siguiente diseño en colección"
              aria-controls="galeria-lookbook-grid"
              disabled={currentIndex >= count - 1}
              onClick={() => navigate(1)}
              className={CONTROL_CLASS}
            >
              <ChevronRight size={20} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
});
