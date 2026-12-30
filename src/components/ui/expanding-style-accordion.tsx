import { memo, useState, type CSSProperties } from 'react';
import { Maximize2 } from 'lucide-react';
import { playSfx } from '@/lib/soundFx';
import type { PortfolioItem } from '@/types/kathi';

export interface ExpandingStyleAccordionProps {
  items: readonly PortfolioItem[];
  onSelectItem: (item: PortfolioItem, trigger: HTMLButtonElement) => void;
}

export const ExpandingStyleAccordion = memo(function ExpandingStyleAccordion({
  items,
  onSelectItem,
}: ExpandingStyleAccordionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const styles = items.slice(0, 5);
  const currentIndex = activeIndex < styles.length ? activeIndex : 0;

  if (styles.length === 0) return null;

  const collapsedCount = styles.length - 1;
  const openShare = 4.2 / (4.2 + 0.85 * collapsedCount);
  const tracks = {
    '--style-rows': styles.map((_, i) => i === currentIndex ? '310px' : '76px').join(' '),
    '--style-columns': styles.map((_, i) => i === currentIndex ? '4.2fr' : '0.85fr').join(' '),
    '--style-open-width': `calc((100cqw - ${collapsedCount * 0.625}rem) * ${openShare})`,
  } as CSSProperties;

  function renderPanel(item: PortfolioItem, index: number) {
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

    return (
      <button
        type="button"
        key={item.id}
        data-reveal=""
        aria-label={item.title}
        aria-expanded={isActive}
        aria-haspopup={isActive ? 'dialog' : undefined}
        className="relative isolate min-h-0 min-w-0 cursor-pointer overflow-hidden rounded-2xl bg-[#1B0812] text-left text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
        onClick={(event) => {
          if (!isActive) {
            playSfx('tap');
            setActiveIndex(index);
            return;
          }
          onSelectItem(item, event.currentTarget);
        }}
      >
        <img
          src={imageSrc}
          srcSet={srcSet}
          sizes="(min-width: 1280px) 680px, (min-width: 768px) 56vw, 100vw"
          alt={item.alt}
          width={item.width}
          height={item.height}
          loading="lazy"
          decoding="async"
          className={[
            'pointer-events-none absolute top-1/2 left-1/2 h-[310px] w-full max-w-none -translate-1/2 object-cover md:h-full md:w-(--style-open-width)',
            'transition-transform duration-(--style-duration) ease-(--style-ease)',
            isActive ? 'scale-100' : 'scale-[1.04]',
          ].join(' ')}
        />

        <span
          aria-hidden="true"
          className={[
            'pointer-events-none absolute inset-0 bg-[#1B0812]/62',
            'transition-opacity duration-(--style-duration) ease-(--style-ease)',
            isActive ? 'opacity-0' : 'opacity-100',
          ].join(' ')}
        />

        <span
          aria-hidden="true"
          className={[
            'pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1B0812]/92 via-[#1B0812]/48 to-transparent',
            'transition-opacity duration-(--style-duration) ease-(--style-ease)',
            isActive ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
        />

        <span className="pointer-events-none absolute inset-0 flex items-center px-5 md:justify-center md:px-0">
          <span
            aria-hidden="true"
            className={[
              'font-display italic leading-tight tracking-tight',
              'transition-opacity max-md:line-clamp-2 max-md:min-w-0 max-md:break-words text-xl',
              'md:rotate-180 md:whitespace-nowrap md:[writing-mode:vertical-rl]',
              isActive ? 'opacity-0 duration-300' : 'opacity-100 delay-[430ms] duration-[400ms]',
            ].join(' ')}
          >
            {item.title}
          </span>
        </span>

        <span
          aria-hidden={!isActive}
          className={[
            'pointer-events-none absolute inset-x-0 bottom-0 z-20 flex min-w-0 flex-col items-start text-white',
            'transition-[opacity,translate] ease-in-out p-5 md:w-(--style-open-width) md:p-6 lg:p-8',
            isActive
              ? 'translate-y-0 opacity-100 delay-[430ms] duration-[430ms]'
              : 'translate-y-2 opacity-0 duration-300',
          ].join(' ')}
        >
          <span className="mb-1.5 max-w-full text-xs font-medium tracking-wide text-white/90">
            {item.styleTag}
          </span>

          <span className="max-w-full break-words font-display text-3xl italic leading-[1.08] tracking-tight text-balance lg:text-[2.35rem]">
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
    <div
      data-testid="style-accordion"
      style={tracks}
      className="style-accordion grid w-full min-w-0 grid-cols-1 grid-rows-(--style-rows) gap-2.5 md:h-[380px] md:grid-cols-(--style-columns) md:grid-rows-1 md:[container-type:inline-size] lg:h-[410px]"
    >
      {styles.map(renderPanel)}
    </div>
  );
});
