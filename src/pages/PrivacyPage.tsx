import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BRAND } from '../config/brand';
import { useDocumentMeta } from '../lib/useDocumentMeta';

export function PrivacyPage() {
  useDocumentMeta({
    title: 'Política de Privacidad y Habeas Data | Kathi Nails',
    description:
      'Política de tratamiento de datos personales bajo la Ley 1581 de 2012 de Colombia para Kathi Nails en Cali.',
    path: '/privacidad',
  });

  return (
    <div className="min-h-dvh bg-[#FAF3F5]">
      <main className="mx-auto max-w-3xl px-6 py-16 text-[#381A27]">
      <Link
        to="/"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#6E2D40] transition hover:text-[#381A27]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver al inicio
      </Link>

      <h1 className="mt-6 font-display text-4xl font-semibold text-[#381A27] sm:text-5xl">
        Política de Privacidad y Habeas Data
      </h1>
      <p className="mt-3 text-sm text-[#98546D]">
        Kathi Nails — Responsable: {BRAND.owner} | Cali, Colombia
      </p>

      <div className="mt-8 space-y-6 rounded-3xl border border-[#C27C92]/30 bg-[#FFF9FB] p-6 text-sm leading-relaxed sm:p-8 sm:text-base">
        <section>
          <h2 className="font-display text-2xl font-semibold text-[#381A27]">
            1. Marco legal
          </h2>
          <p className="mt-2">
            En cumplimiento de la Ley 1581 de 2012 y el Decreto 1377 de 2013 de
            la República de Colombia, {BRAND.name} informa que los datos
            personales suministrados voluntariamente al solicitar cotizaciones o
            agendar citas por WhatsApp se utilizan exclusivamente para gestionar
            tu atención en estudio privado o servicio a domicilio en Cali.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-[#381A27]">
            2. Datos recolectados y finalidad
          </h2>
          <p className="mt-2">
            El formulario web prepara un mensaje directo hacia WhatsApp (
            {BRAND.whatsappDisplay}) con tu nombre, servicio de interés,
            modalidad y preferencia horaria. No vendemos ni cedemos tus datos a
            terceros.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-[#381A27]">
            3. Mapa y publicaciones de Instagram
          </h2>
          <p className="mt-2">
            Al acercarte al perfil de Instagram, tu navegador puede conectarse
            con Meta para mostrar sus publicaciones. Si eliges «Explorar mapa»,
            el mapa interactivo se carga desde Google. Estos servicios
            pueden recibir tu dirección IP y usar cookies. Si eliges «Cómo
            llegar», Google Maps se abre en otra pestaña y allí puedes elegir
            tu punto de partida.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-[#381A27]">
            4. Derechos del titular
          </h2>
          <p className="mt-2">
            Puedes conocer, actualizar, rectificar o solicitar la supresión de
            tus datos personales escribiendo al correo{' '}
            <a
              href={`mailto:${BRAND.email}`}
              className="font-semibold text-[#6E2D40] underline underline-offset-2"
            >
              {BRAND.email}
            </a>
            .
          </p>
        </section>
      </div>
      </main>
    </div>
  );
}
