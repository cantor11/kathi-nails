import { Link } from 'react-router-dom';
import { Home, MessageCircle } from 'lucide-react';
import { BRAND } from '../config/brand';
import { useDocumentMeta } from '../lib/useDocumentMeta';

export function NotFoundPage() {
  useDocumentMeta({
    title: 'Pagina no encontrada | Kathi Nails',
    description: 'La pagina que buscas no esta disponible en Kathi Nails.',
    path: '/404',
  });

  return (
    <main className="flex min-h-[80dvh] flex-col items-center justify-center px-6 py-20 text-center text-[#381A27]">
      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#98546D]">
        Error 404
      </span>
      <h1 className="mt-3 font-display text-5xl font-semibold text-[#381A27] sm:text-6xl">
        Pagina no encontrada
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-[#98546D] sm:text-base">
        La ruta que intentas abrir no existe o fue movida. Puedes volver al
        estudio principal o escribirnos directo por WhatsApp.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#6E2D40] px-6 py-3 text-sm font-semibold text-[#F7E4E9] transition hover:bg-[#381A27]"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          Volver al inicio
        </Link>
        <a
          href={BRAND.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[#C27C92]/50 bg-[#FFF9FB] px-6 py-3 text-sm font-semibold text-[#381A27] transition hover:bg-[#E7A9BA]/30"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Escribir por WhatsApp
        </a>
      </div>
    </main>
  );
}
