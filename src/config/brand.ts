export const SITE_URL =
  import.meta.env.VITE_SITE_URL || 'https://kathi-nails.vercel.app';

export const BRAND = {
  name: 'Kathi Nails',
  owner: 'Angie Diaz',
  city: 'Cali, Colombia',
  address: 'Cra. 44A #47-06, tercer piso, República de Israel, Cali',
  mapsUrl: 'https://maps.app.goo.gl/k7H7ivi9zU12V43bA',
  directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=3.4028802%2C-76.5104369&destination_place_id=ChIJqxcHRUGhMI4R95Ch-Rw3_dE',
  mapEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d3982.783471092593!2d-76.5103916!3d3.4029244!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8e30a141450717ab%3A0xd1fd371cf9a190f7!2sKathi%20Nails!5e0!3m2!1ses-419!2sco!4v1797921640371!5m2!1ses-419!2sco',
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
