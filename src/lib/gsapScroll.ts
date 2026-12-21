import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isMotionEnabled, subscribeMotion } from './motionPreference';

export function useGsapScrollReveals(): void {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const body = document.body;
    let context: gsap.Context | undefined;
    let disposed = false;
    let resizeTimer: number | undefined;
    let refreshPending = false;
    let isScrolling = false;
    let scrollIdleTimer: number | undefined;

    const refresh = () => {
      if (disposed || !context) return;
      if (isScrolling) {
        refreshPending = true;
        return;
      }
      refreshPending = false;
      ScrollTrigger.refresh(true);
    };

    const handleScrollActivity = () => {
      isScrolling = true;
      window.clearTimeout(scrollIdleTimer);
      scrollIdleTimer = window.setTimeout(() => {
        isScrolling = false;
        if (refreshPending) refresh();
      }, 280);
    };

    const configure = () => {
      const enabled = isMotionEnabled();
      if (enabled === Boolean(context)) return;

      if (!enabled) {
        context?.revert();
        context = undefined;
        return;
      }

      context = gsap.context((scope) => {
        const viewportCutoff = window.innerHeight * 0.92;
        const isBelowCutoff = (element: Element) =>
          element.getBoundingClientRect().top >= viewportCutoff;

        const cards = new Set<Element>(
          Array.from(body.querySelectorAll('[data-reveal-card]')).filter(
            isBelowCutoff,
          ),
        );
        const staggeredChildren = new Set<Element>();
        const groups = Array.from(
          body.querySelectorAll<HTMLElement>('[data-reveal-stagger]'),
          (container) => {
            const children = Array.from(container.children).filter(
              (child) => !child.matches('[data-reveal-card]'),
            );
            children.forEach((child) => staggeredChildren.add(child));

            return {
              container,
              children: isBelowCutoff(container)
                ? children.filter(isBelowCutoff)
                : [],
            };
          },
        );
        const singles = Array.from(
          body.querySelectorAll<HTMLElement>(
            '[data-reveal]:not([data-reveal-card])',
          ),
        ).filter(
          (element) =>
            !staggeredChildren.has(element) && isBelowCutoff(element),
        );

        for (const { container, children } of groups) {
          if (children.length === 0) continue;

          gsap.fromTo(
            children,
            { opacity: 0, y: 24, scale: 0.985 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.46,
              stagger: 0.05,
              ease: 'power2.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: container,
                start: 'top 96%',
                once: true,
              },
            },
          );
        }

        for (const element of singles) {
          gsap.fromTo(
            element,
            { opacity: 0, y: 26, scale: 0.985 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.48,
              ease: 'power2.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: element,
                start: 'top 96%',
                once: true,
              },
            },
          );
        }

        if (cards.size === 0) return;
        gsap.set(Array.from(cards), { opacity: 0, y: 26, scale: 0.985 });

        ScrollTrigger.batch('[data-reveal-card]', {
          start: 'top 96%',
          once: true,
          onEnter: (batch) => {
            const targets = batch.filter((card) => cards.has(card));
            if (targets.length === 0) return;

            scope.add(() => {
              gsap.to(targets, {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 0.46,
                stagger: 0.05,
                ease: 'power2.out',
                clearProps: 'transform,opacity',
                overwrite: true,
              });
            });
          },
        });
      }, body);

      refresh();
    };

    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(() => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(refresh, 320);
          });

    configure();
    const unsubscribe = subscribeMotion(configure);
    observer?.observe(body);
    window.addEventListener('scroll', handleScrollActivity, { passive: true });
    window.addEventListener('load', refresh);
    void document.fonts?.ready.then(refresh, refresh);
    const settledLayout = window.setTimeout(refresh, 450);

    return () => {
      disposed = true;
      unsubscribe();
      observer?.disconnect();
      window.removeEventListener('scroll', handleScrollActivity);
      window.removeEventListener('load', refresh);
      window.clearTimeout(resizeTimer);
      window.clearTimeout(scrollIdleTimer);
      window.clearTimeout(settledLayout);
      context?.revert();
    };
  }, []);
}
