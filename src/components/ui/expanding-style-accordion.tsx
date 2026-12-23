import { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { playSfx } from '@/lib/soundFx';
import type { PortfolioItem } from '@/types/kathi';

export interface ExpandingStyleAccordionProps {
  items: readonly PortfolioItem[];
  onSelectItem: (item: PortfolioItem, trigger: HTMLButtonElement) => void;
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
      <button
        type="button"
        key={item.id}
        data-reveal=""
        aria-label={item.title}
        aria-haspopup="dialog"
        className={[
          'relative isolate min-w-0 cursor-pointer overflow-hidden rounded-2xl bg-[#1B0812] text-left text-white',
          'focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white',
          'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
          mobile
            ? 'w-full shrink-0 transition-[height]'
            : 'h-full transition-[flex-grow]',
          panelSize,
        ].join(' ')}
        onPointerEnter={(event) => {
          if (!mobile && event.pointerType === 'mouse') activatePanel(index);
        }}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) setActiveIndex(index);
        }}
        onClick={(event) => {
          setActiveIndex(index);
          onSelectItem(item, event.currentTarget);
        }}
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

        <span
          aria-hidden="true"
          className={[
            'pointer-events-none absolute inset-0 bg-[#1B0812]/62',
            'transition-opacity duration-300',
            isActive ? 'opacity-0' : 'opacity-100',
          ].join(' ')}
        />

        <span
          aria-hidden="true"
          className={[
            'pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1B0812]/92 via-[#1B0812]/48 to-transparent',
            'transition-opacity duration-500',
            isActive ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
        />

        <span
          className={`pointer-events-none absolute inset-0 flex items-center ${mobile ? 'justify-start px-5' : 'justify-center'}`}
        >
          <span
            aria-hidden="true"
            className={[
              'font-display italic leading-tight tracking-tight',
              'transition-opacity duration-200',
              mobile
                ? 'line-clamp-2 min-w-0 break-words text-xl'
                : 'rotate-180 whitespace-nowrap text-2xl [writing-mode:vertical-rl] lg:text-xl',
              isActive ? 'opacity-0' : 'opacity-100',
            ].join(' ')}
          >
            {item.title}
          </span>
        </span>

        <span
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

          <span
            className={[
              'max-w-full break-words font-display italic leading-[1.08] tracking-tight text-balance',
              mobile ? 'text-3xl' : 'text-3xl lg:text-[2.35rem]',
            ].join(' ')}
          >
            {item.title}
          </span>

          <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#FFE8F0]">
            <Maximize2 size={12} aria-hidden="true" />
            Ver detalle
          </span>
        </span>
      </button>
    );
  }

  return (
    <div data-testid="style-accordion">
      <div className="hidden h-[380px] w-full min-w-0 gap-2.5 md:flex lg:h-[410px]">
        {styles.map((item, index) => renderPanel(item, index, false))}
      </div>

      <div className="flex w-full min-w-0 flex-col gap-2.5 md:hidden">
        {styles.map((item, index) => renderPanel(item, index, true))}
      </div>
    </div>
  );
}
