import { memo, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { ZoomIn } from 'lucide-react';
import {
  easeInOut,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { useScrollSpring } from '@/lib/useScrollSpring';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import { Magnetic } from '@/components/ui/magnetic';
import {
  ScrollVelocityContainer,
  ScrollVelocityRow,
} from '@/components/ui/scroll-based-velocity';
import { PORTFOLIO_ITEMS } from '@/data/portfolio';
import { trackEvent } from '@/lib/analytics';
import { isPlainAnchorClick, smoothScrollToHash } from '@/lib/smoothScroll';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

function getCoverPhoto(id: string) {
  const item = PORTFOLIO_ITEMS.find(
    (entry) => entry.id === id && entry.type === 'image',
  );
  const src = item?.src960 || item?.src || item?.src480;
  if (!item || !src) return null;

  return {
    src,
    srcSet:
      item.src480 && item.src960
        ? `${item.src480} 480w, ${item.src960} 960w`
        : undefined,
    alt: item.alt,
    width: item.width,
    height: item.height,
  };
}

const centerpiece = getCoverPhoto('orquideas-3d-french-rosa');
const upperPhoto = getCoverPhoto('vino-cromo-dorado-lazos');
const lowerPhoto = getCoverPhoto('ojo-de-gato-perla-oro-3d');

const LOUPE_DIAMETER = 152;
const LOUPE_RADIUS = LOUPE_DIAMETER / 2;
const LOUPE_ZOOM = 2.2;
const LOUPE_FORMAT = '(min-width: 64rem) and (any-hover: hover)';
const TOUCH_COVER = '(pointer: coarse) and (max-width: 63.999rem)';
const TOUCH_FADE_END = 0.56;

const marqueeTop = 'Acrílicas con relieve · Builder Gel · Press On · Base Ruber · ';
const marqueeBottom =
  'Efecto ojo de gato · French de autor · Estudio & Domicilio · Cali, Colombia · ';

export const HeroSection = memo(function HeroSection({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const reduceMotion = useMotionReduced();
  const [loupeImage, setLoupeImage] = useState(centerpiece?.src ?? '');
  const [touchCover, setTouchCover] = useState(() => window.matchMedia(TOUCH_COVER).matches);

  useEffect(() => {
    const media = window.matchMedia(TOUCH_COVER);
    const update = () => setTouchCover(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const pinned = !touchCover && !reduceMotion;
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', pinned ? 'end end' : 'end start'],
  });
  const { progress } = useScrollSpring(scrollYProgress, {
    stiffness: 140,
    damping: 28,
  });

  const touchPhoto = useTransform(scrollYProgress, [0, 1], [
    'translateY(0%) scale(1)',
    'translateY(16%) scale(1.045)',
  ]);
  const mainScale = useTransform(progress, [0, 1], [1, 1.06]);
  const mainY = useTransform(progress, [0, 1], [0, -36]);
  const upperX = useTransform(progress, [0, 1], [0, 24]);
  const upperY = useTransform(progress, [0, 1], [0, -72]);
  const lowerX = useTransform(progress, [0, 1], [0, -18]);
  const lowerY = useTransform(progress, [0, 1], [0, 64]);
  const foregroundY = useTransform(progress, [0, 1], [0, -84]);
  const foregroundOpacity = useTransform(
    progress,
    touchCover ? [0, TOUCH_FADE_END, 1] : [0, 1],
    touchCover ? [1, 0, 0] : [1, 0],
    touchCover ? { ease: [easeInOut, easeInOut] } : undefined,
  );
  const foregroundVisibility = useTransform(() =>
    progress.get() >= (touchCover ? TOUCH_FADE_END : 0.99) ? 'hidden' : 'visible',
  );
  const shadeOpacity = useTransform(progress, [0, 0.18, 0.62, 1], [1, 1, 0.62, 0.62]);
  const indicatorOpacity = useTransform(progress, [0, 0.28, 1], [1, 0, 0]);
  const captionOpacity = useTransform(progress, [0, 0.55, 0.95, 1], [0, 0, 1, 1]);
  const captionY = useTransform(progress, [0.55, 0.95], [10, 0]);

  const loupeTargetX = useMotionValue(0);
  const loupeTargetY = useMotionValue(0);
  const loupeX = useSpring(loupeTargetX, { stiffness: 500, damping: 42 });
  const loupeY = useSpring(loupeTargetY, { stiffness: 500, damping: 42 });
  const loupeOpacity = useMotionValue(0);
  const photoLeft = useMotionValue(0);
  const photoTop = useMotionValue(0);
  const photoWidth = useMotionValue(0);
  const photoHeight = useMotionValue(0);

  const loupeBackgroundSize = useTransform(
    () => `${photoWidth.get() * LOUPE_ZOOM}px ${photoHeight.get() * LOUPE_ZOOM}px`,
  );
  const loupeBackgroundPosition = useTransform(() => {
    const x = LOUPE_RADIUS + (photoLeft.get() - loupeX.get()) * LOUPE_ZOOM;
    const y = LOUPE_RADIUS + (photoTop.get() - loupeY.get()) * LOUPE_ZOOM;
    return `${x}px ${y}px`;
  });

  function hideLoupe() {
    pointerRef.current = null;
    loupeOpacity.set(0);
  }

  function positionLoupe(clientX: number, clientY: number) {
    const panel = panelRef.current;
    const photo = imageRef.current;
    if (!panel || !photo || !photo.complete || !photo.naturalWidth) return;

    const panelRect = panel.getBoundingClientRect();
    const imageRect = photo.getBoundingClientRect();
    if (!panelRect.width || !panelRect.height) return;

    if (
      clientX < panelRect.left ||
      clientX > panelRect.right ||
      clientY < panelRect.top ||
      clientY > panelRect.bottom
    ) {
      hideLoupe();
      return;
    }

    const localX = panel.clientWidth / panelRect.width;
    const localY = panel.clientHeight / panelRect.height;
    const coverScale = Math.max(
      imageRect.width / photo.naturalWidth,
      imageRect.height / photo.naturalHeight,
    );
    const coverWidth = photo.naturalWidth * coverScale;
    const coverHeight = photo.naturalHeight * coverScale;

    photoLeft.set(
      (imageRect.left + (imageRect.width - coverWidth) / 2 - panelRect.left) * localX,
    );
    photoTop.set(
      (imageRect.top + (imageRect.height - coverHeight) / 2 - panelRect.top) * localY,
    );
    photoWidth.set(coverWidth * localX);
    photoHeight.set(coverHeight * localY);

    const x = (clientX - panelRect.left) * localX;
    const y = (clientY - panelRect.top) * localY;
    loupeTargetX.set(x);
    loupeTargetY.set(y);

    if (!loupeOpacity.get()) {
      loupeX.jump(x);
      loupeY.jump(y);
      loupeOpacity.set(1);
    }
  }

  function handlePhotoPointer(event: PointerEvent<HTMLDivElement>) {
    if (
      reduceMotion ||
      event.pointerType !== 'mouse' ||
      !window.matchMedia(LOUPE_FORMAT).matches
    ) {
      hideLoupe();
      return;
    }

    pointerRef.current = { x: event.clientX, y: event.clientY };
    positionLoupe(event.clientX, event.clientY);
  }

  useEffect(() => {
    if (reduceMotion) {
      pointerRef.current = null;
      loupeOpacity.set(0);
      return;
    }

    const media = window.matchMedia(LOUPE_FORMAT);
    let frame = 0;

    function refreshLoupe() {
      const pointer = pointerRef.current;
      if (!pointer || frame) return;

      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const currentPointer = pointerRef.current;
        if (!currentPointer) return;

        const hit = document.elementFromPoint(currentPointer.x, currentPointer.y);
        if (!media.matches || !hit || !panelRef.current?.contains(hit)) {
          hideLoupe();
          return;
        }

        positionLoupe(currentPointer.x, currentPointer.y);
      });
    }

    const unsubscribe = progress.on('change', refreshLoupe);
    media.addEventListener('change', refreshLoupe);
    window.addEventListener('resize', refreshLoupe, { passive: true });

    return () => {
      unsubscribe();
      media.removeEventListener('change', refreshLoupe);
      window.removeEventListener('resize', refreshLoupe);
      window.cancelAnimationFrame(frame);
    };
  }, [
    reduceMotion,
    progress,
    loupeOpacity,
    loupeTargetX,
    loupeTargetY,
    loupeX,
    loupeY,
    photoLeft,
    photoTop,
    photoWidth,
    photoHeight,
  ]);

  function handlePortfolioClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainAnchorClick(event)) return;
    trackEvent('hero_portfolio_click');
    if (document.getElementById('galeria')) {
      event.preventDefault();
      smoothScrollToHash('#galeria');
    }
  }

  return (
    <>
      <div
        ref={trackRef}
        id="inicio"
        className={`relative bg-[#381A27] ${
          pinned ? 'h-[140svh] lg:h-[126svh]' : 'h-auto'
        }`}
      >
        <section
          key={pinned ? 'pinned' : 'flow'}
          aria-labelledby="hero-heading"
          className={`top-0 isolate h-svh min-h-svh w-full overflow-hidden ${
            pinned ? 'sticky' : 'relative'
          }`}
        >
          <div className="absolute inset-0 isolate grid overflow-hidden lg:grid-cols-[66%_34%]">
            {/* Primary Nail Photography Stage + Optical 2.2x Relief Magnifier Loupe */}
            <div
              ref={panelRef}
              className="relative isolate min-w-0 overflow-hidden bg-[#613243]"
              onPointerEnter={handlePhotoPointer}
              onPointerMove={handlePhotoPointer}
              onPointerLeave={hideLoupe}
              onPointerCancel={hideLoupe}
            >
              <motion.div
                className="pointer-events-none absolute inset-x-0 -inset-y-14"
                style={
                  reduceMotion
                    ? undefined
                    : touchCover
                      ? { transform: touchPhoto }
                      : { scale: mainScale, y: mainY }
                }
              >
                {centerpiece && (
                  <img
                    ref={imageRef}
                    {...centerpiece}
                    sizes="(min-width: 64rem) 66vw, 100vw"
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    draggable={false}
                    className="absolute inset-0 size-full object-cover object-center"
                    onLoad={(event) => {
                      const photo = event.currentTarget;
                      setLoupeImage(photo.currentSrc || photo.src);
                      const pointer = pointerRef.current;
                      if (pointer) positionLoupe(pointer.x, pointer.y);
                    }}
                    onError={() => {
                      hideLoupe();
                      setLoupeImage('');
                    }}
                  />
                )}
              </motion.div>

              <motion.div
                aria-hidden="true"
                style={touchCover && !reduceMotion ? { opacity: shadeOpacity } : undefined}
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#200D1700_24%,#29121D26_42%,#29121DB8_66%,#29121DF5_90%)] lg:bg-[linear-gradient(180deg,#200D173B,transparent_24%,transparent_39%,#29121D8C_67%,#29121DEA)]"
              />

              {!reduceMotion && loupeImage && (
                <>
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 z-10 hidden rounded-full border border-[#F8DDC9] bg-no-repeat shadow-[0_0_0_4px_#381a2729,0_12px_36px_#200d1766,inset_0_0_18px_#f8ddc955] lg:block"
                    style={{
                      width: LOUPE_DIAMETER,
                      height: LOUPE_DIAMETER,
                      marginLeft: -LOUPE_RADIUS,
                      marginTop: -LOUPE_RADIUS,
                      x: loupeX,
                      y: loupeY,
                      opacity: loupeOpacity,
                      backgroundImage: `url(${JSON.stringify(loupeImage)})`,
                      backgroundSize: loupeBackgroundSize,
                      backgroundPosition: loupeBackgroundPosition,
                      backgroundOrigin: 'border-box',
                    }}
                  />
                  <motion.span
                    aria-hidden="true"
                    className="liquid-glass-dark pointer-events-none absolute z-10 hidden items-center gap-2 rounded-full border border-[#F8DDC9]/40 px-3.5 py-2 text-xs font-medium text-[#FFF0E9] lg:left-8 lg:top-[max(5rem,11%)] lg:[@media(any-hover:hover)]:inline-flex"
                    style={{ opacity: foregroundOpacity }}
                  >
                    <ZoomIn size={15} strokeWidth={1.6} />
                    Pasa el cursor para ver el relieve
                  </motion.span>
                </>
              )}
            </div>

            {/* Desktop Opposing-Parallax Editorial Diptych */}
            <div className="relative hidden min-h-0 grid-rows-2 gap-px border-l border-[#F7E4E9]/45 bg-[#F7E4E9]/45 lg:grid">
              <div className="relative overflow-hidden bg-[#562535]">
                <motion.div
                  className="absolute -inset-x-6 -inset-y-[4.5rem] will-change-transform"
                  style={reduceMotion ? undefined : { x: upperX, y: upperY }}
                >
                  {upperPhoto && (
                    <img
                      {...upperPhoto}
                      sizes="(min-width: 64rem) 36vw, 320px"
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="absolute inset-0 size-full object-cover"
                    />
                  )}
                </motion.div>
              </div>
              <div className="relative overflow-hidden bg-[#80515C]">
                <motion.div
                  className="absolute -inset-x-6 -inset-y-16 will-change-transform"
                  style={reduceMotion ? undefined : { x: lowerX, y: lowerY }}
                >
                  {lowerPhoto && (
                    <img
                      {...lowerPhoto}
                      sizes="(min-width: 64rem) 36vw, 320px"
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="absolute inset-0 size-full object-cover"
                    />
                  )}
                </motion.div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#29121D]/75 via-transparent to-transparent"
                />
              </div>
            </div>
          </div>

          {/* Editorial Cover Masthead & Primary Actions */}
          <motion.div
            className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6.25rem)] z-20 px-5 text-[#FFF1EB] sm:px-8 lg:bottom-[clamp(2rem,6svh,4rem)] xl:px-12"
            style={
              reduceMotion
                ? undefined
                : {
                    y: touchCover ? undefined : foregroundY,
                    opacity: foregroundOpacity,
                    visibility: foregroundVisibility,
                  }
            }
          >
            <div className="max-lg:max-w-none lg:max-w-[34rem]">
              <p className="mb-3 text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-[#F8CDD5] sm:mb-4">
                Estudio de uñas · Cali, Colombia
              </p>
              <div
                id="hero-heading"
                className="font-display text-[clamp(3.6rem,14vw,7rem)] font-medium leading-[0.86] tracking-[-0.045em] lg:text-[clamp(4rem,6.4vw,6.25rem)]"
              >
                <MaskedSplitText
                  as="h1"
                  text="Kathi"
                  accentText="Nails"
                  accentClassName="font-normal italic text-[#F5B8CB]"
                  delay={0}
                />
              </div>
              <p className="mt-4 max-w-[34ch] text-sm leading-relaxed text-[#FFF1EB] sm:text-base lg:text-[0.95rem]">
                Manicura de autor, relieves escultóricos y acabados hechos a mano en estudio privado o a domicilio en Cali.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 lg:mt-5">
                <div className="pointer-events-auto inline-flex">
                  <Magnetic>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('confirm');
                        trackEvent('cta_click', { location: 'hero' });
                        onOpenBooking();
                      }}
                      className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#F7E4E9] px-6 py-3 text-sm font-semibold text-[#381A27] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.5)] transition-colors hover:bg-[#FFD4DE] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFF1EB]"
                    >
                      Agendar mi cita por WhatsApp
                    </button>
                  </Magnetic>
                </div>
                <a
                  href="#galeria"
                  onClick={handlePortfolioClick}
                  className="liquid-glass-dark pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-full border border-[#FFF1EB]/38 px-5 py-2.5 text-sm font-semibold text-[#FFF1EB] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFF1EB]"
                >
                  Ver portafolio
                </a>
              </div>
            </div>
          </motion.div>

          {!reduceMotion && (
            <>
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] right-5 z-20 hidden items-center gap-2.5 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-[#FFF1EB] sm:flex lg:bottom-24 lg:right-9"
                style={{ opacity: indicatorOpacity }}
              >
                Desliza para revelar
                <span className="h-4 w-px bg-current" />
              </motion.div>

              <motion.p
                className="pointer-events-none absolute inset-x-0 bottom-2 z-20 px-4 text-center text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-[#F8CDD5] sm:text-xs"
                style={{ y: captionY, opacity: captionOpacity }}
              >
                Artesanal · Cali, Colombia
              </motion.p>
            </>
          )}
        </section>
      </div>

      {/* Opposing Scroll-Velocity Brand Ribbon */}
      <div className="overflow-hidden border-y border-[#E7A9BA]/25 bg-[#381A27] py-4 text-[#F7E4E9] sm:py-6 lg:py-4">
        <p className="sr-only">
          Acrílicas con relieve, Builder Gel, Press On, Base Ruber, efecto ojo de gato y French de autor en Cali, Colombia.
        </p>

        <div aria-hidden="true">
          {reduceMotion ? (
            <div className="space-y-2.5 px-5 text-center">
              <p className="font-display text-xl italic sm:text-3xl lg:text-2xl xl:text-[1.75rem]">
                Acrílicas con relieve · Builder Gel · Press On · Base Ruber
              </p>
              <p className="border-t border-[#F7E4E9]/20 pt-2.5 text-[0.6875rem] uppercase tracking-[0.18em] text-[#F5B8CB]">
                Efecto ojo de gato · French de autor · Estudio & Domicilio · Cali, Colombia
              </p>
            </div>
          ) : (
            <ScrollVelocityContainer className="flex flex-col gap-2.5">
              <ScrollVelocityRow
                baseVelocity={2.2}
                className="whitespace-pre font-display text-2xl italic leading-none tracking-tight sm:text-4xl lg:text-2xl xl:text-[1.75rem]"
              >
                {marqueeTop}
              </ScrollVelocityRow>
              <div className="border-t border-[#F7E4E9]/20 pt-2.5">
                <ScrollVelocityRow
                  baseVelocity={-1.8}
                  className="whitespace-pre text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-[#F5B8CB] sm:text-xs"
                >
                  {marqueeBottom}
                </ScrollVelocityRow>
              </div>
            </ScrollVelocityContainer>
          )}
        </div>
      </div>
    </>
  );
});
