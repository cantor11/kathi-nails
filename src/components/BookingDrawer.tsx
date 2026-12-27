import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { motion, type Variants } from 'motion/react';
import { BRAND } from '../config/brand';
import { trackEvent } from '../lib/analytics';
import { useMotionReduced } from '../lib/motionPreference';
import { playSfx } from '../lib/soundFx';
import {
  bookingFormSchema,
  buildWhatsAppUrl,
  getRemainingCooldownMs,
  markSubmitCooldown,
  NAME_LIMIT,
  NOTES_LIMIT,
} from '../lib/whatsapp';
import type { BookingPreset } from '../types/kathi';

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
  const wasOpenRef = useRef(false);
  const backdropPress = useRef(false);
  const reducedMotion = useMotionReduced();

  const [visible, setVisible] = useState(false);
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
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !wasOpenRef.current) {
      if (
        preset?.service &&
        (BRAND.servicesList as readonly string[]).includes(preset.service)
      ) {
        setServicio(preset.service);
      }
      if (preset?.modality) {
        setModalidad(preset.modality);
      }
      setNotas(preset?.notes ?? '');
      setErrors({});
      if (!dialog.open) dialog.showModal();
      setVisible(true);
      playSfx('open');
    } else if (!open && wasOpenRef.current) {
      setVisible(false);
      playSfx('close');
      if (reducedMotion && dialog.open) {
        dialog.close();
      }
    }

    wasOpenRef.current = open;
  }, [open, preset, reducedMotion]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open || !open) return;

    dialog.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors, open]);

  const cardVariants: Variants = {
    hidden: {
      opacity: 0,
      scale: reducedMotion ? 1 : 0.92,
      y: reducedMotion ? 0 : 24,
      transition: { duration: reducedMotion ? 0 : 0.18, ease: 'easeIn' },
    },
    shown: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: reducedMotion
        ? { duration: 0 }
        : {
            type: 'spring',
            stiffness: 340,
            damping: 28,
            mass: 0.78,
            opacity: { duration: 0.18 },
          },
    },
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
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
    'mt-1.5 block min-h-11 w-full rounded-xl border border-[#DAB4C3] bg-white/80 px-3 py-2.5 text-base sm:text-sm text-[#2A121C] placeholder:text-[#855B69] transition-colors focus:border-[#6E2D40] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#6E2D40] aria-invalid:border-[#9E183B]';

  return (
    <dialog
      ref={dialogRef}
      data-lenis-prevent=""
      aria-labelledby="booking-drawer-title"
      onCancel={(e) => {
        e.preventDefault();
        if (open) onClose();
      }}
      onClose={() => {
        if (wasOpenRef.current && !dialogRef.current?.open) onClose();
      }}
      {...({ closedby: 'any' } as Record<string, unknown>)}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-y-auto overscroll-contain border-0 bg-transparent p-0 text-[#2A121C] backdrop:bg-transparent"
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[#210C17]/75 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: visible ? 1 : 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.2 }}
      />

      <div
        className="relative grid min-h-full place-items-center p-3 sm:p-6"
        onPointerDown={(event) => {
          backdropPress.current = event.target === event.currentTarget;
        }}
        onPointerCancel={() => {
          backdropPress.current = false;
        }}
        onClick={(event) => {
          const outside =
            backdropPress.current && event.target === event.currentTarget;
          backdropPress.current = false;
          if (open && outside) onClose();
        }}
      >
        <motion.div
          className="dialog-surface relative max-h-[calc(100dvh-1.5rem)] w-full min-w-0 max-w-[33rem] overflow-y-auto overscroll-contain scroll-pt-28 shadow-[0_24px_80px_-18px_#18080fb3] sm:max-h-[calc(100dvh-3rem)]"
          initial="hidden"
          animate={visible ? 'shown' : 'hidden'}
          variants={cardVariants}
          onAnimationComplete={(state) => {
            const dialog = dialogRef.current;
            if (state === 'hidden' && !wasOpenRef.current && dialog?.open) {
              dialog.close();
            }
          }}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[#C27C92]/20 bg-gradient-to-r from-[#FFF9FB] to-[#F9DCE6] px-5 py-4 sm:px-7 sm:py-5">
            <div>
              <p className="studio-kicker text-xs font-semibold text-[#80364E]">{BRAND.name} · Cali</p>
              <h2
                id="booking-drawer-title"
                className="mt-1 font-display text-3xl font-medium leading-tight tracking-tight text-[#381A27] sm:text-4xl"
              >
                Agenda <em className="text-[#80364E]">tu cita</em>
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana de reserva"
              className="dialog-control"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-3.5 px-5 pt-4 pb-5 sm:space-y-4 sm:px-7 sm:py-6"
          >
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
                maxLength={NAME_LIMIT}
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Camila Torres"
                aria-invalid={Boolean(errors.nombre)}
                aria-describedby={
                  errors.nombre ? 'booking-nombre-error' : undefined
                }
                className={inputCls}
              />
              {errors.nombre && (
                <p
                  id="booking-nombre-error"
                  className="mt-1.5 text-xs font-medium text-[#6E2D40]"
                  role="alert"
                >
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
                aria-invalid={Boolean(errors.servicio)}
                aria-describedby={
                  errors.servicio ? 'booking-servicio-error' : undefined
                }
                className={`${inputCls} cursor-pointer`}
              >
                {BRAND.servicesList.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {errors.servicio && (
                <p
                  id="booking-servicio-error"
                  className="mt-1.5 text-xs font-medium text-[#6E2D40]"
                  role="alert"
                >
                  {errors.servicio}
                </p>
              )}
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
              <div>
                <label
                  htmlFor="booking-modalidad"
                  className="block text-xs font-medium tracking-wide text-[#7D4359]"
                >
                  Modalidad (Solo Cali)
                </label>
                <select
                  id="booking-modalidad"
                  value={modalidad}
                  onChange={(e) =>
                    setModalidad(
                      e.target.value as (typeof BRAND.modalities)[number],
                    )
                  }
                  aria-invalid={Boolean(errors.modalidad)}
                  aria-describedby={
                    errors.modalidad ? 'booking-modalidad-error' : undefined
                  }
                  className={`${inputCls} cursor-pointer`}
                >
                  {BRAND.modalities.map((mod) => (
                    <option key={mod} value={mod}>
                      {mod}
                    </option>
                  ))}
                </select>
                {errors.modalidad && (
                  <p
                    id="booking-modalidad-error"
                    className="mt-1.5 text-xs font-medium text-[#6E2D40]"
                    role="alert"
                  >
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
                  aria-invalid={Boolean(errors.horario)}
                  aria-describedby={
                    errors.horario ? 'booking-horario-error' : undefined
                  }
                  className={`${inputCls} cursor-pointer`}
                >
                  {BRAND.scheduleHints.map((hint) => (
                    <option key={hint} value={hint}>
                      {hint}
                    </option>
                  ))}
                </select>
                {errors.horario && (
                  <p
                    id="booking-horario-error"
                    className="mt-1.5 text-xs font-medium text-[#6E2D40]"
                    role="alert"
                  >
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
                maxLength={NOTES_LIMIT}
                rows={preset?.notes ? 4 : 2}
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Cuéntanos largo, forma, colores o referencia."
                aria-invalid={Boolean(errors.notas)}
                aria-describedby={
                  errors.notas ? 'booking-notas-error' : undefined
                }
                className={`${inputCls} field-sizing-content min-h-[4.5rem] max-h-40 resize-none`}
              />
              {errors.notas && (
                <p
                  id="booking-notas-error"
                  className="mt-1.5 text-xs font-medium text-[#6E2D40]"
                  role="alert"
                >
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

            <div className="border-t border-[#D7A9BC]/55 pt-4">
              <p className="mb-3 text-center text-xs leading-relaxed text-[#7D4359]">
                Te confirmamos el precio y la disponibilidad por WhatsApp.
              </p>
              <button
                type="submit"
                className="cta cta--wine inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#6E2D40] px-3.5 py-3.5 text-sm font-semibold text-[#FFF7FA] max-[360px]:text-xs sm:px-6"
              >
                <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                Cotizar y agendar por WhatsApp
              </button>

              <div className="mt-4 text-center">
                {/* brand.ts exposes the WhatsApp phone as whatsappDigits. */}
                <a
                  href={`https://wa.me/${BRAND.whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    playSfx('tap');
                    trackEvent('whatsapp_direct_click', {
                      location: 'booking_drawer',
                    });
                  }}
                  className="inline-block text-xs font-medium text-[#6E2D40] underline decoration-[#9B5B72] underline-offset-4 transition-colors hover:text-[#2A121C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E2D40]"
                >
                  Escribir por WhatsApp sin mensaje previo
                </a>
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </dialog>
  );
}
