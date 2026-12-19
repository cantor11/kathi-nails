import * as React from 'react';
import { Clock3, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import { BRAND } from '@/config/brand';
import { SERVICES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { useMotionReduced } from '@/lib/motionPreference';
import { smoothScrollToHash } from '@/lib/smoothScroll';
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

const CATEGORY_LABELS: Record<ServiceItem['category'], string> = {
  'esculpidas-gel': 'Esculpidas',
  esmaltado: 'Esmaltado',
  'mirada-belleza': 'Mirada',
};

const lightFocus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#381A27]';

const darkFocus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF5F8]';

export function ServicesShowcase({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const instanceId = React.useId();
  const reduceMotion = useMotionReduced();
  const [category, setCategory] = React.useState<CategoryFilter>('all');
  const [expandedId, setExpandedId] = React.useState<string | null>(
    () => SERVICES[0].id,
  );
  const [previewService, setPreviewService] = React.useState(() => SERVICES[0]);
  const [modality, setModality] = React.useState<Modality>(BRAND.modalities[0]);

  const visibleServices = SERVICES.filter(
    (service) => category === 'all' || service.category === category,
  );
  const transition = { duration: reduceMotion ? 0 : 0.24 };

  function changeCategory(nextCategory: CategoryFilter) {
    if (nextCategory === category) return;

    const firstService = SERVICES.find(
      (service) => nextCategory === 'all' || service.category === nextCategory,
    );
    if (!firstService) return;

    playSfx('tap');
    setCategory(nextCategory);
    setExpandedId(firstService.id);
    setPreviewService(firstService);
  }

  function toggleService(service: ServiceItem) {
    if (expandedId === service.id) {
      playSfx('tap');
      setExpandedId(null);
      return;
    }

    playSfx('chime');
    setExpandedId(service.id);
    setPreviewService(service);
  }

  function bookService(service: ServiceItem) {
    const preset: BookingPreset = { service: service.name, modality };

    playSfx('confirm');
    try {
      trackEvent('service_booking_click', {
        service: service.name,
        modality,
        source: 'quick',
      });
    } finally {
      onOpenBooking(preset);
    }
  }

  return (
    <section
      id="servicios"
      aria-labelledby="carta-heading"
      className="relative scroll-mt-24 bg-[#F5DDE6] py-14 text-[#381A27] sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <header
          data-reveal=""
          className="mb-6 border-b border-[#C7899A]/65 pb-5 sm:mb-8"
        >
          <p className="mb-2 text-xs font-semibold tracking-wide text-[#6E2D40]">
            Estudio · Cali
          </p>
          <div id="carta-heading">
            <MaskedSplitText
              as="h2"
              text="Carta de"
              accentText="servicios"
              className="font-display text-4xl font-medium leading-[1.02] tracking-tight sm:text-6xl"
              accentClassName="italic text-[#6E2D40]"
            />
          </div>
        </header>

        <div className="grid min-w-0 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-7">
            <motion.div
              layoutRoot
              role="group"
              aria-label="Categorías de servicios"
              className="mb-4 flex flex-wrap gap-2"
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
                    className={`relative isolate min-h-11 min-w-11 max-w-full cursor-pointer rounded-full border border-[#6E2D40] px-3.5 py-2 text-xs font-semibold sm:text-sm ${lightFocus} ${
                      selected
                        ? 'text-[#FFF5F8]'
                        : 'text-[#381A27] hover:bg-[#FFF5F8]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        aria-hidden="true"
                        layoutId={reduceMotion ? undefined : `${instanceId}-filter`}
                        initial={false}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute -inset-px -z-10 rounded-full bg-[#6E2D40]"
                      />
                    )}
                    {label}
                  </button>
                );
              })}
            </motion.div>

            <ul className="m-0 min-w-0 list-none border-b border-[#C7899A]/65 p-0">
              {visibleServices.map((service) => {
                const isExpanded = expandedId === service.id;
                const panelId = `${instanceId}-${service.id}-panel`;

                return (
                  <li
                    key={service.id}
                    className="min-w-0 border-t border-[#C7899A]/65"
                  >
                    <div
                      className={`rounded-2xl ${
                        isExpanded ? 'bg-[#381A27] text-[#FFF5F8]' : ''
                      }`}
                    >
                      <h3 className="m-0">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-controls={panelId}
                          onClick={() => toggleService(service)}
                          onMouseEnter={() => playSfx('hover')}
                          className={`flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left sm:px-4 ${
                            isExpanded ? darkFocus : `${lightFocus} hover:bg-[#FFF5F8]`
                          }`}
                        >
                          <span className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
                            <span className="font-display text-xl font-medium leading-tight sm:text-2xl">
                              {service.name}
                            </span>
                            <span
                              className={`text-xs font-semibold ${
                                isExpanded ? 'text-[#F4C9D6]' : 'text-[#6E2D40]'
                              }`}
                            >
                              {CATEGORY_LABELS[service.category]}
                            </span>
                          </span>
                          <motion.span
                            aria-hidden="true"
                            initial={false}
                            animate={{ rotate: isExpanded ? 45 : 0 }}
                            transition={transition}
                            className="shrink-0"
                          >
                            <Plus className="size-5" />
                          </motion.span>
                        </button>
                      </h3>

                      <div inert={!isExpanded} aria-hidden={!isExpanded}>
                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              id={panelId}
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={transition}
                              className="overflow-hidden rounded-b-2xl bg-[#381A27] text-[#FFF5F8]"
                            >
                              <div className="grid gap-3 px-3 pb-4 sm:px-4">
                                <div className="grid gap-1 text-sm">
                                  <p>{service.tagline}</p>
                                  <p className="flex items-start gap-2 text-[#F4C9D6]">
                                    <Clock3
                                      aria-hidden="true"
                                      className="mt-0.5 size-4 shrink-0"
                                    />
                                    {service.durationHint}
                                  </p>
                                </div>

                                <fieldset className="min-w-0">
                                  <legend className="mb-1.5 text-xs font-semibold text-[#F4C9D6]">
                                    Modalidad
                                  </legend>
                                  <div className="flex flex-wrap gap-2">
                                    {BRAND.modalities.map((option, index) => (
                                      <label
                                        key={option}
                                        className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-[#C7899A] px-2.5 py-1.5 text-xs font-medium has-[:checked]:border-[#FFF5F8] has-[:checked]:bg-[#FFF5F8] has-[:checked]:text-[#381A27] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#FFF5F8]"
                                      >
                                        <input
                                          type="radio"
                                          name={`${panelId}-modality`}
                                          value={option}
                                          checked={modality === option}
                                          onChange={() => {
                                            playSfx('tap');
                                            setModality(option);
                                          }}
                                          className="size-4 shrink-0 accent-[#6E2D40]"
                                        />
                                        {index === 0 ? `En ${option.toLowerCase().replace('cali', 'Cali')}` : option}
                                      </label>
                                    ))}
                                  </div>
                                </fieldset>

                                <button
                                  type="button"
                                  aria-label={`Cotizar y agendar por WhatsApp – ${service.name}`}
                                  onClick={() => bookService(service)}
                                  className={`min-h-11 w-fit cursor-pointer rounded-md bg-[#FFF5F8] px-4 py-2 text-sm font-semibold text-[#381A27] hover:bg-[#F5DDE6] ${darkFocus}`}
                                >
                                  Cotizar por WhatsApp
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="grid min-w-0 gap-4 lg:sticky lg:top-24 lg:col-span-5">
            <figure className="relative isolate aspect-[16/10] overflow-hidden rounded-2xl bg-[#F4D5E1] sm:aspect-[16/9] lg:aspect-[4/5]">
              <AnimatePresence initial={false}>
                <motion.img
                  key={previewService.image}
                  src={previewService.image}
                  alt={previewService.imageAlt}
                  width={previewService.imageWidth}
                  height={previewService.imageHeight}
                  decoding="async"
                  initial={{ opacity: reduceMotion ? 1 : 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={transition}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </AnimatePresence>
              <figcaption className="absolute inset-x-3 bottom-3 z-10 w-fit rounded-md bg-[#381A27] px-3 py-1.5 text-xs font-semibold text-[#FFF5F8]">
                Vista real · {previewService.name}
              </figcaption>
            </figure>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#C7899A]/65 pt-3">
              <p className="min-w-0 flex-1 basis-48 text-sm leading-snug">
                Personaliza forma, largo, color y pose en nuestro estudio 3D.
              </p>
              <button
                type="button"
                onClick={() => {
                  playSfx('whoosh');
                  smoothScrollToHash('#probador-3d', { forceSmooth: true });
                }}
                className={`min-h-11 cursor-pointer rounded-md border border-[#6E2D40] px-3 py-2 text-sm font-semibold text-[#381A27] hover:bg-[#FFF5F8] ${lightFocus}`}
              >
                Ir al Probador 3D
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
