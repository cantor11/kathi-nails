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
    subtitle: 'Extension, refuerzo y arquitectura a medida',
    description:
      'Estructuras ligeras, resistentes y personalizadas para lograr la longitud, curvatura y firmeza ideal con durabilidad de hasta 3 semanas.',
  },
  {
    id: 'esmaltado',
    label: 'Esmaltado y Color',
    subtitle: 'Brillo espejo y acabado impecable',
    description:
      'Preparacion cuidadosa de cuticula e hidratacion con productos seleccionados para un color uniforme, femenino y duradero.',
  },
  {
    id: 'mirada-belleza',
    label: 'Mirada y Cuidado Facial',
    subtitle: 'Armonia natural para tu rostro',
    description:
      'Diseno delicado de cejas, pestanas punto a punto y depilacion suave con estrictos protocolos de higiene y confort.',
  },
] as const;

export const EDITORIAL_IMAGES = {
  domicilioCali: '/media/editorial/domicilio-cali.webp',
  domicilioCaliWidth: 1200,
  domicilioCaliHeight: 900,
  domicilioCaliAlt:
    'Maletin profesional de manicura a domicilio de Kathi Nails en Cali con lampara, esmaltes en tonos rosa y herramientas esterilizadas sobre tela blush',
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
    tagline: 'Extension esculpida a tu medida con arte personalizado y resistencia superior',
    description:
      'Esculpimos cada una desde cero adaptando el largo, la punta y el grosor a la anatomia de tus manos. Trabajamos con monomeros y polimeros de alta gama e higiene rigurosa para entregarte estructuras estilizadas, comodas y con retencion de hasta 3 semanas en optimas condiciones.',
    benefits: [
      'Largo y forma personalizados: almendra, cuadrada, coffin o ovalada',
      'Preparacion delicada de la lamina natural e instrumental higienizado',
      'Ideal para relieves florales 3D, encapsulados, french y efectos cromo',
      'Durabilidad garantizada de hasta 3 semanas con el cuidado recomendado',
    ],
    durationHint: 'Sesion dedicada y personalizada segun nivel de diseno',
    image: '/media/portfolio/orquideas-3d-french-rosa-960.webp',
    imageWidth: 960,
    imageHeight: 960,
    imageAlt:
      'Unas acrilicas cuadradas esculpidas por Kathi Nails con french rosa y flores orquidea en relieve 3D con microperlas doradas',
    featured: true,
  },
  {
    id: 'press-on',
    name: 'Press on (Diseño incluido)',
    category: 'esculpidas-gel',
    categoryLabel: 'Esculpidas y Estructura en Gel',
    tagline: 'Tu set artesanal reutilizable hecho a la medida exacta de cada dedo',
    description:
      'Creamos sets personalizados con calidad de salon e incluimos el diseno artistico que suenas: coquette, relieve 3D, cat-eye o french. Son perfectas si deseas lucir unas espectaculares en eventos especiales o cambiar de estilo en minutos sin comprometer tu rutina.',
    benefits: [
      'Toma de medidas personalizada para un ajuste natural y seguro',
      'Diseno artistico completo incluido con acabados en gel profesional',
      'Reutilizables multiples veces cuidando tu una natural',
      'Acabado firme, ligero y resistente al uso diario',
    ],
    durationHint: 'Elaboracion artesanal por encargo a tu medida',
    image: '/media/portfolio/coquette-pastel-conejito-lazo-3d-960.webp',
    imageWidth: 960,
    imageHeight: 960,
    imageAlt:
      'Set de unas almendradas rosa pastel estilo coquette con lazo translúcido, conejito en relieve 3D y cristales aurora',
    featured: true,
  },
  {
    id: 'builder-gel',
    name: 'Builder gel',
    category: 'esculpidas-gel',
    categoryLabel: 'Esculpidas y Estructura en Gel',
    tagline: 'Estructura ligera, flexible y de apariencia ultranatural',
    description:
      'El gel de construccion aporta soporte y arquitectura impecable con una sensacion liviana sobre tus manos. Es el favorito para acompanar el crecimiento de tu una natural o realizar extensiones sutiles con un brillo cristalino que se mantiene intacto hasta por 3 semanas.',
    benefits: [
      'Sensacion ultraligera con excelente resistencia frente a quiebres',
      'Nivelacion luminosa que estiliza la superficie de la una',
      'Sin olores fuertes durante la aplicacion en estudio o domicilio',
      'Conserva brillo y estructura hasta por 3 semanas',
    ],
    durationHint: 'Aplicacion detallada con nivelacion anatomica',
    image: '/media/portfolio/ojo-de-gato-perla-oro-3d-960.webp',
    imageWidth: 960,
    imageHeight: 960,
    imageAlt:
      'Manicura en builder gel ovalada con efecto ojo de gato perlado, contornos en cromo dorado y flor metalica en relieve',
    featured: true,
  },
  {
    id: 'base-ruber',
    name: 'Base Ruber',
    category: 'esculpidas-gel',
    categoryLabel: 'Esculpidas y Estructura en Gel',
    tagline: 'Refuerzo flexible y nivelacion protectora para unas fragiles o quebradizas',
    description:
      'Disenada para fortalecer unas naturales delgadas que se doblan o descaman con facilidad. Su elasticidad acompana el movimiento natural de la lamina evitando levantamientos, corrigiendo pequenas irregularidades y prolongando tu manicura hasta por 3 semanas.',
    benefits: [
      'Aporta cuerpo y proteccion flexible a unas naturales debiles',
      'Corrige estrias y desniveles dejando un acabado milky o nude sedoso',
      'Favorece el crecimiento saludable sin sensacion pesada',
      'Adherencia superior de hasta 3 semanas sin desprendimientos',
    ],
    durationHint: 'Manicura de limpieza profunda mas nivelacion protectora',
    image: '/media/portfolio/milky-relieve-oro-estrellas-960.webp',
    imageWidth: 960,
    imageHeight: 960,
    imageAlt:
      'Unas naturales reforzadas con base ruber en tono blanco lechoso con detalles en relieve dorado y destellos pintados a mano',
  },
  {
    id: 'semipermanente',
    name: 'Semipermanente',
    category: 'esmaltado',
    categoryLabel: 'Esmaltado y Color',
    tagline: 'Color intenso, secado inmediato y brillo intacto hasta por 3 semanas',
    description:
      'Iniciamos con una limpieza meticulosa y suave de cuticulas con herramientas desinfectadas para que el esmalte selle a la perfeccion. Elige tonos lisos elegantes, french delicado o detalles artisticos con brillo espejo que no pierde intensidad con los dias.',
    benefits: [
      'Secado inmediato en lampara sin riesgo de marcas al terminar tu cita',
      'Brillo profundo y color uniforme hasta por 3 semanas',
      'Preparacion cuidadosa que respeta la salud de tu lamina natural',
      'Amplia gama de tonos nudes, rosados, vino y efectos especiales',
    ],
    durationHint: 'Limpieza detallada, preparacion suave y sellado en gel',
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
    tagline: 'La practicidad del esmaltado clasico con efecto gel y retiro sencillo',
    description:
      'Trabajamos con la linea Masglo Gel Evolution para brindarte un acabado brillante, parejo y de mayor duracion que el esmalte convencional, sin necesidad de lampara UV y con facilidad para retirar en casa cuando lo necesites.',
    benefits: [
      'Formula Masglo Gel Evolution de brillo intenso y secado agil',
      'Limpieza, limado armonico e hidratacion final de manos y cuticulas',
      'Retiro practico sin procesos abrasivos',
      'Ideal para quienes prefieren renovar su tono cada semana',
    ],
    durationHint: 'Cuidado clasico completo con acabado efecto gel',
    image: '/media/portfolio/french-blanco-clasico-almendra-960.webp',
    imageWidth: 960,
    imageHeight: 960,
    imageAlt:
      'Manicura clasica de acabado brillante con base rosa natural y sonrisa french blanca definida en unas almendradas',
  },
  {
    id: 'diseno-de-cejas',
    name: 'Diseño de cejas (Cejas perfectas)',
    category: 'mirada-belleza',
    categoryLabel: 'Mirada y Cuidado Facial',
    tagline: 'Visagismo delicado que enmarca tu mirada respetando tu expresion natural',
    description:
      'Estudiamos las proporciones de tu rostro para definir el arco, inicio y final ideal de tus cejas sin adelgazarlas en exceso. Perfilamos con precision, higiene absoluta y productos calmantes para que tu mirada luzca limpia, armoniosa y luminosa.',
    benefits: [
      'Mapeo facial personalizado acorde a tus facciones naturales',
      'Perfilado limpio y simetrico que conserva el grosor favorecedor',
      'Insumos descartables y cuidado calmante para pieles sensibles',
      'Acabado pulido que realza tu rostro desde el primer instante',
    ],
    durationHint: 'Diseno personalizado con enfoque en armonia natural',
    image: '/media/services/cejas.webp',
    imageWidth: 960,
    imageHeight: 720,
    imageAlt:
      'Fotografia editorial de cejas femeninas definidas y perfiladas con acabado natural en iluminacion calida de estudio',
  },
  {
    id: 'pestanas-punto-a-punto',
    name: 'Pestañas punto a punto',
    category: 'mirada-belleza',
    categoryLabel: 'Mirada y Cuidado Facial',
    tagline: 'Mirada expresiva, femenina y ligera desde que despiertas',
    description:
      'Aplicamos fibras suaves y livianas de forma individual cuidando el aislamiento y la direccion natural de tus pestanas. Logramos un efecto definido y elegante que abre la mirada sin pesadez ni exceso, ideal para verte arreglada todos los dias.',
    benefits: [
      'Colocacion cuidadosa fibra por fibra para una sensacion comoda y liviana',
      'Diseno adaptado a la forma de tu ojo: sutil, clasico o ligeramente rasgado',
      'Adhesivos e insumos seleccionados bajo estricta higiene ocular',
      'Ahorra tiempo en tu rutina diaria con una mirada fresca y definida',
    ],
    durationHint: 'Sesion relajante con aislamiento cuidadoso en estudio',
    image: '/media/services/pestanas.webp',
    imageWidth: 960,
    imageHeight: 720,
    imageAlt:
      'Primer plano editorial de pestanas punto a punto delicadas y definidas con iluminacion suave rosa seda',
  },
  {
    id: 'depilacion-en-cera',
    name: 'Depilación en cera',
    category: 'mirada-belleza',
    categoryLabel: 'Mirada y Cuidado Facial',
    tagline: 'Piel suave, limpia y cuidada con cera tibia de baja irritacion',
    description:
      'Realizamos depilacion cuidadosa con cera de calidad profesional a temperatura controlada y espatulas individuales descartables. Preparamos y calmamos tu piel antes y despues del procedimiento para brindarte suavidad duradera y total tranquilidad.',
    benefits: [
      'Uso estricto de insumos descartables e higiene en cada aplicacion',
      'Cera suave que retira el vello desde la raiz cuidando la piel',
      'Preparacion previa e hidratacion calmante al finalizar',
      'Piel tersa y despejada por mucho mas tiempo',
    ],
    durationHint: 'Atencion agil, higienica y delicada con tu piel',
    image: '/media/services/depilacion.webp',
    imageWidth: 960,
    imageHeight: 720,
    imageAlt:
      'Perlas de cera rosada perlada en recipiente ceramico con espatula de madera sobre lino color blush en ambiente de estudio',
  },
];
