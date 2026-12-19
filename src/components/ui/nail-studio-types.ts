export type NailShapeId = 'almond' | 'coffin' | 'square' | 'oval';
export type NailLengthId = 'short' | 'medium' | 'long';
export type NailFinishId =
  | 'cat-eye'
  | 'chrome-oro'
  | 'french'
  | 'relieve-floral'
  | 'vino-espejo';

export interface NailColorOption {
  id: string;
  label: string;
  hex: string;
}

export const NAIL_COLORS: readonly NailColorOption[] = [
  { id: 'blush-milk', label: 'Blush Milk', hex: '#F4C9D6' },
  { id: 'rose-quartz', label: 'Rosa Cuarzo', hex: '#DF95AE' },
  { id: 'vino-terciopelo', label: 'Vino Terciopelo', hex: '#6E2D40' },
  { id: 'cereza-profundo', label: 'Cereza Profundo', hex: '#4B1528' },
  { id: 'perla-champagne', label: 'Perla Champagne', hex: '#ECD9C6' },
  { id: 'fucsia-aura', label: 'Fucsia Aura', hex: '#C64878' },
  { id: 'lavanda-pastel', label: 'Lavanda Pastel', hex: '#CBB4DE' },
  { id: 'negro-encaje', label: 'Negro Encaje', hex: '#261822' },
] as const;

export interface NailStudio3DProps {
  shape: NailShapeId;
  length: NailLengthId;
  finish: NailFinishId;
  colorHex: string;
  lightAngle: number;
  zoom: number;
  resetSignal: number;
  className?: string;
}
