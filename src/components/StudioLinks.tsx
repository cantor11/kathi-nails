import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MapPin, Map as MapIcon, X } from 'lucide-react';
import { useInView } from 'motion/react';
import { BRAND } from '@/config/brand';
import { PORTFOLIO_ITEMS } from '@/data/portfolio';
import { saveData } from '@/lib/pageMedia';

const instagram = BRAND.socials.instagram;
const posts = [
  ['DfMJmWPFSd8', 'encaje-negro-ojo-de-gato-rosa'],
  ['De00MTglQYU', 'gotico-coquette-lazos-telarana'],
  ['DYquIEhDuEd', 'vino-cromo-dorado-lazos'],
  ['DXO9sn6DvJ5', 'milky-relieve-oro-estrellas'],
  ['DWSvEiIDJUt', 'ojo-de-gato-perla-oro-3d'],
  ['DWNauQijNpH', 'french-vino-mini-lazos-blancos'],
].map(([code, id]) => ({
  url: `https://www.instagram.com/p/${code}/`,
  photo: PORTFOLIO_ITEMS.find((item) => item.id === id)!,
}));

const panelStyle = 'min-w-0 md:row-span-3 md:grid md:grid-rows-subgrid md:gap-0';
const mapAction = 'absolute bottom-3 left-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[#FFF7FA] px-4 text-xs font-semibold text-[#542035] shadow-md';

