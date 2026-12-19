import type { ServiceCategory, ServiceItem } from '../types/kathi';

export interface ServiceCategoryMeta {
  id: ServiceCategory;
  label: string;
  subtitle: string;
  description: string;
}

export const SERVICE_CATEGORIES: readonly ServiceCategoryMeta[] = [
  {
    id: 'esculpidas-gel',
    label: 'Esculpidas y Estructura en Gel',
    subtitle: 'Extensión, refuerzo y arquitectura a medida',
    description:
      'Estructuras ligeras, resistentes y personalizadas para lograr la longitud, curvatura y firmeza ideal con durabilidad de hasta 3 semanas.',
  },
  {
    id: 'esmaltado',
    label: 'Esmaltado y Color',
    subtitle: 'Brillo espejo y acabado impecable',
    description:
      'Preparación cuidadosa de cutícula e hidratación con productos seleccionados para un color uniforme, femenino y duradero.',
  },
  {
    id: 'mirada-belleza',
    label: 'Mirada y Cuidado Facial',
    subtitle: 'Armonía natural para tu rostro',
    description:
      'Diseño delicado de cejas, pestañas punto a punto y depilación suave con estrictos protocolos de higiene y confort.',
  },
] as const;

export const EDITORIAL_IMAGES = {
  domicilioCali: '/media/editorial/domicilio-cali.webp',
  domicilioCaliWidth: 1200,
  domicilioCaliHeight: 900,
  domicilioCaliAlt:
    'Maletín profesional de manicura a domicilio de Kathi Nails en Cali con lámpara, esmaltes en tonos rosa y herramientas esterilizadas sobre tela blush',
  logoKathi: '/media/brand/logo-kathi.webp',
  logoKathiDark: '/media/brand/logo-kathi-dark.webp',
  logoWidth: 415,
  logoHeight: 238,
  cejas: '/media/services/cejas.webp',
  pestanas: '/media/services/pestanas.webp',
  depilacion: '/media/services/depilacion.webp',
  ogImage: '/og-image.jpg',
} as const;

