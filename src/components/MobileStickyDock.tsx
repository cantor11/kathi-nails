import { Calendar, Image as ImageIcon, MessageCircle, Palette } from 'lucide-react';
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
  { href: '#galeria', label: 'Galería', Icon: ImageIcon },
  { href: '#angie', label: 'Angie', Icon: Calendar },
] as const;

const SECTION_HREFS = ['#inicio', '#historia', ...DOCK_LINKS.map(({ href }) => href)];
const ITEM_CLASS =
  'relative isolate flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[0.6875rem] font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6E2D40]';

export function MobileStickyDock({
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
      <div className="pointer-events-auto mx-auto grid w-full max-w-sm grid-cols-4 gap-1 rounded-2xl border border-[#C27C92]/28 bg-[#FFF9FB]/90 p-1.5 text-[#381A27] shadow-[0_12px_32px_-12px_rgba(56,26,39,0.28)] backdrop-blur-xl">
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
                playSfx('tap');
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
          className={`${ITEM_CLASS} cursor-pointer bg-[#6E2D40] text-[#FFF7FA] hover:bg-[#381A27]`}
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
}
