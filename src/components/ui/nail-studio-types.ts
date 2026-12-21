export const HAND_MODEL_URL = '/models/hand-right.glb';

export type NailShapeId = 'almond' | 'coffin' | 'square' | 'oval';
export type NailLengthId = 'short' | 'medium' | 'long' | 'extralong';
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

export const HAND_POSE_LABELS = {
  showcase: 'Exhibición',
  straight: 'Recta',
  claw: 'Garras',
} as const satisfies Record<HandPoseId, string>;

export const NAIL_SHAPE_LABELS = {
  almond: 'Almendrada',
  coffin: 'Coffin',
  square: 'Cuadrada',
  oval: 'Ovalada',
} as const satisfies Record<NailShapeId, string>;

export const NAIL_LENGTH_LABELS = {
  short: 'Corto',
  medium: 'Medio',
  long: 'Largo',
  extralong: 'Extralargo',
} as const satisfies Record<NailLengthId, string>;

export const NAIL_FINISH_LABELS = {
  'cat-eye': 'Ojo de Gato',
  'chrome-oro': 'Chrome & Oro',
  french: 'French',
  'relieve-floral': 'Relieve Floral',
  'vino-espejo': 'Vino Espejo',
} as const satisfies Record<NailFinishId, string>;

export const NAIL_COLORS = [
  { id: 'blush-milk', label: 'Blush Milk', hex: '#F6E3EA' },
  { id: 'rosa-cuarzo', label: 'Rosa Cuarzo', hex: '#E99EB4' },
  { id: 'perla-champagne', label: 'Perla Champagne', hex: '#F1DCC8' },
  { id: 'nude-almendra', label: 'Nude Almendra', hex: '#D6AA91' },
  { id: 'rosa-antiguo', label: 'Rosa Antiguo', hex: '#BB7886' },
  { id: 'durazno-seda', label: 'Durazno Seda', hex: '#EEA28C' },
  { id: 'fucsia-aura', label: 'Fucsia Aura', hex: '#D94D86' },
  { id: 'rojo-rubi', label: 'Rojo Rubí', hex: '#BC1835' },
  { id: 'cereza-profundo', label: 'Cereza Profundo', hex: '#9A1F3D' },
  { id: 'vino-terciopelo', label: 'Vino Terciopelo', hex: '#6E2D40' },
  { id: 'chocolate-praline', label: 'Chocolate Praliné', hex: '#603A32' },
  { id: 'lavanda-pastel', label: 'Lavanda Pastel', hex: '#CDB8E6' },
  { id: 'ciruela-nocturna', label: 'Ciruela Nocturna', hex: '#502745' },
  { id: 'verde-esmeralda', label: 'Verde Esmeralda', hex: '#145448' },
  { id: 'azul-zafiro', label: 'Azul Zafiro', hex: '#233B68' },
  { id: 'negro-encaje', label: 'Negro Encaje', hex: '#26171F' },
] as const;
