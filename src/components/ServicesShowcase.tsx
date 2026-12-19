import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, Check, Clock3 } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { MaskedSplitText } from '@/components/ui/kinetic-text';
import { BRAND } from '@/config/brand';
import { SERVICES } from '@/data/services';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const FILTERS = [
  { value: 'all', label: 'Todas' },
  { value: 'esculpidas-gel', label: 'Uñas Esculpidas & Gel' },
  { value: 'esmaltado', label: 'Esmaltado' },
  { value: 'mirada-belleza', label: 'Mirada & Belleza' },
] as const;

const VIBES = [
  'Relieve 3D Floral',
  'Chrome & Oro',
  'Coquette & Lazos',
  'Brillo Espejo Clásico',
] as const;

const SERVICE_INDEX = SERVICES.map((service, index) => ({ service, index }));
const formatNumber = (value: number) => String(value).padStart(2, '0');

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]';

function preferenceClass(selected: boolean) {
  return `min-h-11 min-w-11 max-w-full cursor-pointer rounded-full border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${focusRing} ${
    selected
      ? 'border-[#6E2D40] bg-[#6E2D40] text-[#FFF7FA]'
      : 'border-[#E4C8D2] bg-white text-[#5B293C] hover:border-[#6E2D40] hover:bg-[#FAF0F4]'
  }`;
}

