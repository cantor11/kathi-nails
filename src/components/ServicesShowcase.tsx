import { useState } from 'react';
import { ArrowRight, Check, Clock3 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import {
  NAIL_FINISH_LABELS,
  NAIL_SHAPE_LABELS,
  NailStudioVisualizer,
  type NailFinishId,
  type NailShapeId,
} from '@/components/ui/nail-studio-visualizer';
import { BRAND } from '@/config/brand';
import { SERVICES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset, ServiceItem } from '@/types/kathi';

type CategoryFilter = 'all' | ServiceItem['category'];
type Modality = (typeof BRAND.modalities)[number];

type ServicesShowcaseProps = {
  onOpenBooking: (preset?: BookingPreset) => void;
};

const FILTERS: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'esculpidas-gel', label: 'Uñas Esculpidas & Gel' },
  { value: 'esmaltado', label: 'Esmaltado' },
  { value: 'mirada-belleza', label: 'Mirada & Belleza' },
];

const NUMBER_FORMAT = new Intl.NumberFormat('es-CO', {
  minimumIntegerDigits: 2,
  useGrouping: false,
});

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]';

export function ServicesShowcase({ onOpenBooking }: ServicesShowcaseProps) {
  const reducedMotion = useReducedMotion();
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [shape, setShape] = useState<NailShapeId>('almond');
  const [finish, setFinish] = useState<NailFinishId>('cat-eye');
  const [modality, setModality] = useState<Modality>(BRAND.modalities[0]);

  const activeService = SERVICES[selectedIndex];

  function selectFilter(nextFilter: CategoryFilter) {
    playSfx('tap');
    setFilter(nextFilter);
    if (nextFilter === 'all' || activeService.category === nextFilter) return;

    const firstMatch = SERVICES.findIndex(
      (service) => service.category === nextFilter,
    );
    if (firstMatch !== -1) setSelectedIndex(firstMatch);
  }

  function bookCombination() {
    playSfx('confirm');
    trackEvent('service_select', {
      service: activeService.name,
      modality,
      shape: NAIL_SHAPE_LABELS[shape],
      finish: NAIL_FINISH_LABELS[finish],
    });
    onOpenBooking({
      service: activeService.name,
      modality,
      notes: `Forma: ${NAIL_SHAPE_LABELS[shape]} · Acabado: ${NAIL_FINISH_LABELS[finish]}`,
    });
  }

  return (
    <section
      id="servicios"
      aria-labelledby="carta-heading"
      className="relative scroll-mt-24 overflow-x-clip bg-gradient-to-b from-[#F5DDE6] via-[#F9E9EF] to-[#F4D9E3] py-16 text-[#381A27] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-[#C7899A] pb-6 sm:pb-8">
          <div className="min-w-0">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#6E2D40]">
              Carta del estudio · Cali
            </p>
            <div id="carta-heading">
              <MaskedSplitText
                as="h2"
                text="Servicios"
                accentText="y probador de estilo"
                accentClassName="italic text-[#6E2D40]"
                className="max-w-4xl font-display text-[clamp(2.35rem,6vw,5rem)] leading-[1.04] tracking-tight"
              />
            </div>
          </div>
          <p
            aria-live="polite"
            aria-atomic="true"
            aria-label={`Servicio ${selectedIndex + 1} de ${SERVICES.length}`}
            className="shrink-0 font-display text-2xl tabular-nums text-[#6E2D40]"
          >
            {NUMBER_FORMAT.format(selectedIndex + 1)} /{' '}
            {NUMBER_FORMAT.format(SERVICES.length)}
          </p>
        </header>

        <div
          role="group"
          aria-label="Filtrar servicios por categoría"
          className="my-6 flex flex-wrap gap-2 sm:my-8"
        >
          {FILTERS.map(({ value, label }) => {
            const isActive = filter === value;

            return (
              <button
                key={value}
                type="button"
                aria-pressed={isActive}
                aria-controls="studio-services"
                onClick={() => selectFilter(value)}
                className={`relative isolate min-h-11 max-w-full cursor-pointer rounded-full border border-[#BD8295] px-4 py-2 text-xs font-semibold transition-colors sm:px-5 sm:text-sm ${FOCUS_RING} ${
                  isActive ? 'text-[#FFF8FA]' : 'text-[#552438] hover:bg-[#F0CBD9]'
                }`}
              >
                {isActive && (
                  <motion.span
                    aria-hidden="true"
                    layoutId="studio-filter-pill"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 410, damping: 34 }
                    }
                    className="absolute -inset-px -z-10 rounded-full bg-[#6E2D40]"
                  />
                )}
                <span className="relative">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <ol id="studio-services" className="m-0 min-w-0 list-none p-0 lg:col-span-6">
            {SERVICES.map((service, index) => {
              const isSelected = index === selectedIndex;
              const isVisible = filter === 'all' || service.category === filter;

              return (
                <motion.li
                  key={service.id}
                  hidden={!isVisible}
                  initial={reducedMotion ? false : { y: 32, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.44,
                    delay: reducedMotion ? 0 : Math.min(index * 0.04, 0.24),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="mb-2.5 last:mb-0"
                >
                  <div
                    className={`grid min-w-0 grid-cols-[minmax(0,1fr)_44px] items-center gap-1 rounded-2xl border pr-2 transition-colors sm:gap-2 sm:rounded-[1.25rem] sm:pr-3 ${
                      isSelected
                        ? 'border-[#381A27] bg-[#381A27] text-[#FFF7FA] shadow-[0_14px_30px_-14px_rgba(56,26,39,0.6)]'
                        : 'border-[#CD9AAB] bg-[#FFF4F7]/75 text-[#381A27] hover:bg-[#F5DCE6]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-controls="studio-service-preview"
                      onClick={() => {
                        playSfx('chime');
                        setSelectedIndex(index);
                      }}
                      className={`grid min-h-16 min-w-0 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-baseline gap-2.5 rounded-[inherit] px-3 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-4 sm:gap-4 sm:px-4 ${
                        isSelected
                          ? 'focus-visible:outline-[#FFDCE8]'
                          : 'focus-visible:outline-[#6E2D40]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`text-xs font-semibold tabular-nums ${
                          isSelected ? 'text-[#F6BFD3]' : 'text-[#6E2D40]'
                        }`}
                      >
                        {NUMBER_FORMAT.format(index + 1)}
                      </span>
                      <span className="min-w-0">
                        <span className="block break-words font-display text-xl leading-tight sm:text-2xl">
                          {service.name}
                        </span>
                        <span
                          className={`mt-1 block break-words text-xs leading-relaxed sm:text-sm ${
                            isSelected ? 'text-[#F6D7E2]' : 'text-[#66394A]'
                          }`}
                        >
                          {service.tagline}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-label={`Cotizar y agendar por WhatsApp – ${service.name}`}
                      onClick={() => {
                        playSfx('confirm');
                        trackEvent('service_select', { service: service.name });
                        onOpenBooking({ service: service.name });
                      }}
                      className={`grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full border transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        isSelected
                          ? 'border-[#E8AABC] bg-[#FFF7FA] text-[#381A27] hover:bg-[#F3CBD9] focus-visible:outline-[#FFF7FA]'
                          : 'border-[#BD8295] text-[#6E2D40] hover:bg-[#6E2D40] hover:text-[#FFF7FA] focus-visible:outline-[#6E2D40]'
                      }`}
                    >
                      <ArrowRight aria-hidden="true" className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </ol>

          <aside
            id="studio-service-preview"
            aria-label="Vista del servicio y reserva"
            className="order-first min-w-0 self-start lg:order-none lg:sticky lg:top-24 lg:col-span-6"
          >
            <div className="space-y-4 rounded-[2rem] border border-[#C27C92]/45 bg-[#FFF8FA]/94 p-5 shadow-[0_28px_64px_-28px_rgba(56,26,39,0.28)] sm:p-6">
              <figure className="m-0">
                <div className="relative aspect-[2.2] overflow-hidden rounded-[1.25rem] bg-[#ECC2D1]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={activeService.image}
                      src={activeService.image}
                      width={activeService.imageWidth}
                      height={activeService.imageHeight}
                      alt={activeService.imageAlt}
                      loading={selectedIndex === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      initial={reducedMotion ? false : { opacity: 0, scale: 1.05 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reducedMotion ? undefined : { opacity: 0 }}
                      transition={{ duration: reducedMotion ? 0 : 0.25 }}
                      className="absolute inset-0 block h-full w-full object-cover"
                    />
                  </AnimatePresence>
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[#381A27]/90 px-3 py-1 text-xs font-semibold text-[#FFF7FA] backdrop-blur-sm">
                    Vista real
                  </span>
                </div>
                <figcaption className="mt-3">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="text-xs font-semibold text-[#6E2D40]">
                      {activeService.categoryLabel}
                    </p>
                    {activeService.durationHint && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-[#66394A]">
                        <Clock3 aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                        {activeService.durationHint}
                      </p>
                    )}
                  </div>
                  <h3 className="mt-1 break-words font-display text-3xl italic leading-tight">
                    {activeService.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#66394A]">
                    {activeService.description}
                  </p>
                </figcaption>
              </figure>

              <NailStudioVisualizer
                shape={shape}
                finish={finish}
                onShapeChange={setShape}
                onFinishChange={setFinish}
              />

              <fieldset className="m-0 min-w-0 border-0 p-0">
                <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#6E2D40]">
                  Modalidad en Cali
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {BRAND.modalities.map((option) => {
                    const isSelected = modality === option;

                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          playSfx('tap');
                          setModality(option);
                        }}
                        className={`flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold leading-snug transition-colors ${FOCUS_RING} ${
                          isSelected
                            ? 'border-[#6E2D40] bg-[#F0CFDB] text-[#381A27]'
                            : 'border-[#C7899A] bg-[#FFF4F7] text-[#552438] hover:bg-[#F7DDE7]'
                        }`}
                      >
                        <Check
                          aria-hidden="true"
                          className={`h-4 w-4 shrink-0 ${isSelected ? '' : 'invisible'}`}
                        />
                        <span>{option}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <button
                type="button"
                onClick={bookCombination}
                className={`flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#6E2D40] px-4 py-3 text-center text-sm font-semibold leading-snug text-[#FFF8FA] transition-colors hover:bg-[#381A27] active:scale-[0.98] ${FOCUS_RING}`}
              >
                <span>Reservar esta combinación por WhatsApp</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
