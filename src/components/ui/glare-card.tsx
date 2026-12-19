import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export function GlareCard({
  children,
  className,
  innerClassName,
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  const isPointerInside = useRef(false);
  const refElement = useRef<HTMLDivElement>(null);
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setFinePointer(fine.matches && !reduced.matches);
    sync();
    fine.addEventListener('change', sync);
    reduced.addEventListener('change', sync);
    return () => {
      fine.removeEventListener('change', sync);
      reduced.removeEventListener('change', sync);
    };
  }, []);

  const containerStyle = {
    '--m-x': '50%',
    '--m-y': '50%',
    '--r-x': '0deg',
    '--r-y': '0deg',
    '--bg-x': '50%',
    '--bg-y': '50%',
    '--duration': '320ms',
    '--opacity': '0',
    '--radius': '1.5rem',
    '--easing': 'cubic-bezier(0.22, 1, 0.36, 1)',
  } as React.CSSProperties;

  const pearlFoilStyle = {
    '--pearl':
      'repeating-linear-gradient(125deg, rgba(247,228,233,0.04) 0%, rgba(231,169,186,0.22) 12%, rgba(255,249,251,0.28) 18%, rgba(194,124,146,0.16) 26%, rgba(56,26,39,0.06) 38%) var(--bg-x) var(--bg-y)/260% 260% no-repeat',
    '--shade':
      'radial-gradient(farthest-corner circle at var(--m-x) var(--m-y), rgba(247,228,233,0.38) 8%, rgba(231,169,186,0.18) 28%, rgba(24,8,15,0) 75%)',
  } as React.CSSProperties;

  return (
    <div
      ref={refElement}
      style={containerStyle}
      className={cn(
        'relative isolate transition-transform duration-(--duration) ease-(--easing) will-change-transform [contain:layout_style] [perspective:900px]',
        className,
      )}
      onPointerMove={(event) => {
        if (!finePointer || !refElement.current) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const px = (100 / rect.width) * (event.clientX - rect.left);
        const py = (100 / rect.height) * (event.clientY - rect.top);
        const rx = -((px - 50) / 8);
        const ry = (py - 50) / 8;
        refElement.current.style.setProperty('--m-x', `${px}%`);
        refElement.current.style.setProperty('--m-y', `${py}%`);
        refElement.current.style.setProperty('--r-x', `${rx}deg`);
        refElement.current.style.setProperty('--r-y', `${ry}deg`);
        refElement.current.style.setProperty('--bg-x', `${50 + (px - 50) * 0.4}%`);
        refElement.current.style.setProperty('--bg-y', `${50 + (py - 50) * 0.4}%`);
      }}
      onPointerEnter={() => {
        if (!finePointer) return;
        isPointerInside.current = true;
        refElement.current?.style.setProperty('--opacity', '0.75');
        window.setTimeout(() => {
          if (isPointerInside.current) {
            refElement.current?.style.setProperty('--duration', '60ms');
          }
        }, 260);
      }}
      onPointerLeave={() => {
        isPointerInside.current = false;
        if (!refElement.current) return;
        refElement.current.style.setProperty('--duration', '320ms');
        refElement.current.style.setProperty('--opacity', '0');
        refElement.current.style.setProperty('--r-x', '0deg');
        refElement.current.style.setProperty('--r-y', '0deg');
      }}
    >
      <div className="grid h-full origin-center overflow-hidden rounded-(--radius) border border-[#E7A9BA]/20 bg-[#220D17] transition-transform duration-(--duration) ease-(--easing) will-change-transform [transform:rotateY(var(--r-x))_rotateX(var(--r-y))]">
        <div className={cn('h-full w-full [grid-area:1/1]', innerClassName)}>{children}</div>
        <div
          aria-hidden="true"
          style={pearlFoilStyle}
          className="pointer-events-none grid h-full w-full opacity-(--opacity) mix-blend-screen transition-opacity duration-300 [background:var(--pearl),var(--shade)] [grid-area:1/1] motion-reduce:hidden"
        />
      </div>
    </div>
  );
}
