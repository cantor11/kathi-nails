import { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useInView } from 'motion/react';
import { BRAND } from '@/config/brand';
import { saveData } from '@/lib/pageMedia';

const instagram = BRAND.socials.instagram;
const panels = [
  {
    heading: 'Visita el estudio',
    caption: BRAND.address,
    action: 'Cómo llegar',
    href: BRAND.directionsUrl,
    title: 'Kathi Nails en Google Maps',
    loadLabel: 'Mostrar mapa',
    src: BRAND.mapEmbedUrl,
  },
  {
    heading: 'En Instagram',
    caption: instagram.handle,
    action: 'Ver perfil',
    href: instagram.url,
    title: `Publicaciones de ${instagram.handle} en Instagram`,
    loadLabel: 'Mostrar publicaciones',
    src: `${instagram.url}embed/`,
  },
];

function StudioPanel({ panel }: { panel: (typeof panels)[number] }) {
  const ref = useRef<HTMLDivElement>(null);
  const nearby = useInView(ref, { once: true, margin: '280px 0px' });
  const [show, setShow] = useState(!saveData);
  return (
    <div ref={ref} className="min-w-0 md:row-span-3 md:grid md:grid-rows-subgrid md:gap-0">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h3 className="font-display text-3xl text-[#FFF7FA] sm:text-4xl">{panel.heading}</h3>
        <a
          className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[#D496A8]/65 px-4 text-sm font-semibold text-[#FFF2F6] hover:bg-[#542035] focus-visible:outline-offset-4"
          href={panel.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {panel.action}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <p className="mt-2 mb-5 text-sm leading-relaxed text-[#F1BDC9]">{panel.caption}</p>
      <div className="relative grid min-h-72 place-items-center overflow-hidden rounded-2xl bg-[#401C2D]">
        {/* Reserve the profile header and two rows of three square posts before Instagram loads. */}
        {panel.href === instagram.url && <div aria-hidden="true" className="aspect-[3/2] box-content w-full pb-[180px]" />}
        {!show ? (
          <button
            type="button"
            className="absolute min-h-11 cursor-pointer rounded-full bg-[#FFF2F6] px-5 text-sm font-semibold text-[#381A27]"
            onClick={() => setShow(true)}
          >
            {panel.loadLabel}
          </button>
        ) : nearby && (
          <iframe
            title={panel.title}
            src={panel.src}
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full border-0"
          />
        )}
      </div>
    </div>
  );
}

export function StudioLinks() {
  return (
    <div
      id="ubicacion"
      className="mx-auto mt-14 grid max-w-[460px] scroll-mt-24 gap-y-10 border-t border-[#D496A8]/65 pt-8 md:max-w-none md:grid-cols-[1fr_min(46%,460px)] md:gap-x-8 md:gap-y-0 lg:gap-x-14"
    >
      {panels.map((panel) => <StudioPanel key={panel.href} panel={panel} />)}
    </div>
  );
}