export const SERVICES: ServiceItem[] = [
  {
    id: 'acrilicas',
    name: 'Acrílicas',
    category: 'esculpidas-gel',
    categoryLabel: 'Esculpidas y Estructura en Gel',
    tagline: 'Extensión esculpida a tu medida con arte personalizado y resistencia superior',
    description:
      'Esculpimos cada uña desde cero adaptando el largo, la punta y el grosor a la anatomía de tus manos. Trabajamos con monómeros y polímeros de alta gama e higiene rigurosa para entregarte estructuras estilizadas, cómodas y con retención de hasta 3 semanas en óptimas condiciones.',
    benefits: [
      'Largo y forma personalizados: almendra, cuadrada, coffin u ovalada',
      'Preparación delicada de la lámina natural e instrumental higienizado',
      'Ideal para relieves florales esculpidos, encapsulados, french y efectos cromo',
      'Durabilidad garantizada de hasta 3 semanas con el cuidado recomendado',
    ],
    durationHint: 'Sesión dedicada y personalizada según nivel de diseño',
    image: '/media/portfolio/orquideas-3d-french-rosa-960.webp',
    imageWidth: 960,
    imageHeight: 960,
    imageAlt:
      'Uñas acrílicas cuadradas esculpidas por Kathi Nails con french rosa y flores orquídea en relieve artesanal con microperlas doradas',
    featured: true,
  },
  {
    id: 'press-on',
    name: 'Press on (Diseño incluido)',
    category: 'esculpidas-gel',
    categoryLabel: 'Esculpidas y Estructura en Gel',
    tagline: 'Tu set artesanal reutilizable hecho a la medida exacta de cada dedo',
    description:
      'Creamos sets personalizados con calidad de salón e incluimos el diseño artístico que sueñas: coquette, relieve artesanal, cat-eye o french. Son perfectas si deseas lucir uñas espectaculares en eventos especiales o cambiar de estilo en minutos sin comprometer tu rutina.',
    benefits: [
      'Toma de medidas personalizada para un ajuste natural y seguro',
      'Diseño artístico completo incluido con acabados en gel profesional',
      'Reutilizables múltiples veces cuidando tu uña natural',
      'Acabado firme, ligero y resistente al uso diario',
    ],
    durationHint: 'Elaboración artesanal por encargo a tu medida',
    image: '/media/portfolio/coquette-pastel-conejito-lazo-3d-960.webp',
    imageWidth: 960,
    imageHeight: 960,
    imageAlt:
      'Set de uñas almendradas rosa pastel estilo coquette con lazo translúcido, conejito en relieve artesanal y cristales aurora',
    featured: true,
  },
  {
    id: 'builder-gel',
    name: 'Builder gel',
    category: 'esculpidas-gel',
    categoryLabel: 'Esculpidas y Estructura en Gel',
    tagline: 'Estructura ligera, flexible y de apariencia ultranatural',
    description:
      'El gel de construcción aporta soporte y arquitectura impecable con una sensación liviana sobre tus manos. Es el favorito para acompañar el crecimiento de tu uña natural o realizar extensiones sutiles con un brillo cristalino que se mantiene intacto hasta por 3 semanas.',
    benefits: [
      'Sensación ultraligera con excelente resistencia frente a quiebres',
      'Nivelación luminosa que estiliza la superficie de la uña',
      'Sin olores fuertes durante la aplicación en estudio o domicilio',
      'Conserva brillo y estructura hasta por 3 semanas',
    ],
    durationHint: 'Aplicación detallada con nivelación anatómica',
    image: '/media/portfolio/ojo-de-gato-perla-oro-3d-960.webp',
    imageWidth: 960,
    imageHeight: 960,
    imageAlt:
      'Manicura en builder gel ovalada con efecto ojo de gato perlado, contornos en cromo dorado y flor metálica en relieve',
    featured: true,
  },
  {
    id: 'base-ruber',
    name: 'Base Ruber',
    category: 'esculpidas-gel',
    categoryLabel: 'Esculpidas y Estructura en Gel',
    tagline: 'Refuerzo flexible y nivelación protectora para uñas frágiles o quebradizas',
    description:
      'Diseñada para fortalecer uñas naturales delgadas que se doblan o descaman con facilidad. Su elasticidad acompaña el movimiento natural de la lámina evitando levantamientos, corrigiendo pequeñas irregularidades y prolongando tu manicura hasta por 3 semanas.',
    benefits: [
      'Aporta cuerpo y protección flexible a uñas naturales débiles',
      'Corrige estrías y desniveles dejando un acabado milky o nude sedoso',
      'Favorece el crecimiento saludable sin sensación pesada',
      'Adherencia superior de hasta 3 semanas sin desprendimientos',
    ],
    durationHint: 'Manicura de limpieza profunda más nivelación protectora',
    image: '/media/portfolio/milky-relieve-oro-estrellas-960.webp',
    imageWidth: 960,
    imageHeight: 960,
    imageAlt:
      'Uñas naturales reforzadas con base ruber en tono blanco lechoso con detalles en relieve dorado y destellos pintados a mano',
  },
  {
    id: 'semipermanente',
    name: 'Semipermanente',
    category: 'esmaltado',
    categoryLabel: 'Esmaltado y Color',
    tagline: 'Color intenso, secado inmediato y brillo intacto hasta por 3 semanas',
    description:
      'Iniciamos con una limpieza meticulosa y suave de cutículas con herramientas desinfectadas para que el esmalte selle a la perfección. Elige tonos lisos elegantes, french delicado o detalles artísticos con brillo espejo que no pierde intensidad con los días.',
    benefits: [
      'Secado inmediato en lámpara sin riesgo de marcas al terminar tu cita',
      'Brillo profundo y color uniforme hasta por 3 semanas',
      'Preparación cuidadosa que respeta la salud de tu lámina natural',
      'Amplia gama de tonos nudes, rosados, vino y efectos especiales',
    ],
    durationHint: 'Limpieza detallada, preparación suave y sellado en gel',
    image: '/media/portfolio/vino-cromo-dorado-lazos-960.webp',
    imageWidth: 960,
    imageHeight: 960,
    imageAlt:
      'Esmaltado semipermanente en tonos vino ciruela y rosa suave con lazos y marcos en cromo dorado de alto brillo',
    featured: true,
  },
  {
    id: 'tradicional-masglo-gel-evolution',
    name: 'Tradicional (Masglo Gel Evolution)',
    category: 'esmaltado',
    categoryLabel: 'Esmaltado y Color',
    tagline: 'La practicidad del esmaltado clásico con efecto gel y retiro sencillo',
    description:
      'Trabajamos con la línea Masglo Gel Evolution para brindarte un acabado brillante, parejo y de mayor duración que el esmalte convencional, sin necesidad de lámpara UV y con facilidad para retirar en casa cuando lo necesites.',
    benefits: [
      'Fórmula Masglo Gel Evolution de brillo intenso y secado ágil',
      'Limpieza, limado armónico e hidratación final de manos y cutículas',
      'Retiro práctico sin procesos abrasivos',
      'Ideal para quienes prefieren renovar su tono cada semana',
    ],
    durationHint: 'Cuidado clásico completo con acabado efecto gel',
    image: '/media/portfolio/french-blanco-clasico-almendra-960.webp',
    imageWidth: 960,
    imageHeight: 960,
    imageAlt:
      'Manicura clásica de acabado brillante con base rosa natural y sonrisa french blanca definida en uñas almendradas',
  },
  {
    id: 'diseno-de-cejas',
    name: 'Diseño de cejas (Cejas perfectas)',
    category: 'mirada-belleza',
    categoryLabel: 'Mirada y Cuidado Facial',
    tagline: 'Visagismo delicado que enmarca tu mirada respetando tu expresión natural',
    description:
      'Estudiamos las proporciones de tu rostro para definir el arco, inicio y final ideal de tus cejas sin adelgazarlas en exceso. Perfilamos con precisión, higiene absoluta y productos calmantes para que tu mirada luzca limpia, armoniosa y luminosa.',
    benefits: [
      'Mapeo facial personalizado acorde a tus facciones naturales',
      'Perfilado limpio y simétrico que conserva el grosor favorecedor',
      'Insumos descartables y cuidado calmante para pieles sensibles',
      'Acabado pulido que realza tu rostro desde el primer instante',
    ],
    durationHint: 'Diseño personalizado con enfoque en armonía natural',
    image: '/media/services/cejas.webp',
    imageWidth: 960,
    imageHeight: 720,
    imageAlt:
      'Fotografía editorial de cejas femeninas definidas y perfiladas con acabado natural en iluminación cálida de estudio',
  },
  {
    id: 'pestanas-punto-a-punto',
    name: 'Pestañas punto a punto',
    category: 'mirada-belleza',
    categoryLabel: 'Mirada y Cuidado Facial',
    tagline: 'Mirada expresiva, femenina y ligera desde que despiertas',
    description:
      'Aplicamos fibras suaves y livianas de forma individual cuidando el aislamiento y la dirección natural de tus pestañas. Logramos un efecto definido y elegante que abre la mirada sin pesadez ni exceso, ideal para verte arreglada todos los días.',
    benefits: [
      'Colocación cuidadosa fibra por fibra para una sensación cómoda y liviana',
      'Diseño adaptado a la forma de tu ojo: sutil, clásico o ligeramente rasgado',
      'Adhesivos e insumos seleccionados bajo estricta higiene ocular',
      'Ahorra tiempo en tu rutina diaria con una mirada fresca y definida',
    ],
    durationHint: 'Sesión relajante con aislamiento cuidadoso en estudio',
    image: '/media/services/pestanas.webp',
    imageWidth: 960,
    imageHeight: 720,
    imageAlt:
      'Primer plano editorial de pestañas punto a punto delicadas y definidas con iluminación suave rosa seda',
  },
  {
    id: 'depilacion-en-cera',
    name: 'Depilación en cera',
    category: 'mirada-belleza',
    categoryLabel: 'Mirada y Cuidado Facial',
    tagline: 'Piel suave, limpia y cuidada con cera tibia de baja irritación',
    description:
      'Realizamos depilación cuidadosa con cera de calidad profesional a temperatura controlada y espátulas individuales descartables. Preparamos y calmamos tu piel antes y después del procedimiento para brindarte suavidad duradera y total tranquilidad.',
    benefits: [
      'Uso estricto de insumos descartables e higiene en cada aplicación',
      'Cera suave que retira el vello desde la raíz cuidando la piel',
      'Preparación previa e hidratación calmante al finalizar',
      'Piel tersa y despejada por mucho más tiempo',
    ],
    durationHint: 'Atención ágil, higiénica y delicada con tu piel',
    image: '/media/services/depilacion.webp',
    imageWidth: 960,
    imageHeight: 720,
    imageAlt:
      'Perlas de cera rosada perlada en recipiente cerámico con espátula de madera sobre lino color blush en ambiente de estudio',
  },
];
