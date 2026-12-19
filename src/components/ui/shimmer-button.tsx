import React, { type ComponentPropsWithoutRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export interface ShimmerButtonProps extends ComponentPropsWithoutRef<'button'> {
  shimmerColor?: string;
  shimmerSize?: string;
  borderRadius?: string;
  shimmerDuration?: string;
  background?: string;
  className?: string;
  children?: React.ReactNode;
}

export const ShimmerButton = React.forwardRef<HTMLButtonElement, ShimmerButtonProps>(
  (
    {
      shimmerColor = '#E7A9BA',
      shimmerSize = '0.08em',
      shimmerDuration = '3.4s',
      borderRadius = '9999px',
      background = '#6E2D40',
      className,
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        style={
          {
            '--spread': '90deg',
            '--shimmer-color': shimmerColor,
            '--radius': borderRadius,
            '--speed': shimmerDuration,
            '--cut': shimmerSize,
            '--bg': background,
          } as CSSProperties
        }
        className={cn(
          'group relative z-0 inline-flex cursor-pointer items-center justify-center gap-2.5 overflow-hidden [border-radius:var(--radius)] border border-[#E7A9BA]/35 px-7 py-3.5 text-sm font-semibold tracking-wide whitespace-nowrap text-[#F7E4E9] [background:var(--bg)] shadow-[0_18px_42px_-14px_rgba(110,45,64,0.7)]',
          'transform-gpu transition-transform duration-300 ease-out hover:scale-[1.015] active:scale-[0.985]',
          className,
        )}
        {...props}
      >
        <div
          aria-hidden="true"
          className="motion-reduce:hidden @container-[size] absolute inset-0 -z-30 overflow-visible blur-[2px]"
        >
          <div className="animate-shimmer-slide absolute inset-0 aspect-square h-[100cqh] rounded-none">
            <div className="animate-spin-around absolute -inset-full w-auto rotate-0 [background:conic-gradient(from_calc(270deg-(var(--spread)*0.5)),transparent_0,var(--shimmer-color)_var(--spread),transparent_var(--spread))]" />
          </div>
        </div>
        <span className="relative z-10 inline-flex items-center justify-center gap-2.5">
          {children}
        </span>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full rounded-[inherit] shadow-[inset_0_-8px_14px_rgba(247,228,233,0.16)] transition-shadow duration-300 group-hover:shadow-[inset_0_-6px_16px_rgba(247,228,233,0.28)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-(--cut) -z-20 [border-radius:var(--radius)] [background:var(--bg)]"
        />
      </button>
    );
  },
);

ShimmerButton.displayName = 'ShimmerButton';
