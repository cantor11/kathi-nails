import React, { useEffect, useRef, useState } from 'react';
import { X, MessageCircle } from 'lucide-react';
import { BRAND } from '../config/brand';
import type { BookingPreset } from '../types/kathi';
import {
  bookingFormSchema,
  buildWhatsAppUrl,
  getRemainingCooldownMs,
  markSubmitCooldown,
} from '../lib/whatsapp';
import { trackEvent } from '../lib/analytics';
import { playSfx } from '../lib/soundFx';

export interface BookingDrawerProps {
  open: boolean;
  preset: BookingPreset | null;
  onClose: () => void;
}

interface FieldErrors {
  nombre?: string;
  servicio?: string;
  modalidad?: string;
  horario?: string;
  notas?: string;
  form?: string;
}

export function BookingDrawer({ open, preset, onClose }: BookingDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const [nombre, setNombre] = useState('');
  const [servicio, setServicio] = useState<string>(BRAND.servicesList[0]);
  const [modalidad, setModalidad] = useState<(typeof BRAND.modalities)[number]>(
    BRAND.modalities[0],
  );
  const [horario, setHorario] = useState<string>(BRAND.scheduleHints[0]);
  const [notas, setNotas] = useState('');
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!open) return;
    if (!preset) {
      setNotas('');
      return;
    }
    if (
      preset.service &&
      (BRAND.servicesList as readonly string[]).includes(preset.service)
    ) {
      setServicio(preset.service);
    }
    if (preset.modality) {
      setModalidad(preset.modality);
    }
    setNotas(preset.notes ?? '');
  }, [open, preset]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleBackdropClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      const clickedOutside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;
      if (clickedOutside) {
        onClose();
      }
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});

    const remainingMs = getRemainingCooldownMs();
    if (remainingMs > 0) {
      const seconds = Math.ceil(remainingMs / 1000);
      setErrors({
        form: `Espera ${seconds}s antes de enviar otra solicitud.`,
      });
      return;
    }

    const parsed = bookingFormSchema.safeParse({
      nombre,
      servicio,
      modalidad,
      horario,
      notas,
      website,
    });

    if (!parsed.success) {
      const fieldErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FieldErrors | undefined;
        if (key && !fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    markSubmitCooldown();
    playSfx('confirm');
    trackEvent('whatsapp_booking_submit', {
      servicio: parsed.data.servicio,
      modalidad: parsed.data.modalidad,
    });

    const url = buildWhatsAppUrl(parsed.data);
    window.open(url, '_blank', 'noopener,noreferrer');
    onClose();
  };

  const inputCls =
    'w-full rounded-none border-b border-[#C27C92]/45 bg-transparent px-1 py-2.5 text-sm text-[#2A121C] placeholder:text-[#8E566C]/70 transition focus:border-[#6E2D40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="booking-drawer-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onClick={handleBackdropClick}
      {...({ closedby: 'any' } as Record<string, unknown>)}
      className="m-auto w-[min(100%-1.5rem,33rem)] rounded-2xl border border-[#E7A9BA]/35 bg-[#FAF3F5] p-0 text-[#2A121C] shadow-[0_32px_90px_-20px_rgba(24,8,15,0.65)] backdrop:bg-[#18080F]/72 backdrop:backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#C27C92]/25 px-6 py-5 sm:px-8">
        <div>
          <h2
            id="booking-drawer-title"
            className="font-display text-3xl font-medium italic text-[#2A121C] sm:text-4xl"
          >
            Agenda tu cita con Angie
          </h2>
          <p className="mt-1 text-xs text-[#7D4359]">
            Cotización personalizada sin precios fijos en Cali.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ventana de reserva"
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#C27C92]/35 text-[#381A27] transition hover:bg-[#381A27] hover:text-[#F7E4E9]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5 px-6 py-6 sm:px-8">
        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        <div>
          <label
            htmlFor="booking-nombre"
            className="block text-xs font-medium tracking-wide text-[#7D4359]"
          >
            Tu nombre
          </label>
          <input
            id="booking-nombre"
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Camila Torres"
            className={inputCls}
          />
          {errors.nombre && (
            <p className="mt-1.5 text-xs font-medium text-[#6E2D40]" role="alert">
              {errors.nombre}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="booking-servicio"
            className="block text-xs font-medium tracking-wide text-[#7D4359]"
          >
            Servicio de interés
          </label>
          <select
            id="booking-servicio"
            value={servicio}
            onChange={(e) => setServicio(e.target.value)}
            className={`${inputCls} cursor-pointer bg-[#FAF3F5]`}
          >
            {BRAND.servicesList.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {errors.servicio && (
            <p className="mt-1.5 text-xs font-medium text-[#6E2D40]" role="alert">
              {errors.servicio}
            </p>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="booking-modalidad"
              className="block text-xs font-medium tracking-wide text-[#7D4359]"
            >
              Modalidad
            </label>
            <select
              id="booking-modalidad"
              value={modalidad}
              onChange={(e) =>
                setModalidad(e.target.value as (typeof BRAND.modalities)[number])
              }
              className={`${inputCls} cursor-pointer bg-[#FAF3F5]`}
            >
              {BRAND.modalities.map((mod) => (
                <option key={mod} value={mod}>
                  {mod}
                </option>
              ))}
            </select>
            {errors.modalidad && (
              <p className="mt-1.5 text-xs font-medium text-[#6E2D40]" role="alert">
                {errors.modalidad}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="booking-horario"
              className="block text-xs font-medium tracking-wide text-[#7D4359]"
            >
              Horario preferido
            </label>
            <select
              id="booking-horario"
              value={horario}
              onChange={(e) => setHorario(e.target.value)}
              className={`${inputCls} cursor-pointer bg-[#FAF3F5]`}
            >
              {BRAND.scheduleHints.map((hint) => (
                <option key={hint} value={hint}>
                  {hint}
                </option>
              ))}
            </select>
            {errors.horario && (
              <p className="mt-1.5 text-xs font-medium text-[#6E2D40]" role="alert">
                {errors.horario}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="booking-notas"
            className="block text-xs font-medium tracking-wide text-[#7D4359]"
          >
            Detalles o diseño deseado (opcional)
          </label>
          <textarea
            id="booking-notas"
            rows={2}
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Cuéntanos largo, forma, colores o referencia."
            className={`${inputCls} resize-none`}
          />
          {errors.notas && (
            <p className="mt-1.5 text-xs font-medium text-[#6E2D40]" role="alert">
              {errors.notas}
            </p>
          )}
        </div>

        {errors.form && (
          <p
            className="border-l-2 border-[#6E2D40] bg-[#F7E4E9] px-3.5 py-2 text-xs font-medium text-[#6E2D40]"
            role="alert"
          >
            {errors.form}
          </p>
        )}

        <div className="pt-2">
          <button
            type="submit"
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#6E2D40] px-6 py-3.5 text-sm font-medium text-[#F7E4E9] transition hover:bg-[#381A27]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Cotizar y agendar por WhatsApp
          </button>
          <p className="mt-3 text-center text-xs text-[#7D4359]">
            Recibirás cotización exacta según tu diseño y disponibilidad en Cali.
          </p>
        </div>
      </form>
    </dialog>
  );
}
