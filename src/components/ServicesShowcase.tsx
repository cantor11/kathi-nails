import { useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Clock3 } from 'lucide-react';
import { Lens } from '@/components/ui/lens';
import { SlidingNumber } from '@/components/ui/sliding-number';
import { SERVICES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import type {
  BookingPreset,
  ServiceCategory,
  ServiceItem,
} from '@/types/kathi';

type CategoryFilter = 'all' | ServiceCategory;

const FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'esculpidas-gel', label: 'Uñas Esculpidas & Gel' },
  { id: 'esmaltado', label: 'Esmaltado' },
  { id: 'mirada-belleza', label: 'Mirada & Belleza' },
] as const satisfies readonly {
  id: CategoryFilter;
  label: string;
}[];

const EASE = [0.22, 1, 0.36, 1] as const;
const DESKTOP_QUERY = '(min-width: 64rem)';
const BOOKING_LABEL = 'Cotizar y agendar por WhatsApp';

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6E2D40]';

function subscribeToDesktop(onChange: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function getDesktopSnapshot() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

function getServerSnapshot() {
  return false;
}

function formatNumber(value: number) {
  return String(value).padStart(2, '0');
}

interface ServiceDetailsProps {
  service: ServiceItem;
  onBook: (service: ServiceItem) => void;
}

function ServiceDetails({ service, onBook }: ServiceDetailsProps) {
  return (
    <div className="pt-5 lg:pt-6">
      <p className="max-w-[36ch] text-balance font-display text-[1.5rem] font-medium italic leading-[1.15] tracking-[-0.025em] text-[#381A27] lg:text-[clamp(1.6rem,2.15vw,2.15rem)]">
        {service.tagline}
      </p>

      <ul className="mt-5 space-y-2.5 lg:mt-6">
        {service.benefits.slice(0, 3).map((benefit) => (
          <li
            key={benefit}
            className="flex items-start gap-3 text-[0.8125rem] leading-[1.55] text-[#4C2B39] lg:text-sm"
          >
            <span
              aria-hidden="true"
              className="mt-[0.75em] h-px w-3.5 shrink-0 bg-[#98546D]"
            />
            <span>{benefit}</span>
          </li>
        ))}
      </ul>

      <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-[#7B475C] lg:mt-6 lg:text-[0.8125rem]">
        <Clock3
          aria-hidden="true"
          size={15}
          strokeWidth={1.4}
          className="mt-0.5 shrink-0"
        />
        <span>{service.durationHint}</span>
      </p>

      <button
        type="button"
        onClick={() => onBook(service)}
        aria-label={`${BOOKING_LABEL} – ${service.name}`}
        className={`group/booking mt-6 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-4 rounded-none bg-[#6E2D40] px-5 py-3.5 text-left text-[0.8125rem] font-medium leading-tight tracking-[0.01em] text-[#F7E4E9] transition-colors duration-300 hover:bg-[#381A27] motion-reduce:transition-none lg:mt-7 lg:w-auto lg:gap-8 lg:px-6 lg:text-sm ${FOCUS_RING}`}
      >
        <span>{BOOKING_LABEL}</span>
        <ArrowRight
          aria-hidden="true"
          size={19}
          strokeWidth={1.4}
          className="shrink-0 transition-transform duration-300 group-hover/booking:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover/booking:translate-x-0"
        />
      </button>
    </div>
  );
}

function ServicePhoto({ service }: { service: ServiceItem }) {
  return (
    <img
      src={service.image}
      alt={service.imageAlt}
      width={service.imageWidth}
      height={service.imageHeight}
      loading="lazy"
      decoding="async"
      draggable={false}
      className="block aspect-[4/3] h-auto w-full rounded-none object-cover object-center"
    />
  );
}

function DesktopPreview({ service, onBook }: ServiceDetailsProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div
      id="carta-preview"
      aria-label={`Detalles de ${service.name}`}
      className="lg:sticky lg:top-28 lg:col-span-6 lg:self-start"
    >
      <Lens
        zoomFactor={1.55}
        lensSize={170}
        ariaLabel={`Acercar detalle de ${service.name}`}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EED8DF]">
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={service.id}
              initial={reducedMotion ? false : { opacity: 0, scale: 1.025 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.28,
                ease: EASE,
              }}
              className="absolute inset-0"
            >
              <ServicePhoto service={service} />
            </motion.div>
          </AnimatePresence>
        </div>
      </Lens>

      <motion.div
        key={service.id}
        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: reducedMotion ? 0 : 0.36,
          ease: EASE,
        }}
      >
        <ServiceDetails service={service} onBook={onBook} />
      </motion.div>
    </div>
  );
}

