import { useEffect } from 'react';
import { useMotionReduced } from './motionPreference';

export function useScrollReveals() {
  const reduced = useMotionReduced();

  useEffect(() => {
    if (reduced || !window.IntersectionObserver || !Element.prototype.animate) return;

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const animations = new Set<Animation>();
    const observer = new IntersectionObserver((entries) => {
      if (preference.matches) return;
      const siblings = new Map<Element, number>();

      for (const { target, isIntersecting, boundingClientRect, rootBounds } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const parent = target.parentElement;
        if (!parent || boundingClientRect.top < 0 || target.matches(':focus-within')) continue;

        const index = siblings.get(parent) ?? 0;
        siblings.set(parent, index + 1);
        const row = target.getAttribute('data-reveal') === 'row';
        const behindDock = rootBounds && rootBounds.width < 768 && boundingClientRect.top > rootBounds.bottom - 68;
        const animation = target.animate(
          [
            { opacity: 0, transform: row ? 'translateY(12px)' : 'translateY(22px)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: row ? 440 : 520,
            delay: (behindDock ? 60 : 0) + Math.min(index, 4) * (row ? 36 : 55),
            easing: 'cubic-bezier(0.28, 0.12, 0.2, 1)',
            fill: 'backwards',
          },
        );
        animations.add(animation);
        animation.onfinish = animation.oncancel = () => animations.delete(animation);
      }
    });

    function stop() {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
      animations.clear();
    }

    function sync() {
      if (preference.matches) return stop();
      document.querySelectorAll('[data-reveal]').forEach((target) => observer.observe(target));
    }

    sync();
    preference.addEventListener('change', sync);
    return () => {
      preference.removeEventListener('change', sync);
      stop();
    };
  }, [reduced]);
}
