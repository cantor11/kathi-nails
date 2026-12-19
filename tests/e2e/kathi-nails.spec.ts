import { test, expect, type Page } from '@playwright/test';

const SHOTS =
  process.env.SHOTS_DIR ??
  'C:\\Users\\Jr Cantor\\.gemini\\antigravity\\brain\\bdbc422a-a1c3-44fa-9975-02b9349dc4a1';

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

    test('no console errors, no overflow, images ok, services present, screenshots', async ({ page }) => {
      const errors = await gotoClean(page);
      await expect(page.locator('h1').first()).toBeVisible();
      await page.screenshot({ path: `${SHOTS}\\${vp.name}-hero.png` });
      await acceptCookies(page);
      await scrollThrough(page);

      const overflow = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
      }));
      expect(overflow.sw, 'horizontal overflow').toBeLessThanOrEqual(overflow.iw);

      // eager-load all lazy images
      await page.evaluate(() => {
        document.querySelectorAll('img[loading="lazy"]').forEach((i) => ((i as HTMLImageElement).loading = 'eager'));
      });
      await page.waitForTimeout(1500);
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
      const html = await page.content();
      for (const s of SERVICES) expect(html, `service ${s}`).toContain(s.replace(/&/g, '&amp;'));

      // screenshots of sections
      const shot = async (sel: string, file: string) => {
        const el = page.locator(sel).first();
        await el.scrollIntoViewIfNeeded();
        await page.waitForTimeout(900);
        await el.screenshot({ path: `${SHOTS}\\${file}` });
      };
      if (vp.isMobile) {
        const story = page.locator('section').filter({ has: page.locator('text=/proceso|craft|paso|detalle/i') }).nth(1);
        await page.locator('section').nth(1).scrollIntoViewIfNeeded();
        await page.waitForTimeout(900);
        await page.screenshot({ path: `${SHOTS}\\mobile-scrollytelling.png` });
        void story;
        await shot('#servicios', 'mobile-services.png');
        await shot('#galeria', 'mobile-gallery.png');
      } else {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${SHOTS}\\desktop-full.png`, fullPage: true });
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
      const ctas = card.getByRole('button', { name: /Cotizar y agendar por WhatsApp/ });
      expect(await ctas.count()).toBeGreaterThanOrEqual(9);

      // pre-selection for every service
      for (let i = 0; i < 9; i++) {
        await card.scrollIntoViewIfNeeded();
        await ctas.nth(i).scrollIntoViewIfNeeded();
        await ctas.nth(i).click();
        const dlg = page.locator('dialog[aria-labelledby="booking-drawer-title"]');
        await expect(dlg).toBeVisible();
        const selected = await dlg.locator('#booking-servicio').inputValue();
        expect(SERVICES, `preselected ${selected}`).toContain(selected);
        if (i === 6) {
          // keep last for form tests; here just check, then close
        }
        await dlg.getByRole('button', { name: 'Cerrar ventana de reserva' }).click();
        await expect(dlg).toBeHidden();
      }

      await ctas.nth(2).scrollIntoViewIfNeeded();
      await ctas.nth(2).click();
      const dlg = page.locator('dialog[aria-labelledby="booking-drawer-title"]');
      await expect(dlg).toBeVisible();
      await expect(dlg.locator('#booking-servicio')).toHaveValue('Builder gel');

      // empty submit -> Zod error
      await dlg.getByRole('button', { name: /Cotizar y agendar por WhatsApp/ }).click();
      await expect(dlg.getByRole('alert').first()).toContainText('nombre');
      expect(await page.evaluate(() => (window as unknown as { __opened: unknown[] }).__opened.length)).toBe(0);

      // honeypot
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
      expect(text).toContain('Camila Torres');
      expect(text).toContain('Builder gel');
      expect(opened[0][2]).toContain('noopener');
      expect(errors).toEqual([]);
    });

    test('portfolio lightbox', async ({ page }) => {
      const errors = await gotoClean(page);
      await acceptCookies(page);
      const gal = page.locator('#galeria');
      await gal.scrollIntoViewIfNeeded();
      const items = gal.getByRole('button', { name: /^Ver diseño en detalle:/ });
      expect(await items.count()).toBeGreaterThan(5);
      await items.first().scrollIntoViewIfNeeded();
      await items.first().click();
      const dlg = gal.locator('dialog');
      await expect(dlg).toBeVisible();
      const t1 = await dlg.locator('h3').innerText();
      await dlg.getByRole('button', { name: 'Siguiente diseño' }).click();
      const t2 = await dlg.locator('h3').innerText();
      expect(t2).not.toBe(t1);
      await dlg.getByRole('button', { name: 'Diseño anterior' }).click();
      expect(await dlg.locator('h3').innerText()).toBe(t1);
      await page.screenshot({ path: `${SHOTS}\\${vp.name}-lightbox.png` });
      await dlg.getByRole('button', { name: 'Cerrar vista ampliada' }).click();
      await expect(dlg).toBeHidden();
      await items.first().click();
      await expect(dlg).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dlg).toBeHidden();
      expect(errors).toEqual([]);
    });

    test('cookie banner persistence', async ({ page }) => {
      await gotoClean(page);
      const banner = page.getByRole('complementary', { name: 'Preferencias de cookies' });
      await expect(banner).toBeVisible();
      await banner.getByRole('button', { name: 'Rechazar' }).click();
      await expect(banner).toBeHidden();
      expect(await page.evaluate(() => localStorage.getItem('kathi_cookie_consent'))).toBe('rejected');
      await page.reload();
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(banner).toBeHidden();
      await page.evaluate(() => localStorage.removeItem('kathi_cookie_consent'));
      await page.reload();
      await expect(banner).toBeVisible();
      await banner.getByRole('button', { name: 'Aceptar' }).click();
      expect(await page.evaluate(() => localStorage.getItem('kathi_cookie_consent'))).toBe('accepted');
      await page.reload();
      await expect(banner).toBeHidden();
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
        const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href') as string));
        for (const h of new Set(hrefs)) {
          if (h.startsWith('#')) {
            if (h.length > 1) {
              await page.goto('/');
              expect(await page.locator(h).count(), `anchor ${h} on /`).toBeGreaterThan(0);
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
      test('touch targets >= 44px', async ({ page }) => {
        await gotoClean(page);
        await acceptCookies(page);
        const targets = [
          page.locator('header').getByRole('button', { name: /agendar/i }).first(),
          page.locator('section').first().getByRole('link', { name: /whatsapp|agendar|cotiz/i }).first(),
          page.locator('section').first().getByRole('button', { name: /whatsapp|agendar|cotiz/i }).first(),
          page.getByRole('navigation', { name: 'Accesos rápidos móviles' }).getByRole('link', { name: 'Servicios' }),
          page.getByRole('navigation', { name: 'Accesos rápidos móviles' }).getByRole('link', { name: 'Galería' }),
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
