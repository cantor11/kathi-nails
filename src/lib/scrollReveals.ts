import { useEffect } from 'react';
import { useMotionReduced } from './motionPreference';

export function useScrollReveals() {
  const reduced = useMotionReduced();

  useEffect(() => {
    if (reduced || !window.IntersectionObserver || !Element.prototype.animate) return;

    const animations = new Set<Animation>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);

        const targets = entry.target.hasAttribute('data-reveal-stagger')
          ? Array.from(entry.target.children)
          : [entry.target];

        targets.forEach((target, index) => {
          const animation = target.animate(
            [
              { opacity: 0, transform: 'translateY(26px) scale(0.985)' },
              { opacity: 1, transform: 'none' },
            ],
            {
              duration: 480,
              delay: index * 50,
              easing: 'cubic-bezier(0.33, 1, 0.68, 1)',
              fill: 'backwards',
            },
          );
          animations.add(animation);
          animation.onfinish = () => animations.delete(animation);
        });
      }
    });

    const cutoff = window.innerHeight * 0.92;
    const targets = document.querySelectorAll('[data-reveal], [data-reveal-card], [data-reveal-stagger]');
    for (const target of targets) {
      if (target.getBoundingClientRect().top >= cutoff) observer.observe(target);
    }

    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
    };
  }, [reduced]);
}
