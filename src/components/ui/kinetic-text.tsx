import { useRef } from 'react';
import {
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { cn } from '@/lib/utils';

// Motion Primitives ScrollProgress bar
export function ScrollProgressBar({ className }: { className?: string }) {
  const reduced = useMotionReduced();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 36,
    restDelta: 0.001,
  });

  if (reduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className={cn(
        'pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-[#6E2D40] via-[#E7A9BA] to-[#98546D]',
        className,
      )}
    />
  );
}

// Accessible masked split-word kinetic heading (kinetic-typography skill pattern)
export function MaskedSplitText({
  text,
  accentText,
  as: Tag = 'h1',
  className,
  accentClassName,
  delay = 0.05,
}: {
  text: string;
  accentText?: string;
  as?: 'h1' | 'h2' | 'p';
  className?: string;
  accentClassName?: string;
  delay?: number;
}) {
  const containerRef = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const reduced = useMotionReduced();
  const inView = useInView(containerRef, { once: true, amount: 'some' });
  const visible = Tag === 'h1' || inView;
  const fullText = accentText ? `${text} ${accentText}` : text;
  const words = text.trim().split(/\s+/);
  const accentWords = accentText ? accentText.trim().split(/\s+/) : [];

  if (reduced) {
    return (
      <Tag className={className}>
        {text}
        {accentText && (
          <>
            {' '}
            <span className={accentClassName}>{accentText}</span>
          </>
        )}
      </Tag>
    );
  }

  return (
    <Tag ref={containerRef} aria-label={fullText} className={className}>
      {words.map((word, idx) => (
        <span
          key={`w-${idx}`}
          aria-hidden="true"
          className="mr-[0.26em] inline-block overflow-hidden align-top pb-[0.06em]"
        >
          <motion.span
            className="inline-block will-change-transform"
            initial={{ y: '105%', opacity: 0 }}
            animate={visible ? { y: '0%', opacity: 1 } : { y: '105%', opacity: 0 }}
            transition={{
              duration: 0.62,
              delay: delay + idx * 0.05,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
      {accentWords.map((word, idx) => (
        <span
          key={`a-${idx}`}
          aria-hidden="true"
          className={cn(
            'mr-[0.26em] inline-block overflow-hidden align-top pb-[0.06em] last:mr-0',
            accentClassName,
          )}
        >
          <motion.span
            className="inline-block will-change-transform"
            initial={{ y: '105%', opacity: 0 }}
            animate={visible ? { y: '0%', opacity: 1 } : { y: '105%', opacity: 0 }}
            transition={{
              duration: 0.68,
              delay: delay + (words.length + idx) * 0.05,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

// MANIFESTO / 21st.dev Scroll Word Reveal: words illuminate smoothly as you scroll
function ScrubWord({
  word,
  progress,
  range,
}: {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.22, 1]);
  return (
    <motion.span
      aria-hidden="true"
      style={{ opacity }}
      className="mr-[0.26em] inline-block transition-none"
    >
      {word}
    </motion.span>
  );
}

export function ScrollWordReveal({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduced = useMotionReduced();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.88', 'end 0.38'],
  });

  if (reduced) {
    return <p className={className}>{text}</p>;
  }

  const words = text.trim().split(/\s+/);

  return (
    <p ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      {words.map((word, idx) => {
        const start = idx / words.length;
        const end = Math.min(1, start + 1 / words.length);
        return (
          <ScrubWord
            key={`${word}-${idx}`}
            word={word}
            progress={scrollYProgress}
            range={[start, end]}
          />
        );
      })}
    </p>
  );
}
