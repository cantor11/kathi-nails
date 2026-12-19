import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const HEADER_OFFSET = 86;
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

let lenis: Lenis | null = null;
let pendingScroll: number | undefined;
let animationFrame: number | undefined;
let cleanupFallback: (() => void) | undefined;

export function getLenis(): Lenis | null {
  return lenis;
}

function resolveHash(href: string): HTMLElement | null {
  if (!href.startsWith('#') || href.length === 1) return null;

  try {
    return document.getElementById(decodeURIComponent(href.slice(1)));
  } catch {
    return null;
  }
}

function cancelNavigation() {
  window.clearTimeout(pendingScroll);
  pendingScroll = undefined;

  if (animationFrame !== undefined) {
    window.cancelAnimationFrame(animationFrame);
    animationFrame = undefined;
  }

  cleanupFallback?.();
  cleanupFallback = undefined;
}

function jumpTo(top: number) {
  const root = document.documentElement;
  const previousBehavior = root.style.getPropertyValue('scroll-behavior');
  const previousPriority = root.style.getPropertyPriority('scroll-behavior');

  root.style.setProperty('scroll-behavior', 'auto', 'important');
  try {
    window.scrollTo({ top, behavior: 'auto' });
  } finally {
    if (previousBehavior) {
      root.style.setProperty('scroll-behavior', previousBehavior, previousPriority);
    } else {
      root.style.removeProperty('scroll-behavior');
    }
  }
}

function animateWindowScroll(top: number) {
  const from = window.scrollY;
  if (Math.abs(from - top) < 1) return;

  const startedAt = performance.now();
  const scrollKeys = new Set([
    'ArrowDown',
    'ArrowUp',
    'PageDown',
    'PageUp',
    'Home',
    'End',
    ' ',
  ]);

  const interrupt = () => cancelNavigation();
  const onKeyDown = (event: KeyboardEvent) => {
    if (!event.defaultPrevented && scrollKeys.has(event.key)) interrupt();
  };

  window.addEventListener('wheel', interrupt, { passive: true });
  window.addEventListener('touchstart', interrupt, { passive: true });
  window.addEventListener('pointerdown', interrupt, { passive: true });
  window.addEventListener('keydown', onKeyDown);

  cleanupFallback = () => {
    window.removeEventListener('wheel', interrupt);
    window.removeEventListener('touchstart', interrupt);
    window.removeEventListener('pointerdown', interrupt);
    window.removeEventListener('keydown', onKeyDown);
  };

  const tick = (now: number) => {
    const progress = Math.min(1, Math.max(0, (now - startedAt) / 1050));
    jumpTo(from + (top - from) * easeOutQuart(progress));

    if (progress < 1) {
      animationFrame = window.requestAnimationFrame(tick);
    } else {
      cancelNavigation();
    }
  };

  animationFrame = window.requestAnimationFrame(tick);
}

export function smoothScrollToHash(
  href: string,
  options?: { delayMs?: number },
): void {
  if (typeof window === 'undefined' || !resolveHash(href)) return;

  cancelNavigation();

  const navigate = () => {
    pendingScroll = undefined;
    const target = resolveHash(href);
    if (!target) return;

    if (window.location.hash !== href) {
      window.history.pushState(null, '', href);
    }

    const needsTabIndex = target.tabIndex < 0 && !target.hasAttribute('tabindex');
    if (needsTabIndex) {
      target.setAttribute('tabindex', '-1');
      target.addEventListener(
        'blur',
        () => {
          if (target.getAttribute('tabindex') === '-1') {
            target.removeAttribute('tabindex');
          }
        },
        { once: true },
      );
    }
    target.focus({ preventScroll: true });

    const reducedMotion = window.matchMedia(MOTION_QUERY).matches;
    const maxTop = Math.max(
      0,
      (document.scrollingElement?.scrollHeight ?? 0) - window.innerHeight,
    );
    const top = Math.min(
      maxTop,
      Math.max(0, window.scrollY + target.getBoundingClientRect().top - HEADER_OFFSET),
    );

    if (reducedMotion) {
      lenis?.scrollTo(top, { immediate: true, force: true });
      jumpTo(top);
    } else if (lenis) {
      lenis.scrollTo(top, {
        duration: 1.15,
        easing: easeOutQuart,
      });
    } else {
      animateWindowScroll(top);
    }
  };

  const delay = options?.delayMs ?? 0;
  if (delay > 0) {
    pendingScroll = window.setTimeout(navigate, delay);
  } else {
    navigate();
  }
}

