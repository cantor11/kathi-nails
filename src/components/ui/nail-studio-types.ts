export type NailShapeId = 'almond' | 'coffin' | 'square' | 'oval';
export type NailLengthId = 'short' | 'medium' | 'long';
export type NailFinishId =
  | 'cat-eye'
  | 'chrome-oro'
  | 'french'
  | 'relieve-floral'
  | 'vino-espejo';
export type HandPoseId = 'showcase' | 'straight' | 'claw';

export type NailStudio3DProps = {
  shape: NailShapeId;
  length: NailLengthId;
  finish: NailFinishId;
  colorHex: string;
  pose: HandPoseId;
  lightAngle: number;
  zoom: number;
  resetSignal: number;
  className?: string;
};

export const NAIL_COLORS = [
  { id: 'blush-milk', label: 'Blush Milk', hex: '#F6E3EA' },
  { id: 'rosa-cuarzo', label: 'Rosa Cuarzo', hex: '#E99EB4' },
  { id: 'vino-terciopelo', label: 'Vino Terciopelo', hex: '#6E2D40' },
  { id: 'cereza-profundo', label: 'Cereza Profundo', hex: '#9A1F3D' },
  { id: 'perla-champagne', label: 'Perla Champagne', hex: '#F1DCC8' },
  { id: 'fucsia-aura', label: 'Fucsia Aura', hex: '#D94D86' },
  { id: 'lavanda-pastel', label: 'Lavanda Pastel', hex: '#CDB8E6' },
  { id: 'negro-encaje', label: 'Negro Encaje', hex: '#26171F' },
] as const;