function PanelHeading({ title, caption, action, href }: {
  title: string;
  caption: string;
  action: string;
  href: string;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h3 className="font-display text-[clamp(1.375rem,7.4vw,1.95rem)] leading-tight text-[#FFF7FA] lg:text-4xl">{title}</h3>
        <a
          className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[#D496A8]/65 px-3 text-xs font-semibold text-[#FFF2F6] hover:bg-[#542035] focus-visible:outline-offset-4 sm:text-sm"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {action}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <p className="mt-2 mb-4 text-sm leading-relaxed text-pretty text-[#F1BDC9]">{caption}</p>
    </>
  );
}

function StudioMap({ canEmbed }: { canEmbed: boolean }) {
  const [interactive, setInteractive] = useState(false);
  const showMap = interactive && canEmbed;
  return (
    <div className={panelStyle}>
      <PanelHeading title="Visita el estudio" caption={BRAND.address} action="Cómo llegar" href={BRAND.directionsUrl} />
      <div className="relative min-h-72 overflow-hidden rounded-2xl bg-[#EDDFE0]">
        {showMap ? (
          <iframe
            title="Kathi Nails en Google Maps"
            src={BRAND.mapEmbedUrl}
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full border-0"
          />
        ) : (
          <>
            <a
              href={BRAND.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Abrir Kathi Nails en Google Maps"
              className="absolute inset-0 bg-[url(/media/editorial/plano-estudio.svg)] bg-cover bg-center focus-visible:outline-offset-[-4px]"
            >
              <span className="absolute bottom-1/2 left-1/2 flex -translate-x-1/2 flex-col items-center drop-shadow-md">
                <span className="rounded-full bg-[#61223C] px-4 py-1.5 font-display text-xl font-semibold whitespace-nowrap text-white">Kathi Nails</span>
                <MapPin aria-hidden="true" size={36} className="fill-[#872F50] text-white" />
              </span>
              {!canEmbed && <span className={mapAction}>Abrir en Maps <ArrowUpRight size={16} aria-hidden="true" /></span>}
            </a>
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="absolute right-0 bottom-0 flex min-h-11 items-end"
            >
              <span className="rounded-tl-lg bg-white/95 px-2 py-1 text-[10px] text-[#542035]">© OpenStreetMap</span>
            </a>
          </>
        )}
        {canEmbed && (
          <button
            type="button"
            className={showMap ? 'absolute top-3 right-3 grid size-11 cursor-pointer place-items-center rounded-full bg-[#542035] text-white shadow-md' : mapAction}
            aria-label={showMap ? 'Volver al plano' : undefined}
            onClick={() => setInteractive(!interactive)}
          >
            {showMap ? <X size={20} aria-hidden="true" /> : <><MapIcon size={16} aria-hidden="true" /> Explorar mapa</>}
          </button>
        )}
      </div>
    </div>
  );
}

function InstagramPanel({ canEmbed }: { canEmbed: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const nearby = useInView(ref, { once: true, margin: '280px 0px' });
  const [ready, setReady] = useState(false);
  const load = canEmbed && nearby && !saveData;
  const live = load && ready;

  useEffect(() => {
    if (!load) {
      setReady(false);
      return;
    }
    // A blocked frame can still fire "load". Wait for the profile to report its actual layout.
    function measure(event: MessageEvent) {
      if (event.origin !== 'https://www.instagram.com' || event.source !== frame.current?.contentWindow) return;
      if (typeof event.data !== 'string' || !event.data.includes('MEASURE')) return;
      try {
        const message = JSON.parse(event.data);
        if (message.type !== 'MEASURE' || !message.details?.height) return;
        const expected = frame.current.clientWidth * 2 / 3 + 180;
        setReady(Math.abs(message.details.height - expected) < 40);
      } catch {
        // Keep the local posts if Instagram changes its message format.
      }
    }
    window.addEventListener('message', measure);
    return () => window.removeEventListener('message', measure);
  }, [load]);

  return (
    <div ref={ref} className={panelStyle}>
      <PanelHeading title="En Instagram" caption={instagram.handle} action="Ver perfil" href={instagram.url} />
      <div className="relative overflow-hidden rounded-2xl">
        <div aria-hidden="true" className={canEmbed && !saveData ? 'aspect-[3/2] box-content w-full pb-[180px]' : 'aspect-[9/8]'} />
        {nearby && !live && (
          <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-1">
            {posts.map(({ photo, url }) => (
              <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="relative overflow-hidden focus-visible:outline-offset-[-4px]">
                <img src={photo.src480} alt={photo.alt} width={480} height={480} loading="lazy" className="size-full object-cover" />
                <ArrowUpRight aria-hidden="true" size={18} className="absolute top-2 right-2 text-white drop-shadow-md" />
              </a>
            ))}
          </div>
        )}
        {load && (
          <iframe
            ref={frame}
            title={`Publicaciones de ${instagram.handle} en Instagram`}
            src={`${instagram.url}embed/`}
            referrerPolicy="strict-origin-when-cross-origin"
            tabIndex={live ? 0 : -1}
            aria-hidden={!live}
            className={`absolute inset-0 size-full border-0 ${live ? '' : 'pointer-events-none opacity-0'}`}
          />
        )}
      </div>
    </div>
  );
}

export function StudioLinks() {
  const ref = useRef<HTMLDivElement>(null);
  const [canEmbed, setCanEmbed] = useState(false);
  useEffect(() => {
    // Chromium issue 590532657: cross-site frames shrink when the emulated and physical scales differ.
    const container = ref.current!;
    const observer = new ResizeObserver(([entry]) => {
      const pixels = entry.devicePixelContentBoxSize?.[0]?.inlineSize;
      const expected = entry.contentRect.width * window.devicePixelRatio;
      setCanEmbed(!pixels || Math.abs(pixels - expected) < 2);
    });
    function measureScale() {
      observer.disconnect();
      observer.observe(container);
    }
    measureScale();
    window.addEventListener('resize', measureScale);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measureScale);
    };
  }, []);

  return (
    <div
      ref={ref}
      id="ubicacion"
      className="mx-auto mt-14 grid max-w-[460px] scroll-mt-24 gap-y-10 border-t border-[#D496A8]/65 pt-8 md:max-w-none md:grid-cols-[1fr_min(46%,460px)] md:gap-x-8 md:gap-y-0 lg:gap-x-14"
    >
      <StudioMap canEmbed={canEmbed} />
      <InstagramPanel canEmbed={canEmbed} />
    </div>
  );
}
