import { z } from 'zod';
import { BRAND } from '../config/brand';

const COOLDOWN_KEY = 'kathi_wa_last_submit';
const COOLDOWN_MS = 5000;

export const bookingFormSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, 'Ingresa tu nombre para personalizar la cotización.')
    .max(80, 'El nombre es demasiado largo.'),
  servicio: z.enum(BRAND.servicesList, {
    errorMap: () => ({ message: 'Selecciona un servicio válido.' }),
  }),
  modalidad: z.enum(BRAND.modalities, {
    errorMap: () => ({ message: 'Selecciona una modalidad.' }),
  }),
  horario: z
    .string()
    .trim()
    .min(2, 'Indica una preferencia de horario.')
    .max(60, 'El horario es demasiado largo.'),
  notas: z
    .string()
    .trim()
    .max(400, 'Las notas no pueden superar 400 caracteres.')
    .optional()
    .default(''),
  website: z
    .string()
    .max(0, 'Solicitud no válida.')
    .optional()
    .default(''),
});

export type BookingSchemaInput = z.input<typeof bookingFormSchema>;
export type BookingSchemaOutput = z.output<typeof bookingFormSchema>;

export function sanitizeText(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getRemainingCooldownMs(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(COOLDOWN_KEY);
    if (!raw) return 0;
    const elapsed = Date.now() - Number(raw);
    return elapsed < COOLDOWN_MS ? COOLDOWN_MS - elapsed : 0;
  } catch {
    return 0;
  }
}

export function markSubmitCooldown(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function buildWhatsAppUrl(data: BookingSchemaOutput): string {
  const nombre = sanitizeText(data.nombre);
  const servicio = sanitizeText(data.servicio);
  const modalidad = sanitizeText(data.modalidad);
  const horario = sanitizeText(data.horario);
  const notas = data.notas ? sanitizeText(data.notas) : '';

  const lines = [
    `Hola, ${BRAND.name}. Soy ${nombre}.`,
    `Me gustaría cotizar y agendar: ${servicio}.`,
    `Modalidad: ${modalidad}.`,
    `Horario preferido: ${horario}.`,
  ];

  if (notas) {
    lines.push(`Notas: ${notas}`);
  }

  const encoded = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${BRAND.whatsappDigits}?text=${encoded}`;
}
