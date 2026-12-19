import { useEffect, useRef, useState } from 'react';
import { animate, createDrawable, createScope } from 'animejs';
import { motion } from 'motion/react';
import { EDITORIAL_IMAGES } from '@/data/services';
import { useMotionReduced } from '@/lib/motionPreference';
import { playSfx } from '@/lib/soundFx';

const curtainEase = [0.77, 0, 0.175, 1] as const;

export function IntroCurtain() {
  const reducedMotion = useMotionReduced();
  const [finished, setFinished] = useState(false);
  const [opening, setOpening] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const flourish = useRef<SVGPathElement>(null);
  const percentage = useRef<HTMLSpanElement>(null);
  const progress = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (reducedMotion || !root.current) return;

    let active = true;
    const counter = { value: 0 };
    const deadline = window.setTimeout(() => setFinished(true), 1200);

    const scope = createScope({ root: root.current }).add(() => {
      if (flourish.current) {
        animate(createDrawable(flourish.current), {
          draw: ['0 0', '0 1'],
          duration: 500,
          ease: 'outCubic',
        });
      }

      animate(counter, {
        value: 100,
        duration: 520,
        ease: 'linear',
        onUpdate: () => {
          if (percentage.current) {
            percentage.current.textContent = `${String(Math.floor(counter.value)).padStart(2, '0')}%`;
          }
          if (progress.current) {
            progress.current.style.transform = `scaleX(${counter.value / 100})`;
          }
        },
        onComplete: () => {
          if (!active) return;
          if (percentage.current) percentage.current.textContent = '100%';
          if (progress.current) progress.current.style.transform = 'scaleX(1)';
          setOpening(true);
          void Promise.resolve()
            .then(() => playSfx('intro'))
            .catch(() => undefined);
        },
      });
    });

    return () => {
      active = false;
      window.clearTimeout(deadline);
      scope.revert();
    };
  }, [reducedMotion]);

  if (reducedMotion || finished) return null;

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] isolate overflow-hidden"
    >
      <motion.div
        className="absolute inset-x-0 top-0 h-[50.2%] origin-top bg-[#220B15]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 110%, #6E2D40 0%, transparent 65%), repeating-linear-gradient(102deg, #ffffff08 0%, transparent 8%, #00000035 16%, transparent 24%)',
        }}
        initial={false}
        animate={{ y: opening ? '-100%' : '0%' }}
        transition={{ duration: 0.48, ease: curtainEase }}
      />
      <motion.div
        className="absolute inset-x-0 bottom-0 h-[50.2%] origin-bottom bg-[#220B15]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% -10%, #6E2D40 0%, transparent 65%), repeating-linear-gradient(78deg, #ffffff08 0%, transparent 8%, #00000035 16%, transparent 24%)',
        }}
        initial={false}
        animate={{ y: opening ? '100%' : '0%' }}
        transition={{ duration: 0.48, ease: curtainEase }}
        onAnimationComplete={() => {
          if (opening) setFinished(true);
        }}
      />

      <motion.div
        className="absolute inset-0 grid place-items-center"
        initial={false}
        animate={{ opacity: opening ? 0 : 1, scale: opening ? 1.05 : 1 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
      >
        <div className="flex w-60 flex-col items-center text-[#FFEAEF]">
          <div className="grid h-28 w-28 place-items-center rounded-full border border-[#E7A9BA]/45 bg-[#2D101E] p-3 shadow-[0_0_72px_rgba(231,169,186,0.38)]">
            <img
              src={EDITORIAL_IMAGES.logoKathiDark}
              alt=""
              aria-hidden="true"
              width={415}
              height={238}
              className="h-auto w-20 object-contain"
            />
          </div>
          <svg viewBox="0 0 260 42" className="mt-3 h-9 w-full" fill="none">
            <defs>
              <linearGradient id="intro-rose-gold">
                <stop stopColor="#C27C92" />
                <stop offset=".5" stopColor="#F4D8B8" />
                <stop offset="1" stopColor="#E7A9BA" />
              </linearGradient>
            </defs>
            <path
              ref={flourish}
              d="M6 32C49 37 91 7 136 8c22 0 22 18-7 21-21 3-17-11 14-14 34-3 65 9 111-6"
              stroke="url(#intro-rose-gold)"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
          <span
            ref={percentage}
            className="font-mono text-xs tracking-[0.26em] text-[#F7E4E9] tabular-nums"
          >
            00%
          </span>
          <div className="mt-2.5 h-px w-full bg-[#FFEAEF]/25">
            <span
              ref={progress}
              className="block h-full w-full origin-left scale-x-0 bg-[#F4D8B8] shadow-[0_0_12px_#F4D8B8]"
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
}
