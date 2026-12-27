import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MapPin, LocateFixed, Maximize2, Minus, Plus } from 'lucide-react';
import { useInView } from 'motion/react';
import { BRAND } from '@/config/brand';
import { PORTFOLIO_ITEMS } from '@/data/portfolio';
import { saveData } from '@/lib/pageMedia';
import { readInstagramPost } from '@/lib/instagramPost.js';
import type { PortfolioItem } from '@/types/kathi';

const instagram = BRAND.socials.instagram;
const savedPosts = [
  ['DfMJmWPFSd8', 'encaje-negro-ojo-de-gato-rosa'],
  ['De00MTglQYU', 'gotico-coquette-lazos-telarana'],
  ['DYquIEhDuEd', 'vino-cromo-dorado-lazos'],
  ['DXO9sn6DvJ5', 'milky-relieve-oro-estrellas'],
  ['DWSvEiIDJUt', 'ojo-de-gato-perla-oro-3d'],
  ['DWNauQijNpH', 'french-vino-mini-lazos-blancos'],
].map(([code, id]) => {
  const photo = PORTFOLIO_ITEMS.find((item) => item.id === id)!;
  return { url: `https://www.instagram.com/p/${code}/`, image: photo.src480!, photo };
});

const mapAction = 'cta cta--ivory cta--compact absolute bottom-3 left-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[#FFF7FA] px-4 text-xs font-semibold text-[#542035]';

type MapControls = ReturnType<typeof import('./studioMap').mountStudioMap>;

export function StudioMap() {
  const host = useRef<HTMLDivElement>(null);
  const controls = useRef<MapControls | null>(null);
  const nearby = useInView(host, { once: true, margin: '200px 0px' });
  const [limits, setLimits] = useState<{ min: boolean; max: boolean }>();
  useEffect(() => {
    if (!nearby) return;
    let cancelled = false;
    void import('./studioMap').then(({ mountStudioMap }) => {
      if (cancelled || !host.current) return;
      controls.current = mountStudioMap(host.current, (min, max) => setLimits({ min, max }));
    }).catch(() => {
      // Keep the street plan and directions link available if the map module cannot load.
      if (!cancelled) setLimits(undefined);
    });
    return () => {
      cancelled = true;
      controls.current?.destroy();
      controls.current = null;
    };
  }, [nearby]);

  return (
    <section
      id="ubicacion"
      aria-labelledby="ubicacion-heading"
      className="mt-10 grid min-w-0 scroll-mt-24 gap-5 border-t border-[#D496A8]/50 pt-8 sm:mt-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1.85fr)] md:items-center md:gap-10 md:pt-12"
    >
      <div>
        <h3 id="ubicacion-heading" className="font-display text-3xl italic leading-tight text-[#FFF7FA] lg:text-4xl">
          Visita el estudio
        </h3>
        <address className="mt-2 max-w-[31ch] text-sm leading-relaxed text-pretty text-[#EBCDD7] not-italic lg:text-base">
          {BRAND.address}
        </address>
        <a
          className="cta cta--glass cta--compact mt-3 inline-flex min-h-11 items-center gap-1 rounded-full border border-[#D496A8]/65 px-4 text-sm font-semibold text-[#FFF2F6] focus-visible:outline-[#F8D6E1] focus-visible:outline-offset-4 md:mt-5"
          href={BRAND.directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Cómo llegar <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <div className="relative isolate min-h-72 overflow-hidden md:min-h-80 lg:min-h-[22rem] rounded-2xl bg-[#EDDFE0] bg-[url(/media/editorial/plano-estudio.svg)] bg-cover bg-center">
        <div
          ref={host}
          role="region"
          aria-label="Mapa de Kathi Nails en Cali"
          aria-describedby="instrucciones-mapa"
          className="studio-map absolute inset-0 z-0"
        />
        <span id="instrucciones-mapa" className="sr-only">Mueve el mapa con dos dedos o con las flechas del teclado.</span>
        {!limits ? (
          <MapPin aria-hidden="true" size={36} className="absolute bottom-1/2 left-1/2 -translate-x-1/2 fill-[#872F50] text-white" />
        ) : (
          <div className="absolute top-3 right-3 grid divide-y divide-[#e4c5cf] overflow-hidden rounded-2xl bg-[#FFF7FA] text-[#542035] shadow-md [&_button]:grid [&_button]:size-11 [&_button]:cursor-pointer [&_button]:place-items-center [&_button:disabled]:opacity-40 [&_button:focus-visible]:outline-offset-[-3px] [&_button:hover]:bg-[#F7E4E9]">
            <button type="button" aria-label="Acercar mapa" disabled={limits.max} onClick={() => controls.current?.zoomIn()}><Plus size={18} /></button>
            <button type="button" aria-label="Alejar mapa" disabled={limits.min} onClick={() => controls.current?.zoomOut()}><Minus size={18} /></button>
            <button type="button" aria-label="Centrar en el estudio" onClick={() => controls.current?.recenter()}><LocateFixed size={18} /></button>
          </div>
        )}
        <a href={BRAND.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Abrir Kathi Nails en Google Maps" className={mapAction}>
          Abrir en Maps <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="absolute right-0 bottom-0 flex min-h-11 items-end">
          <span className="rounded-tl-lg bg-white/95 px-2 py-1 text-[10px] text-[#542035]">© OpenStreetMap</span>
        </a>
      </div>
    </section>
  );
}

type InstagramPost = { url: string; image: string; photo?: PortfolioItem };
export type InstagramItem = Omit<PortfolioItem, 'category'> & { category: 'instagram'; postUrl: string };
type InstagramPanelProps = {
  onPreview: (items: InstagramItem[], index: number, trigger: HTMLAnchorElement) => void;
};

function toInstagramItem({ url, image, photo }: InstagramPost, index: number): InstagramItem {
  const title = `Publicación de ${BRAND.name}`;
  return {
    id: url,
    type: 'image',
    src: image,
    width: 480,
    height: 480,
    title,
    alt: `${title} en Instagram, ${index + 1}`,
    styleTag: instagram.handle,
    ...photo,
    category: 'instagram',
    categoryLabel: instagram.handle,
    postUrl: url,
  };
}
const refreshInterval = 15 * 60 * 1000;

function useInstagramFeed(active: boolean) {
  const [feed, setFeed] = useState<{ posts: InstagramPost[]; revision: number }>();
  const lastCheck = useRef(0);

  useEffect(() => {
    if (!active) return;
    let timer: number;
    let checking = false;
    const controller = new AbortController();
    const refresh = async () => {
      window.clearTimeout(timer);
      if (document.hidden || controller.signal.aborted || checking) return;
      const remaining = lastCheck.current + refreshInterval - Date.now();
      if (remaining > 0) {
        timer = window.setTimeout(refresh, remaining);
        return;
      }

      checking = true;
      let posts: InstagramPost[] = [];
      try {
        const response = await fetch('/api/instagram', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]),
          headers: { Accept: 'application/json' },
        });
        if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
          const data = await response.json();
          if (Array.isArray(data?.posts)) {
            for (const item of data.posts.slice(0, 6)) {
              const post = readInstagramPost(item);
              if (post) posts.push(post);
            }
          }
        }
      } catch {
        // The public embed and the saved selection do not need an access token.
      }
      if (controller.signal.aborted) return;
      checking = false;
      lastCheck.current = Date.now();
      setFeed({ posts, revision: lastCheck.current });
      timer = window.setTimeout(refresh, refreshInterval);
    };
    void refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [active]);
  return feed;
}

