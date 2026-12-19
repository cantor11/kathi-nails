import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { cn } from '@/lib/utils';
import { playSfx } from '@/lib/soundFx';

// Adapted from Aceternity UI DraggableCard with bounded drag area & mobile-friendly tilt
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

  useEffect(() => {
    x.set(0);
    y.set(0);
    setZIndex(1);
  }, [resetSignal, x, y]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set(e.clientX - (rect.left + rect.width / 2));
    mouseY.set(e.clientY - (rect.top + rect.height / 2));
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      drag={!reduced}
      dragConstraints={{ top: -120, bottom: 120, left: -140, right: 140 }}
      dragElastic={0.18}
      onPointerDown={() => {
        dragDist.current = 0;
      }}
      onDragStart={() => {
        dragDist.current = 0;
        setZIndex(30);
        playSfx('tap');
      }}
      onDrag={(_, info) => {
        dragDist.current += Math.abs(info.delta.x) + Math.abs(info.delta.y);
      }}
      onDragEnd={() => {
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
