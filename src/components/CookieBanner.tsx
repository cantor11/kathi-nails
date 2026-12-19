import { Link } from 'react-router-dom';
import { setConsent } from '../lib/analytics';

export interface CookieBannerProps {
  open: boolean;
  onClose: () => void;
}

export function CookieBanner({ open, onClose }: CookieBannerProps) {
  if (!open) return null;

  const handleDecision = (choice: 'accepted' | 'rejected') => {
    setConsent(choice);
    onClose();
  };

  return (
    <aside
      aria-label="Preferencias de cookies"
      className="fixed inset-x-3 bottom-[4.75rem] z-40 mx-auto max-w-xl rounded-2xl border border-[#E7A9BA]/25 bg-[#1F0C15]/95 px-3.5 py-2.5 text-[#F7E4E9] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65)] backdrop-blur-xl md:inset-x-auto md:right-6 md:bottom-6 md:left-auto md:px-4 md:py-3"
    >
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        <p className="text-[11px] leading-snug text-[#E3C5CE] sm:text-xs sm:leading-relaxed">
          Cookies esenciales y medición opcional.{' '}
          <Link
            to="/privacidad"
            className="font-medium text-[#F7E4E9] underline decoration-[#E7A9BA]/70 underline-offset-4 hover:text-[#E7A9BA]"
          >
            Privacidad
          </Link>
          .
        </p>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => handleDecision('rejected')}
            className="min-h-11 rounded-full border border-[#E7A9BA]/30 bg-transparent px-3 py-2 text-xs font-medium text-[#F7E4E9] transition hover:border-[#E7A9BA]/70 sm:px-4"
          >
            Rechazar
          </button>
          <button
            type="button"
            onClick={() => handleDecision('accepted')}
            className="min-h-11 rounded-full bg-[#6E2D40] px-3 py-2 text-xs font-medium text-[#F7E4E9] transition hover:bg-[#98546D] sm:px-4"
          >
            Aceptar
          </button>
        </div>
      </div>
    </aside>
  );
}
