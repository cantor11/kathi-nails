import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { getLenis } from '@/lib/smoothScroll';
import { cn } from '@/lib/utils';
import { playSfx } from '@/lib/soundFx';

let scrollLockCount = 0;

function acquireScrollLock(): void {
  scrollLockCount += 1;

  if (scrollLockCount === 1) {
    getLenis()?.stop();
  }
}

function releaseScrollLock(): void {
  if (scrollLockCount === 0) return;

  scrollLockCount -= 1;

  if (scrollLockCount === 0) {
    getLenis()?.start();
  }
}

export function DraggableCardContainer({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn('[perspective:2400px]', className)}>{children}</div>
  );
}

export function DraggableCardBody({
  className,
  children,
  resetSignal = 0,
  initialRotate = 0,
  onCardClick,
}: {
  className?: string;
  children?: React.ReactNode;
  resetSignal?: number;
  initialRotate?: number;
  onCardClick?: () => void;
}) {
  const reduced = useMotionReduced();
  const cardRef = useRef<HTMLDivElement>(null);
  const dragDist = useRef(0);
  const scrollLocked = useRef(false);
  const activePointerId = useRef<number | null>(null);
  const activeTouches = useRef(new Set<number>());

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [zIndex, setZIndex] = useState(1);

  const springConfig = { stiffness: 130, damping: 20, mass: 0.5 };

  const rotateX = useSpring(
    useTransform(mouseY, [-220, 220], [18, -18]),
    springConfig,
  );
  const rotateY = useSpring(
    useTransform(mouseX, [-220, 220], [-18, 18]),
    springConfig,
  );
  const glareOpacity = useSpring(
    useTransform(mouseX, [-220, 0, 220], [0.22, 0, 0.22]),
    springConfig,
  );

  const lockScroll = useCallback(() => {
    if (reduced || scrollLocked.current) return;

    scrollLocked.current = true;
    acquireScrollLock();
  }, [reduced]);

  const unlockScroll = useCallback(() => {
    if (!scrollLocked.current) return;

    scrollLocked.current = false;
    releaseScrollLock();
  }, []);

  const releaseInteraction = useCallback(() => {
    activePointerId.current = null;
    activeTouches.current.clear();
    unlockScroll();
  }, [unlockScroll]);

  const releasePointer = useCallback(
    (pointerId: number) => {
      if (activePointerId.current !== pointerId) return;

      activePointerId.current = null;

      if (activeTouches.current.size === 0) {
        unlockScroll();
      }
    },
    [unlockScroll],
  );

  useEffect(() => {
    x.set(0);
    y.set(0);
    setZIndex(1);
  }, [resetSignal, x, y]);

  useEffect(() => {
    const card = cardRef.current;

    if (reduced || !card) {
      releaseInteraction();
      return;
    }

    const touches = activeTouches.current;
    const options: AddEventListenerOptions = {
      passive: false,
      capture: true,
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (touches.size === 0 && activePointerId.current === null) {
        dragDist.current = 0;
      }

      for (let i = 0; i < event.changedTouches.length; i += 1) {
        touches.add(event.changedTouches[i].identifier);
      }

      lockScroll();
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!scrollLocked.current) return;

      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
    };

    const handleTouchEnd = (event: TouchEvent) => {
      for (let i = 0; i < event.changedTouches.length; i += 1) {
        touches.delete(event.changedTouches[i].identifier);
      }

      if (touches.size === 0) {
        releaseInteraction();
      }
    };

    const handlePointerRelease = (event: PointerEvent) => {
      releasePointer(event.pointerId);
    };

    card.addEventListener('touchstart', handleTouchStart, options);
    card.addEventListener('touchmove', handleTouchMove, options);
    card.addEventListener('touchend', handleTouchEnd, options);
    card.addEventListener('touchcancel', handleTouchEnd, options);

    window.addEventListener('pointerup', handlePointerRelease, true);
    window.addEventListener('pointercancel', handlePointerRelease, true);
    window.addEventListener('blur', releaseInteraction);

    return () => {
      card.removeEventListener('touchstart', handleTouchStart, options);
      card.removeEventListener('touchmove', handleTouchMove, options);
      card.removeEventListener('touchend', handleTouchEnd, options);
      card.removeEventListener('touchcancel', handleTouchEnd, options);

      window.removeEventListener('pointerup', handlePointerRelease, true);
      window.removeEventListener('pointercancel', handlePointerRelease, true);
      window.removeEventListener('blur', releaseInteraction);

      releaseInteraction();
    };
  }, [reduced, lockScroll, releaseInteraction, releasePointer]);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (reduced || !cardRef.current) return;

    const rect = cardRef.current.getBoundingClientRect();

    mouseX.set(event.clientX - (rect.left + rect.width / 2));
    mouseY.set(event.clientY - (rect.top + rect.height / 2));
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      data-lenis-prevent={reduced ? undefined : ''}
      data-lenis-prevent-touch={reduced ? undefined : ''}
      drag={!reduced}
      dragConstraints={{ top: -120, bottom: 120, left: -140, right: 140 }}
      dragElastic={0.18}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;

        dragDist.current = 0;

        if (reduced) return;

        activePointerId.current = event.pointerId;
        lockScroll();
      }}
      onPointerUp={(event) => {
        releasePointer(event.pointerId);
      }}
      onPointerCancel={(event) => {
        releasePointer(event.pointerId);
      }}
      onDragStart={() => {
        lockScroll();
        setZIndex(30);
        playSfx('tap');
      }}
      onDrag={(_, info) => {
        dragDist.current += Math.abs(info.delta.x) + Math.abs(info.delta.y);
      }}
      onDragEnd={() => {
        if (
          activePointerId.current === null &&
          activeTouches.current.size === 0
        ) {
          unlockScroll();
        }

        playSfx('whoosh');
      }}
      onClick={(event) => {
        if (event.detail !== 0 && dragDist.current > 8) return;
        onCardClick?.();
      }}
      style={
        reduced
          ? { rotate: initialRotate }
          : {
              x,
              y,
              rotate: initialRotate,
              rotateX,
              rotateY,
              zIndex,
              touchAction: 'none',
              willChange: 'transform',
            }
      }
      whileHover={reduced ? undefined : { scale: 1.03 }}
      whileTap={reduced ? undefined : { scale: 0.98 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        'relative cursor-grab overflow-hidden rounded-2xl border border-white/80 bg-[#FFF9FB] p-2.5 shadow-[0_24px_60px_-20px_rgba(56,26,39,0.45)] active:cursor-grabbing',
        className,
        !reduced && 'touch-none select-none',
      )}
    >
      {children}
      {!reduced && (
        <motion.div
          aria-hidden="true"
          style={{ opacity: glareOpacity }}
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white to-transparent select-none"
        />
      )}
    </motion.div>
  );
}
