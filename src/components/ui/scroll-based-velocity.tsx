import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  motion,
  cancelFrame,
  frame,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { cn } from '@/lib/utils';

interface ScrollVelocityRowProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  baseVelocity?: number;
  direction?: 1 | -1;
  scrollReactivity?: boolean;
  pauseOnHover?: boolean;
}

const wrap = (min: number, max: number, v: number) => {
  const rangeSize = max - min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
};

const ScrollVelocityContext = React.createContext<MotionValue<number> | null>(null);

export function ScrollVelocityContainer({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  const { scrollY } = useScroll();
  const idle = useMotionValue(0);
  const scrollVelocity = useVelocity(visible ? scrollY : idle);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 400,
  });
  const velocityFactor = useTransform(smoothVelocity, (v) => {
    const sign = v < 0 ? -1 : 1;
    const magnitude = Math.min(4.5, (Math.abs(v) / 1000) * 4.5);
    return sign * magnitude;
  });

  return (
    <ScrollVelocityContext.Provider value={velocityFactor}>
      <div ref={ref} className={cn('relative w-full', className)} {...props}>
        {children}
      </div>
    </ScrollVelocityContext.Provider>
  );
}

export function ScrollVelocityRow(props: ScrollVelocityRowProps) {
  const sharedVelocityFactor = useContext(ScrollVelocityContext);
  if (sharedVelocityFactor) {
    return <ScrollVelocityRowImpl {...props} velocityFactor={sharedVelocityFactor} />;
  }
  return <ScrollVelocityRowLocal {...props} />;
}

interface ScrollVelocityRowImplProps extends ScrollVelocityRowProps {
  velocityFactor: MotionValue<number>;
}

function ScrollVelocityRowImpl({
  children,
  baseVelocity = 4,
  direction = 1,
  className,
  velocityFactor,
  scrollReactivity = true,
  pauseOnHover = true,
  ...props
}: ScrollVelocityRowImplProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const blockRef = useRef<HTMLDivElement>(null);
  const [numCopies, setNumCopies] = useState(2);

  const baseX = useMotionValue(0);
  const baseDirectionRef = useRef<number>(direction >= 0 ? 1 : -1);
  const currentDirectionRef = useRef<number>(direction >= 0 ? 1 : -1);
  const unitWidth = useMotionValue(0);

  const visible = useInView(containerRef);
  const reduced = useMotionReduced();
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const block = blockRef.current;
    if (!container || !block) return;

    const updateSizes = () => {
      const cw = container.offsetWidth || 0;
      const bw = block.scrollWidth || 0;
      unitWidth.set(bw);
      const nextCopies = bw > 0 ? Math.max(3, Math.ceil(cw / bw) + 2) : 2;
      setNumCopies((prev) => (prev === nextCopies ? prev : nextCopies));
    };

    updateSizes();
    const ro = new ResizeObserver(updateSizes);
    ro.observe(container);
    ro.observe(block);

    return () => ro.disconnect();
  }, [unitWidth]);

  const x = useTransform([baseX, unitWidth], ([v, bw]) => {
    const width = Number(bw) || 1;
    const offset = Number(v) || 0;
    return `${-wrap(0, width, offset)}px`;
  });

  useEffect(() => {
    if (!visible || reduced || (pauseOnHover && hovered)) return;

    const advance = ({ delta }: { delta: number }) => {
      const dt = Math.min(delta, 50) / 1000;
      const vf = scrollReactivity ? velocityFactor.get() : 0;
      const absVf = Math.min(4.5, Math.abs(vf));
      const speedMultiplier = 1 + absVf;

      if (absVf > 0.12) {
        const scrollDirection = vf >= 0 ? 1 : -1;
        currentDirectionRef.current = baseDirectionRef.current * scrollDirection;
      }

      const bw = unitWidth.get() || 0;
      if (bw <= 0) return;
      const pixelsPerSecond = (bw * baseVelocity) / 100;
      const moveBy = currentDirectionRef.current * pixelsPerSecond * speedMultiplier * dt;
      baseX.set(baseX.get() + moveBy);
    };

    frame.update(advance, true);
    return () => cancelFrame(advance);
  }, [visible, reduced, pauseOnHover, hovered, baseX, unitWidth, baseVelocity, scrollReactivity, velocityFactor]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn('w-full overflow-hidden whitespace-nowrap', className)}
      {...props}
    >
      <motion.div
        className="inline-flex items-center select-none"
        style={{ x }}
      >
        {Array.from({ length: numCopies }).map((_, i) => (
          <div
            key={i}
            ref={i === 0 ? blockRef : null}
            aria-hidden={i !== 0}
            inert={i !== 0 ? true : undefined}
            className="inline-flex shrink-0 items-center"
          >
            {children}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

function ScrollVelocityRowLocal(props: ScrollVelocityRowProps) {
  const { scrollY } = useScroll();
  const localVelocity = useVelocity(scrollY);
  const localSmoothVelocity = useSpring(localVelocity, {
    damping: 50,
    stiffness: 400,
  });
  const localVelocityFactor = useTransform(localSmoothVelocity, (v) => {
    const sign = v < 0 ? -1 : 1;
    const magnitude = Math.min(4.5, (Math.abs(v) / 1000) * 4.5);
    return sign * magnitude;
  });
  return <ScrollVelocityRowImpl {...props} velocityFactor={localVelocityFactor} />;
}
