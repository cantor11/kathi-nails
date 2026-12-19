import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function useGsapScrollReveals(): void {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let ctx: gsap.Context | undefined;
    let disposed = false;

    const setup = () => {
      ctx?.revert();
      ctx = undefined;
      if (preference.matches) return;

      ctx = gsap.context(() => {
        const staggeredChildren = new Set<Element>();

        document
          .querySelectorAll<HTMLElement>('[data-reveal-stagger]')
          .forEach((container) => {
            const children = Array.from(
              container.querySelectorAll<HTMLElement>(':scope > *'),
            );
            if (children.length === 0) return;

            children.forEach((child) => staggeredChildren.add(child));

            gsap.fromTo(
              children,
              { opacity: 0, y: 38 },
              {
                opacity: 1,
                y: 0,
                duration: 0.68,
                stagger: 0.075,
                ease: 'power3.out',
                clearProps: 'transform',
                scrollTrigger: {
                  trigger: container,
                  start: 'top 90%',
                  once: true,
                },
              },
            );
          });

        document
          .querySelectorAll<HTMLElement>('[data-reveal]')
          .forEach((element) => {
            if (staggeredChildren.has(element)) return;

            gsap.fromTo(
              element,
              { opacity: 0, y: 42 },
              {
                opacity: 1,
                y: 0,
                duration: 0.76,
                ease: 'power3.out',
                clearProps: 'transform',
                scrollTrigger: {
                  trigger: element,
                  start: 'top 92%',
                  once: true,
                },
              },
            );
          });
      }, document.body);

      ScrollTrigger.refresh();
    };

    const refresh = () => {
      if (!disposed && ctx) ScrollTrigger.refresh();
    };

    setup();
    preference.addEventListener('change', setup);
    window.addEventListener('load', refresh);
    void document.fonts?.ready.then(refresh, refresh);
    const settledLayout = window.setTimeout(refresh, 450);

    return () => {
      disposed = true;
      preference.removeEventListener('change', setup);
      window.removeEventListener('load', refresh);
      window.clearTimeout(settledLayout);
      ctx?.revert();
    };
  }, []);
}
