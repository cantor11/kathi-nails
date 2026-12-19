export type ServiceCategory = 'esculpidas-gel' | 'esmaltado' | 'mirada-belleza';

export interface ServiceItem {
  id: string;
  name: string;
  category: ServiceCategory;
  categoryLabel: string;
  tagline: string;
  description: string;
  benefits: string[];
  durationHint: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  imageAlt: string;
  featured?: boolean;
}

export type PortfolioCategory = '3d-floral' | 'chrome-gold' | 'coquette-arte' | 'reels';

export interface PortfolioItem {
  id: string;
  type: 'image' | 'video';
  category: PortfolioCategory;
  categoryLabel: string;
  title: string;
  styleTag: string;
  alt: string;
  src480?: string;
  src960?: string;
  src?: string;
  poster?: string;
  width: number;
  height: number;
  featuredHero?: boolean;
}

export interface BookingPreset {
  service?: string;
  notes?: string;
  modality?: 'Estudio privado en Cali' | 'Servicio a domicilio en Cali';
}

export interface BookingFormValues {
  nombre: string;
  servicio: string;
  modalidad: 'Estudio privado en Cali' | 'Servicio a domicilio en Cali';
  horario: string;
  notas?: string;
  website?: string;
}
