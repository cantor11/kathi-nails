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

## Ubicación e Instagram

El plano utiliza [datos de OpenStreetMap](https://www.openstreetmap.org/copyright) y se centra en el punto de la ficha de Google Maps. Si cambia la sede, actualiza el plano, los enlaces de `src/config/brand.ts` y los datos estructurados de `index.html`.

El perfil público de Instagram se carga al acercarse a la sección. Si el navegador no puede mostrarlo, hay seis publicaciones de respaldo con fotos del portafolio. Para renovar esa selección, cambia los códigos de publicación y los identificadores de foto en `src/components/StudioLinks.tsx`.

## Derechos de autor

Todos los derechos reservados sobre el contenido original del proyecto. Las dependencias y los recursos de terceros conservan sus licencias y condiciones. [Aviso completo](LICENSE)
