import { useEffect } from 'react';
import {
  motion,
  motionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import useMeasure from 'react-use-measure';
import { cn } from '@/lib/utils';

const DIGIT_SPRING = {
  type: 'spring' as const,
  stiffness: 260,
  damping: 24,
  mass: 0.35,
};

function DigitWheel({ value, place }: { value: number; place: number }) {
  const digit = Math.floor(value / place) % 10;
  const [wheelRef, bounds] = useMeasure();
  const mv = motionValue(digit);
  const animated = useSpring(mv, DIGIT_SPRING);

  useEffect(() => {
    animated.set(digit);
  }, [animated, digit]);

  return (
    <span
      ref={wheelRef}
      className="relative inline-block h-[1.2em] w-[1ch] overflow-hidden leading-[1.2em] tabular-nums"
    >
      <span className="invisible block">0</span>
      {Array.from({ length: 10 }, (_, i) => (
        <DigitFace key={i} mv={animated} number={i} height={bounds.height} />
      ))}
    </span>
  );
}

function DigitFace({
  mv,
  number,
  height,
}: {
  mv: MotionValue<number>;
  number: number;
  height: number;
}) {
  const getSignedOffset = (latest: number) => {
    const placeValue = ((latest % 10) + 10) % 10;
    let offset = (10 + number - placeValue) % 10;
    if (offset > 5) offset -= 10;
    return offset;
  };

  const y = useTransform(mv, (latest) => {
    if (!height) return 0;
    return getSignedOffset(latest) * height * 1.25;
  });

  const opacity = useTransform(mv, (latest) => {
    const dist = Math.abs(getSignedOffset(latest));
    if (dist >= 0.72) return 0;
    return 1 - dist / 0.72;
  });

  return (
    <motion.span
      style={{ y, opacity }}
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
    >
      {number}
    </motion.span>
  );
}

export interface SlidingNumberProps {
  value: number;
  padStart?: boolean;
  className?: string;
}

export function SlidingNumber({ value, padStart = false, className }: SlidingNumberProps) {
  const prefersReducedMotion = useReducedMotion();
  const abs = Math.max(0, Math.floor(Math.abs(value)));
  const formatted = padStart && abs < 10 ? `0${abs}` : String(abs);

  if (prefersReducedMotion) {
    return <span className={cn('inline-flex items-center tabular-nums', className)}>{formatted}</span>;
  }

  const digits = formatted.split('');
  const places = digits.map((_, i) => Math.pow(10, digits.length - i - 1));

  return (
    <span className={cn('inline-flex items-center tabular-nums', className)}>
      <span className="sr-only">{formatted}</span>
      <span aria-hidden="true" className="inline-flex items-center">
        {digits.map((_, index) => (
          <DigitWheel key={`place-${places[index]}`} value={abs} place={places[index]} />
        ))}
      </span>
    </span>
  );
}
