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
      className="fixed inset-x-4 bottom-20 z-40 mx-auto max-w-2xl rounded-2xl border border-[#C27C92]/40 bg-[#FFF9FB]/95 p-4 text-[#381A27] shadow-[0_18px_40px_-14px_rgba(56,26,39,0.28)] backdrop-blur-md md:bottom-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-[#381A27] sm:text-sm">
          Usamos cookies esenciales y medición opcional para mejorar tu experiencia. Consulta nuestra{' '}
          <Link
            to="/privacidad"
            className="font-semibold text-[#6E2D40] underline underline-offset-2"
          >
            Política de Privacidad
          </Link>
          .
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => handleDecision('rejected')}
            className="min-h-10 rounded-full border border-[#C27C92]/50 bg-white px-4 py-2 text-xs font-semibold text-[#381A27] transition hover:bg-[#F7E4E9]"
          >
            Rechazar
          </button>
          <button
            type="button"
            onClick={() => handleDecision('accepted')}
            className="min-h-10 rounded-full bg-[#6E2D40] px-4 py-2 text-xs font-semibold text-[#F7E4E9] transition hover:bg-[#381A27]"
          >
            Aceptar
          </button>
        </div>
      </div>
    </aside>
  );
}
