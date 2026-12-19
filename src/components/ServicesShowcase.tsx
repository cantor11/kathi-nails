import * as React from 'react';
import { ArrowRight, Check, Clock3 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionReduced } from '@/lib/motionPreference';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import {
  NAIL_COLORS,
  NAIL_FINISH_LABELS,
  NAIL_LENGTH_LABELS,
  NAIL_SHAPE_LABELS,
  NailStudioVisualizer,
  type NailFinishId,
  type NailLengthId,
  type NailShapeId,
} from '@/components/ui/nail-studio-visualizer';
import { BRAND } from '@/config/brand';
import { SERVICES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset, ServiceItem } from '@/types/kathi';

type Modality = (typeof BRAND.modalities)[number];
type CategoryFilter = 'all' | ServiceItem['category'];

const FILTERS: ReadonlyArray<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'esculpidas-gel', label: 'Uñas Esculpidas & Gel' },
  { id: 'esmaltado', label: 'Esmaltado' },
  { id: 'mirada-belleza', label: 'Mirada & Belleza' },
];

const SERVICE_ROWS = SERVICES.map((service, index) => ({
  service,
  number: String(index + 1).padStart(2, '0'),
}));

const focusClass =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]';

export function ServicesShowcase({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const filterLayoutGroupId = React.useId();
  const reduceMotion = useMotionReduced();
  const [category, setCategory] = React.useState<CategoryFilter>('all');
  const [activeService, setActiveService] = React.useState(() => SERVICES[0]);
  const [shape, setShape] = React.useState<NailShapeId>('almond');
  const [length, setLength] = React.useState<NailLengthId>('medium');
  const [finish, setFinish] = React.useState<NailFinishId>('cat-eye');
  const [colorId, setColorId] = React.useState(
    () => NAIL_COLORS[1]?.id ?? NAIL_COLORS[0].id,
  );
  const [modality, setModality] = React.useState<Modality>(BRAND.modalities[0]);

  const visibleRows = SERVICE_ROWS.filter(
    (row) => category === 'all' || row.service.category === category,
  );
  const color =
    NAIL_COLORS.find((shade) => shade.id === colorId) ?? NAIL_COLORS[0];

  function changeCategory(nextCategory: CategoryFilter) {
    if (nextCategory === category) return;
    playSfx('tap');
    setCategory(nextCategory);
    if (nextCategory === 'all') return;
    if (activeService.category === nextCategory) return;
    const firstRow = SERVICE_ROWS.find(
      (row) => row.service.category === nextCategory,
    );
    if (firstRow) setActiveService(firstRow.service);
  }

  function bookService(service: ServiceItem, source: 'quick' | 'studio') {
    const preset: BookingPreset = { service: service.name, modality };

    if (source === 'studio') {
      preset.notes = `Forma: ${NAIL_SHAPE_LABELS[shape]} · Largo: ${NAIL_LENGTH_LABELS[length]} · Color: ${color?.label ?? 'Rosa Cuarzo'} · Acabado: ${NAIL_FINISH_LABELS[finish]}`;
    }

    playSfx('confirm');
    try {
      trackEvent('service_booking_click', {
        service: service.name,
        modality,
        source,
      });
    } finally {
      onOpenBooking(preset);
    }
  }

  return (
    <section
      id="servicios"
      aria-labelledby="carta-heading"
      className="relative scroll-mt-24 overflow-x-clip bg-[#F5DDE6] py-16 text-[#381A27] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <header
          data-reveal=""
          className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#C7899A] pb-6 sm:mb-10"
        >
          <div className="min-w-0">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#6E2D40]">
              Carta del estudio · Cali
            </p>
            <div id="carta-heading">
              <MaskedSplitText
                as="h2"
                text="Servicios"
                accentText="y probador 3D"
                className="font-display text-4xl font-medium leading-[1.02] tracking-tight sm:text-6xl"
                accentClassName="italic text-[#6E2D40]"
              />
            </div>
          </div>
          <p className="font-display text-2xl tabular-nums text-[#6E2D40]">
            {String(SERVICES.indexOf(activeService) + 1).padStart(2, '0')} /{' '}
            {String(SERVICES.length).padStart(2, '0')}
          </p>
        </header>

        <div className="grid min-w-0 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="min-w-0 lg:col-span-6">
            <motion.div
              layoutRoot
              role="group"
              aria-label="Categorías de servicios"
              className="mb-5 flex flex-wrap gap-2"
            >
              {FILTERS.map(({ id, label }) => {
                const selected = id === category;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => changeCategory(id)}
                    onMouseEnter={() => playSfx('hover')}
                    className={`relative isolate min-h-11 min-w-11 max-w-full cursor-pointer rounded-full border border-[#AA6B81] px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${focusClass} ${
                      selected
                        ? 'text-white'
                        : 'bg-[#FFF5F8] text-[#4B1528] hover:bg-[#F4D4E0]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        aria-hidden="true"
                        layoutId="studio-filter-pill"
                        layoutDependency={filterLayoutGroupId}
                        initial={false}
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 34,
                          duration: reduceMotion ? 0 : undefined,
                        }}
                        className="absolute -inset-px -z-10 rounded-full bg-[#6E2D40]"
                      />
                    )}
                    {label}
                  </button>
                );
              })}
            </motion.div>

            <ol data-reveal-stagger="" className="grid min-w-0 gap-2.5">
              {visibleRows.map(({ service, number }) => {
                const selected = activeService === service;

                return (
                  <li
                    key={service.id}
                    className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border p-2 transition-colors sm:gap-3 sm:p-2.5 ${
                      selected
                        ? 'border-[#381A27] bg-[#381A27] text-white shadow-[0_14px_30px_-14px_rgba(56,26,39,0.55)]'
                        : 'border-[#C7899A] bg-[#FFF5F8] text-[#381A27] hover:bg-[#FCECF2]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={selected}
                      onMouseEnter={() => playSfx('hover')}
                      onClick={() => {
                        if (!selected) {
                          playSfx('chime');
                          setActiveService(service);
                        }
                      }}
                      className={`grid min-h-11 min-w-0 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-start gap-2.5 rounded-lg px-1.5 py-2 text-left sm:gap-3.5 ${
                        selected
                          ? 'focus-visible:outline-2 focus-visible:outline-white'
                          : 'focus-visible:outline-2 focus-visible:outline-[#6E2D40]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1 text-xs font-semibold tabular-nums ${
                          selected ? 'text-[#F4C9D6]' : 'text-[#6E2D40]'
                        }`}
                      >
                        {number}
                      </span>
                      <span className="min-w-0">
                        <span className="block break-words font-display text-xl leading-tight sm:text-2xl">
                          {service.name}
                        </span>
                        <span
                          className={`mt-1 block break-words text-xs leading-snug ${
                            selected ? 'text-[#F4D8E3]' : 'text-[#633748]'
                          }`}
                        >
                          {service.tagline}
                        </span>
                        <span
                          className={`mt-1 inline-flex items-center gap-1 text-[11px] ${
                            selected ? 'text-[#E7A9BA]' : 'text-[#744457]'
                          }`}
                        >
                          <Clock3 aria-hidden="true" className="size-3 shrink-0" />
                          {service.durationHint}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-label={`Cotizar y agendar por WhatsApp – ${service.name}`}
                      onClick={() => bookService(service, 'quick')}
                      className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors active:scale-95 ${
                        selected
                          ? 'border-[#F4C9D6] bg-[#FAE5ED] text-[#381A27] hover:bg-white focus-visible:outline-2 focus-visible:outline-white'
                          : 'border-[#B4778B] bg-[#FAE5ED] text-[#4B1528] hover:bg-[#6E2D40] hover:text-white focus-visible:outline-2 focus-visible:outline-[#6E2D40]'
                      }`}
                    >
                      <span aria-hidden="true" className="hidden sm:inline">
                        Cotizar
                      </span>
                      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="order-first grid min-w-0 gap-3.5 lg:order-none lg:sticky lg:top-24 lg:col-span-6">
            <figure data-reveal="" className="relative isolate aspect-[2.25] overflow-hidden rounded-[1.5rem] border border-[#C7899A] bg-[#F4D5E1]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={activeService.image}
                  src={activeService.image}
                  width={activeService.imageWidth}
                  height={activeService.imageHeight}
                  alt={activeService.imageAlt}
                  loading="lazy"
                  decoding="async"
                  initial={reduceMotion ? false : { opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.25 }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </AnimatePresence>
              <figcaption className="liquid-glass-dark absolute bottom-3 left-3 rounded-full border border-white/25 px-3 py-1 text-xs font-semibold text-white">
                Vista real · {activeService.name}
              </figcaption>
            </figure>

            <div data-reveal="" className="min-w-0">
              <NailStudioVisualizer
                shape={shape}
                length={length}
                finish={finish}
                colorId={colorId}
                onShapeChange={setShape}
                onLengthChange={setLength}
                onFinishChange={setFinish}
                onColorChange={setColorId}
              />
            </div>

            <div data-reveal="" className="grid min-w-0 gap-3 rounded-[1.5rem] border border-[#C7899A] bg-[#FFF5F8] p-3.5 sm:p-4">
              <fieldset className="min-w-0">
                <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#4B1528]">
                  Modalidad en Cali
                </legend>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {BRAND.modalities.map((option) => {
                    const selected = modality === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          if (!selected) {
                            playSfx('tap');
                            setModality(option);
                          }
                        }}
                        className={`flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors sm:text-sm ${focusClass} ${
                          selected
                            ? 'border-[#6E2D40] bg-[#F4DCE5] text-[#4B1528]'
                            : 'border-[#B4778B] bg-white text-[#4B1528] hover:bg-[#F9E9EF]'
                        }`}
                      >
                        <span className="grid size-4 shrink-0 place-items-center rounded-full border border-current">
                          {selected && <Check aria-hidden="true" className="size-3" />}
                        </span>
                        <span>{option}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <button
                type="button"
                onClick={() => bookService(activeService, 'studio')}
                className={`flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#381A27] active:scale-[0.98] ${focusClass}`}
              >
                <span>Reservar esta combinación por WhatsApp</span>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