export function ServicesShowcase({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const reducedMotion = useReducedMotion();
  const isDesktop = useSyncExternalStore(
    subscribeToDesktop,
    getDesktopSnapshot,
    getServerSnapshot,
  );

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileExpanded, setMobileExpanded] = useState(true);

  const filtered =
    category === 'all'
      ? SERVICES
      : SERVICES.filter((service) => service.category === category);

  const active = filtered[activeIndex] ?? filtered[0];

  const layoutTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.42, ease: EASE };

  function selectCategory(nextCategory: CategoryFilter) {
    if (nextCategory === category) return;
    setCategory(nextCategory);
    setActiveIndex(0);
    setMobileExpanded(true);
  }

  function selectService(index: number) {
    if (!isDesktop) {
      setMobileExpanded(index === activeIndex ? !mobileExpanded : true);
    }
    setActiveIndex(index);
  }

  function bookService(service: ServiceItem) {
    trackEvent('service_select', { service: service.name });
    onOpenBooking({ service: service.name });
  }

  if (!active) return null;

  return (
    <section
      id="servicios"
      aria-labelledby="carta-heading"
      className="relative isolate scroll-mt-24 overflow-x-clip bg-gradient-to-b from-[#FAF3F5] to-[#F7E4E9] py-16 text-[#2A121C] sm:py-20 lg:py-28 xl:py-32"
    >
      <div className="mx-auto w-full max-w-[1536px] px-5 sm:px-8 lg:px-[5.2vw] 2xl:px-20">
        <div className="flex items-end justify-between gap-3">
          <h2
            id="carta-heading"
            className="text-balance font-display text-[clamp(2.35rem,10.3vw,4rem)] font-medium italic leading-[0.98] tracking-[-0.045em] text-[#2A121C] lg:text-[clamp(3.5rem,5.2vw,5.5rem)]"
          >
            La Carta de Kathi
          </h2>

          <div
            aria-label={`Servicio ${activeIndex + 1} de ${filtered.length}`}
            className="mb-1 flex shrink-0 items-baseline gap-1.5 text-[0.8125rem] font-normal leading-tight tabular-nums sm:gap-2 sm:text-sm lg:mb-2 lg:text-base"
          >
            <span aria-hidden="true" className="text-[#381A27]">
              <SlidingNumber value={activeIndex + 1} padStart />
            </span>
            <span aria-hidden="true" className="text-[#98546D]">
              /
            </span>
            <span aria-hidden="true" className="text-[#7D4359]">
              <SlidingNumber value={filtered.length} padStart />
            </span>
          </div>
        </div>

        <div
          role="group"
          aria-label="Filtrar servicios por categoría"
          className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-0 border-b border-[#C27C92]/35 sm:mt-9 sm:gap-x-8 lg:mt-10 lg:gap-x-11"
        >
          {FILTERS.map((filter) => {
            const selected = category === filter.id;

            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={selected}
                onClick={() => selectCategory(filter.id)}
                className={`relative min-h-11 cursor-pointer whitespace-nowrap rounded-none py-3 text-[0.75rem] leading-tight tracking-[0.005em] transition-colors duration-300 motion-reduce:transition-none sm:text-[0.8125rem] lg:pb-4 lg:text-sm ${FOCUS_RING} ${
                  selected
                    ? 'font-medium text-[#381A27]'
                    : 'font-normal text-[#7B455B] hover:text-[#381A27]'
                }`}
              >
                {filter.label}

                {selected && (
                  <motion.span
                    aria-hidden="true"
                    layoutId="carta-tab-underline"
                    initial={false}
                    transition={layoutTransition}
                    className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] bg-[#381A27]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-7 grid grid-cols-1 items-start gap-y-8 sm:mt-9 lg:mt-12 lg:grid-cols-12 lg:gap-x-[4.2vw] xl:mt-14">
          <ol
            aria-label="Carta de servicios"
            className="min-w-0 border-t border-[#C27C92]/35 lg:col-span-6"
          >
            {filtered.map((service, index) => {
              const selected = index === activeIndex;
              const expanded = !isDesktop && selected && mobileExpanded;
              const highlighted = isDesktop ? selected : expanded;
              const triggerId = `carta-trigger-${service.id}`;
              const panelId = `carta-panel-${service.id}`;

              return (
                <li
                  key={service.id}
                  className="relative border-b border-[#C27C92]/35"
                >
                  <div
                    onPointerEnter={(event) => {
                      if (isDesktop && event.pointerType === 'mouse') {
                        setActiveIndex(index);
                      }
                    }}
                    className="relative isolate flex min-h-[70px] items-stretch sm:min-h-[78px] lg:min-h-[clamp(5rem,6.3vw,6.75rem)]"
                  >
                    {highlighted && (
                      <motion.div
                        aria-hidden="true"
                        layoutId="carta-active-row"
                        initial={false}
                        transition={layoutTransition}
                        className="pointer-events-none absolute -inset-y-px right-0 -left-[100vw] -z-10 bg-[#381A27]"
                      />
                    )}

                    <button
                      id={triggerId}
                      type="button"
                      aria-expanded={isDesktop ? undefined : expanded}
                      aria-pressed={isDesktop ? selected : undefined}
                      aria-controls={
                        isDesktop
                          ? 'carta-preview'
                          : expanded
                            ? panelId
                            : undefined
                      }
                      onClick={() => selectService(index)}
                      onFocus={(event) => {
                        if (
                          isDesktop &&
                          event.currentTarget.matches(':focus-visible')
                        ) {
                          setActiveIndex(index);
                        }
                      }}
                      className={`group/row relative flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-none py-4 text-left transition-colors duration-300 motion-reduce:transition-none sm:gap-5 lg:gap-6 lg:py-5 ${
                        highlighted
                          ? 'text-[#F7E4E9] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#F7E4E9]'
                          : `text-[#2A121C] ${FOCUS_RING}`
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`shrink-0 text-xs font-normal tabular-nums transition-colors duration-300 motion-reduce:transition-none lg:text-sm ${
                          highlighted ? 'text-[#E7A9BA]' : 'text-[#8B4A62]'
                        }`}
                      >
                        {formatNumber(index + 1)}
                      </span>

                      <span className="min-w-0 text-pretty font-display text-[clamp(1.4rem,6.1vw,1.9rem)] font-medium leading-[1.08] tracking-[-0.025em] lg:text-[clamp(1.65rem,2.35vw,2.6rem)]">
                        {service.name}
                      </span>

                      {!isDesktop && expanded && (
                        <ArrowRight
                          aria-hidden="true"
                          size={20}
                          strokeWidth={1.35}
                          className="mr-3 ml-auto shrink-0 rotate-90 text-[#E7A9BA]"
                        />
                      )}
                    </button>

                    {(isDesktop || !expanded) && (
                      <button
                        type="button"
                        aria-label={`${BOOKING_LABEL} – ${service.name}`}
                        title={`${BOOKING_LABEL} – ${service.name}`}
                        onClick={() => bookService(service)}
                        className={`group/quick relative flex min-h-[48px] min-w-[48px] shrink-0 cursor-pointer items-center justify-end gap-1.5 rounded-none pl-2 text-[0.6875rem] font-medium tracking-[0.015em] transition-colors duration-300 motion-reduce:transition-none sm:text-xs lg:justify-center lg:px-4 ${
                          highlighted
                            ? 'text-[#E7A9BA] hover:text-[#F7E4E9] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#F7E4E9]'
                            : `text-[#7A3A50] hover:text-[#381A27] ${FOCUS_RING}`
                        }`}
                      >
                        {!isDesktop && <span>Agendar</span>}

                        <ArrowRight
                          aria-hidden="true"
                          size={21}
                          strokeWidth={1.3}
                          className="size-4 shrink-0 transition-transform duration-300 group-hover/quick:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover/quick:translate-x-0 lg:size-6"
                        />
                      </button>
                    )}
                  </div>

                  {!isDesktop && (
                    <AnimatePresence initial={false}>
                      {expanded && (
                        <motion.div
                          key={service.id}
                          id={panelId}
                          role="region"
                          aria-labelledby={triggerId}
                          initial={
                            reducedMotion
                              ? false
                              : { height: 0, opacity: 0 }
                          }
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            height: {
                              duration: reducedMotion ? 0 : 0.44,
                              ease: EASE,
                            },
                            opacity: {
                              duration: reducedMotion ? 0 : 0.24,
                              ease: EASE,
                            },
                          }}
                          className="overflow-hidden"
                        >
                          <div className="pt-5 pb-8 sm:pt-6 sm:pb-10">
                            <ServicePhoto service={service} />
                            <ServiceDetails
                              service={service}
                              onBook={bookService}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  )}
                </li>
              );
            })}
          </ol>

          {isDesktop && (
            <DesktopPreview service={active} onBook={bookService} />
          )}
        </div>
      </div>
    </section>
  );
}
