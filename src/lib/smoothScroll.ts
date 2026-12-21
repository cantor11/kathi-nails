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

let lenis: Lenis | null = null;
let consumers = 0;
let fallbackFrame = 0;
let pendingScroll: number | undefined;
let disposeSetup: (() => void) | undefined;

const easeInOutQuart = (t: number): number =>
  t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;

function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(any-pointer: coarse)').matches ||
    window.matchMedia?.('(pointer: coarse)').matches ||
    navigator.maxTouchPoints > 0
  );
}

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

function cancelPendingScroll(): void {
  if (pendingScroll !== undefined) {
    window.clearTimeout(pendingScroll);
    pendingScroll = undefined;
  }

  if (fallbackFrame !== 0) {
    window.cancelAnimationFrame(fallbackFrame);
    fallbackFrame = 0;
  }

  lenis?.reset();
}

function unlockScroll(): void {
  if (
    document.body.style.overflow === 'hidden' ||
    document.body.style.overflow === 'clip'
  ) {
    document.body.style.overflow = '';
  }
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
        cancelPendingScroll();
        window.scrollTo(0, 0);
        lenis?.scrollTo(0, { immediate: true, force: true });
      };

      const handleBeforeUnload = () => {
        cancelPendingScroll();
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
        if (!isMotionEnabled() || isTouchDevice()) {
          cancelPendingScroll();
          teardownLenis();
          return;
        }

        if (lenis) return;

        const instance = new Lenis({
          autoRaf: false,
          lerp: 0.145,
          smoothWheel: true,
          syncTouch: false,
          wheelMultiplier: 1,
          touchMultiplier: 1,
          respectReducedMotion: false,
        });

        instance.on('scroll', ScrollTrigger.update);
        lenis = instance;
        instance.resize();

        gsap.ticker.add(tick);
      };

      configure();

      const unsubscribe = subscribeMotion(configure);

      disposeSetup = () => {
        window.removeEventListener('pageshow', handlePageShow);
        window.removeEventListener('beforeunload', handleBeforeUnload);
        unsubscribe();
        cancelPendingScroll();
        teardownLenis();
      };
    }

    return () => {
      consumers -= 1;
      if (consumers !== 0) return;

      disposeSetup?.();
      disposeSetup = undefined;
    };
  }, []);
}

function glideWithoutLenis(
  top: number,
  immediate: boolean,
  duration: number,
): void {
  if (immediate) {
    window.scrollTo({ top, behavior: 'instant' });
    return;
  }

  const from = window.scrollY;
  const distance = top - from;

  if (distance === 0) return;

  let startedAt: number | undefined;

  const advance = (now: number): void => {
    startedAt ??= now;

    const progress = Math.min((now - startedAt) / (duration * 1000), 1);

    window.scrollTo({
      top: progress === 1 ? top : from + distance * easeInOutQuart(progress),
      behavior: 'instant',
    });

    if (progress < 1) {
      fallbackFrame = window.requestAnimationFrame(advance);
    } else {
      fallbackFrame = 0;
    }
  };

  fallbackFrame = window.requestAnimationFrame(advance);
}

function scrollToTarget(
  target: HTMLElement | null,
  offset: number,
  forceSmooth?: boolean,
): void {
  unlockScroll();

  window.scrollTo({
    top: window.scrollY,
    behavior: 'instant',
  });

  if (lenis) {
    lenis.resize();
    lenis.start();
    lenis.reset();
  }

  const from = window.scrollY;
  const scrollingElement = document.scrollingElement ?? document.documentElement;
  const maxTop = Math.max(
    0,
    scrollingElement.scrollHeight - scrollingElement.clientHeight,
  );

  const targetTop = target
    ? from + target.getBoundingClientRect().top - offset
    : 0;

  const top = Math.min(maxTop, Math.max(0, targetTop));
  const immediate = forceSmooth === false && !isMotionEnabled();

  const duration = Math.min(
    1.22,
    Math.max(0.75, 0.68 + Math.abs(top - from) / 3400),
  );

  if (!immediate && Math.abs(top - from) > 1) {
    playSfx('whoosh');
  }

  if (lenis) {
    lenis.scrollTo(top, {
      immediate,
      force: true,
      duration,
      easing: easeInOutQuart,
    });

    return;
  }

  glideWithoutLenis(top, immediate, duration);
}

export function smoothScrollToElement(
  element: HTMLElement | null,
  offset = HEADER_OFFSET + 16,
): void {
  if (typeof window === 'undefined' || !element || !element.isConnected) {
    return;
  }

  cancelPendingScroll();
  scrollToTarget(element, offset, false);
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

  cancelPendingScroll();
  unlockScroll();

  const scroll = (): void => {
    pendingScroll = undefined;

    const target = id ? document.getElementById(id) : null;
    if (id && !target) return;

    scrollToTarget(target, HEADER_OFFSET, options?.forceSmooth);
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
    let cachedSections: { raw: string; top: number }[] = [];
    let maxScroll = 0;

    const measure = () => {
      const scrollY = window.scrollY;
      cachedSections = entries
        .flatMap(({ raw, id }) => {
          const el = document.getElementById(id);
          return el
            ? [{ raw, top: el.getBoundingClientRect().top + scrollY }]
            : [];
        })
        .sort((a, b) => a.top - b.top);
      const root = document.scrollingElement ?? document.documentElement;
      maxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
    };

    const update = () => {
      frame = 0;
      if (cachedSections.length === 0) return;

      const y = window.scrollY;
      if (y > 0 && y >= maxScroll - 4) {
        const next = cachedSections[cachedSections.length - 1].raw;
        setActive((prev) => (prev === next ? prev : next));
        return;
      }

      const threshold = y + HEADER_OFFSET + 48;
      let current: string | null = null;
      for (const section of cachedSections) {
        if (section.top > threshold) break;
        current = section.raw;
      }

      setActive((prev) => (prev === current ? prev : current));
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    let measureTimer: number | undefined;
    const scheduleMeasure = () => {
      window.clearTimeout(measureTimer);
      measureTimer = window.setTimeout(() => {
        measure();
        schedule();
      }, 150);
    };

    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(scheduleMeasure);

    observer?.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    measure();
    update();

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(measureTimer);
      observer?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [key]);

  return active;
}
