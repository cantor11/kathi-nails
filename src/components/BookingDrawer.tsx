import React, { useEffect, useRef, useState } from 'react';
import { X, MessageCircle, Sparkles } from 'lucide-react';
import { BRAND } from '../config/brand';
import type { BookingPreset } from '../types/kathi';
import {
  bookingFormSchema,
  buildWhatsAppUrl,
  getRemainingCooldownMs,
  markSubmitCooldown,
} from '../lib/whatsapp';
import { trackEvent } from '../lib/analytics';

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
    if (!preset) return;
    if (
      preset.service &&
      (BRAND.servicesList as readonly string[]).includes(preset.service)
    ) {
      setServicio(preset.service);
    }
    if (preset.modality) {
      setModalidad(preset.modality);
    }
    if (preset.notes !== undefined) {
      setNotas(preset.notes);
    }
  }, [preset]);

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
    trackEvent('whatsapp_booking_submit', {
      servicio: parsed.data.servicio,
      modalidad: parsed.data.modalidad,
    });

    const url = buildWhatsAppUrl(parsed.data);
    window.open(url, '_blank', 'noopener,noreferrer');
    onClose();
  };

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
      className="m-auto w-[min(100%-1.5rem,34rem)] rounded-3xl border border-[#C27C92]/35 bg-[#FFF9FB] p-0 text-[#381A27] shadow-[0_24px_60px_-15px_rgba(56,26,39,0.28)] backdrop:bg-[#381A27]/55 backdrop:backdrop-blur-xs"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#E7A9BA]/40 px-6 py-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#98546D]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Cotizacion personalizada
          </span>
          <h2
            id="booking-drawer-title"
            className="mt-1 font-display text-2xl font-semibold text-[#381A27] sm:text-3xl"
          >
            Agenda tu cita con Angie
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ventana de reserva"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C27C92]/40 bg-[#F7E4E9] text-[#381A27] transition hover:bg-[#E7A9BA]/45"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4 px-6 py-5">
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
            className="mb-1.5 block text-sm font-medium text-[#381A27]"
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
            className="w-full rounded-xl border border-[#C27C92]/45 bg-white px-3.5 py-2.5 text-sm text-[#381A27] placeholder:text-[#98546D]/65 focus:border-[#6E2D40] focus:outline-none"
          />
          {errors.nombre && (
            <p className="mt-1 text-xs font-medium text-[#6E2D40]" role="alert">
              {errors.nombre}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="booking-servicio"
            className="mb-1.5 block text-sm font-medium text-[#381A27]"
          >
            Servicio de interes
          </label>
          <select
            id="booking-servicio"
            value={servicio}
            onChange={(e) => setServicio(e.target.value)}
            className="w-full rounded-xl border border-[#C27C92]/45 bg-white px-3.5 py-2.5 text-sm text-[#381A27] focus:border-[#6E2D40] focus:outline-none"
          >
            {BRAND.servicesList.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {errors.servicio && (
            <p className="mt-1 text-xs font-medium text-[#6E2D40]" role="alert">
              {errors.servicio}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="booking-modalidad"
              className="mb-1.5 block text-sm font-medium text-[#381A27]"
            >
              Modalidad
            </label>
            <select
              id="booking-modalidad"
              value={modalidad}
              onChange={(e) =>
                setModalidad(
                  e.target.value as (typeof BRAND.modalities)[number],
                )
              }
              className="w-full rounded-xl border border-[#C27C92]/45 bg-white px-3.5 py-2.5 text-sm text-[#381A27] focus:border-[#6E2D40] focus:outline-none"
            >
              {BRAND.modalities.map((mod) => (
                <option key={mod} value={mod}>
                  {mod}
                </option>
              ))}
            </select>
            {errors.modalidad && (
              <p className="mt-1 text-xs font-medium text-[#6E2D40]" role="alert">
                {errors.modalidad}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="booking-horario"
              className="mb-1.5 block text-sm font-medium text-[#381A27]"
            >
              Horario preferido
            </label>
            <select
              id="booking-horario"
              value={horario}
              onChange={(e) => setHorario(e.target.value)}
              className="w-full rounded-xl border border-[#C27C92]/45 bg-white px-3.5 py-2.5 text-sm text-[#381A27] focus:border-[#6E2D40] focus:outline-none"
            >
              {BRAND.scheduleHints.map((hint) => (
                <option key={hint} value={hint}>
                  {hint}
                </option>
              ))}
            </select>
            {errors.horario && (
              <p className="mt-1 text-xs font-medium text-[#6E2D40]" role="alert">
                {errors.horario}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="booking-notas"
            className="mb-1.5 block text-sm font-medium text-[#381A27]"
          >
            Detalles o diseño deseado (opcional)
          </label>
          <textarea
            id="booking-notas"
            rows={3}
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Cuéntanos largo, forma, colores o si tienes referencia."
            className="w-full resize-none rounded-xl border border-[#C27C92]/45 bg-white px-3.5 py-2.5 text-sm text-[#381A27] placeholder:text-[#98546D]/65 focus:border-[#6E2D40] focus:outline-none"
          />
          {errors.notas && (
            <p className="mt-1 text-xs font-medium text-[#6E2D40]" role="alert">
              {errors.notas}
            </p>
          )}
        </div>

        {errors.form && (
          <p
            className="rounded-xl bg-[#F7E4E9] px-3.5 py-2 text-xs font-medium text-[#6E2D40]"
            role="alert"
          >
            {errors.form}
          </p>
        )}

        <div className="pt-1">
          <button
            type="submit"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#6E2D40] px-6 py-3 text-sm font-semibold text-[#F7E4E9] shadow-[0_10px_28px_-10px_rgba(110,45,64,0.55)] transition hover:bg-[#381A27]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Cotizar y agendar por WhatsApp
          </button>
          <p className="mt-2.5 text-center text-xs text-[#98546D]">
            Sin precios fijos: recibiras cotizacion exacta segun tu diseño y disponibilidad en Cali.
          </p>
        </div>
      </form>
    </dialog>
  );
}
