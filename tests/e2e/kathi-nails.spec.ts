import { test, expect, type Page } from '@playwright/test';

const SHOTS =
  process.env.SHOTS_DIR ??
  'C:\\Users\\Jr Cantor\\.gemini\\antigravity\\brain\\c6ae86c1-35f3-4a82-9ffb-9414eb90e545\\screenshots-v16';

const SERVICES = [
  'Acrílicas',
  'Press on (Diseño incluido)',
  'Builder gel',
  'Base Ruber',
  'Semipermanente',
  'Tradicional (Masglo Gel Evolution)',
  'Diseño de cejas (Cejas perfectas)',
  'Pestañas punto a punto',
  'Depilación en cera',
];

const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: 'desktop', width: 1440, height: 900, isMobile: false, hasTouch: false },
] as const;

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}]/u;

async function gotoClean(page: Page, path = '/') {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.goto(path, { waitUntil: 'load' });
  await page.locator('main').waitFor({ state: 'attached' });
  await page.locator('[data-curtain]').waitFor({ state: 'detached', timeout: 12_000 });
  return errors;
}

async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y < h; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(400);
}

async function acceptCookies(page: Page) {
  const btn = page.getByRole('button', { name: 'Aceptar', exact: true });
  if (await btn.isVisible().catch(() => false)) await btn.click();
}

