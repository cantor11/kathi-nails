import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { EDITORIAL_IMAGES } from '@/data/services';
import { preparePageMedia } from '@/lib/pageMedia';
import { playSfx } from '@/lib/soundFx';

const curtainEase = [0.77, 0, 0.175, 1] as const;

export function IntroCurtain({ studioPrepared, onFinished }: {
  studioPrepared: boolean;
  onFinished: () => void;
}) {
  const [mediaPrepared, setMediaPrepared] = useState(false);
  const [logoDrawn, setLogoDrawn] = useState(false);
  const [canSkip, setCanSkip] = useState(false);
  const [skip, setSkip] = useState(false);
  const opening = skip || (logoDrawn && mediaPrepared && studioPrepared);

  useEffect(() => {
    const controller = new AbortController();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    void preparePageMedia(controller.signal).then(() => {
      if (!controller.signal.aborted) setMediaPrepared(true);
    });
    const prompt = window.setTimeout(() => setCanSkip(true), 1600);
    const deadline = window.setTimeout(() => setSkip(true), 6000);
    return () => {
      controller.abort();
      window.clearTimeout(prompt);
      window.clearTimeout(deadline);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (!opening) return;
    playSfx('intro');
    const fallback = window.setTimeout(onFinished, 700);
    return () => window.clearTimeout(fallback);
  }, [opening, onFinished]);

  return (
    <div
      data-curtain={opening ? 'opening' : 'loading'}
      className="fixed inset-0 z-[100] isolate touch-none overflow-hidden"
    >
      <span role="status" className="sr-only">Preparando el portafolio y el probador de uñas</span>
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
          if (opening) onFinished();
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
            <motion.path
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.46, ease: 'easeOut' }}
              onAnimationComplete={() => setLogoDrawn(true)}
              d="M6 32C49 37 91 7 136 8c22 0 22 18-7 21-21 3-17-11 14-14 34-3 65 9 111-6"
              stroke="url(#intro-rose-gold)"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </motion.div>
      {canSkip && !opening && (
        <button
          type="button"
          onClick={() => setSkip(true)}
          className="absolute bottom-[max(2rem,env(safe-area-inset-bottom))] left-1/2 min-h-11 -translate-x-1/2 cursor-pointer rounded-full border border-[#E7A9BA]/45 px-5 text-sm text-[#FFEAEF]"
        >
          Entrar ahora
        </button>
      )}
    </div>
  );
}
