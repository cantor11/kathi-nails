import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useSpring, useTransform, type SpringOptions } from 'motion/react';
import { cn } from '@/lib/utils';

export interface SpotlightProps {
  className?: string;
  size?: number;
  springOptions?: SpringOptions;
}

export function Spotlight({
  className,
  size = 380,
  springOptions = { bounce: 0, stiffness: 120, damping: 24 },
}: SpotlightProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);
  const [parentElement, setParentElement] = useState<HTMLElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  const mouseX = useSpring(0, springOptions);
  const mouseY = useSpring(0, springOptions);

  const spotlightLeft = useTransform(mouseX, (x) => `${x - size / 2}px`);
  const spotlightTop = useTransform(mouseY, (y) => `${y - size / 2}px`);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setEnabled(fine.matches && !prefersReducedMotion);
    sync();
    fine.addEventListener('change', sync);
    return () => fine.removeEventListener('change', sync);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!enabled || !containerRef.current) return;
    const parent = containerRef.current.parentElement;
    if (parent) {
      setParentElement(parent);
    }
  }, [enabled]);

  const handleMouseMove = useCallback(
    (event: MouseEvent) => {
      if (!parentElement) return;
      const { left, top } = parentElement.getBoundingClientRect();
      mouseX.set(event.clientX - left);
      mouseY.set(event.clientY - top);
    },
    [mouseX, mouseY, parentElement],
  );

  useEffect(() => {
    if (!enabled || !parentElement) return;
    const ac = new AbortController();
    parentElement.addEventListener('mousemove', handleMouseMove, { signal: ac.signal });
    parentElement.addEventListener('mouseenter', () => setIsHovered(true), { signal: ac.signal });
    parentElement.addEventListener('mouseleave', () => setIsHovered(false), { signal: ac.signal });
    return () => ac.abort();
  }, [enabled, parentElement, handleMouseMove]);

  if (!enabled) return null;

  return (
    <motion.div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute rounded-full bg-[radial-gradient(circle_at_center,rgba(231,169,186,0.22),rgba(152,84,109,0.12)_45%,transparent_75%)] blur-2xl transition-opacity duration-300',
        isHovered ? 'opacity-100' : 'opacity-0',
        className,
      )}
      style={{
        width: size,
        height: size,
        left: spotlightLeft,
        top: spotlightTop,
      }}
    />
  );
}
