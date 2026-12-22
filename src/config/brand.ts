export const SITE_URL =
  import.meta.env.VITE_SITE_URL || 'https://kathi-nails.vercel.app';

export const BRAND = {
  name: 'Kathi Nails',
  owner: 'Angie Diaz',
  city: 'Cali, Colombia',
  address: 'Cra. 44A #47-06, tercer piso, República de Israel, Cali',
  mapsUrl: 'https://maps.app.goo.gl/k7H7ivi9zU12V43bA',
  directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=3.4028802%2C-76.5104369&destination_place_id=ChIJqxcHRUGhMI4R95Ch-Rw3_dE',
  coordinates: { lat: 3.4028802, lng: -76.5104369 },
  whatsappDigits: '573043546295',
  whatsappDisplay: '+57 304 354 6295',
  whatsappUrl: 'https://wa.me/573043546295',
  email: 'kathi.nail.159@gmail.com',
  socials: {
    instagram: {
      label: 'Instagram',
      handle: '@kathi_nails__',
      url: 'https://www.instagram.com/kathi_nails__/',
    },
    tiktok: {
      label: 'TikTok',
      handle: '@kathi_nails_',
      url: 'https://www.tiktok.com/@kathi_nails_',
    },
    facebook: {
      label: 'Facebook',
      handle: 'Kathi Nails',
      url: 'https://www.facebook.com/1143276175526682',
    },
    threads: {
      label: 'Threads',
      handle: '@kathi_nails__',
      url: 'https://www.threads.net/@kathi_nails__',
    },
  },
  servicesList: [
    'Acrílicas',
    'Press on (Diseño incluido)',
    'Builder gel',
    'Semipermanente',
    'Tradicional (Masglo Gel Evolution)',
    'Diseño de cejas (Cejas perfectas)',
    'Depilación en cera',
    'Pestañas punto a punto',
    'Base Ruber',
  ] as const,
  modalities: [
    'Estudio privado en Cali',
    'Servicio a domicilio en Cali',
  ] as const,
  scheduleHints: ['Mañana', 'Tarde', 'Fin de semana', 'Por definir'] as const,
} as const;
