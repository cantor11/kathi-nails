import { Images, MessageCircle, Sparkles } from 'lucide-react';
import { trackEvent } from '../lib/analytics';
import type { BookingPreset } from '../types/kathi';

export interface MobileStickyDockProps {
  onOpenBooking: (preset?: BookingPreset) => void;
}

export function MobileStickyDock({ onOpenBooking }: MobileStickyDockProps) {
  const handleBookClick = () => {
    trackEvent('cta_click', { location: 'mobile_dock' });
    onOpenBooking();
  };

  return (
    <nav
      aria-label="Accesos rápidos móviles"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E7A9BA]/60 bg-[#FFF9FB]/92 px-3 pt-2.5 shadow-[0_-12px_30px_-14px_rgba(56,26,39,0.2)] backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'max(0.6rem, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto grid max-w-md grid-cols-[1fr_1fr_1.45fr] items-center gap-2">
        <a
          href="#servicios"
          className="inline-flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1.5 text-[11px] font-semibold text-[#381A27] transition-colors hover:bg-[#F7E4E9] hover:text-[#6E2D40] active:scale-[0.98]"
        >
          <Sparkles className="h-4 w-4 text-[#6E2D40]" aria-hidden="true" />
          <span>Servicios</span>
        </a>

        <a
          href="#galeria"
          className="inline-flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1.5 text-[11px] font-semibold text-[#381A27] transition-colors hover:bg-[#F7E4E9] hover:text-[#6E2D40] active:scale-[0.98]"
        >
          <Images className="h-4 w-4 text-[#6E2D40]" aria-hidden="true" />
          <span>Galería</span>
        </a>

        <button
          type="button"
          onClick={handleBookClick}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-4 py-2.5 text-xs font-semibold text-[#F7E4E9] shadow-[0_10px_22px_-10px_rgba(110,45,64,0.65)] transition-colors hover:bg-[#381A27] active:scale-[0.98]"
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>WhatsApp</span>
        </button>
      </div>
    </nav>
  );
}
