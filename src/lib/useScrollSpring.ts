import { useMotionValue, useSpring, type MotionValue, type SpringOptions } from 'motion/react';

export function useScrollSpring(source: MotionValue<number>, options: SpringOptions) {
  const isCoarsePointer = window.matchMedia('(any-pointer: coarse)').matches;
  const idle = useMotionValue(0);
  const spring = useSpring(isCoarsePointer ? idle : source, options);
  return { progress: isCoarsePointer ? source : spring, isCoarsePointer };
}
