import { Link } from 'react-router-dom';
import { setConsent } from '../lib/analytics';
import { playSfx } from '../lib/soundFx';

export interface CookieBannerProps {
  open: boolean;
  onClose: () => void;
}

export function CookieBanner({ open, onClose }: CookieBannerProps) {
  if (!open) return null;

  const handleDecision = (choice: 'accepted' | 'rejected') => {
    playSfx('tap');
    setConsent(choice);
    onClose();
  };

  return (
    <aside
      aria-label="Preferencias de cookies"
      className="liquid-glass fixed inset-x-3 bottom-[4.75rem] z-40 mx-auto max-w-xl rounded-2xl border border-white/85 px-3.5 py-2.5 text-[#381A27] md:inset-x-auto md:right-6 md:bottom-6 md:left-auto md:px-4 md:py-3"
    >
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        <p className="text-[11px] leading-snug text-[#5B293C] sm:text-xs sm:leading-relaxed">
          Cookies esenciales y medición opcional.{' '}
          <Link
            to="/privacidad"
            className="font-medium text-[#381A27] underline decoration-[#6E2D40]/60 underline-offset-4 hover:text-[#6E2D40]"
          >
            Privacidad
          </Link>
          .
        </p>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => handleDecision('rejected')}
            className="min-h-11 cursor-pointer rounded-full border border-[#98546D]/45 bg-white/70 px-3 py-2 text-xs font-medium text-[#381A27] transition active:scale-95 hover:border-[#381A27] sm:px-4"
          >
            Rechazar
          </button>
          <button
            type="button"
            onClick={() => handleDecision('accepted')}
            className="min-h-11 cursor-pointer rounded-full bg-[#6E2D40] px-3 py-2 text-xs font-medium text-[#FFF7FA] transition active:scale-95 hover:bg-[#381A27] sm:px-4"
          >
            Aceptar
          </button>
        </div>
      </div>
    </aside>
  );
}