function InstagramContent({ canEmbed, onPreview }: InstagramPanelProps & { canEmbed: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const nearby = useInView(ref, { once: true, margin: '280px 0px' });
  const visible = useInView(ref, { margin: '280px 0px' });
  const feed = useInstagramFeed(visible);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<number>();
  const current = feed && feed.posts.length > 0 && feed.revision !== failed;
  const posts: InstagramPost[] = current ? feed.posts : savedPosts;
  const load = canEmbed && nearby && !saveData && feed && !current;
  const live = load && ready;

  useEffect(() => {
    setReady(false);
    if (!load) return;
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
  }, [load, feed?.revision]);

  return (
    <div ref={ref}>
      <header data-reveal="" className="mb-5 flex min-h-[4.25rem] flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="instagram-heading" className="font-display text-3xl italic tracking-tight lg:text-4xl">En Instagram</h3>
          <p className="mt-1 text-sm text-[#6B3A4E]">{instagram.handle}</p>
        </div>
        <a
          className="cta cta--glass cta--compact inline-flex min-h-11 items-center gap-1 rounded-full border border-[#B9768D] bg-[#FFF7FA]/40 px-4 text-sm font-semibold text-[#6E2D40] focus-visible:outline-offset-4"
          href={instagram.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver perfil <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </header>
      <div data-reveal="" className="relative overflow-hidden rounded-2xl shadow-[0_16px_36px_-24px_rgba(56,26,39,0.32)]">
        <div aria-hidden="true" className={canEmbed && !saveData && !current ? 'aspect-[3/2] box-content w-full pb-[180px]' : 'aspect-[9/8]'} />
        {nearby && !live && (
          <div className={`absolute inset-0 grid gap-1 ${posts.length <= 3 ? 'grid-flow-col auto-cols-fr' : posts.length === 4 ? 'grid-cols-2 grid-rows-2' : 'grid-cols-3 grid-rows-2'}`}>
            {posts.map(({ image, photo, url }, index) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-haspopup="dialog"
                aria-label={`Ampliar publicación de Instagram ${index + 1}`}
                onClick={(event) => {
                  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
                  event.preventDefault();
                  onPreview(posts.map(toInstagramItem), index, event.currentTarget);
                }}
                className="relative overflow-hidden focus-visible:outline-offset-[-4px]"
              >
                <img
                  src={image}
                  alt={photo?.alt || `Publicación ${index + 1} de Kathi Nails en Instagram`}
                  width={480}
                  height={480}
                  loading="lazy"
                  onError={current ? () => setFailed(feed.revision) : undefined}
                  className="size-full object-cover"
                />
                <Maximize2 aria-hidden="true" size={15} className="absolute top-2 right-2 text-white drop-shadow-md" />
              </a>
            ))}
          </div>
        )}
        {load && (
          <iframe
            key={feed.revision}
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

export function InstagramPanel({ onPreview }: InstagramPanelProps) {
  const ref = useRef<HTMLElement>(null);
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
    <section
      ref={ref}
      id="instagram"
      aria-labelledby="instagram-heading"
      className="mx-auto w-full max-w-[460px] min-w-0 scroll-mt-24 lg:mr-0 lg:max-w-[30rem]"
    >
      <InstagramContent canEmbed={canEmbed} onPreview={onPreview} />
    </section>
  );
}
