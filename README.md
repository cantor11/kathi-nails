# Kathi Nails

Sitio web de Kathi Nails, estudio de uñas y belleza en Cali, Colombia. Incluye un catálogo de servicios en estudio y a domicilio, una galería de trabajos, un probador de uñas en 3D y un formulario que prepara la solicitud de cita para enviarla por WhatsApp. [Visitar el sitio](https://kathi-nails.vercel.app/)

## Desarrollo local

El proyecto usa React, TypeScript, Vite y Tailwind CSS. El probador 3D usa Three.js. Usa Node.js 24 y npm para reproducir el entorno verificado.

```sh
npm ci
npm run dev
```

Vite muestra en la terminal la URL del servidor de desarrollo.

### Variables de entorno

Para personalizar la configuración local, copia `.env.example` a `.env.local`. Todas las variables son opcionales. [Archivo de ejemplo](.env.example)

| Variable | Uso |
| --- | --- |
| `VITE_SITE_URL` | URL base del sitio. Por defecto usa `https://kathi-nails.vercel.app`. |
| `VITE_GA_ID` | Identificador de medición de Google Analytics. |
| `VITE_PLAUSIBLE_DOMAIN` | Dominio de medición de Plausible. |

Vite expone las variables `VITE_*` al navegador. Usa únicamente valores públicos.

## Compilación y pruebas

```sh
npm run typecheck
npm run build
npm run preview
```

La compilación genera `dist/`. Para ejecutar las pruebas de Playwright sobre la compilación, detén el servidor de vista previa. Playwright inicia su propio servidor en el puerto `4173`. Este ejemplo guarda las capturas en `test-results/screenshots` en Windows.

```powershell
$env:SHOTS_DIR = 'test-results/screenshots'
npx playwright install chromium
npx playwright test
```

## Estructura

| Ruta | Contenido |
| --- | --- |
| `src/components/` | Secciones de la página, formulario de cita y probador 3D. |
| `src/config/` y `src/data/` | Datos de contacto, catálogo de servicios y portafolio. |
| `public/` | Imágenes, videos, modelo 3D y archivos públicos. |
| `tests/e2e/` | Pruebas de navegación e interacción en móvil y escritorio. |

## Despliegue

El repositorio está conectado a Vercel. Los pushes a ramas de trabajo generan vistas previas. La configuración de rutas y cabeceras está en [vercel.json](vercel.json).

## Recorrido de la página

La [auditoría de contenido](docs/auditoria-contenido.md) explica el orden de las secciones y compara el recorrido en móvil y escritorio. El portafolio reúne la colección, los reels, Instagram y la Mesa creativa. La ubicación acompaña la elección entre estudio y domicilio.

## Ubicación e Instagram

El mapa interactivo usa Leaflet y [datos de OpenStreetMap](https://www.openstreetmap.org/copyright). Con ahorro de datos o si las calles no cargan, muestra un plano local con zoom limitado. Si cambia la sede, actualiza el plano, las coordenadas y los enlaces de `src/config/brand.ts` y los datos estructurados de `index.html`.

La sección consulta `/api/instagram` al acercarse y cada 15 minutos mientras está a la vista. Vercel almacena las respuestas con fotos hasta 15 minutos. Si falta autorización, se vuelve a cargar el perfil público de Instagram, cuyo contenido y tiempos de actualización controla Meta. Si el perfil no se puede mostrar, la selección local de seis enlaces en `src/components/StudioLinks.tsx` permanece fija.

Para mostrar las publicaciones recientes en la cuadrícula propia, usa una cuenta profesional de Instagram y una app de Meta con Instagram Login. Autoriza `instagram_business_basic` para `@kathi_nails__` y configura un token de larga duración en `INSTAGRAM_ACCESS_TOKEN` en el entorno de producción de Vercel. Vuelve a desplegar y comprueba que `/api/instagram` devuelve enlaces y fotos. Renueva la credencial antes de que caduque. Nunca la incluyas en Git ni en las variables `VITE_*`. Si cambia el usuario, actualiza también la comprobación de cuenta en `api/instagram.js`.

Ejecuta `node --test tests/instagram.test.js` para probar la función con respuestas simuladas. Para ejecutar la función en local usa `vercel dev`. La vista previa de Vite solo sirve el frontend.

## Seguridad y mantenimiento

- Antes de publicar, ejecuta `npm audit`, `node --test tests/instagram.test.js` y `npm run build`. La compilación comprueba los archivos públicos, busca patrones de credenciales y valida la huella del script de inicio. Si cambia ese script, revisa el cambio y actualiza su huella en `vercel.json`. La vista previa aplica las mismas cabeceras generales que producción.
- Guarda las credenciales solo en el servidor. Si se filtra una clave, revócala en el proveedor, reemplázala en los entornos afectados, vuelve a desplegar y revisa el uso reciente. Borrar la clave del repositorio por sí solo deja la credencial activa.
- El formulario abre un enlace a WhatsApp. No existe una cuenta de cliente ni un servicio de envío automático. El filtro local reduce envíos accidentales. El número comercial sigue siendo público y puede recibir mensajes directos.
- La función de Instagram comparte consultas a Meta y aplica un límite por instancia de 30 solicitudes por minuto por IP cuando Vercel proporciona la dirección. Las respuestas de la caché de Vercel no pasan por ese contador. Las instancias nuevas empiezan con contadores vacíos.
- En cada proyecto de Vercel revisa los eventos del firewall, la [mitigación de DDoS](https://vercel.com/docs/vercel-firewall/ddos-mitigation) y los [límites de solicitudes](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) para `/api/instagram`. Revisa las tarifas antes de activar reglas. Reserva el modo de ataque para incidentes en curso porque también afecta a visitas legítimas.
- Activa la verificación en dos pasos en GitHub, Vercel, las cuentas sociales y el correo de recuperación. Revisa accesos de colaboradores, aplicaciones y dispositivos vinculados. No compartas códigos de recuperación.

## Derechos de autor

Todos los derechos reservados sobre el contenido original del proyecto. Las dependencias y los recursos de terceros conservan sus licencias y condiciones. [Aviso completo](LICENSE)
