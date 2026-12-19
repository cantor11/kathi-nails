import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useMotionTemplate, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

interface Position {
  x: number;
  y: number;
}

export interface LensProps {
  children: React.ReactNode;
  zoomFactor?: number;
  lensSize?: number;
  duration?: number;
  ariaLabel?: string;
  className?: string;
}

export function Lens({
  children,
  zoomFactor = 1.6,
  lensSize = 170,
  duration = 0.14,
  ariaLabel = 'Acercar detalle del diseño',
  className,
}: LensProps) {
  const prefersReducedMotion = useReducedMotion();
  const [canZoom, setCanZoom] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [mousePosition, setMousePosition] = useState<Position>({ x: 0, y: 0 });

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setCanZoom(finePointer.matches && !prefersReducedMotion);
    update();
    finePointer.addEventListener('change', update);
    return () => finePointer.removeEventListener('change', update);
  }, [prefersReducedMotion]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  }, []);

  const maskImage = useMotionTemplate`radial-gradient(circle ${
    lensSize / 2
  }px at ${mousePosition.x}px ${mousePosition.y}px, black 98%, transparent 100%)`;

  const lensOverlay = useMemo(() => {
    const { x, y } = mousePosition;
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.86 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration }}
        className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
        style={{
          maskImage,
          WebkitMaskImage: maskImage,
          transformOrigin: `${x}px ${y}px`,
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            transform: `scale(${zoomFactor})`,
            transformOrigin: `${x}px ${y}px`,
          }}
        >
          {children}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full border border-[#F7E4E9]/60 shadow-[0_0_24px_rgba(24,8,15,0.45)]"
          style={{
            width: lensSize,
            height: lensSize,
            left: x - lensSize / 2,
            top: y - lensSize / 2,
          }}
        />
      </motion.div>
    );
  }, [children, duration, lensSize, maskImage, mousePosition, zoomFactor]);

  if (!canZoom) {
    return <div className={cn('relative overflow-hidden', className)}>{children}</div>;
  }

  return (
    <div
      className={cn('relative overflow-hidden cursor-zoom-in', className)}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onMouseMove={handleMouseMove}
      role="region"
      aria-label={ariaLabel}
    >
      {children}
      <AnimatePresence mode="popLayout">{isHovering && lensOverlay}</AnimatePresence>
    </div>
  );
}
