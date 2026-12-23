import * as React from 'react';
import { Clock3, MessageCircle, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import { BRAND } from '@/config/brand';
import { SERVICES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { useMotionReduced } from '@/lib/motionPreference';
import { smoothScrollToElement } from '@/lib/smoothScroll';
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

const MODALITY_LABELS: Record<Modality, string> = {
  [BRAND.modalities[0]]: 'En estudio',
  [BRAND.modalities[1]]: 'Servicio a domicilio',
};

const lightFocus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#381A27]';

const darkFocus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF5F8]';

export function ServicesShowcase({
  onOpenBooking,
  modality,
  setModality,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
  modality: Modality;
  setModality: (value: Modality) => void;
}) {
  const instanceId = React.useId();
  const reduceMotion = useMotionReduced();
  const itemRefs = React.useRef<Map<string, HTMLLIElement>>(new Map());
  const scrollTimer = React.useRef<number | null>(null);

  const [category, setCategory] = React.useState<CategoryFilter>('all');
  const [expandedId, setExpandedId] = React.useState<string | null>(
    () => SERVICES[0].id,
  );
  const [previewService, setPreviewService] = React.useState(() => SERVICES[0]);

  const transition = {
    duration: reduceMotion ? 0 : 0.36,
    ease: [0.22, 1, 0.36, 1] as const,
  };

  const cancelPendingScroll = React.useCallback(() => {
    if (scrollTimer.current !== null) {
      window.clearTimeout(scrollTimer.current);
      scrollTimer.current = null;
    }
  }, []);

  React.useEffect(() => {
    return cancelPendingScroll;
  }, [cancelPendingScroll]);

  function focusExpandedService(serviceId: string) {
    cancelPendingScroll();

    scrollTimer.current = window.setTimeout(() => {
      scrollTimer.current = null;

      const el = itemRefs.current.get(serviceId);
      if (!el?.isConnected) return;

      const { top } = el.getBoundingClientRect();

      if (top < 102 || top > window.innerHeight * 0.65) {
        smoothScrollToElement(el, 108);
      }
    }, 120);
  }

  function changeCategory(nextCategory: CategoryFilter) {
    if (nextCategory === category) return;

    const firstService = SERVICES.find(
      (service) => nextCategory === 'all' || service.category === nextCategory,
    );
    if (!firstService) return;

    cancelPendingScroll();
    playSfx('tap');
    setCategory(nextCategory);
    setExpandedId(firstService.id);
    setPreviewService(firstService);
  }

  function toggleService(service: ServiceItem) {
    if (expandedId === service.id) {
      cancelPendingScroll();
      playSfx('tap');
      setExpandedId(null);
      return;
    }

    playSfx('chime');
    setExpandedId(service.id);
    setPreviewService(service);
    focusExpandedService(service.id);
  }

  function bookService(service: ServiceItem) {
    const preset: BookingPreset = { service: service.name, modality };

    cancelPendingScroll();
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
      className="service-paper relative scroll-mt-24 pt-12 pb-6 text-[#381A27] sm:pt-16 sm:pb-10"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-10">
        <header
          data-reveal=""
          className="floral-heading relative mb-6 border-b border-[#C7899A]/65 pb-5 sm:mb-8"
        >
          <p className="studio-kicker mb-2 text-xs font-semibold tracking-wide text-[#6E2D40]">
            Uñas, cejas y pestañas
          </p>
          <div id="carta-heading">
            <MaskedSplitText
              as="h2"
              text="Carta de"
              accentText="servicios"
              className="font-display text-4xl font-medium leading-[1.02] tracking-tight sm:text-6xl md:text-5xl lg:text-[3.25rem]"
              accentClassName="italic text-[#6E2D40]"
            />
          </div>
        </header>

        <div className="grid min-w-0 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-7">
            <motion.div
              data-reveal=""
              layoutRoot
              layoutScroll
              role="group"
              aria-label="Categorías de servicios"
              className="mb-4 flex flex-nowrap gap-2 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {FILTERS.map(({ id, label }) => {
                const selected = id === category;

                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={(event) => {
                      event.currentTarget.scrollIntoView({
                        inline: 'center',
                        block: 'nearest',
                        behavior: reduceMotion ? 'auto' : 'smooth',
                      });
                      changeCategory(id);
                    }}
                    onMouseEnter={() => playSfx('hover')}
                    className={`relative isolate min-h-11 min-w-11 max-w-full shrink-0 cursor-pointer whitespace-nowrap rounded-full border border-[#6E2D40] px-3.5 py-2 text-xs font-semibold sm:text-sm ${lightFocus} ${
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
              {SERVICES.map((service) => {
                const isExpanded = expandedId === service.id;
                const panelId = `${instanceId}-${service.id}-panel`;

                return (
                  <li
                    key={service.id}
                    data-reveal="row"
                    ref={(el) => {
                      if (el) {
                        itemRefs.current.set(service.id, el);
                      } else {
                        itemRefs.current.delete(service.id);
                      }
                    }}
                    className={category === 'all' || category === service.category
                      ? 'flow-root min-w-0 border-t border-[#C7899A]/65'
                      : 'hidden'}
                  >
                    <div
                      className={`min-w-0 rounded-2xl transition-[margin,background-color,color] duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isExpanded
                          ? 'my-1.5 bg-[#381A27] text-[#FFF5F8]'
                          : 'my-0 bg-transparent text-[#381A27]'
                      }`}
                    >
                      <h3 className="m-0">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-controls={panelId}
                          onClick={() => toggleService(service)}
                          onMouseEnter={() => playSfx('hover')}
                          className={`group flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl text-left px-5 py-3.5 sm:px-6 lg:min-h-12 lg:py-2.5 ${
                            isExpanded ? darkFocus : `${lightFocus} hover:bg-[#FFF5F8]`
                          }`}
                        >
                          <span className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
                            <span className="font-display text-xl font-medium leading-tight sm:text-2xl lg:text-[1.35rem]">
                              {service.name}
                            </span>
                            <span
                              className={`text-xs font-semibold transition-colors duration-[360ms] ${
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
                            className={`grid size-8 shrink-0 place-items-center rounded-full border transition-colors ${
                              isExpanded ? 'border-[#F4C9D6]/45' : 'border-[#B9768D]/45 text-[#6E2D40] group-hover:border-[#6E2D40]'
                            }`}
                          >
                            <Plus className="size-4" strokeWidth={1.6} />
                          </motion.span>
                        </button>
                      </h3>

                      <div
                        id={panelId}
                        inert={!isExpanded}
                        aria-hidden={!isExpanded}
                      >
                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              key={panelId}
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={transition}
                              className="min-w-0 overflow-hidden rounded-b-2xl bg-[#381A27] text-[#FFF5F8]"
                            >
                              <div className="grid gap-4 px-5 pb-5 pt-1 sm:px-6 sm:pb-6">
                                <img
                                  src={service.image}
                                  alt={service.imageAlt}
                                  width={service.imageWidth}
                                  height={service.imageHeight}
                                  className="h-[clamp(8rem,19svh,12rem)] w-full rounded-xl object-cover lg:hidden"
                                />
                                <div className="grid min-w-0 gap-1 text-sm">
                                  <p>{service.tagline}</p>
                                  <p className="flex items-start gap-2 text-[#F4C9D6]">
                                    <Clock3
                                      aria-hidden="true"
                                      className="mt-0.5 size-4 shrink-0"
                                    />
                                    {service.durationHint}
                                  </p>
                                </div>

                                <fieldset className="m-0 w-full min-w-0 border-0 p-0">
                                  <legend className="mb-1.5 p-0 text-xs font-semibold text-[#F4C9D6]">
                                    Modalidad (Solo Cali)
                                  </legend>

                                  <div className="grid grid-cols-2 gap-2.5">
                                    {BRAND.modalities.map((option) => (
                                      <label
                                        key={option}
                                        className="flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#C7899A] px-2.5 py-2.5 text-[11px] min-[390px]:text-xs sm:text-sm font-medium leading-tight text-[#FFF5F8] transition-colors duration-200 sm:gap-2 motion-reduce:transition-none has-[:checked]:border-[#FFF5F8] has-[:checked]:bg-[#FFF5F8] has-[:checked]:text-[#381A27] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#FFF5F8]"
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
                                          className="size-3.5 shrink-0 accent-[#6E2D40] sm:size-4"
                                        />
                                        <span className="tracking-tight sm:tracking-normal">
                                          {MODALITY_LABELS[option]}
                                        </span>
                                      </label>
                                    ))}
                                  </div>
                                </fieldset>

                                <button
                                  type="button"
                                  aria-label={`Cotizar y agendar por WhatsApp – ${service.name}`}
                                  onClick={() => bookService(service)}
                                  className={`flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#FFF7FA]/80 bg-gradient-to-r from-[#F9DCE6] via-[#FFF2F6] to-[#F2D5BE] px-5 py-2.5 text-center text-sm font-semibold text-[#2A0E1B] shadow-[0_10px_28px_-10px_rgba(249,212,226,0.52)] transition-all hover:brightness-[1.04] hover:shadow-[0_14px_32px_-10px_rgba(249,212,226,0.72)] active:scale-[0.985] motion-reduce:transition-none ${darkFocus}`}
                                >
                                  <MessageCircle
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-[#6E2D40]"
                                  />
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

          <div className="hidden min-w-0 gap-4 lg:sticky lg:top-24 lg:col-span-5 lg:grid">
            <figure data-reveal="" className="relative isolate aspect-[16/10] overflow-hidden rounded-2xl bg-[#F4D5E1] sm:aspect-[16/9] lg:aspect-[4/4.2] lg:max-h-[460px]">
              <AnimatePresence initial={false}>
                <motion.img
                  key={previewService.image}
                  src={previewService.image}
                  alt={previewService.imageAlt}
                  width={previewService.imageWidth}
                  height={previewService.imageHeight}
                  loading="lazy"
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
          </div>
        </div>
      </div>
    </section>
  );
}
