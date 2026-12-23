import { Link } from 'react-router-dom';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { BRAND } from '../config/brand';
import { useDocumentMeta } from '../lib/useDocumentMeta';

export function NotFoundPage() {
  useDocumentMeta({
    title: 'Página no encontrada | Kathi Nails',
    description: 'La página que buscas no está disponible en Kathi Nails.',
    path: '/404',
  });

  return (
    <main className="velvet-aura relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-20 text-center text-[#F7E4E9]">
      <div className="velvet-grain absolute inset-0" aria-hidden="true" />
      <div className="relative z-10 mx-auto flex max-w-lg flex-col items-center">
        <img
          src="/media/editorial/404-undraw.svg"
          alt="Ilustración editorial de página no encontrada en Kathi Nails"
          width={320}
          height={214}
          className="mb-8 h-auto w-60 opacity-90 sm:w-72"
        />
        <p className="text-xs font-medium uppercase tracking-[0.26em] text-[#E7A9BA]">
          Error 404
        </p>
        <h1 className="mt-3 font-display text-5xl font-normal italic text-[#F7E4E9] sm:text-6xl">
          Página no encontrada
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#DFB9C5] sm:text-base">
          La ruta que intentas abrir no existe o fue movida. Puedes volver al
          atelier principal o escribirnos directo por WhatsApp.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="cta cta--wine inline-flex min-h-12 items-center gap-2 rounded-full bg-[#6E2D40] px-7 py-3 text-sm font-medium text-[#F7E4E9] focus-visible:outline-[#F8D6E1]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al inicio
          </Link>
          <a
            href={BRAND.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cta cta--glass inline-flex min-h-12 items-center gap-2 rounded-full border border-[#E7A9BA]/35 bg-[#2A101C]/70 px-7 py-3 text-sm font-medium text-[#F7E4E9] focus-visible:outline-[#F8D6E1]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Escribir por WhatsApp
          </a>
        </div>
      </div>
    </main>
  );
}