export function ServicesShowcase({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const instanceId = useId();
  const panelId = `${instanceId}-services`;
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const reduceMotion = useReducedMotion();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['value']>('all');
  const [selectedId, setSelectedId] = useState(SERVICES[0]?.id);
  const [selectedVibe, setSelectedVibe] = useState<(typeof VIBES)[number]>(VIBES[0]);
  const [modality, setModality] = useState<(typeof BRAND.modalities)[number]>(
    BRAND.modalities[0],
  );

  const visibleServices = SERVICE_INDEX.filter(
    ({ service }) => filter === 'all' || service.category === filter,
  );
  const activeEntry =
    visibleServices.find(({ service }) => service.id === selectedId) ??
    visibleServices[0];
  const activeService = activeEntry?.service;

  function selectService(id: string) {
    if (id === activeService?.id) return;
    setSelectedId(id);
    playSfx('chime');
  }

  function moveFilterFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number;
    switch (event.key) {
      case 'ArrowLeft':
        nextIndex = (index + FILTERS.length - 1) % FILTERS.length;
        break;
      case 'ArrowRight':
        nextIndex = (index + 1) % FILTERS.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = FILTERS.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    playSfx('tap');
    setFilter(FILTERS[nextIndex].value);
    tabsRef.current[nextIndex]?.focus();
  }

  return (
    <section
      id="servicios"
      aria-labelledby="carta-heading"
      className="relative scroll-mt-20 overflow-x-clip bg-gradient-to-b from-[#FAF0F4] to-[#FFF8FA] py-16 text-[#381A27] sm:py-24"
    >
      <LayoutGroup id={instanceId}>
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-[#E4C8D2] pb-5">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6E2D40]">
                Carta del estudio · Cali
              </p>
              <div id="carta-heading" className="mt-3">
                <MaskedSplitText
                  as="h2"
                  text="Servicios"
                  accentText="a tu medida"
                  className="text-balance font-display text-4xl leading-tight text-[#381A27] sm:text-6xl"
                  accentClassName="italic text-[#6E2D40]"
                />
              </div>
            </div>
            {activeEntry && (
              <p
                aria-hidden="true"
                className="font-display text-2xl font-medium tabular-nums tracking-wider text-[#6E2D40]"
              >
                {formatNumber(activeEntry.index + 1)} / {formatNumber(SERVICES.length)}
              </p>
            )}
          </header>

          <div
            role="tablist"
            aria-label="Categorías de servicios"
            className="my-5 flex flex-wrap gap-2 sm:my-7"
          >
            {FILTERS.map(({ value, label }, index) => {
              const selected = filter === value;
              return (
                <button
                  key={value}
                  ref={(node) => {
                    tabsRef.current[index] = node;
                  }}
                  id={`${instanceId}-tab-${value}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => {
                    playSfx('tap');
                    setFilter(value);
                  }}
                  onKeyDown={(event) => moveFilterFocus(event, index)}
                  className={`relative isolate min-h-11 min-w-11 max-w-full cursor-pointer rounded-full border border-transparent px-4 py-2 text-xs font-semibold text-[#5B293C] transition hover:border-[#E4C8D2] sm:text-sm ${focusRing}`}
                >
                  {selected && (
                    <motion.span
                      aria-hidden="true"
                      layoutId={reduceMotion ? undefined : 'studio-filter-pill'}
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full border border-[#E4C8D2] bg-white shadow-xs"
                    />
                  )}
                  <span className="relative">{label}</span>
                </button>
              );
            })}
          </div>

          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={`${instanceId}-tab-${filter}`}
            className="grid gap-8 lg:grid-cols-12 lg:gap-12"
          >
            <ul className="min-w-0 divide-y divide-[#E4C8D2] border-y border-[#E4C8D2] lg:col-span-7">
              {visibleServices.map(({ service, index }) => {
                const selected = service.id === activeService?.id;
                return (
                  <motion.li
                    key={service.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : {
                            duration: 0.45,
                            delay: Math.min(index * 0.04, 0.24),
                            ease: [0.16, 1, 0.3, 1],
                          }
                    }
                    className={`relative grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 pr-2 transition-colors sm:gap-4 sm:pr-3 ${
                      selected ? 'bg-white/80' : 'hover:bg-white/45'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        aria-hidden="true"
                        layoutId={reduceMotion ? undefined : 'service-active-bar'}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="pointer-events-none absolute inset-y-2 left-0 w-0.5 rounded-full bg-[#6E2D40]"
                      />
                    )}

                    <button
                      type="button"
                      aria-pressed={selected}
                      onFocus={() => selectService(service.id)}
                      onClick={() => selectService(service.id)}
                      className={`grid min-h-11 min-w-11 cursor-pointer grid-cols-[1.75rem_minmax(0,1fr)] items-baseline gap-2 rounded-md py-3 pl-3 text-left sm:gap-4 sm:pl-4 ${focusRing}`}
                    >
                      <span
                        aria-hidden="true"
                        className="text-xs font-semibold tabular-nums text-[#6E2D40]"
                      >
                        {formatNumber(index + 1)}
                      </span>
                      <span className="min-w-0">
                        <span className="block break-words font-display text-xl leading-tight text-[#381A27] sm:text-2xl">
                          {service.name}
                        </span>
                        <span className="mt-0.5 block text-xs text-[#71374D]">
                          {service.categoryLabel}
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
                      className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E4C8D2] bg-white px-3.5 text-xs font-semibold text-[#6E2D40] transition hover:border-[#6E2D40] hover:bg-[#381A27] hover:text-[#FFF7FA] active:scale-95 sm:text-sm ${focusRing}`}
                    >
                      <span className="hidden sm:inline">Cotizar</span>
                      <ArrowRight aria-hidden="true" size={16} />
                    </button>
                  </motion.li>
                );
              })}
            </ul>

            {activeService && (
              <article
                aria-labelledby={`${instanceId}-detail-title`}
                className="min-w-0 self-start rounded-[1.75rem] border border-[#E4C8D2] bg-white/95 p-5 shadow-[0_24px_56px_-30px_rgba(56,26,39,0.2)] sm:p-6 lg:sticky lg:top-24 lg:col-span-5"
              >
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-[#FAF0F4]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={activeService.image}
                      src={activeService.image}
                      alt={activeService.imageAlt}
                      width={activeService.imageWidth}
                      height={activeService.imageHeight}
                      decoding="async"
                      initial={reduceMotion ? false : { opacity: 0, scale: 1.05 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduceMotion ? undefined : { opacity: 0 }}
                      transition={{ duration: reduceMotion ? 0 : 0.28 }}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </AnimatePresence>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-[#6E2D40] sm:text-sm">
                  <span className="rounded-full border border-[#E4C8D2] bg-[#FAF0F4] px-3 py-1">
                    {activeService.categoryLabel}
                  </span>
                  <span className="inline-flex max-w-full items-center gap-1.5">
                    <Clock3 aria-hidden="true" size={15} className="shrink-0" />
                    {activeService.durationHint}
                  </span>
                </div>

                <h3
                  id={`${instanceId}-detail-title`}
                  className="mt-3 break-words font-display text-3xl italic leading-tight text-[#381A27] sm:text-4xl"
                >
                  {activeService.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5B293C] sm:text-base">
                  {activeService.tagline}
                </p>

                <ul className="mt-4 grid gap-2">
                  {activeService.benefits.slice(0, 3).map((benefit, index) => (
                    <li
                      key={`${index}-${benefit}`}
                      className="flex gap-2 text-sm leading-relaxed text-[#4B2133]"
                    >
                      <Check
                        aria-hidden="true"
                        size={16}
                        className="mt-0.5 shrink-0 text-[#6E2D40]"
                      />
                      <span className="min-w-0 break-words">{benefit}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 space-y-4 border-t border-[#E4C8D2] pt-4">
                  <div role="group" aria-labelledby={`${instanceId}-vibe-label`}>
                    <p
                      id={`${instanceId}-vibe-label`}
                      className="mb-2 text-xs font-semibold tracking-wider text-[#6E2D40] uppercase"
                    >
                      Acabado sugerido
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {VIBES.map((vibe) => (
                        <button
                          key={vibe}
                          type="button"
                          aria-pressed={selectedVibe === vibe}
                          className={preferenceClass(selectedVibe === vibe)}
                          onClick={() => {
                            setSelectedVibe(vibe);
                            playSfx('tap');
                          }}
                        >
                          {vibe}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div role="group" aria-labelledby={`${instanceId}-modality-label`}>
                    <p
                      id={`${instanceId}-modality-label`}
                      className="mb-2 text-xs font-semibold tracking-wider text-[#6E2D40] uppercase"
                    >
                      Modalidad
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {BRAND.modalities.map((option) => (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={modality === option}
                          className={preferenceClass(modality === option)}
                          onClick={() => {
                            setModality(option);
                            playSfx('tap');
                          }}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`inline-flex min-h-12 min-w-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-5 py-3 text-center text-sm font-semibold text-[#FFF7FA] transition hover:bg-[#381A27] active:scale-[0.98] ${focusRing}`}
                    onClick={() => {
                      playSfx('confirm');
                      trackEvent('service_select', {
                        service: activeService.name,
                        modality,
                        vibe: selectedVibe,
                      });
                      onOpenBooking({
                        service: activeService.name,
                        modality,
                        notes: `Estilo deseado: ${selectedVibe}`,
                      });
                    }}
                  >
                    <span className="min-w-0">Reservar esta combinación por WhatsApp</span>
                    <ArrowRight aria-hidden="true" size={17} className="shrink-0" />
                  </button>
                </div>
              </article>
            )}
          </div>
        </div>
      </LayoutGroup>
    </section>
  );
}
