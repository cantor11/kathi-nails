import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
} from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { getLenis } from '@/lib/smoothScroll';
import { cn } from '@/lib/utils';
import { playSfx } from '@/lib/soundFx';

let scrollLockCount = 0;
let topCardZIndex = 10;

const DraggableConstraintsContext =
  createContext<React.RefObject<HTMLDivElement | null> | null>(null);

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

const resetSpring = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  velocity: 0,
} as const;

export function DraggableCardContainer({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <DraggableConstraintsContext.Provider value={containerRef}>
      <div ref={containerRef} className={cn('[perspective:2400px]', className)}>
        {children}
      </div>
    </DraggableConstraintsContext.Provider>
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
  const constraintsRef = useContext(DraggableConstraintsContext);
  const cardRef = useRef<HTMLDivElement>(null);
  const dragDist = useRef(0);
  const scrollLocked = useRef(false);
  const activePointerId = useRef<number | null>(null);
  const activeTouches = useRef(new Set<number>());

  const prevResetSignal = useRef(resetSignal);
  const resetControlsRef = useRef<AnimationPlaybackControls[]>([]);
  const resetFrameRef = useRef<number | null>(null);
  const dragSession = useRef(0);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const bringToFront = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;
    topCardZIndex += 1;
    card.style.zIndex = String(topCardZIndex);
  }, []);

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

  const stopResetAnimation = useCallback(() => {
    dragSession.current += 1;

    if (resetFrameRef.current !== null) {
      cancelAnimationFrame(resetFrameRef.current);
      resetFrameRef.current = null;
    }

    for (const control of resetControlsRef.current) {
      control.stop();
    }

    resetControlsRef.current = [];
  }, []);

  const startResetSpring = useCallback(() => {
    resetControlsRef.current = [
      animate(x, 0, resetSpring),
      animate(y, 0, resetSpring),
    ];
  }, [x, y]);

  useEffect(() => {
    if (resetSignal === prevResetSignal.current) return;

    prevResetSignal.current = resetSignal;

    x.stop();
    y.stop();
    rotateX.stop();
    rotateY.stop();
    glareOpacity.stop();

    mouseX.set(0);
    mouseY.set(0);

    stopResetAnimation();

    if (cardRef.current) {
      cardRef.current.style.zIndex = '1';
    }
    releaseInteraction();

    if (reduced) {
      x.jump(0);
      y.jump(0);
      return;
    }

    const session = dragSession.current;

    startResetSpring();

    // Reassert the reset after Motion finishes scheduling drag inertia.
    resetFrameRef.current = requestAnimationFrame(() => {
      resetFrameRef.current = null;

      if (dragSession.current !== session) return;

      if (x.isAnimating() || y.isAnimating()) {
        x.stop();
        y.stop();

        for (const control of resetControlsRef.current) {
          control.stop();
        }

        resetControlsRef.current = [];

        startResetSpring();
      }
    });
  }, [
    resetSignal,
    reduced,
    x,
    y,
    rotateX,
    rotateY,
    glareOpacity,
    mouseX,
    mouseY,
    stopResetAnimation,
    startResetSpring,
    releaseInteraction,
  ]);

  useEffect(() => {
    return () => {
      stopResetAnimation();
    };
  }, [stopResetAnimation]);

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
      data-lenis-prevent-touch={reduced ? undefined : ''}
      drag={!reduced}
      dragConstraints={constraintsRef ?? undefined}
      dragElastic={0.08}
      dragTransition={{
        bounceStiffness: 260,
        bounceDamping: 30,
        power: 0.16,
        timeConstant: 180,
      }}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;

        dragDist.current = 0;

        if (reduced) return;

        stopResetAnimation();
        bringToFront();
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
        stopResetAnimation();
        bringToFront();
        lockScroll();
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
              touchAction: 'none',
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