for (const vp of VIEWPORTS) {
  test.describe(vp.name, () => {
    test.use({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch,
      deviceScaleFactor: vp.isMobile ? 2 : 1,
    });

    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (event) => {
          if (window.top === window) console.error('CSP', event.effectiveDirective, event.blockedURI);
        });
      });
      // Keep the suite independent of the external providers' scripts and network availability.
      await page.route('**/api/instagram', (route) => route.fulfill({ json: { posts: [] } }));
      await page.route('https://tile.openstreetmap.org/**', (route) => route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#eddfe0"/></svg>',
      }));
      await page.route('https://www.instagram.com/kathi_nails__/embed/', (route) =>
        route.fulfill({ contentType: 'text/html', body: `<main>Vista externa</main>
          <script>parent.postMessage(JSON.stringify({type:'MEASURE',details:{height:innerWidth*2/3+180}}),'*')</script>` }),
      );
    });

    test('scroll reveals run per item, finish once and respect reduced motion', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await gotoClean(page);
      const rows = page.locator('#servicios li[data-reveal]');
      const styles = page.getByTestId('style-accordion').locator('[data-reveal]:visible');
      const reels = page.locator('#galeria figure[data-reveal]');
      const feed = page.locator('#instagram div[data-reveal]');
      await expect(rows).toHaveCount(SERVICES.length);
      await expect(styles).toHaveCount(5);
      await expect(reels).toHaveCount(2);
      await page.evaluate(() => {
        const animate = Element.prototype.animate;
        Element.prototype.animate = function (...args) {
          const animation = animate.apply(this, args);
          if (this.hasAttribute('data-reveal')) {
            this.setAttribute('data-entries', String(Number(this.getAttribute('data-entries')) + 1));
          }
          return animation;
        };
      });
      for (const item of [rows.first(), rows.last(), page.locator('#historia [data-reveal]:has(> article)').first(), styles.first(), styles.last(), reels.first()]) {
        await item.evaluate(el => el.scrollIntoView({ block: 'center' }));
        await expect(item).toHaveAttribute('data-entries', '1');
      }
      await expect(reels.last()).toHaveAttribute('data-entries', '1');
      await feed.evaluate(el => el.scrollIntoView({ block: 'center' }));
      await expect(feed).toHaveAttribute('data-entries', '1');
      await rows.first().evaluate(el => el.scrollIntoView({ block: 'center' }));
      await expect.poll(() => rows.first().evaluate(el => el.getAnimations().length)).toBe(0);
      await expect(rows.first()).toHaveAttribute('data-entries', '1');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.reload();
      await page.locator('[data-curtain]').waitFor({ state: 'detached' });
      await styles.first().evaluate(el => el.scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(100);
      expect(await styles.first().evaluate(el => el.getAnimations().length)).toBe(0);
      await expect(styles.first()).toHaveCSS('opacity', '1');
    });

    test('the service menu leads to the portfolio and keeps the appointment preference', async ({ page }) => {
      await gotoClean(page);
      const order = [
        'inicio', 'servicios', 'historia', 'galeria', 'coleccion', 'galeria-reels-heading',
        'instagram', 'mesa-creativa', 'probador-3d', 'estudio', 'ubicacion', 'final-cta-heading',
      ];
      expect(await page.locator(order.map(id => '#' + id).join(',')).evaluateAll(nodes =>
        nodes.map(node => node.id),
      )).toEqual(order);
      await page.locator('#servicios').getByRole('radio', { name: 'Servicio a domicilio' }).click();
      const studio = page.locator('#estudio');
      await expect(studio.getByRole('button', { name: 'Servicio a domicilio' })).toHaveAttribute('aria-pressed', 'true');
      await expect(studio.getByRole('heading', { name: 'Tu cita con Kathi Nails' })).toBeVisible();
      await expect(page.locator('#galeria a[href="#coleccion"]')).toHaveCount(0);
      await expect(page.locator('#galeria-lookbook-heading')).toHaveText('Colección completa');
      await page.locator('section[aria-labelledby="final-cta-heading"] button').click();
      await expect(page.locator('#booking-modalidad')).toHaveValue('Servicio a domicilio en Cali');
      await page.keyboard.press('Escape');
      await studio.getByRole('button', { name: 'En estudio', exact: true }).click();
      await expect(page.locator('#servicios').getByRole('radio', { name: 'En estudio' })).toBeChecked();
    });

    test('studio directions, profile and local previews work across screen densities', async ({ page }) => {
      await gotoClean(page);
      const section = page.locator('#estudio #ubicacion');
      const instagram = page.locator('#galeria #instagram');
      await expect(instagram.locator('iframe')).toHaveCount(0);
      await page.locator('a[href="#ubicacion"]').click();
      await expect(section).toBeInViewport();
      await expect(section).toContainText('Cra. 44A #47-06, tercer piso');
      const route = new URL((await section.getByRole('link', { name: 'Cómo llegar' }).getAttribute('href'))!);
      expect(route.origin + route.pathname).toBe('https://www.google.com/maps/dir/');
      expect(route.searchParams.get('destination')).toBe('3.4028802,-76.5104369');
      expect(route.searchParams.has('origin')).toBe(false);
      const map = section.getByRole('link', { name: 'Abrir Kathi Nails en Google Maps' });
      await expect(map).toBeVisible();
      await expect(map).toHaveAttribute('href', 'https://maps.app.goo.gl/k7H7ivi9zU12V43bA');
      const tiles = section.locator('.leaflet-tile-loaded');
      await expect(tiles.first()).toBeVisible();
      await expect(section.locator('.studio-pin')).toBeVisible();
      await section.getByRole('button', { name: 'Acercar mapa' }).click();
      await expect(section.locator('img[src*="openstreetmap.org/18/"]').first()).toBeAttached();
      await section.getByRole('button', { name: 'Centrar en el estudio' }).click();
      await expect(section.locator('img[src*="openstreetmap.org/18/"]')).toHaveCount(0);
      await instagram.scrollIntoViewIfNeeded();
      await expect(instagram.getByRole('link', { name: 'Ver perfil' })).toHaveAttribute('href', 'https://www.instagram.com/kathi_nails__/');
      if (vp.isMobile) {
        await expect(instagram.locator('iframe')).toHaveCount(0);
        const posts = instagram.locator('a[href*="instagram.com/p/"] img');
        await expect(posts).toHaveCount(6);
        await expect.poll(() => posts.evaluateAll((images) => images.every((img) =>
          (img as HTMLImageElement).naturalWidth > 0 && img.clientWidth > 100,
        ))).toBe(true);
        await expect(map).toContainText('Abrir en Maps');
      } else {
        const profile = instagram.locator('iframe[title*="Instagram"]');
        await expect(profile).toHaveCSS('opacity', '1');
        await expect(instagram.locator('iframe')).toHaveCount(1);
        const innerWidth = await profile.contentFrame().locator('main').evaluate(() => window.innerWidth);
        const outerWidth = await profile.evaluate((el) => el.parentElement!.clientWidth);
        expect(Math.abs(innerWidth - outerWidth)).toBeLessThanOrEqual(1);
      }
      expect(await section.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await instagram.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    });

    if (!vp.isMobile) {
      test('tablet navigation follows the sections and fits in a single row', async ({ page }) => {
        await page.setViewportSize({ width: 768, height: 960 });
        await gotoClean(page);
        const links = page.getByRole('navigation', { name: 'Navegación principal' }).locator('a');
        expect(await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href'))))
          .toEqual(['#servicios', '#historia', '#galeria', '#probador-3d', '#estudio']);
        expect(await links.evaluateAll(nodes => nodes.every(node => {
          const label = document.createRange();
          label.selectNodeContents(node);
          const box = label.getBoundingClientRect();
          return box.height < 30 && box.right < window.innerWidth;
        }))).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(768);
      });

      test('an unavailable profile leaves six linked photos and a working map', async ({ page }) => {
        await page.route('https://www.instagram.com/kathi_nails__/embed/', (route) => route.abort());
        await gotoClean(page);
        const section = page.locator('#instagram');
        await section.scrollIntoViewIfNeeded();
        await expect(section.locator('iframe[title*="Instagram"]')).toHaveCSS('opacity', '0');
        const photos = section.locator('a[href*="instagram.com/p/"]');
        await expect(photos).toHaveCount(6);
        expect(new Set(await photos.evaluateAll((links) => links.map((link) => link.getAttribute('href')))).size).toBe(6);
        await photos.first().click();
        const modal = page.locator('#galeria dialog');
        await expect(modal.locator('a')).toHaveAttribute('href', (await photos.first().getAttribute('href'))!);
        await expect(modal.locator('img')).toHaveAttribute('src', /960\.webp$/);
        await page.keyboard.press('Escape');
        await expect(modal).toBeHidden();
        await page.locator('#ubicacion').scrollIntoViewIfNeeded();
        await expect(page.locator('#ubicacion .studio-pin')).toBeVisible();
      });
    }

    test('fresh posts replace the previous feed without a page reload', async ({ page }) => {
      let revision = 0;
      await page.route('https://images.cdninstagram.com/**', (route) => route.fulfill({
        path: 'public/media/portfolio/encaje-negro-ojo-de-gato-rosa-480.webp',
      }));
      await page.route('**/api/instagram', (route) => route.fulfill({
        json: { posts: Array.from({ length: 6 }, (_, i) => ({
          url: `https://www.instagram.com/p/test${revision}_${i}/`,
          image: 'https://images.cdninstagram.com/preview.webp',
        })) },
      }));
      await gotoClean(page);
      const section = page.locator('#instagram');
      await section.scrollIntoViewIfNeeded();
      await expect(section.locator('a[href*="/p/test0_"]')).toHaveCount(6);
      revision++;
      await page.evaluate(() => {
        const now = Date.now() + 16 * 60_000;
        Date.now = () => now;
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await expect(section.locator('a[href*="/p/test1_"]')).toHaveCount(6);
      await expect(section.locator('iframe')).toHaveCount(0);
      await section.locator('a[href*="/p/test1_"]').first().click();
      const modal = page.locator('#galeria dialog');
      await expect(modal.getByRole('link', { name: 'Ver en Instagram' })).toHaveAttribute('href', /test1_0/);
      await modal.getByRole('button', { name: 'Siguiente diseño' }).click();
      await expect(modal.getByRole('link', { name: 'Ver en Instagram' })).toHaveAttribute('href', /test1_1/);
      await modal.getByRole('button', { name: 'Cotizar este diseño' }).click();
      await expect(page.locator('#booking-notas')).toHaveValue(/https:\/\/www.instagram.com\/p\/test1_1\//);
    });

    test('hero photography stays edge to edge as the headline fades out and back in', async ({ page }) => {
      const errors = await gotoClean(page);
      const hero = page.locator('#inicio');
      const stage = hero.locator('section > .grid');
      const text = page.locator('#hero-heading').locator('../..');
      const opacity = () => text.evaluate((el) => Number(getComputedStyle(el).opacity));
      const distance = vp.isMobile
        ? vp.height * 0.56
        : await hero.evaluate((el) => el.offsetHeight - innerHeight);
      const contentWidth = await page.evaluate(() => document.documentElement.clientWidth);
      expect(distance).toBeGreaterThan(0);

      for (const fraction of [0.5, 1, 0]) {
        await page.evaluate((y) => window.scrollTo(0, y), distance * fraction);
        await expect.poll(opacity).toBeCloseTo(1 - fraction, 1);
        const bounds = await stage.boundingBox();
        expect(bounds!.x).toBeCloseTo(0, 0);
        expect(bounds!.width).toBeCloseTo(contentWidth, 0);
        expect(bounds!.height).toBeCloseTo(vp.height, 0);
        const expectedTop = vp.isMobile ? -Math.round(distance * fraction) : 0;
        expect(Math.abs(bounds!.y - expectedTop)).toBeLessThan(1);
      }
      expect(errors).toEqual([]);
    });

    if (vp.isMobile) {
      test('curtain waits for the hand, then releases the page with the preview ready', async ({ page }) => {
        let release!: () => void;
        const hold = new Promise<void>((resolve) => { release = resolve; });
        await page.route('**/models/hand-right.glb', async (route) => {
          await hold;
          await route.continue();
        });
        await page.goto('/', { waitUntil: 'domcontentloaded' });
        const curtain = page.locator('[data-curtain]');
        await expect(curtain.getByRole('button', { name: 'Entrar ahora' })).toBeVisible();
        await expect(curtain).toHaveAttribute('data-curtain', 'loading');
        await expect(page.locator('main').locator('..')).toHaveAttribute('inert', '');
        release();
        await expect(curtain).toHaveCount(0, { timeout: 8000 });
        await expect(page.locator('#probador-3d canvas')).toBeAttached();
        await expect(page.locator('#probador-3d [role="status"]')).toHaveCount(0);
        await expect(page.locator('main').locator('..')).not.toHaveAttribute('inert', '');
      });

      test('data saver keeps the 3D module and reels off the initial network path', async ({ page }) => {
        await page.addInitScript(() => {
          Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
        });
        const requests: string[] = [];
        page.on('request', (request) => requests.push(new URL(request.url()).pathname));
        await gotoClean(page);
        expect(requests.filter((path) =>
          /\/three-.*\.js$|\/models\/|\/media\/reels\//.test(path),
        )).toEqual([]);
        await page.locator('#probador-3d').evaluate((el) => el.scrollIntoView());
        await expect(page.locator('#probador-3d canvas')).toBeVisible({ timeout: 10000 });
        const section = page.locator('#instagram');
        await section.scrollIntoViewIfNeeded();
        await expect(section.locator('iframe')).toHaveCount(0);
        await expect(section.locator('a[href*="instagram.com/p/"]')).toHaveCount(6);
      });

      test('chapter depth and both portfolio rows ease to a stop', async ({ page }) => {
        const errors = await gotoClean(page);
        for (const selector of ['#historia article', '#galeria .overflow-clip > div']) {
          const samples = await page.evaluate(async (selector) => {
            const deck = selector.startsWith('#historia');
            const targets = Array.from(document.querySelectorAll(selector)).slice(0, deck ? 1 : 2);
            const sample = () => targets.map((node) => {
              const transform = new DOMMatrixReadOnly(getComputedStyle(node).transform);
              return deck ? transform.a : transform.e;
            });
            const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
            window.scrollBy(0, targets[0].getBoundingClientRect().top + (deck ? 30 : -430));
            await wait(950);
            const start = sample();
            window.scrollBy(0, 150);
            await wait(75);
            const moving = sample();
            await wait(800);
            const settled = sample();
            return start.map((value, i) => (moving[i] - value) / (settled[i] - value));
          }, selector);
          for (const fraction of samples) {
            expect(fraction).toBeGreaterThan(0);
            expect(fraction).toBeLessThan(0.99);
          }
        }
        expect(errors).toEqual([]);
      });

      test('touch scroll moves the cover immediately and fades the text smoothly in both directions', async ({ page }) => {
        const errors = await gotoClean(page);
        const read = () => page.evaluate(() => {
          const title = document.querySelector('#hero-heading')!;
          const photo = document.querySelector('#inicio img')!.getBoundingClientRect();
          return {
            y: window.scrollY,
            title: title.getBoundingClientRect().top,
            photo: photo.top + photo.height / 2,
            opacity: Number(getComputedStyle(title.parentElement!.parentElement!).opacity),
          };
        });
        const start = await read();
        const client = await page.context().newCDPSession(page);
        const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y: number) =>
          client.send('Input.dispatchTouchEvent', {
            type, touchPoints: type === 'touchEnd' ? [] : [{ x: 160, y, id: 1 }],
          });
        await touch('touchStart', 640);
        for (const y of [570, 410, 270, 125, 410, 570]) {
          await touch('touchMove', y);
          await expect.poll(async () => {
            const current = await read();
            return Math.abs(current.y - (640 - y));
          }).toBeLessThan(30);
          const current = await read();
          expect(start.title - current.title).toBeCloseTo(current.y, 0);
          expect(start.photo - current.photo).toBeGreaterThan(current.y * 0.65);
          expect(start.photo - current.photo).toBeLessThan(current.y * 0.95);
          if (y === 570) expect(current.opacity).toBeGreaterThan(0.92);
          if (y === 410) {
            expect(current.opacity).toBeGreaterThan(0.4);
            expect(current.opacity).toBeLessThan(0.65);
          }
          if (y === 270) expect(current.opacity).toBeLessThan(0.15);
          if (y === 125) expect(current.opacity).toBe(0);
        }
        await touch('touchEnd', 0);
        expect(errors).toEqual([]);
      });
    }

    test('no console errors, no overflow, images ok, services present, screenshots', async ({ page }) => {
      test.setTimeout(240_000);
      const errors = await gotoClean(page);
      await expect(page.locator('h1').first()).toBeVisible();
      const initialResources = await page.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .map((entry) => new URL(entry.name).pathname),
      );
      expect(initialResources.some((path) => /\/three-.*\.js$/.test(path))).toBe(true);
      expect(initialResources.filter((path) => path.endsWith('/hand-right.glb'))).toHaveLength(1);
      await expect(page.locator('#probador-3d canvas')).toBeAttached();
      await expect(page.locator('#probador-3d [role="status"]')).toHaveCount(0);
      expect(initialResources.filter((path) => path.startsWith('/media/reels/'))).toEqual([]);
      expect(initialResources).not.toContain('/media/editorial/domicilio-cali.webp');
      const cover = page.locator('#inicio img:visible');
      await expect(cover).toHaveCount(vp.isMobile ? 1 : 3);
      expect(await cover.evaluateAll(images =>
        images.every(img => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0),
      )).toBe(true);
      if (vp.hasTouch) {
        expect(initialResources.some((path) => /\/lenis-.*\.js$/.test(path))).toBe(false);
      }
      await page.screenshot({ path: `${SHOTS}\\${vp.name}-hero.png` });
      await acceptCookies(page);
      if (vp.isMobile) {
        await page.waitForTimeout(200);
        await page.screenshot({ path: `${SHOTS}\\mobile-hero-clean.png` });
      }
      await scrollThrough(page);

      await expect.poll(() => page.locator('#galeria video').evaluateAll(videos =>
        videos.map(video => video instanceof HTMLVideoElement &&
          video.paused && video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA),
      )).toEqual([true, true]);

      const overflow = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
      }));
      expect(overflow.sw, 'horizontal overflow').toBeLessThanOrEqual(overflow.iw);

      // Exercise even the hidden responsive variants and the far end of the carousel.
      await page.evaluate(() => Promise.allSettled(Array.from(document.images, img => {
        img.loading = 'eager';
        return img.decode();
      })).then(() => undefined));
      const bad = await page.evaluate(() =>
        Array.from(document.querySelectorAll('img'))
          .filter((i) => !i.closest('dialog'))
          .filter((i) => !i.complete || i.naturalWidth === 0 || i.getAttribute('alt') === null)
          .map((i) => ({ src: i.currentSrc || i.src, complete: i.complete, nw: i.naturalWidth, alt: i.getAttribute('alt') })),
      );
      expect(bad, 'broken or alt-less images').toEqual([]);
      const emptyAlt = await page.evaluate(() =>
        Array.from(document.querySelectorAll('img'))
          .filter((i) => i.getAttribute('alt') === '' && i.getAttribute('aria-hidden') !== 'true' && i.getAttribute('role') !== 'presentation')
          .map((i) => i.currentSrc),
      );
      console.log(`[${vp.name}] images with empty alt (decorative check):`, emptyAlt.length);

      const body = await page.locator('body').innerText();
      expect(EMOJI.test(body), 'emoji in rendered text').toBe(false);
      expect(body).not.toMatch(/Arte artesanal/i);
      expect(body).toMatch(/Artesanal · Cali, Colombia/i);
      const html = await page.content();
      for (const s of SERVICES) expect(html, `service ${s}`).toContain(s.replace(/&/g, '&amp;'));

      // Verify Services modality single-row + no redundant "Ir al Probador 3D" link
      const srvSec = page.locator('#servicios');
      await expect(srvSec.getByText('Modalidad (Solo Cali)').first()).toBeVisible();
      await expect(srvSec.getByText('Ir al Probador 3D')).toHaveCount(0);
      const btnEstudio = srvSec.getByRole('radio', { name: 'En estudio', exact: true }).first();
      const btnDomicilio = srvSec.getByRole('radio', { name: 'Servicio a domicilio', exact: true }).first();
      const labelEstudio = btnEstudio.locator('..');
      const labelDomicilio = btnDomicilio.locator('..');
      const waCta = srvSec.getByRole('button', { name: /Cotizar y agendar por WhatsApp/ }).first();
      await labelEstudio.scrollIntoViewIfNeeded();
      const [boxE, boxD, boxCta] = await Promise.all([
        labelEstudio.boundingBox(),
        labelDomicilio.boundingBox(),
        waCta.boundingBox(),
      ]);
      expect(boxE && boxD && Math.abs(boxE.y - boxD.y) <= 2, 'modality buttons on single row').toBe(true);
      expect(
        boxE &&
          boxD &&
          boxCta &&
          Math.abs(boxCta.x - boxE.x) <= 2 &&
          Math.abs(boxCta.x + boxCta.width - (boxD.x + boxD.width)) <= 2,
        'WhatsApp CTA aligns edge-to-edge with modality row',
      ).toBe(true);

      // Verify Services category pills live on ONE single horizontal row (no wrapping)
      const catGroup = srvSec.getByRole('group', { name: 'Categorías de servicios' });
      const firstCat = catGroup.getByRole('button').first();
      const lastCat = catGroup.getByRole('button').last();
      const [boxC1, boxC2] = await Promise.all([firstCat.boundingBox(), lastCat.boundingBox()]);
      expect(boxC1 && boxC2 && Math.abs(boxC1.y - boxC2.y) <= 2, 'service categories on single row').toBe(true);

      // Verify #probador-3d is a pure interactive 3D simulator (no booking CTA or modality),
      // Keep the mobile swatch strip and expose the whole palette on desktop.
      const studioSec = page.locator('#probador-3d');
      await expect(studioSec.getByText(/Reservar esta combinación/i)).toHaveCount(0);
      await expect(studioSec.getByText(/Modalidad/i)).toHaveCount(0);
      await studioSec.scrollIntoViewIfNeeded();
      const lightLabelBox = await studioSec.getByText('Ángulo de luz').boundingBox();
      const poseLegendBox = await studioSec.getByText('Pose de la mano').boundingBox();
      expect(lightLabelBox && poseLegendBox && lightLabelBox.y < poseLegendBox.y, 'light angle above pose').toBe(true);
      await expect(studioSec.getByRole('button', { name: 'Extralargo', exact: true })).toBeVisible();
      const colorGroup = studioSec.getByRole('group', { name: 'Color del gel' });
      const colorButtons = colorGroup.getByRole('button');
      await expect(colorButtons).toHaveCount(16);
      const rows = await colorButtons.evaluateAll((buttons) =>
        new Set(buttons.map(button => button.getBoundingClientRect().top)).size,
      );
      expect(rows).toBe(vp.isMobile ? 1 : 2);
      const firstFinish = studioSec.getByRole('button', { name: 'Ojo de Gato', exact: true });
      const lastFinish = studioSec.getByRole('button', { name: 'Vino Espejo', exact: true });
      const [boxF1, boxF2] = await Promise.all([firstFinish.boundingBox(), lastFinish.boundingBox()]);
      expect(boxF1 && boxF2 && Math.abs(boxF1.y - boxF2.y) <= 2, '3D finishes on single row').toBe(true);

      // Verify page reload from lower section always returns to top (y = 0)
      await studioSec.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
      await page.reload({ waitUntil: 'load' });
      await page.locator('main').waitFor({ state: 'attached' });
      await page.locator('[data-curtain]').waitFor({ state: 'detached', timeout: 12_000 });
      expect(await page.evaluate(() => window.scrollY)).toBe(0);

      // screenshots of sections
      const shotOffset = async (sel: string, extraY: number, file: string) => {
        await page.evaluate(
          ({ s, dy }) => {
            const el = document.querySelector(s);
            if (!el) return;
            const top = el.getBoundingClientRect().top + window.scrollY + dy;
            window.scrollTo(0, top);
          },
          { s: sel, dy: extraY },
        );
        await page.waitForTimeout(420);
        await page.screenshot({ path: `${SHOTS}\\${file}` });
      };
      if (vp.isMobile) {
        await shotOffset('#historia', 160, 'mobile-sticky-deck.png');
        await shotOffset('#galeria', 60, 'mobile-filmstrip.png');
        await shotOffset('#galeria-reels-heading', -90, 'mobile-reels.png');
        await shotOffset('#galeria-lookbook-heading', -90, 'mobile-lookbook-carousel.png');
        await shotOffset('#servicios', -20, 'mobile-services-accordion.png');
        await shotOffset('#probador-3d', 40, 'mobile-nail-3d.png');
        await shotOffset('#probador-3d', 520, 'mobile-nail-3d-controls.png');
        await shotOffset('#estudio', -20, 'mobile-estudio.png');
        await shotOffset('footer', -240, 'mobile-footer.png');
      } else {
        await page.evaluate(() => window.scrollTo(0, 420));
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${SHOTS}\\desktop-hero-morph.png` });
        await shotOffset('#historia', 320, 'desktop-sticky-deck.png');
        await shotOffset('#galeria', 80, 'desktop-filmstrip.png');
        await shotOffset('#galeria-lookbook-heading', -100, 'desktop-lookbook-carousel.png');
        await shotOffset('#servicios', -20, 'desktop-services-accordion.png');
        await shotOffset('#probador-3d', 20, 'desktop-nail-3d.png');

        // Audit ALL 3D nail modification properties visually (poses, shapes, lengths, finishes, colors, light, zoom)
        const studio = page.locator('#probador-3d');
        await studio.getByRole('button', { name: 'Recta', exact: true }).click();
        await studio.getByRole('button', { name: 'Cuadrada', exact: true }).click();
        await studio.getByRole('button', { name: 'Corto', exact: true }).click();
        await studio.getByRole('button', { name: 'Blush Milk', exact: true }).click();
        await studio.getByRole('button', { name: 'French', exact: true }).click();
        await shotOffset('#probador-3d', 20, 'desktop-nail-3d-french.png');

        await studio.getByRole('button', { name: 'Exhibición', exact: true }).click();
        await studio.getByRole('button', { name: 'Coffin', exact: true }).click();
        await studio.getByRole('button', { name: 'Largo', exact: true }).click();
        await studio.getByRole('button', { name: 'Lavanda Pastel', exact: true }).click();
        await studio.getByRole('button', { name: 'Chrome & Oro', exact: true }).click();
        await studio.locator('input[type="range"]').fill('75');
        await shotOffset('#probador-3d', 20, 'desktop-nail-3d-chrome.png');

        await studio.getByRole('button', { name: 'Garras', exact: true }).click();
        await studio.getByRole('button', { name: 'Almendrada', exact: true }).click();
        await studio.getByRole('button', { name: 'Extralargo', exact: true }).click();
        await studio.getByRole('button', { name: 'Vino Terciopelo', exact: true }).click();
        await studio.getByRole('button', { name: 'Relieve Floral', exact: true }).click();
        await studio.locator('input[type="range"]').fill('0');
        await shotOffset('#probador-3d', 20, 'desktop-nail-3d-garras.png');

        await studio.getByRole('button', { name: 'Recta', exact: true }).click();
        await studio.getByRole('button', { name: 'Ovalada', exact: true }).click();
        await studio.getByRole('button', { name: 'Medio', exact: true }).click();
        await studio.getByRole('button', { name: 'Negro Encaje', exact: true }).click();
        await studio.getByRole('button', { name: 'Vino Espejo', exact: true }).click();
        await shotOffset('#probador-3d', 20, 'desktop-nail-3d-espejo.png');

        // Verify zoom, wheel zoom (does not scroll page), and reset controls
        const studioCanvas = studio.locator('canvas').first();
        const cBox = await studioCanvas.boundingBox();
        expect(cBox).not.toBeNull();
        const before3dWheelY = await page.evaluate(() => window.scrollY);
        await page.mouse.move(cBox!.x + cBox!.width / 2, cBox!.y + cBox!.height / 2);
        await page.mouse.wheel(0, -320);
        await page.waitForTimeout(300);
        const after3dWheelY = await page.evaluate(() => window.scrollY);
        expect(Math.abs(after3dWheelY - before3dWheelY), '3D canvas wheel zooms instead of scrolling page').toBeLessThan(8);
        await studio.getByRole('button', { name: 'Acercar', exact: true }).click();
        await studio.getByRole('button', { name: 'Reiniciar vista', exact: true }).click();
        await page.waitForTimeout(300);

        await shotOffset('#estudio', -20, 'desktop-estudio.png');
        await shotOffset('footer', -280, 'desktop-footer.png');
      }

      expect(errors, 'console/page errors').toEqual([]);
    });

    test('service CTA opens drawer, validation, honeypot, wa.me url', async ({ page }) => {
      const errors = await gotoClean(page);
      await acceptCookies(page);
      await page.evaluate(() => {
        (window as unknown as { __opened: unknown[] }).__opened = [];
        window.open = ((...a: unknown[]) => {
          (window as unknown as { __opened: unknown[] }).__opened.push(a);
          return null;
        }) as typeof window.open;
        localStorage.removeItem('kathi_wa_last_submit');
      });
      const card = page.locator('#servicios');
      await card.scrollIntoViewIfNeeded();

      // Verify collapsible service accordion expands each of the 9 services cleanly and pre-selects BookingDrawer
      for (const serviceName of SERVICES) {
        const trigger = card.getByRole('button', { name: new RegExp(serviceName.replace(/[()]/g, '\\$&')) }).first();
        await trigger.scrollIntoViewIfNeeded();
        if ((await trigger.getAttribute('aria-expanded')) !== 'true') {
          await trigger.click();
        }
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        const cta = card.getByRole('button', {
          name: `Cotizar y agendar por WhatsApp – ${serviceName}`,
        });
        await expect(cta).toBeVisible();
        await cta.click();
        const dlg = page.locator('dialog[aria-labelledby="booking-drawer-title"]');
        await expect(dlg).toBeVisible();
        const selected = await dlg.locator('#booking-servicio').inputValue();
        expect(selected, `preselected ${selected}`).toBe(serviceName);
        await dlg.getByRole('button', { name: 'Cerrar ventana de reserva' }).click();
        await expect(dlg).toBeHidden();
      }

      // Open Builder gel accordion item for form validation + wa.me test
      const builderTrigger = card.getByRole('button', { name: /Builder gel/ }).first();
      await builderTrigger.scrollIntoViewIfNeeded();
      if ((await builderTrigger.getAttribute('aria-expanded')) !== 'true') {
        await builderTrigger.click();
      }
      await card.getByRole('button', { name: 'Cotizar y agendar por WhatsApp – Builder gel' }).click();
      const dlg = page.locator('dialog[aria-labelledby="booking-drawer-title"]');
      await expect(dlg).toBeVisible();
      await expect(dlg.locator('#booking-servicio')).toHaveValue('Builder gel');
      const directWa = dlg.locator('a[href="https://wa.me/573043546295"]');
      await expect(directWa).toBeVisible();
      await expect(directWa).toHaveText('Escribir por WhatsApp sin mensaje previo');
      await expect(directWa).toHaveAttribute('target', '_blank');
      if (vp.isMobile) {
        await page.screenshot({ path: `${SHOTS}\\mobile-booking.png` });
      } else {
        await page.screenshot({ path: `${SHOTS}\\desktop-booking.png` });
      }

      // empty submit -> Zod error
      await dlg.getByRole('button', { name: /Cotizar y agendar por WhatsApp/ }).click();
      await expect(dlg.getByRole('alert').first()).toContainText('nombre');
      expect(await page.evaluate(() => (window as unknown as { __opened: unknown[] }).__opened.length)).toBe(0);

      // honeypot
      await expect(dlg.locator('#booking-nombre')).toHaveAttribute('maxlength', '80');
      await expect(dlg.locator('#booking-notas')).toHaveAttribute('maxlength', '400');
      await dlg.locator('#booking-nombre').fill('Camila Torres');
      await dlg.locator('input[name="website"]').evaluate((el: HTMLInputElement) => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        set.call(el, 'http://spam.example');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await dlg.getByRole('button', { name: /Cotizar y agendar por WhatsApp/ }).click();
      expect(await page.evaluate(() => (window as unknown as { __opened: unknown[] }).__opened.length)).toBe(0);
      await expect(dlg).toBeVisible();

      // valid
      await dlg.locator('#booking-notas').fill('Rosa 💅\n& referencia\u202e');
      await dlg.locator('input[name="website"]').evaluate((el: HTMLInputElement) => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        set.call(el, '');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await dlg.getByRole('button', { name: /Cotizar y agendar por WhatsApp/ }).click();
      await expect(dlg).toBeHidden();
      const opened = await page.evaluate(() => (window as unknown as { __opened: unknown[][] }).__opened);
      expect(opened.length).toBe(1);
      const url = String(opened[0][0]);
      expect(url.startsWith('https://wa.me/573043546295?text=')).toBe(true);
      const text = decodeURIComponent(url.split('?text=')[1]);
      expect(text).toContain('Hola, Kathi Nails. Soy Camila Torres.');
      expect(text).toContain('Notas: Rosa 💅 & referencia');
      expect(text).not.toContain('\u202e');
      expect([...new URL(url).searchParams.keys()]).toEqual(['text']);
      expect(text).toContain('Builder gel');
      expect(opened[0][2]).toContain('noopener');
      expect(errors).toEqual([]);
    });

    test('signature cards share the transition and can change direction mid-animation', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await gotoClean(page);
      const styles = page.getByTestId('style-accordion');
      const cards = styles.getByRole('button');
      await styles.scrollIntoViewIfNeeded();
      await expect(cards.first()).toHaveAccessibleName(/Orquídeas Rosas/);
      await expect(cards.nth(1)).toHaveAccessibleName(/Ojo de Gato/);
      const sizes = await styles.evaluate(async (grid, mobile) => {
        const panels = grid.querySelectorAll('button');
        const size = (el: Element) => mobile ? el.clientHeight : el.clientWidth;
        const expanded = size(panels[0]);
        const collapsed = size(panels[1]);
        const initial = size(grid);
        const photo = panels[1].querySelector('img')!;
        const cropSize = size(photo);
        panels[1].click();
        await new Promise(requestAnimationFrame);
        const transition = grid.getAnimations()[0];
        transition.pause();
        transition.currentTime = 300;
        const progress = (size(panels[1]) - collapsed) / (expanded - collapsed);
        transition.currentTime = Number(transition.effect!.getTiming().duration) / 2;
        const closing = size(panels[0]);
        const opening = size(panels[1]);
        const middle = size(grid);
        const midCropSize = size(photo);
        panels[4].click();
        return { expanded, collapsed, initial, closing, opening, middle, progress, cropSize, midCropSize };
      }, vp.isMobile);
      expect(sizes.progress).toBeGreaterThan(0.1);
      expect(sizes.progress).toBeLessThan(0.5);
      expect(sizes.midCropSize).toBe(sizes.cropSize);
      expect(sizes.closing).toBeGreaterThan(sizes.collapsed);
      expect(sizes.closing).toBeLessThan(sizes.expanded);
      expect(sizes.opening).toBeGreaterThan(sizes.collapsed);
      expect(sizes.opening).toBeLessThan(sizes.expanded);
      expect(sizes.middle).toBe(sizes.initial);
      await expect(cards.last()).toHaveAttribute('aria-expanded', 'true');
      await expect.poll(() => styles.evaluate(grid => grid.getAnimations().length)).toBe(0);
      const finalSize = await cards.last().evaluate(
        (el, mobile) => mobile ? el.clientHeight : el.clientWidth, vp.isMobile,
      );
      expect(Math.abs(finalSize - sizes.expanded)).toBeLessThanOrEqual(1);
      await expect(page.locator('#galeria dialog')).toBeHidden();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await cards.first().click();
      expect(await styles.evaluate(grid => grid.getAnimations().length)).toBe(0);
      await expect(cards.first()).toHaveAttribute('aria-expanded', 'true');
    });

    test('a collapsed signature card expands first and opens its design only on the next activation', async ({ page }) => {
      const errors = await gotoClean(page);
      const styles = page.getByTestId('style-accordion');
      const cards = styles.getByRole('button');
      await expect(cards).toHaveCount(5);
      await expect(styles.getByText('Ver diseño en detalle')).toHaveCount(0);
      const modal = page.locator('#galeria dialog');
      await expect(cards.first()).toHaveAttribute('aria-expanded', 'true');
      for (let i = 0; i < 5; i++) {
        const card = cards.nth(i);
        const title = await card.getAttribute('aria-label');
        await card.evaluate(el => el.scrollIntoView({ block: 'center' }));
        if (i > 0) {
          if (!vp.isMobile) await card.hover();
          await expect(card).toHaveAttribute('aria-expanded', 'false');
          if (vp.isMobile) await card.tap();
          else await card.click();
          await expect(card).toHaveAttribute('aria-expanded', 'true');
          await expect(cards.nth(i - 1)).toHaveAttribute('aria-expanded', 'false');
          await expect(card.getByText('Ver detalle').locator('..')).toHaveCSS('opacity', '1');
          await expect(modal).toBeHidden();
        }
        if (vp.isMobile) await card.tap({ position: { x: 24, y: 28 } });
        else await card.click();
        await expect(modal).toBeVisible();
        await expect(modal.locator('#galeria-lightbox-heading')).toHaveText(title!);
        await page.keyboard.press('Escape');
        await expect(modal).toBeHidden();
        await expect(card).toBeFocused();
      }
      await cards.first().focus();
      await expect(cards.first()).toHaveAttribute('aria-expanded', 'false');
      await page.keyboard.press('Space');
      await expect(cards.first()).toHaveAttribute('aria-expanded', 'true');
      await expect(modal).toBeHidden();
      await page.keyboard.press('Enter');
      await expect(modal.locator('#galeria-lightbox-heading')).toHaveText((await cards.first().getAttribute('aria-label'))!);
      await page.keyboard.press('Escape');
      await expect(modal).toBeHidden();
      expect(errors).toEqual([]);
    });

    test('portfolio lightbox', async ({ page }) => {
      const errors = await gotoClean(page);
      await acceptCookies(page);
      const gal = page.locator('#galeria');
      await gal.scrollIntoViewIfNeeded();
      // Verify Mesa creativa cards stay freely where dropped (do not pull to center / get stuck)
      // and reset cleanly in a single click immediately after release
      const resetBtn = gal.getByRole('button', { name: 'Reordenar fotos' });
      const polaroids = gal.locator('[data-lenis-prevent-touch]');
      const firstPolaroid = polaroids.first();
      const secondPolaroid = polaroids.nth(1);
      await firstPolaroid.scrollIntoViewIfNeeded();
      const beforeDrag = await firstPolaroid.boundingBox();
      expect(beforeDrag).not.toBeNull();
      if (!vp.isMobile) {
        // Verify hovering a Mesa creativa polaroid still lets PC mouse wheel scroll the page
        const beforeWheelY = await page.evaluate(() => window.scrollY);
        await page.mouse.move(beforeDrag!.x + beforeDrag!.width / 2, beforeDrag!.y + beforeDrag!.height / 2);
        await page.mouse.wheel(0, 320);
        await page.waitForTimeout(450);
        const afterWheelY = await page.evaluate(() => window.scrollY);
        expect(afterWheelY, 'mouse wheel scrolls page over Mesa creativa photo').toBeGreaterThan(beforeWheelY + 60);
        await firstPolaroid.scrollIntoViewIfNeeded();
      }
      // Clicking reset can scroll the heading into view. Compare within the table.
      const tablePosition = () => firstPolaroid.evaluate((card) => {
        const photo = card.getBoundingClientRect();
        const table = card.parentElement!.getBoundingClientRect();
        return { x: photo.left - table.left, y: photo.top - table.top };
      });
      const initialPosition = await tablePosition();
      const dragStart = await firstPolaroid.boundingBox();
      const secondStart = await secondPolaroid.boundingBox();
      expect(dragStart && secondStart).toBeTruthy();

      // Drag first card downward-left and settle -> stays displaced (does not pull back to center)
      await page.mouse.move(dragStart!.x + dragStart!.width / 2, dragStart!.y + dragStart!.height / 2);
      await page.mouse.down();
      await page.mouse.move(dragStart!.x + dragStart!.width / 2 - 12, dragStart!.y + dragStart!.height / 2 + 95, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(750);
      const firstDropped = await firstPolaroid.boundingBox();
      expect(firstDropped && firstDropped.y > dragStart!.y + 40, 'first polaroid stays where dropped').toBe(true);

      // Drag second card downward-right -> first card keeps its exact spot and remains grabbable again
      await page.mouse.move(secondStart!.x + secondStart!.width / 2, secondStart!.y + secondStart!.height / 2);
      await page.mouse.down();
      await page.mouse.move(secondStart!.x + secondStart!.width / 2 + 12, secondStart!.y + secondStart!.height / 2 + 95, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(450);
      const firstAfterSecond = await firstPolaroid.boundingBox();
      expect(
        firstAfterSecond && Math.abs(firstAfterSecond.y - firstDropped!.y) <= 12,
        'first polaroid keeps its position when another card moves',
      ).toBe(true);

      // Drag first card again and immediately click reset
      await page.mouse.move(firstAfterSecond!.x + firstAfterSecond!.width / 2, firstAfterSecond!.y + firstAfterSecond!.height / 2);
      await page.mouse.down();
      await page.mouse.move(firstAfterSecond!.x + firstAfterSecond!.width / 2 + 30, firstAfterSecond!.y + firstAfterSecond!.height / 2 - 35, { steps: 3 });
      await page.mouse.up();
      await resetBtn.click();
      await page.waitForTimeout(650);
      const afterReset = await tablePosition();
      expect(Math.abs(afterReset.x - initialPosition.x)).toBeLessThan(1);
      expect(Math.abs(afterReset.y - initialPosition.y)).toBeLessThan(1);

      // Verify Colección completa smooth arrow glide and filter fade switch
      const grid = gal.getByTestId('lookbook-grid');
      await grid.scrollIntoViewIfNeeded();
      const nextLookbookBtn = gal.getByRole('button', { name: 'Siguiente diseño en colección' });
      const initialTrackLeft = await grid.evaluate((el) => el.scrollLeft);
      await nextLookbookBtn.click();
      await page.waitForTimeout(160);
      const midTrackLeft = await grid.evaluate((el) => el.scrollLeft);
      await page.waitForTimeout(480);
      const finalTrackLeft = await grid.evaluate((el) => el.scrollLeft);
      expect(finalTrackLeft, 'lookbook arrow scrolls forward').toBeGreaterThan(initialTrackLeft + 100);
      expect(midTrackLeft, 'lookbook arrow animates smoothly mid-glide').toBeGreaterThan(initialTrackLeft + 10);
      expect(midTrackLeft, 'lookbook arrow is still gliding at 160ms').toBeLessThan(finalTrackLeft - 10);

      // Switch filter tab and verify grid smoothly transitions and updates
      await gal.getByRole('button', { name: 'Relieve floral', exact: true }).click();
      await page.waitForTimeout(460);
      await expect(gal.getByTestId('lookbook-grid')).toBeVisible();
      await gal.getByRole('button', { name: 'Todos', exact: true }).click();
      await page.waitForTimeout(460);

      const items = gal.getByTestId('lookbook-grid').getByRole('button', { name: /^(Ampliar|Ver) diseño/ });
      expect(await items.count()).toBeGreaterThan(5);
      await items.first().scrollIntoViewIfNeeded();
      await items.first().click();
      const dlg = gal.locator('dialog');
      await expect(dlg).toBeVisible();
      // Gallery preview modals must NOT include a direct WhatsApp link (only "Cotizar este diseño")
      await expect(dlg.locator('a[href^="https://wa.me"]')).toHaveCount(0);
      await expect(dlg.getByRole('button', { name: 'Cotizar este diseño' })).toBeVisible();
      const t1 = await dlg.locator('h3').innerText();
      await dlg.getByRole('button', { name: 'Siguiente diseño' }).click();
      const t2 = await dlg.locator('h3').innerText();
      expect(t2).not.toBe(t1);
      await dlg.getByRole('button', { name: 'Diseño anterior' }).click();
      expect(await dlg.locator('h3').innerText()).toBe(t1);
      await page.waitForTimeout(260);
      await page.screenshot({ path: `${SHOTS}\\${vp.name}-lightbox.png` });
      await dlg.getByRole('button', { name: 'Cerrar vista ampliada' }).click();
      await expect(dlg).toBeHidden();
      await items.first().click();
      await expect(dlg).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dlg).toBeHidden();
      expect(errors).toEqual([]);
    });

    test('Mesa creativa aligns its actions with the desktop grid and keeps the mobile quote centered', async ({ page }) => {
      await gotoClean(page);
      const table = page.locator('#mesa-creativa');
      const quote = table.getByRole('button', { name: 'Cotizar mi diseño por WhatsApp' });
      await table.evaluate(el => el.scrollIntoView({ block: 'center' }));
      if (vp.isMobile) {
        const box = (await quote.boundingBox())!;
        expect(Math.abs(box.x + box.width / 2 - vp.width / 2)).toBeLessThan(1);
        return;
      }

      for (const width of [1024, 1366, 1920, 2560, 3440]) {
        await page.setViewportSize({ width, height: vp.height });
        const left = (await table.boundingBox())!.x;
        const edges = await page.locator(
          '#carta-heading, #galeria-heading, #coleccion, #mesa-heading, #mesa-creativa p, #probador-3d h2, #ubicacion',
        ).evaluateAll(elements => elements.map(element => element.getBoundingClientRect().left));
        const reset = table.getByRole('button', { name: 'Reordenar fotos' });
        edges.push((await reset.boundingBox())!.x, (await quote.boundingBox())!.x);
        for (const x of edges) expect(Math.abs(x - left), `left edge at ${width}px`).toBeLessThan(1);
        const track = page.getByTestId('lookbook-grid');
        const fourth = (await track.getByRole('button').nth(3).boundingBox())!;
        expect(Math.abs(fourth.x + fourth.width - (width - left))).toBeLessThan(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        const controls = page.locator('#probador-3d fieldset > div');
        expect(await controls.evaluateAll(groups => groups.every(group => group.scrollWidth <= group.clientWidth))).toBe(true);
      }
      await quote.click();
      await expect(page.locator('#booking-drawer-title')).toBeVisible();
    });

    test('Mesa creativa keeps the tilted photo inside the table during drag, release and resize', async ({ page }) => {
      const errors = await gotoClean(page);
      const card = page.locator('#galeria [data-lenis-prevent-touch]').first();
      await card.evaluate((el) => el.parentElement!.scrollIntoView({ block: 'center' }));
      const margins = () => card.evaluate((el) => {
        const table = el.parentElement!.getBoundingClientRect();
        const photo = el.getBoundingClientRect();
        return [
          photo.left - table.left, photo.top - table.top,
          table.right - photo.right, table.bottom - photo.bottom,
        ];
      });
      const start = (await card.boundingBox())!;
      await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
      await page.mouse.down();
      for (const edge of [1, 0, 1]) {
        await page.mouse.move(edge ? vp.width - 2 : 2, edge ? vp.height - 2 : 85, { steps: 4 });
        await expect.poll(async () => {
          const distances = await margins();
          return Math.max(distances[2 * edge], distances[2 * edge + 1]);
        }).toBeLessThan(3);
        expect(Math.min(...await margins())).toBeGreaterThanOrEqual(0);
      }
      const atRelease = await margins();
      await page.mouse.up();
      await page.waitForTimeout(350);
      expect(await margins()).toEqual(atRelease);
      await expect(page.locator('#galeria dialog')).toBeHidden();
      await page.setViewportSize({ width: 320, height: 700 });
      await expect.poll(async () => Math.min(...await margins())).toBeGreaterThanOrEqual(0);
      const openCard = card.locator('button');
      if (vp.hasTouch) await openCard.tap();
      else await openCard.click();
      await expect(page.locator('#galeria dialog')).toBeVisible();
      expect(errors).toEqual([]);
    });

    test('lookbook keeps rapid arrow inputs and advances one design per drag', async ({ page }) => {
      const errors = await gotoClean(page);
      const grid = page.getByTestId('lookbook-grid');
      const next = page.getByRole('button', { name: 'Siguiente diseño en colección' });
      const previous = page.getByRole('button', { name: 'Diseño anterior en colección' });
      const slider = page.getByRole('slider', { name: 'Explorar diseños de la colección' });
      const count = await grid.getByRole('button').count();
      expect(count).toBeGreaterThan(5);
      await grid.evaluate((el) => el.scrollIntoView({ block: 'center' }));

      async function expectPosition(index: number) {
        await expect(slider).toHaveValue(String(index));
        await expect(slider).toHaveAttribute('aria-valuetext', `Diseño ${index + 1} de ${count}`);
        await expect.poll(() => grid.evaluate((el, fraction) => {
          const expected = fraction * (el.scrollWidth - el.clientWidth);
          return Math.abs(el.scrollLeft - expected);
        }, index / (count - 1))).toBeLessThan(1);
      }

      for (const button of [next, previous]) {
        for (let step = 1; step < count; step++) {
          if (vp.hasTouch) await button.tap();
          else await button.click();
        }
        await expectPosition(button === next ? count - 1 : 0);
        await expect(button).toBeDisabled();
      }

      const box = (await grid.boundingBox())!;
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width - 20, y);
      await page.mouse.down();
      await page.mouse.move(box.x + 20, y, { steps: 6 });
      await page.mouse.up();
      await expectPosition(1);
      await expect(page.locator('dialog[open]')).toHaveCount(0);
      await next.click();
      await previous.click();
      await previous.click();
      await expectPosition(0);
      expect(errors).toEqual([]);
    });

    test('no unnecessary cookie banner or footer cookie preferences', async ({ page }) => {
      await gotoClean(page);
      await expect(page.getByRole('complementary', { name: 'Preferencias de cookies' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Preferencias de cookies' })).toHaveCount(0);
    });

    test('legal routes, 404, robots, sitemap, internal links', async ({ page, request }) => {
      for (const [path, re] of [
        ['/privacidad', /privacidad/i],
        ['/terminos', /t[eé]rminos/i],
      ] as const) {
        const errors = await gotoClean(page, path);
        await expect(page.locator('h1').first()).toContainText(re);
        expect(errors).toEqual([]);
      }
      const errors = await gotoClean(page, '/pagina-inexistente');
      await expect(page.locator('main')).toContainText('Error 404');
      await expect(page.locator('h1').first()).toContainText(/no encontrada/i);
      await expect(page.getByRole('link').filter({ hasText: /inicio/i }).first()).toBeVisible();
      expect(errors).toEqual([]);

      const robots = await request.get('/robots.txt');
      expect(robots.status()).toBe(200);
      expect(await robots.text()).toContain('Sitemap:');
      const sm = await request.get('/sitemap.xml');
      expect(sm.status()).toBe(200);
      expect(await sm.text()).toContain('<urlset');

      // internal links
      for (const p of ['/', '/privacidad', '/terminos']) {
        await page.goto(p);
        await page.locator('main').waitFor({ state: 'attached' });
        const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href') as string));
        for (const h of new Set(hrefs)) {
          if (h.startsWith('#')) {
            if (h.length > 1) {
              await page.goto('/');
              await expect(page.locator(h), `anchor ${h} on /`).toBeAttached();
              await page.goto(p);
            }
          } else if (h.startsWith('/')) {
            const r = await request.get(h);
            expect(r.status(), `link ${h}`).toBe(200);
          }
        }
      }
    });

    if (vp.isMobile) {
      test('mobile sidebar opens/closes smoothly and navigates under OS reduced-motion', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const errors = await gotoClean(page);
        await acceptCookies(page);

        const openBtn = page.getByRole('button', { name: 'Abrir menú de navegación' });
        await openBtn.click();
        const drawer = page.locator('#navbar-drawer');
        await expect(drawer).toBeVisible();
        await page.waitForTimeout(480);

        // Verify every mobile sidebar navigation item has an editorial SVG icon
        const drawerLinks = drawer.locator('nav a');
        const drawerLinkCount = await drawerLinks.count();
        expect(drawerLinkCount).toBe(5);
        for (let i = 0; i < drawerLinkCount; i += 1) {
          expect(await drawerLinks.nth(i).locator('svg').count()).toBeGreaterThanOrEqual(1);
        }

        // Keep the dock shortcuts in reading order.
        const dockNav = page.getByRole('navigation', { name: 'Accesos rápidos móviles' });
        const dockLabels = await dockNav.locator('a').allInnerTexts();
        expect(dockLabels.map((t) => t.trim())).toEqual(['Servicios', 'Portafolio', 'Estudio']);

        await page.screenshot({ path: `${SHOTS}\\mobile-drawer-open.png` });

        // Pressing Enter on close button or clicking it closes smoothly
        await drawer.getByRole('button', { name: 'Cerrar menú de navegación' }).click();
        await expect(drawer).toBeHidden({ timeout: 2000 });

        // Open again and select Servicios to verify true multi-frame smooth scroll glide (not instant teleport)
        await openBtn.click();
        await expect(drawer).toBeVisible();
        await page.waitForTimeout(300);
        await drawer.getByRole('link', { name: /Servicios/i }).click();
        await page.waitForTimeout(520);
        const midY = await page.evaluate(() => window.scrollY);
        await expect(drawer).toBeHidden({ timeout: 2000 });
        await page.waitForTimeout(1200);
        const scrollY = await page.evaluate(() => window.scrollY);
        expect(scrollY).toBeGreaterThan(400);
        expect(midY, 'sidebar scroll glides smoothly instead of instant teleport').toBeGreaterThan(40);
        expect(midY, 'sidebar scroll is still in motion mid-glide').toBeLessThan(scrollY - 80);

        // Tap Estudio from bottom mobile dock and verify multi-frame smooth glide too
        await page.getByRole('navigation', { name: 'Accesos rápidos móviles' }).getByRole('link', { name: 'Estudio' }).click();
        await page.waitForTimeout(320);
        const dockMidY = await page.evaluate(() => window.scrollY);
        await page.waitForTimeout(1150);
        const dockFinalY = await page.evaluate(() => window.scrollY);
        expect(dockFinalY).toBeGreaterThan(scrollY + 300);
        expect(dockMidY, 'dock scroll glides smoothly instead of instant teleport').toBeGreaterThan(scrollY + 20);
        expect(dockMidY, 'dock scroll is still mid-glide at 320ms').toBeLessThan(dockFinalY - 60);

        // Verify iPhone SE (375px) breathable padding on expanded Services card
        await page.setViewportSize({ width: 375, height: 667 });
        await page.locator('#servicios').scrollIntoViewIfNeeded();
        await page.waitForTimeout(450);
        const cardPad = await page.evaluate(() => {
          const panel = document.querySelector('#servicios [id$="-panel"]:not([aria-hidden="true"]) > div > div');
          if (!panel) return null;
          const s = getComputedStyle(panel);
          return { pl: parseFloat(s.paddingLeft), pr: parseFloat(s.paddingRight) };
        });
        expect(cardPad && cardPad.pl >= 18 && cardPad.pr >= 18, 'iPhone SE service card horizontal padding >= 18px').toBe(true);
        await page.screenshot({ path: `${SHOTS}\\iphone-se-services.png` });
        await page.setViewportSize({ width: vp.width, height: vp.height });

        // Verify dragging vertically on the 3D canvas locks page scroll on mobile
        await page.locator('#probador-3d').scrollIntoViewIfNeeded();
        const canvas = page.locator('#probador-3d canvas').first();
        await expect(canvas).toBeVisible({ timeout: 10000 });
        await canvas.scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        const box = await canvas.boundingBox();
        expect(box).not.toBeNull();
        const beforeY = await page.evaluate(() => window.scrollY);
        await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
        await page.mouse.down();
        await page.mouse.move(box!.x + box!.width / 2 + 40, box!.y + box!.height / 2 - 70, { steps: 8 });
        await page.mouse.up();
        await page.waitForTimeout(200);
        const afterY = await page.evaluate(() => window.scrollY);
        expect(Math.abs(afterY - beforeY)).toBeLessThan(10);
        expect(errors).toEqual([]);
      });

      test('touch targets >= 44px', async ({ page }) => {
        await gotoClean(page);
        await acceptCookies(page);
        const targets = [
          page.locator('header').getByRole('button', { name: /agendar/i }).first(),
          page.locator('section').first().getByRole('link', { name: /whatsapp|agendar|cotiz/i }).first(),
          page.locator('section').first().getByRole('button', { name: /whatsapp|agendar|cotiz/i }).first(),
          page.getByRole('navigation', { name: 'Accesos rápidos móviles' }).getByRole('link', { name: 'Servicios' }),
          page.getByRole('navigation', { name: 'Accesos rápidos móviles' }).getByRole('link', { name: 'Portafolio' }),
          page.getByRole('navigation', { name: 'Accesos rápidos móviles' }).getByRole('button', { name: 'WhatsApp' }),
        ];
        let checked = 0;
        for (const t of targets) {
          if (await t.count() === 0 || !(await t.isVisible().catch(() => false))) continue;
          const box = await t.boundingBox();
          expect(box!.height, await t.innerText().catch(() => 'target')).toBeGreaterThanOrEqual(43.5);
          checked++;
        }
        expect(checked).toBeGreaterThanOrEqual(3);
      });
    }
  });
}
