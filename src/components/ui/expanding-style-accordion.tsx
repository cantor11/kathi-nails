import { useState } from 'react';
import { playSfx } from '@/lib/soundFx';
import type { PortfolioItem } from '@/types/kathi';

export interface ExpandingStyleAccordionProps {
  items: readonly PortfolioItem[];
  onSelectItem: (item: PortfolioItem) => void;
}

export function ExpandingStyleAccordion({
  items,
  onSelectItem,
}: ExpandingStyleAccordionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const styles = items.slice(0, 5);
  const currentIndex = activeIndex < styles.length ? activeIndex : 0;

  if (styles.length === 0) return null;

  function activatePanel(index: number) {
    if (index === currentIndex) return;

    setActiveIndex(index);
    playSfx('hover');
  }

  function renderPanel(item: PortfolioItem, index: number, mobile: boolean) {
    const isActive = index === currentIndex;
    const srcSet =
      [
        item.src480 && `${item.src480} 480w`,
        item.src960 && `${item.src960} 960w`,
      ]
        .filter(Boolean)
        .join(', ') || undefined;

    const imageSrc =
      item.src960 ??
      item.src480 ??
      (item.type === 'video' ? item.poster : item.src);

    const panelSize = mobile
      ? isActive
        ? 'h-[310px]'
        : 'h-[76px]'
      : isActive
        ? 'flex-[4.2]'
        : 'flex-[0.85]';

    return (
      <div
        key={item.id}
        className={[
          'relative isolate min-w-0 overflow-hidden rounded-2xl bg-[#1B0812]',
          'duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          mobile
            ? 'w-full shrink-0 transition-[height]'
            : 'h-full transition-[flex-grow]',
          panelSize,
        ].join(' ')}
        onMouseEnter={mobile ? undefined : () => activatePanel(index)}
      >
        <img
          src={imageSrc}
          srcSet={srcSet}
          sizes={mobile ? '100vw' : '(min-width: 1280px) 680px, 56vw'}
          alt={item.alt}
          width={item.width}
          height={item.height}
          loading="lazy"
          decoding="async"
          className={[
            'pointer-events-none absolute inset-0 h-full w-full object-cover object-center',
            'transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
            isActive ? 'scale-100' : 'scale-[1.04]',
          ].join(' ')}
        />

        <div
          aria-hidden="true"
          className={[
            'pointer-events-none absolute inset-0 bg-[#1B0812]/62',
            'transition-opacity duration-300',
            isActive ? 'opacity-0' : 'opacity-100',
          ].join(' ')}
        />

        <div
          aria-hidden="true"
          className={[
            'pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1B0812]/92 via-[#1B0812]/48 to-transparent',
            'transition-opacity duration-500',
            isActive ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
        />

        <button
          type="button"
          aria-label={item.title}
          aria-expanded={isActive}
          onFocus={() => activatePanel(index)}
          onClick={() => activatePanel(index)}
          className={[
            'absolute inset-0 z-10 flex min-h-11 w-full items-center text-white',
            'rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white',
            mobile ? 'justify-start px-5 text-left' : 'justify-center',
            isActive ? 'cursor-default' : 'cursor-pointer',
          ].join(' ')}
        >
          <span
            aria-hidden="true"
            className={[
              'font-display italic leading-tight tracking-tight',
              'transition-opacity duration-200',
              mobile
                ? 'line-clamp-2 min-w-0 break-words text-xl'
                : 'rotate-180 whitespace-nowrap text-2xl [writing-mode:vertical-rl] lg:text-3xl',
              isActive ? 'opacity-0' : 'opacity-100',
            ].join(' ')}
          >
            {item.title}
          </span>
        </button>

        <div
          aria-hidden={!isActive}
          className={[
            'pointer-events-none absolute inset-x-0 bottom-0 z-20 flex min-w-0 flex-col items-start text-white',
            'transition-[opacity,transform] duration-300 ease-out',
            mobile ? 'p-5' : 'p-6 lg:p-8',
            isActive
              ? 'translate-y-0 opacity-100 delay-150'
              : 'translate-y-3 opacity-0',
          ].join(' ')}
        >
          <span className="mb-1.5 max-w-full text-xs font-medium tracking-wide text-white/90">
            {item.styleTag}
          </span>

          <h4
            className={[
              'max-w-full break-words font-display italic leading-[1.08] tracking-tight text-balance',
              mobile ? 'text-3xl' : 'text-4xl lg:text-5xl',
            ].join(' ')}
          >
            {item.title}
          </h4>

          <button
            type="button"
            tabIndex={isActive ? 0 : -1}
            disabled={!isActive}
            onClick={() => {
              playSfx('tap');
              onSelectItem(item);
            }}
            className={[
              'mt-4 inline-flex min-h-11 max-w-full items-center justify-center rounded-full',
              'bg-white px-5 py-2.5 text-sm font-medium text-[#1B0812]',
              'transition-colors duration-200 hover:bg-[#FCE8EF] active:bg-[#F8D7E4]',
              'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white',
              isActive
                ? 'pointer-events-auto cursor-pointer'
                : 'pointer-events-none',
            ].join(' ')}
          >
            Ver diseño en detalle
          </button>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="style-accordion">
      <div className="hidden h-[440px] w-full min-w-0 gap-2.5 md:flex lg:h-[500px]">
        {styles.map((item, index) => renderPanel(item, index, false))}
      </div>

      <div className="flex w-full min-w-0 flex-col gap-2.5 md:hidden">
        {styles.map((item, index) => renderPanel(item, index, true))}
      </div>
    </div>
  );
}
