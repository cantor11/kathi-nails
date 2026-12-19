import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isMotionEnabled, subscribeMotion } from './motionPreference';
import { playSfx } from './soundFx';

type ScrollOptions = {
  delayMs?: number;
  forceSmooth?: boolean;
};

type AnchorClick = Pick<
  MouseEvent,
  'button' | 'defaultPrevented' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'
>;

const HEADER_OFFSET = 86;
const DURATION_SECONDS = 0.82;

let lenis: Lenis | null = null;
let consumers = 0;
let fallbackFrame = 0;
let pendingScroll: number | undefined;
let disposeSetup: (() => void) | undefined;

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function getLenis(): Lenis | null {
  return lenis;
}

export function isPlainAnchorClick(event: AnchorClick): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey
  );
}

export function useSmoothScroll(): void {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    consumers += 1;

    if (consumers === 1) {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      if (window.location.pathname === '/' && window.location.hash) {
        window.history.replaceState(
          window.history.state,
          '',
          window.location.pathname + window.location.search,
        );
      }
      window.scrollTo(0, 0);

      const handlePageShow = () => {
        window.scrollTo(0, 0);
        lenis?.scrollTo(0, { immediate: true });
      };
      const handleBeforeUnload = () => {
        window.scrollTo(0, 0);
      };
      window.addEventListener('pageshow', handlePageShow);
      window.addEventListener('beforeunload', handleBeforeUnload);

      const tick = (seconds: number) => lenis?.raf(seconds * 1000);

      const teardownLenis = () => {
        gsap.ticker.remove(tick);
        lenis?.destroy();
        lenis = null;
      };

      const configure = () => {
        if (!isMotionEnabled()) {
          teardownLenis();
          return;
        }
        if (lenis) return;

        const instance = new Lenis({
          autoRaf: false,
          lerp: 0.145,
          smoothWheel: true,
          syncTouch: true,
          wheelMultiplier: 1.35,
          touchMultiplier: 1.85,
        });
        instance.on('scroll', ScrollTrigger.update);
        lenis = instance;
        instance.scrollTo(0, { immediate: true });
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
      };

      configure();
      const unsubscribe = subscribeMotion(configure);
      disposeSetup = () => {
        window.removeEventListener('pageshow', handlePageShow);
        window.removeEventListener('beforeunload', handleBeforeUnload);
        unsubscribe();
        teardownLenis();
      };
    }

    return () => {
      consumers -= 1;
      if (consumers !== 0) return;
      disposeSetup?.();
      disposeSetup = undefined;
      window.cancelAnimationFrame(fallbackFrame);
      window.clearTimeout(pendingScroll);
      pendingScroll = undefined;
    };
  }, []);
}

function unlockScroll(): void {
  if (
    document.body.style.overflow === 'hidden' ||
    document.body.style.overflow === 'clip'
  ) {
    document.body.style.overflow = '';
  }
  lenis?.start();
}

function glideWithoutLenis(top: number, immediate: boolean): void {
  if (immediate) {
    window.scrollTo({ top, behavior: 'auto' });
    return;
  }

  const from = window.scrollY;
  const distance = top - from;
  if (Math.abs(distance) < 1) return;

  let startedAt: number | undefined;
  const advance = (now: number) => {
    startedAt ??= now;
    const progress = Math.min((now - startedAt) / (DURATION_SECONDS * 1000), 1);
    window.scrollTo({
      top: from + distance * easeInOutCubic(progress),
      behavior: 'auto',
    });

    if (progress < 1) {
      fallbackFrame = window.requestAnimationFrame(advance);
    } else {
      fallbackFrame = 0;
    }
  };

  fallbackFrame = window.requestAnimationFrame(advance);
}

export function smoothScrollToHash(
  href: string,
  options?: ScrollOptions,
): boolean {
  if (typeof window === 'undefined') return false;

  let url: URL;
  let id: string;

  try {
    url = new URL(href, window.location.href);
    if (
      url.origin !== window.location.origin ||
      url.pathname !== window.location.pathname ||
      url.search !== window.location.search ||
      !href.includes('#')
    ) {
      return false;
    }
    id = decodeURIComponent(url.hash.slice(1));
  } catch {
    return false;
  }

  if (id && !document.getElementById(id)) return false;

  window.clearTimeout(pendingScroll);
  pendingScroll = undefined;
  window.cancelAnimationFrame(fallbackFrame);
  unlockScroll();

  const scroll = () => {
    pendingScroll = undefined;
    unlockScroll();

    const target = id ? document.getElementById(id) : null;
    if (id && !target) return;

    const scrollingElement = document.scrollingElement ?? document.documentElement;
    const maxTop = Math.max(
      0,
      scrollingElement.scrollHeight - scrollingElement.clientHeight,
    );
    const targetTop = target
      ? window.scrollY + target.getBoundingClientRect().top - HEADER_OFFSET
      : 0;
    const top = Math.min(maxTop, Math.max(0, targetTop));
    const immediate = options?.forceSmooth === false && !isMotionEnabled();

    if (!immediate && Math.abs(window.scrollY - top) > 1) {
      playSfx('whoosh');
    }

    if (lenis) {
      lenis.scrollTo(top, {
        immediate,
        duration: DURATION_SECONDS,
        easing: easeInOutCubic,
      });
    } else {
      glideWithoutLenis(top, immediate);
    }
  };

  if (options?.delayMs && options.delayMs > 0) {
    pendingScroll = window.setTimeout(scroll, options.delayMs);
  } else {
    scroll();
  }

  return true;
}

export function useActiveSection(hrefsOrIds: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = JSON.stringify(hrefsOrIds);

  useEffect(() => {
    const entries = (JSON.parse(key) as string[]).map((raw) => ({
      raw,
      id: raw.replace(/^#/, ''),
    }));
    let frame = 0;

    const update = () => {
      frame = 0;
      const sections = entries
        .flatMap(({ raw, id }) => {
          const el = document.getElementById(id);
          return el ? [{ raw, top: el.getBoundingClientRect().top }] : [];
        })
        .sort((a, b) => a.top - b.top);

      if (sections.length === 0) return;

      const root = document.scrollingElement ?? document.documentElement;
      const atBottom =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= root.scrollHeight - 4;
      if (atBottom) {
        setActive(sections[sections.length - 1].raw);
        return;
      }

      let current: string | null = null;
      for (const section of sections) {
        if (section.top > HEADER_OFFSET + 48) break;
        current = section.raw;
      }
      setActive(current);
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(schedule);

    observer?.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [key]);

  return active;
}
