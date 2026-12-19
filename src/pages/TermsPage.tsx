import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BRAND } from '../config/brand';
import { useDocumentMeta } from '../lib/useDocumentMeta';

export function TermsPage() {
  useDocumentMeta({
    title: 'Terminos y Condiciones | Kathi Nails',
    description:
      'Condiciones de agendamiento, cotizaciones, servicio a domicilio en Cali y garantia de servicios en Kathi Nails.',
    path: '/terminos',
  });

  return (
    <main className="mx-auto max-w-3xl px-6 py-16 text-[#381A27]">
      <Link
        to="/"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#6E2D40] transition hover:text-[#381A27]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver al inicio
      </Link>

      <h1 className="mt-6 font-display text-4xl font-semibold text-[#381A27] sm:text-5xl">
        Terminos y Condiciones del Servicio
      </h1>
      <p className="mt-3 text-sm text-[#98546D]">
        {BRAND.name} — {BRAND.owner} | Cali, Colombia
      </p>

      <div className="mt-8 space-y-6 rounded-3xl border border-[#C27C92]/30 bg-[#FFF9FB] p-6 text-sm leading-relaxed sm:p-8 sm:text-base">
        <section>
          <h2 className="font-display text-2xl font-semibold text-[#381A27]">
            1. Cotizaciones y precios
          </h2>
          <p className="mt-2">
            No manejamos precios fijos publicados en la web. Cada servicio se
            cotiza de forma personalizada por WhatsApp segun el largo, la
            tecnica, el nivel de arte 3D o decoracion solicitada.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-[#381A27]">
            2. Citas, cambios y puntualidad
          </h2>
          <p className="mt-2">
            La direccion exacta del estudio privado en Cali se comparte al
            confirmar la cita. Si necesitas reprogramar, agradecemos avisar con
            anticipacion por WhatsApp para reasignar tu espacio.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-[#381A27]">
            3. Servicio a domicilio en Cali
          </h2>
          <p className="mt-2">
            El servicio a domicilio esta sujeto a disponibilidad de agenda y zona
            de cobertura en Cali. El valor del desplazamiento se informa al
            momento de la cotizacion.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-[#381A27]">
            4. Garantia del trabajo
          </h2>
          <p className="mt-2">
            Ofrecemos garantia de hasta 3 semanas en estructuras y esmaltados
            frente a desprendimientos prematuros no atribuibles a golpes o uso
            inadecuado, siguiendo las recomendaciones de cuidado entregadas al
            finalizar la cita.
          </p>
        </section>
      </div>
    </main>
  );
}
