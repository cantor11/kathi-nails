import { z } from 'zod';
import { BRAND } from '../config/brand';

// Avoid dynamic code generation under the site's script policy.
z.config({ jitless: true });

const COOLDOWN_KEY = 'kathi_wa_last_submit';
const COOLDOWN_MS = 5000;
export const NAME_LIMIT = 80;
export const NOTES_LIMIT = 400;

const bookingText = z.string().transform(sanitizeText);

export const bookingFormSchema = z.object({
  nombre: bookingText.pipe(z.string()
    .min(2, 'Ingresa tu nombre para personalizar la cotización.')
    .max(NAME_LIMIT, 'El nombre es demasiado largo.')),
  servicio: z.enum(BRAND.servicesList, {
    error: 'Selecciona un servicio válido.',
  }),
  modalidad: z.enum(BRAND.modalities, {
    error: 'Selecciona una modalidad.',
  }),
  horario: z.enum(BRAND.scheduleHints, { error: 'Selecciona un horario válido.' }),
  notas: bookingText.pipe(z.string().max(NOTES_LIMIT, 'Las notas no pueden superar 400 caracteres.')).default(''),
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
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
    .replace(/[\u061C\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/[\uD800-\uDFFF]/gu, '\uFFFD')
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
  const { nombre, servicio, modalidad, horario, notas } = data;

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
