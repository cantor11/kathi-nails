import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check, Clock, MessageCircle } from 'lucide-react';
import { SERVICES, SERVICE_CATEGORIES } from '../data/services';
import type { BookingPreset, ServiceCategory, ServiceItem } from '../types/kathi';
import { trackEvent } from '../lib/analytics';

export interface ServicesShowcaseProps {
  onOpenBooking: (preset?: BookingPreset) => void;
}

type FilterValue = 'all' | ServiceCategory;

const SHORT_CATEGORY_LABELS: Record<ServiceCategory, string> = {
  'esculpidas-gel': 'Uñas Esculpidas & Gel',
  esmaltado: 'Esmaltado',
  'mirada-belleza': 'Mirada & Belleza',
};

function getServiceSrcSet(imagePath: string): string | undefined {
  if (!imagePath.endsWith('-960.webp')) return undefined;
  const src480 = imagePath.replace('-960.webp', '-480.webp');
  return `${src480} 480w, ${imagePath} 960w`;
}

export function ServicesShowcase({ onOpenBooking }: ServicesShowcaseProps) {
  const [activeFilter, setActiveFilter] = useState<FilterValue>('all');
  const shouldReduceMotion = useReducedMotion();

  const filteredServices: ServiceItem[] =
    activeFilter === 'all'
      ? SERVICES
      : SERVICES.filter((item) => item.category === activeFilter);

  const activeCategoryMeta =
    activeFilter === 'all'
      ? null
      : SERVICE_CATEGORIES.find((category) => category.id === activeFilter) ?? null;

  const filterTabs: { id: FilterValue; label: string; count: number }[] = [
    { id: 'all', label: 'Todos', count: SERVICES.length },
    ...SERVICE_CATEGORIES.map((category) => ({
      id: category.id,
      label: SHORT_CATEGORY_LABELS[category.id],
      count: SERVICES.filter((item) => item.category === category.id).length,
    })),
  ];

  const handleSelectService = (service: ServiceItem) => {
    trackEvent('service_select', { service: service.name });
    onOpenBooking({ service: service.name });
  };

  return (
    <section
      id="servicios"
      aria-labelledby="servicios-heading"
      className="scroll-mt-24 px-4 py-20 sm:px-6 sm:py-28 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <h2
            id="servicios-heading"
            className="font-display text-[length:var(--text-h2)] font-semibold leading-[1.08] tracking-[-0.02em] text-balance text-[#381A27]"
          >
            Servicios de autor para tus manos y tu mirada en Cali
          </h2>
          <p className="mt-4 max-w-[65ch] text-[length:var(--text-body)] leading-relaxed text-[#381A27]/85">
            Cada cita se cotiza de forma personalizada según el largo, la técnica y el
            nivel de arte que deseas, tanto en nuestro estudio privado como a domicilio.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filtrar servicios por especialidad"
          className="mt-8 flex flex-wrap items-center gap-2.5"
        >
          {filterTabs.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveFilter(tab.id);
                  trackEvent('service_filter_change', { category: tab.id });
                }}
                className={`relative inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#F7E4E9]'
                    : 'border border-[#C27C92]/40 bg-[#FFF9FB]/85 text-[#381A27] hover:border-[#6E2D40]/45 hover:bg-[#FFF9FB]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="services-active-pill"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34 }
                    }
                    className="absolute inset-0 rounded-full bg-[#6E2D40] shadow-[0_10px_24px_-10px_rgba(110,45,64,0.5)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span
                  className={`relative z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums ${
                    isActive
                      ? 'bg-[#F7E4E9]/20 text-[#F7E4E9]'
                      : 'bg-[#F7E4E9] text-[#6E2D40]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {activeCategoryMeta && (
          <p className="mt-4 max-w-[68ch] text-sm leading-relaxed text-[#6E2D40]">
            {activeCategoryMeta.description}
          </p>
        )}

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {filteredServices.map((service) => {
            const srcSet = getServiceSrcSet(service.image);
            return (
              <motion.article
                key={service.id}
                layout={!shouldReduceMotion}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                }
                className="sheen-surface group flex flex-col overflow-hidden rounded-3xl border border-[#E7A9BA]/55 bg-[#FFF9FB] shadow-[0_18px_42px_-18px_rgba(56,26,39,0.16)] transition-transform duration-300 ease-out md:hover:-translate-y-1"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F7E4E9]">
                  <img
                    src={service.image}
                    srcSet={srcSet}
                    sizes={
                      srcSet
                        ? '(max-width: 767px) 92vw, (max-width: 1023px) 46vw, 31vw'
                        : undefined
                    }
                    alt={service.imageAlt}
                    width={service.imageWidth}
                    height={service.imageHeight}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out md:group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3.5">
                    <span className="rounded-full border border-[#E7A9BA]/60 bg-[#FFF9FB]/95 px-3 py-1 text-xs font-semibold text-[#6E2D40] shadow-[0_6px_16px_-8px_rgba(56,26,39,0.22)]">
                      {service.categoryLabel}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-2xl font-semibold leading-tight text-[#381A27] sm:text-[1.65rem]">
                    {service.name}
                  </h3>
                  <p className="mt-2 text-sm font-medium leading-snug text-[#6E2D40]">
                    {service.tagline}
                  </p>

                  <ul
                    aria-label={`Beneficios de ${service.name}`}
                    className="mt-4 flex-1 space-y-2.5 border-t border-[#E7A9BA]/40 pt-4"
                  >
                    {service.benefits.slice(0, 3).map((benefit) => (
                      <li
                        key={benefit}
                        className="flex items-start gap-2.5 text-sm leading-snug text-[#381A27]/85"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F7E4E9] text-[#6E2D40]"
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.25]" />
                        </span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-5 flex items-center gap-2 rounded-2xl bg-[#F7E4E9]/65 px-3.5 py-2.5 text-xs font-medium text-[#381A27]">
                    <Clock
                      className="h-4 w-4 shrink-0 text-[#6E2D40]"
                      aria-hidden="true"
                    />
                    <span>{service.durationHint}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectService(service)}
                    className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-5 py-3 text-sm font-semibold text-[#F7E4E9] shadow-[0_12px_28px_-12px_rgba(110,45,64,0.55)] transition-colors hover:bg-[#381A27]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Cotizar y agendar por WhatsApp</span>
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