let scrollUsers = 0;
let teardown: (() => void) | undefined;

function initializeSmoothScroll() {
  gsap.registerPlugin(ScrollTrigger);

  const media = window.matchMedia(MOTION_QUERY);
  const tick = (seconds: number) => lenis?.raf(seconds * 1000);

  const destroyLenis = () => {
    gsap.ticker.remove(tick);
    lenis?.destroy();
    lenis = null;
  };

  const updateMotion = () => {
    const wasAnimatingFallback = animationFrame !== undefined;
    if (wasAnimatingFallback) cancelNavigation();
    destroyLenis();

    if (!media.matches) {
      lenis = new Lenis({
        autoRaf: false,
        lerp: 0.085,
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.35,
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    if (wasAnimatingFallback && media.matches) {
      const target = resolveHash(window.location.hash);
      if (target) {
        jumpTo(
          Math.max(0, window.scrollY + target.getBoundingClientRect().top - HEADER_OFFSET),
        );
      }
    }

    ScrollTrigger.update();
  };

  const onClick = (event: MouseEvent) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const anchor =
      event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>('a[href^="#"]')
        : null;
    if (!anchor || anchor.hasAttribute('download')) return;

    const targetAttr =
      anchor.getAttribute('target') ??
      document.querySelector('base[target]')?.getAttribute('target');
    if (targetAttr && targetAttr.toLowerCase() !== '_self') return;

    const href = anchor.getAttribute('href');
    if (!href || !resolveHash(href)) return;

    event.preventDefault();
    smoothScrollToHash(href);
  };

  const onHistoryNavigation = () => {
    cancelNavigation();
    lenis?.scrollTo(window.scrollY, { immediate: true, force: true });
  };

  updateMotion();
  media.addEventListener('change', updateMotion);
  document.addEventListener('click', onClick);
  window.addEventListener('popstate', onHistoryNavigation);

  return () => {
    media.removeEventListener('change', updateMotion);
    document.removeEventListener('click', onClick);
    window.removeEventListener('popstate', onHistoryNavigation);
    cancelNavigation();
    destroyLenis();
  };
}

export function useSmoothScroll(): void {
  useEffect(() => {
    if (scrollUsers === 0) teardown = initializeSmoothScroll();
    scrollUsers += 1;

    return () => {
      scrollUsers -= 1;
      if (scrollUsers === 0) {
        teardown?.();
        teardown = undefined;
      }
    };
  }, []);
}

export function isPlainAnchorClick(event: {
  defaultPrevented: boolean;
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function useActiveSection(hrefs: readonly string[]) {
  const [activeHref, setActiveHref] = useState<string | null>(null);

  useEffect(() => {
    let frame: number | undefined;

    const update = () => {
      frame = undefined;
      const sections = hrefs
        .flatMap((href) => {
          const section = resolveHash(href);
          return section ? [{ href, top: section.getBoundingClientRect().top }] : [];
        })
        .sort((a, b) => a.top - b.top);

      const activationLine = HEADER_OFFSET + 48;
      let current: string | null = null;

      for (const section of sections) {
        if (section.top > activationLine) break;
        current = section.href;
      }

      const root = document.scrollingElement;
      const atBottom =
        root &&
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= root.scrollHeight - 4;

      setActiveHref(
        atBottom ? (sections[sections.length - 1]?.href ?? current) : current,
      );
    };

    const scheduleUpdate = () => {
      if (frame === undefined) frame = window.requestAnimationFrame(update);
    };

    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(scheduleUpdate);

    observer?.observe(document.body);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    update();

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (frame !== undefined) window.cancelAnimationFrame(frame);
    };
  }, [hrefs]);

  return activeHref;
}
