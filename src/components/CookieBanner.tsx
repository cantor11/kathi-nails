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
      className="liquid-glass fixed inset-x-3 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+4.6rem)] z-40 mx-auto max-w-xl rounded-2xl border border-white/85 px-4 py-3 text-[#381A27] md:inset-x-auto md:right-6 md:bottom-6 md:left-auto"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="text-xs leading-relaxed text-[#5B293C] sm:text-sm">
          Cookies esenciales y medición opcional.{' '}
          <Link
            to="/privacidad"
            className="font-medium text-[#381A27] underline decoration-[#6E2D40]/60 underline-offset-4 hover:text-[#6E2D40]"
          >
            Privacidad
          </Link>
          .
        </p>
        <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:items-center">
          <button
            type="button"
            onClick={() => handleDecision('rejected')}
            className="min-h-11 cursor-pointer rounded-full border border-[#98546D]/45 bg-white/70 px-3.5 py-2 text-xs font-medium text-[#381A27] transition active:scale-95 hover:border-[#381A27] sm:px-4"
          >
            Rechazar
          </button>
          <button
            type="button"
            onClick={() => handleDecision('accepted')}
            className="min-h-11 cursor-pointer rounded-full bg-[#6E2D40] px-3.5 py-2 text-xs font-medium text-[#FFF7FA] transition active:scale-95 hover:bg-[#381A27] sm:px-4"
          >
            Aceptar
          </button>
        </div>
      </div>
    </aside>
  );
}
