import { memo } from 'react';
import { Image as ImageIcon, MapPin, MessageCircle, Palette } from 'lucide-react';
import { motion } from 'motion/react';
import { trackEvent } from '@/lib/analytics';
import { useMotionReduced } from '@/lib/motionPreference';
import {
  isPlainAnchorClick,
  smoothScrollToHash,
  useActiveSection,
} from '@/lib/smoothScroll';
import { playSfx } from '@/lib/soundFx';
import type { BookingPreset } from '@/types/kathi';

const DOCK_LINKS = [
  { href: '#servicios', label: 'Servicios', Icon: Palette },
  { href: '#galeria', label: 'Portafolio', Icon: ImageIcon },
  { href: '#estudio', label: 'Estudio', Icon: MapPin },
] as const;

const SECTION_HREFS = ['#inicio', '#historia', '#probador-3d', ...DOCK_LINKS.map(({ href }) => href)];
const ITEM_CLASS =
  'relative isolate flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[0.6875rem] font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6E2D40]';

export const MobileStickyDock = memo(function MobileStickyDock({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  const activeHref = useActiveSection(SECTION_HREFS);
  const reduceMotion = useMotionReduced();

  return (
    <nav
      aria-label="Accesos rápidos móviles"
      className="pointer-events-none fixed inset-x-0 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-40 px-2.5 md:hidden"
    >
      <div className="liquid-glass pointer-events-auto mx-auto grid w-full max-w-sm grid-cols-4 gap-1 rounded-2xl border border-white/75 p-1.5 text-[#381A27]">
        {DOCK_LINKS.map(({ href, label, Icon }) => {
          const active = activeHref === href;
          return (
            <motion.a
              key={href}
              href={href}
              aria-current={active ? 'location' : undefined}
              className={`${ITEM_CLASS} hover:bg-[#F7E4E9]/60`}
              whileTap={reduceMotion ? undefined : { scale: 0.96 }}
              onClick={(event) => {
                if (!isPlainAnchorClick(event)) return;
                event.preventDefault();
                smoothScrollToHash(href, { forceSmooth: true });
              }}
            >
              {active && (
                <motion.span
                  aria-hidden="true"
                  layoutId={reduceMotion ? undefined : 'dock-active-pill'}
                  className="absolute inset-0 -z-10 rounded-xl bg-[#F7E4E9]"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <Icon size={18} strokeWidth={1.75} className="text-[#6E2D40]" aria-hidden="true" />
              <span>{label}</span>
            </motion.a>
          );
        })}

        <motion.button
          type="button"
          className={`${ITEM_CLASS} cta cta--wine cta--compact cursor-pointer bg-[#6E2D40] text-[#FFF7FA]`}
          whileTap={reduceMotion ? undefined : { scale: 0.96 }}
          onClick={() => {
            playSfx('confirm');
            trackEvent('cta_click', { location: 'mobile_dock' });
            onOpenBooking();
          }}
        >
          <MessageCircle size={18} strokeWidth={1.75} aria-hidden="true" />
          <span>WhatsApp</span>
        </motion.button>
      </div>
    </nav>
  );
});
