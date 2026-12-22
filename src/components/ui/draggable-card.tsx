import { useCallback, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { getLenis } from '@/lib/smoothScroll';
import { cn } from '@/lib/utils';
import { playSfx } from '@/lib/soundFx';

let topCardZIndex = 1;

type Drag = {
  id: number;
  moved: boolean;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  x: number;
  y: number;
  frame: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

// The card only translates. Its rotated footprint stays constant during the gesture.
function measureCard(card: HTMLDivElement) {
  const table = card.parentElement!.getBoundingClientRect();
  const photo = card.getBoundingClientRect();
  const { e: originX, f: originY } = new DOMMatrixReadOnly(getComputedStyle(card).transform);
  return {
    originX,
    originY,
    left: originX + table.left - photo.left + 1,
    right: originX + table.right - photo.right - 1,
    top: originY + table.top - photo.top + 1,
    bottom: originY + table.bottom - photo.bottom - 1,
  };
}

function positionCard(
  card: HTMLDivElement,
  bounds: ReturnType<typeof measureCard>,
  angle: number,
  x = bounds.originX,
  y = bounds.originY,
) {
  const dx = clamp(x, bounds.left, bounds.right);
  const dy = clamp(y, bounds.top, bounds.bottom);
  if (dx === bounds.originX && dy === bounds.originY) return;
  bounds.originX = dx;
  bounds.originY = dy;
  card.style.transform = `translate(${dx}px, ${dy}px) rotate(${angle}deg)`;
}

export function DraggableCardContainer({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn('relative isolate overflow-clip [overflow-clip-margin:8px]', className)}>
      {children}
    </div>
  );
}

const springConfig = { stiffness: 130, damping: 20, mass: 0.5 };

export function DraggableCardBody({
  className,
  children,
  resetSignal = 0,
  initialRotate = 0,
  onCardClick,
}: {
  className?: string;
  children?: ReactNode;
  resetSignal?: number;
  initialRotate?: number;
  onCardClick?: () => void;
}) {
  const reduced = useMotionReduced();
  const canTilt = !reduced && window.matchMedia('(any-hover: hover)').matches;
  const cardRef = useRef<HTMLDivElement>(null);
  const boundsRef = useRef<ReturnType<typeof measureCard> | null>(null);
  const drag = useRef<Drag | null>(null);
  const skipClick = useRef(false);
  const prevResetSignal = useRef(resetSignal);
  const reset = useRef<Animation | null>(null);
  const origin = `rotate(${initialRotate}deg)`;
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-220, 220], [18, -18]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-220, 220], [-18, 18]), springConfig);
  const glareOpacity = useSpring(useTransform(mouseX, [-220, 0, 220], [0.22, 0, 0.22]), springConfig);

  const clearTilt = useCallback(() => {
    mouseX.set(0);
    mouseY.set(0);
  }, [mouseX, mouseY]);

  const endDrag = useCallback(() => {
    const active = drag.current;
    if (!active) return;
    cancelAnimationFrame(active.frame);
    drag.current = null;
    const card = cardRef.current;
    if (card?.hasPointerCapture(active.id)) card.releasePointerCapture(active.id);
    if (card) {
      card.onpointermove = null;
      card.style.willChange = '';
    }
    if (active.moved) getLenis()?.start();
  }, []);

  useLayoutEffect(() => {
    const card = cardRef.current!;
    const observer = new ResizeObserver(() => {
      reset.current?.cancel();
      const bounds = measureCard(card);
      boundsRef.current = bounds;
      if (bounds.originX || bounds.originY) positionCard(card, bounds, initialRotate);
    });
    observer.observe(card.parentElement!);
    observer.observe(card);
    window.addEventListener('blur', endDrag);
    return () => {
      observer.disconnect();
      reset.current?.cancel();
      window.removeEventListener('blur', endDrag);
      endDrag();
    };
  }, [endDrag, initialRotate]);

  useLayoutEffect(() => {
    if (resetSignal === prevResetSignal.current && !reduced) return;
    prevResetSignal.current = resetSignal;
    endDrag();
    clearTilt();
    const card = cardRef.current!;
    const from = getComputedStyle(card).transform;
    reset.current?.cancel();
    boundsRef.current = null;
    card.style.zIndex = '';
    card.style.transform = origin;
    if (!reduced) {
      reset.current = card.animate([{ transform: from }, { transform: origin }], {
        duration: 320,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      });
    }
  }, [resetSignal, reduced, clearTilt, endDrag, origin]);

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || drag.current) return;
    skipClick.current = false;
    if (reduced) return;
    const card = event.currentTarget;
    const bounds = boundsRef.current ??= measureCard(card);
    if (reset.current?.playState === 'running') {
      const from = getComputedStyle(card).transform;
      reset.current.cancel();
      card.style.transform = from;
    }
    reset.current = null;
    clearTilt();
    card.setPointerCapture(event.pointerId);
    card.onpointermove = updateDrag;
    card.style.willChange = 'transform';
    card.style.zIndex = String(++topCardZIndex);
    drag.current = {
      id: event.pointerId,
      moved: false,
      startX: event.clientX,
      startY: event.clientY,
      originX: bounds.originX,
      originY: bounds.originY,
      x: bounds.originX,
      y: bounds.originY,
      frame: 0,
    };
  }

  function paintDrag() {
    const active = drag.current;
    if (!active || !cardRef.current || !boundsRef.current) return;
    active.frame = 0;
    positionCard(cardRef.current, boundsRef.current, initialRotate, active.x, active.y);
  }

  function hover(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || event.buttons || drag.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left - rect.width / 2);
    mouseY.set(event.clientY - rect.top - rect.height / 2);
  }

  function updateDrag(event: globalThis.PointerEvent) {
    const active = drag.current;
    if (active?.id !== event.pointerId) return;
    if (event.type === 'pointermove') event.stopPropagation();
    const dx = event.clientX - active.startX;
    const dy = event.clientY - active.startY;
    if (!active.moved) {
      if (dx * dx + dy * dy < 36) return;
      active.moved = true;
      skipClick.current = true;
      getLenis()?.stop();
      playSfx('tap');
    }
    active.x = active.originX + dx;
    active.y = active.originY + dy;
    if (!active.frame) active.frame = requestAnimationFrame(paintDrag);
  }

  function pointerEnd(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (active?.id !== event.pointerId) return;
    if (event.type === 'pointerup') updateDrag(event.nativeEvent);
    if (active.frame) {
      cancelAnimationFrame(active.frame);
      paintDrag();
    }
    endDrag();
    if (event.type !== 'pointerup') return;
    if (active.moved) {
      playSfx('whoosh');
    } else if (event.pointerType === 'touch') {
      // Browsers can suppress the click following a quick flick and a tap.
      skipClick.current = true;
      onCardClick?.();
    }
  }

  return (
    <div
      ref={cardRef}
      data-lenis-prevent-touch={reduced ? undefined : ''}
      onPointerDown={pointerDown}
      onPointerMove={canTilt ? hover : undefined}
      onPointerLeave={clearTilt}
      onPointerUp={pointerEnd}
      onPointerCancel={pointerEnd}
      onLostPointerCapture={pointerEnd}
      onClick={(event) => {
        if (event.detail !== 0 && skipClick.current) return;
        onCardClick?.();
      }}
      style={{ transform: origin }}
      className={cn(
        'relative cursor-grab overflow-hidden rounded-2xl border border-white/80 bg-[#FFF9FB] p-2.5 shadow-[0_24px_60px_-20px_rgba(56,26,39,0.45)] active:cursor-grabbing [perspective:900px]',
        className,
        !reduced && 'touch-none select-none',
      )}
    >
      {canTilt ? (
        <motion.div
          tabIndex={-1}
          style={{ rotateX, rotateY }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
        >
          {children}
        </motion.div>
      ) : children}
      {canTilt && (
        <motion.div
          aria-hidden="true"
          style={{ opacity: glareOpacity }}
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white to-transparent select-none"
        />
      )}
    </div>
  );
}
