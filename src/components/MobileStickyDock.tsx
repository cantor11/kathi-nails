import { Images, MessageCircle, Sparkles, User } from 'lucide-react';
import { trackEvent } from '../lib/analytics';
import type { BookingPreset } from '../types/kathi';

export function MobileStickyDock({
  onOpenBooking,
}: {
  onOpenBooking: (preset?: BookingPreset) => void;
}) {
  return (
    <nav
      aria-label="Accesos rápidos móviles"
      style={{
        bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      }}
      className="fixed inset-x-3.5 z-30 mx-auto max-w-md rounded-full border border-[#E7A9BA]/25 bg-[#1B0A12]/90 px-2 py-1.5 text-[#F7E4E9] shadow-[0_18px_42px_-12px_rgba(0,0,0,0.75)] backdrop-blur-xl md:hidden"
    >
      <div className="grid grid-cols-[1fr_1fr_1fr_1.45fr] items-center gap-1">
        <a
          href="#servicios"
          className="inline-flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium text-[#DFB9C5] transition hover:text-[#F7E4E9]"
        >
          <Sparkles className="h-4 w-4 text-[#E7A9BA]" aria-hidden="true" />
          <span>Servicios</span>
        </a>

        <a
          href="#galeria"
          className="inline-flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium text-[#DFB9C5] transition hover:text-[#F7E4E9]"
        >
          <Images className="h-4 w-4 text-[#E7A9BA]" aria-hidden="true" />
          <span>Galería</span>
        </a>

        <a
          href="#angie"
          className="inline-flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium text-[#DFB9C5] transition hover:text-[#F7E4E9]"
        >
          <User className="h-4 w-4 text-[#E7A9BA]" aria-hidden="true" />
          <span>Angie</span>
        </a>

        <button
          type="button"
          onClick={() => {
            trackEvent('cta_click', { location: 'mobile_dock' });
            onOpenBooking();
          }}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#6E2D40] px-3.5 text-xs font-semibold text-[#F7E4E9] transition hover:bg-[#98546D]"
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>WhatsApp</span>
        </button>
      </div>
    </nav>
  );
}
