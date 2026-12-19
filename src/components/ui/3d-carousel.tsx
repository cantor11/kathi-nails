import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
} from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { cn } from '@/lib/utils';
import { playSfx } from '@/lib/soundFx';

export interface CarouselCardItem {
  id: string;
  src: string;
  srcSet?: string;
  alt: string;
  title: string;
  styleTag: string;
  width?: number;
  height?: number;
}

export interface ThreeDPhotoCarouselProps {
  items: readonly CarouselCardItem[];
  onSelectItem: (index: number) => void;
  className?: string;
}

// Adapted from 21st.dev #1529 (3D Carousel by cult-ui) with spring drag inertia,
// pause/play toggle, focus-to-front rotation, accessible prev/next controls, and touch support on 390px mobile
export function ThreeDPhotoCarousel({
  items,
  onSelectItem,
  className,
}: ThreeDPhotoCarouselProps) {
  const reduced = useMotionReduced();
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640,
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hasCardFocus, setHasCardFocus] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const rotation = useMotionValue(0);
  const dragDistanceRef = useRef(0);
  const cylinderRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<{ stop: () => void } | null>(null);
  const transform = useTransform(
    rotation,
    (value) => `rotate3d(0, 1, 0, ${value}deg)`,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const faceCount = Math.max(items.length, 1);
  const stepAngle = 360 / faceCount;
  const cylinderWidth = isMobile ? 1280 : 2100;
  const faceWidth = Math.min(isMobile ? 175 : 235, cylinderWidth / faceCount);
  const radius = Math.round(
    faceWidth / 2 / Math.tan(Math.PI / Math.max(faceCount, 3)) +
      (isMobile ? 28 : 54),
  );

  // Subtle ambient rotation when idle (pauses on manual pause, card focus, hover, drag, or reduced motion)
  useEffect(() => {
    if (reduced || isPaused || hasCardFocus || isDragging || isHovered) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.visibilityState !== 'visible') {
        last = now;
        return;
      }
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      rotation.set(rotation.get() - dt * 6.5);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, isPaused, hasCardFocus, isDragging, isHovered, rotation]);

  const rotateToIndex = (targetIdx: number) => {
    animRef.current?.stop();
    const current = rotation.get();
    const desiredMod = -targetIdx * stepAngle;
    const shortestDelta = ((((desiredMod - current) % 360) + 540) % 360) - 180;
    setActiveIdx(targetIdx);
    animRef.current = animate(rotation, current + shortestDelta, {
      type: 'spring',
      stiffness: 170,
      damping: 26,
      mass: 0.5,
    });
  };

  const stepRing = (dir: -1 | 1) => {
    playSfx('whoosh');
    animRef.current?.stop();
    const nextAngle =
      Math.round(rotation.get() / stepAngle) * stepAngle - dir * stepAngle;
    setActiveIdx((prev) => (prev + dir + faceCount) % faceCount);
    animRef.current = animate(rotation, nextAngle, {
      type: 'spring',
      stiffness: 160,
      damping: 26,
      mass: 0.5,
    });
  };

  const handleCylinderBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const nextFocused = event.relatedTarget as Node | null;
    if (!cylinderRef.current?.contains(nextFocused)) {
      setHasCardFocus(false);
    }
  };

  if (reduced) {
    return (
      <div className={cn('grid grid-cols-2 gap-3 px-4 sm:grid-cols-5', className)}>
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            aria-label={`Ver en detalle desde carrusel 3D: ${item.title}`}
            onClick={() => onSelectItem(idx)}
            className="overflow-hidden rounded-2xl border border-[#C27C92]/30 bg-white text-left shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
          >
            <img
              src={item.src}
              srcSet={item.srcSet}
              alt={item.alt}
              width={item.width ?? 480}
              height={item.height ?? 600}
              loading="lazy"
              decoding="async"
              className="aspect-square w-full object-cover"
            />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn('relative w-full select-none', className)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className="relative flex h-[290px] w-full items-center justify-center overflow-hidden sm:h-[380px]"
        style={{
          perspective: isMobile ? '950px' : '1350px',
          transformStyle: 'preserve-3d',
        }}
      >
        <motion.div
          ref={cylinderRef}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0}
          onPointerDown={() => {
            dragDistanceRef.current = 0;
          }}
          onBlur={handleCylinderBlur}
          onDragStart={() => {
            animRef.current?.stop();
            setIsDragging(true);
            dragDistanceRef.current = 0;
          }}
          onDrag={(_, info) => {
            dragDistanceRef.current += Math.abs(info.delta.x);
            rotation.set(rotation.get() + info.delta.x * (isMobile ? 0.34 : 0.24));
          }}
          onDragEnd={(_, info) => {
            setIsDragging(false);
            const projected = rotation.get() + info.velocity.x * 0.045;
            if (Math.abs(info.velocity.x) > 80) playSfx('whoosh');
            animRef.current = animate(rotation, projected, {
              type: 'spring',
              stiffness: 110,
              damping: 26,
              mass: 0.45,
            });
          }}
          style={{
            transform,
            transformStyle: 'preserve-3d',
            width: faceWidth,
            height: isMobile ? 225 : 295,
          }}
          className="relative flex origin-center cursor-grab items-center justify-center active:cursor-grabbing"
        >
          {items.map((item, i) => (
            <div
              key={item.id}
              className="absolute inset-0 flex origin-center items-center justify-center p-1.5"
              style={{
                width: `${faceWidth}px`,
                transform: `rotateY(${i * stepAngle}deg) translateZ(${radius}px)`,
                backfaceVisibility: 'hidden',
              }}
            >
              <button
                type="button"
                aria-label={`Ver en detalle desde carrusel 3D: ${item.title}`}
                onPointerDown={() => {
                  dragDistanceRef.current = 0;
                }}
                onFocus={() => {
                  setHasCardFocus(true);
                  rotateToIndex(i);
                }}
                onClick={(event) => {
                  if (event.detail !== 0 && dragDistanceRef.current > 10) return;
                  playSfx('tap');
                  onSelectItem(i);
                }}
                className="group relative h-full w-full cursor-pointer overflow-hidden rounded-2xl border border-white/75 bg-[#2A101C] shadow-[0_22px_50px_-14px_rgba(56,26,39,0.45)] transition-transform duration-300 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
              >
                <img
                  src={item.src}
                  srcSet={item.srcSet}
                  sizes="(min-width: 40rem) 235px, 175px"
                  alt={item.alt}
                  width={item.width ?? 480}
                  height={item.height ?? 600}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="pointer-events-none h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#240D18]/85 via-[#240D18]/25 to-transparent px-3 pt-8 pb-2.5 text-left"
                >
                  <span className="block truncate text-[11px] font-medium tracking-wide text-[#F7E4E9]">
                    {item.styleTag}
                  </span>
                </div>
              </button>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Interactive wheel controls + pause/play toggle + status */}
      <div className="mt-2 flex items-center justify-center gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => stepRing(-1)}
          aria-label="Girar carrusel 3D a la izquierda"
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#C27C92]/40 bg-white/80 text-[#381A27] shadow-sm backdrop-blur-md transition active:scale-95 hover:border-[#6E2D40] hover:bg-[#381A27] hover:text-[#F7E4E9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-pressed={isPaused}
          aria-label={isPaused ? 'Reanudar giro 3D' : 'Pausar giro 3D'}
          onClick={() => {
            playSfx('tap');
            setIsPaused((prev) => !prev);
          }}
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#C27C92]/40 bg-white/80 text-[#381A27] shadow-sm backdrop-blur-md transition active:scale-95 hover:border-[#6E2D40] hover:bg-[#381A27] hover:text-[#F7E4E9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
        >
          {isPaused ? (
            <Play className="h-4 w-4 translate-x-0.5" aria-hidden="true" />
          ) : (
            <Pause className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <p className="text-xs font-medium tabular-nums tracking-wide text-[#7B455B]">
          <span className="hidden sm:inline">Desliza para girar · </span>
          {activeIdx + 1} / {faceCount}
        </p>

        <button
          type="button"
          onClick={() => stepRing(1)}
          aria-label="Girar carrusel 3D a la derecha"
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#C27C92]/40 bg-white/80 text-[#381A27] shadow-sm backdrop-blur-md transition active:scale-95 hover:border-[#6E2D40] hover:bg-[#381A27] hover:text-[#F7E4E9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
