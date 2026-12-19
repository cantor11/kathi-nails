import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MATERIAL_DIR = path.join(ROOT, 'material', 'desmostracion');
const LOGO_SRC = path.join(ROOT, 'material', 'logo.jfif');
const RAW_EDITORIAL_DIR = path.join(ROOT, 'public', 'media', '_raw');

const OUT_PORTFOLIO = path.join(ROOT, 'public', 'media', 'portfolio');
const OUT_REELS = path.join(ROOT, 'public', 'media', 'reels');
const OUT_SERVICES = path.join(ROOT, 'public', 'media', 'services');
const OUT_EDITORIAL = path.join(ROOT, 'public', 'media', 'editorial');
const OUT_BRAND = path.join(ROOT, 'public', 'media', 'brand');
const OUT_PUBLIC = path.join(ROOT, 'public');

/**
 * 19 visually distinct real manicure sets curated from ./material/desmostracion/
 */
const CURATED_PORTFOLIO = [
  // 3d-floral (8)
  {
    slug: 'orquideas-3d-french-rosa',
    source: 'igexport-DUMNyp5kg8O-2.webp',
    category: '3d-floral',
  },
  {
    slug: 'plumeria-blanca-rosa-3d',
    source: 'igexport-DUMOZtwEuz9-2.webp',
    category: '3d-floral',
  },
  {
    slug: 'encaje-nupcial-flor-3d',
    source: 'igexport-DXO9sn6DvJ5-2.webp',
    category: '3d-floral',
  },
  {
    slug: 'vino-aura-dorada-flor-3d',
    source: 'igexport-DURtp9jDMnt.webp',
    category: '3d-floral',
  },
  {
    slug: 'aura-fucsia-flores-relieve',
    source: 'igexport-DWF_1_xDQjh.webp',
    category: '3d-floral',
  },
  {
    slug: 'lavanda-lechosa-flor-cristal',
    source: 'igexport-DWSvEiIDJUt.webp',
    category: '3d-floral',
  },
  {
    slug: 'coral-acuarela-flores-3d',
    source: 'igexport-DWNauQijNpH.webp',
    category: '3d-floral',
  },
  {
    slug: 'menta-pastel-french-floral',
    source: 'igexport-DUeNSgwEnjG-2.webp',
    category: '3d-floral',
  },
  // chrome-gold (5)
  {
    slug: 'vino-cromo-dorado-lazos',
    source: 'igexport-DWIiBITDPAu.webp',
    category: 'chrome-gold',
  },
  {
    slug: 'ojo-de-gato-perla-oro-3d',
    source: 'igexport-DU4cz-RDDWK-2.webp',
    category: 'chrome-gold',
  },
  {
    slug: 'milky-relieve-oro-estrellas',
    source: 'igexport-DVEixLDkoGH.webp',
    category: 'chrome-gold',
  },
  {
    slug: 'french-blanco-clasico-almendra',
    source: 'igexport-DVNPeEfDNGI.webp',
    category: 'chrome-gold',
  },
  {
    slug: 'aura-celeste-destellos-plata',
    source: 'igexport-DUZ_8oejpRA-2.webp',
    category: 'chrome-gold',
  },
  // coquette-arte (6)
  {
    slug: 'encaje-negro-ojo-de-gato-rosa',
    source: 'igexport-DfMJmWPFSd8-2.jpg',
    category: 'coquette-arte',
  },
  {
    slug: 'coquette-pastel-conejito-lazo-3d',
    source: 'igexport-DYquIEhDuEd.webp',
    category: 'coquette-arte',
  },
  {
    slug: 'french-vino-mini-lazos-blancos',
    source: 'igexport-DURucmYjJsH-2.webp',
    category: 'coquette-arte',
  },
  {
    slug: 'cerezas-corazones-lazo-coquette',
    source: 'igexport-DUOcCbJCdke-2.webp',
    category: 'coquette-arte',
  },
  {
    slug: 'rosa-destellos-corazones-cristal',
    source: 'igexport-DVNPeEfDNGI-2.webp',
    category: 'coquette-arte',
  },
  {
    slug: 'gotico-coquette-lazos-telarana',
    source: 'igexport-De00MTglQYU-2.jpg',
    category: 'coquette-arte',
  },
];

const CURATED_REELS = [
  {
    slug: 'reel-01',
    videoSource: 'igexport-De00MTglQYU.mp4',
    posterSource: 'igexport-De00MTglQYU-2.jpg',
  },
  {
    slug: 'reel-02',
    videoSource: 'igexport-DfMJmWPFSd8.mp4',
    posterSource: 'igexport-DfMJmWPFSd8-2.jpg',
  },
];

async function computeDHash(filePath) {
  const { data } = await sharp(filePath)
    .greyscale()
    .resize(9, 8, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  let bits = '';
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      const left = data[y * 9 + x];
      const right = data[y * 9 + x + 1];
      bits += left > right ? '1' : '0';
    }
  }
  return bits;
}

function hammingDistance(a, b) {
  let dist = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) dist += 1;
  }
  return dist;
}

async function deduplicateMaterial() {
  const entries = await fs.readdir(MATERIAL_DIR);
  // Prefer canonical igexport-* filenames over raw CDN export hashes
  const sorted = entries.sort((a, b) => {
    const aIg = a.startsWith('igexport-') ? 0 : 1;
    const bIg = b.startsWith('igexport-') ? 0 : 1;
    if (aIg !== bIg) return aIg - bIg;
    return a.localeCompare(b);
  });

  const shaMap = new Map();
  const dhashList = [];
  const dropped = [];

  for (const name of sorted) {
    const fullPath = path.join(MATERIAL_DIR, name);
    const stat = await fs.stat(fullPath);
    if (!stat.isFile()) continue;

    const buf = await fs.readFile(fullPath);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');

    if (shaMap.has(sha)) {
      dropped.push({
        file: name,
        reason: `exact SHA-256 duplicate of ${shaMap.get(sha)}`,
      });
      continue;
    }
    shaMap.set(sha, name);

    const ext = path.extname(name).toLowerCase();
    if (['.jpg', '.jpeg', '.webp', '.png'].includes(ext)) {
      const dh = await computeDHash(fullPath);
      const near = dhashList.find((item) => hammingDistance(item.dh, dh) <= 2);
      if (near) {
        dropped.push({
          file: name,
          reason: `perceptual re-encoded duplicate of ${near.name}`,
        });
        continue;
      }
      dhashList.push({ name, dh });
    }
  }

  console.log(`[dedup] Scanned ${sorted.length} files, dropped ${dropped.length} duplicates:`);
  for (const d of dropped) {
    console.log(`  - DROPPED ${d.file} (${d.reason})`);
  }
  return new Set(dropped.map((d) => d.file));
}

async function processPortfolio(droppedSet) {
  await fs.mkdir(OUT_PORTFOLIO, { recursive: true });
  const results = [];

  for (const item of CURATED_PORTFOLIO) {
    if (droppedSet.has(item.source)) {
      throw new Error(`Curated source ${item.source} was marked as duplicate!`);
    }
    const srcPath = path.join(MATERIAL_DIR, item.source);
    const out480 = path.join(OUT_PORTFOLIO, `${item.slug}-480.webp`);
    const out960 = path.join(OUT_PORTFOLIO, `${item.slug}-960.webp`);

    const info480 = await sharp(srcPath)
      .rotate()
      .resize({ width: 480, withoutEnlargement: true })
      .webp({ quality: 78, effort: 6 })
      .toFile(out480);

    const info960 = await sharp(srcPath)
      .rotate()
      .resize({ width: 960, withoutEnlargement: true })
      .webp({ quality: 80, effort: 6 })
      .toFile(out960);

    results.push({
      slug: item.slug,
      category: item.category,
      source: item.source,
      w480: info480.width,
      h480: info480.height,
      kb480: +(info480.size / 1024).toFixed(1),
      w960: info960.width,
      h960: info960.height,
      kb960: +(info960.size / 1024).toFixed(1),
    });
  }
  return results;
}

async function processReels(droppedSet) {
  await fs.mkdir(OUT_REELS, { recursive: true });
  const results = [];

  for (const reel of CURATED_REELS) {
    if (droppedSet.has(reel.videoSource)) {
      throw new Error(`Reel source ${reel.videoSource} was marked as duplicate!`);
    }
    const videoSrc = path.join(MATERIAL_DIR, reel.videoSource);
    const posterSrc = path.join(MATERIAL_DIR, reel.posterSource);
    const videoOut = path.join(OUT_REELS, `${reel.slug}.mp4`);
    const posterOut = path.join(OUT_REELS, `${reel.slug}-poster.webp`);

    await fs.copyFile(videoSrc, videoOut);
    const videoStat = await fs.stat(videoOut);

    const posterInfo = await sharp(posterSrc)
      .rotate()
      .resize({ width: 720, withoutEnlargement: true })
      .webp({ quality: 80, effort: 6 })
      .toFile(posterOut);

    results.push({
      slug: reel.slug,
      videoKb: +(videoStat.size / 1024).toFixed(1),
      posterW: posterInfo.width,
      posterH: posterInfo.height,
      posterKb: +(posterInfo.size / 1024).toFixed(1),
    });
  }
  return results;
}

/**
 * Unmattes ./material/logo.jfif from white background cleanly with smooth alpha feathering
 * and color un-premultiplication so zero white halo appears on either light or dark surfaces.
 */
async function processBrandLogoAndFavicons() {
  await fs.mkdir(OUT_BRAND, { recursive: true });

  const { data, info } = await sharp(LOGO_SRC)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rgbaLight = Buffer.alloc(data.length);
  const rgbaDark = Buffer.alloc(data.length);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const distFromWhite = Math.max(255 - r, 255 - g, 255 - b);

    if (distFromWhite <= 10) {
      rgbaLight[i + 3] = 0;
      rgbaDark[i + 3] = 0;
      continue;
    }

    // Smooth feather ramp on anti-aliased edge only; keep interior strokes 100% solid
    const rawT = Math.min(1, Math.max(0, (distFromWhite - 10) / 36));
    const alpha = rawT * rawT * (3 - 2 * rawT);
    const aByte = Math.round(alpha * 255);

    // Recover unmatted edge pigment without amplifying JPEG noise inside solid strokes
    let ufR = r;
    let ufG = g;
    let ufB = b;
    if (alpha < 0.98) {
      const invA = Math.max(alpha, 0.14);
      ufR = Math.round(Math.min(255, Math.max(0, 255 - (255 - r) / invA)));
      ufG = Math.round(Math.min(255, Math.max(0, 255 - (255 - g) / invA)));
      ufB = Math.round(Math.min(255, Math.max(0, 255 - (255 - b) / invA)));
    }

    rgbaLight[i] = ufR;
    rgbaLight[i + 1] = ufG;
    rgbaLight[i + 2] = ufB;
    rgbaLight[i + 3] = aByte;

    // Dark-safe variant: gently lift cool slate pixels ("NAILS" + brush handle) toward blush-silver
    const isCoolSlate = ufB > ufR + 8;
    if (isCoolSlate) {
      rgbaDark[i] = Math.min(255, Math.round(ufR * 0.55 + 247 * 0.45));
      rgbaDark[i + 1] = Math.min(255, Math.round(ufG * 0.55 + 228 * 0.45));
      rgbaDark[i + 2] = Math.min(255, Math.round(ufB * 0.55 + 233 * 0.45));
      rgbaDark[i + 3] = aByte;
    } else {
      rgbaDark[i] = ufR;
      rgbaDark[i + 1] = ufG;
      rgbaDark[i + 2] = ufB;
      rgbaDark[i + 3] = aByte;
    }
  }

  // Trim transparent margins cleanly and add small 10px breathing padding
  const trimmedLightBuf = await sharp(rgbaLight, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .trim({ threshold: 1 })
    .extend({
      top: 10,
      bottom: 10,
      left: 10,
      right: 10,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  const logoOut = path.join(OUT_BRAND, 'logo-kathi.webp');
  const logoInfo = await sharp(trimmedLightBuf)
    .webp({ quality: 90, alphaQuality: 95, effort: 6 })
    .toFile(logoOut);

  const logoDarkOut = path.join(OUT_BRAND, 'logo-kathi-dark.webp');
  const logoDarkInfo = await sharp(rgbaDark, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .trim({ threshold: 1 })
    .extend({
      top: 10,
      bottom: 10,
      left: 10,
      right: 10,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 90, alphaQuality: 95, effort: 6 })
    .toFile(logoDarkOut);

  // Build tasteful circular/rounded-square blush-plum emblem for favicons
  const iconSizes = [
    { name: 'favicon-32.png', size: 32, radius: 8 },
    { name: 'apple-touch-icon.png', size: 180, radius: 40 },
    { name: 'favicon-192.png', size: 192, radius: 44 },
    { name: 'favicon-512.png', size: 512, radius: 116 },
  ];

  const iconResults = [];
  for (const spec of iconSizes) {
    const s = spec.size;
    const strokeW = Math.max(1.5, +(s * 0.035).toFixed(2));
    const inset = +(strokeW / 2).toFixed(2);
    const rx = Math.max(4, spec.radius - inset);

    const bgSvg = Buffer.from(`
      <svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="blushGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FDF6F8" />
            <stop offset="100%" stop-color="#F7E4E9" />
          </linearGradient>
          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#C27C92" />
            <stop offset="100%" stop-color="#6E2D40" />
          </linearGradient>
        </defs>
        <rect x="${inset}" y="${inset}" width="${s - strokeW}" height="${s - strokeW}" rx="${rx}" fill="url(#blushGrad)" stroke="url(#ringGrad)" stroke-width="${strokeW}" />
      </svg>
    `);

    const innerW = Math.round(s * (s <= 32 ? 0.84 : 0.78));
    const resizedLogo = await sharp(trimmedLightBuf)
      .resize({ width: innerW, height: innerW, fit: 'inside' })
      .png()
      .toBuffer();

    const outPath = path.join(OUT_PUBLIC, spec.name);
    const outInfo = await sharp(bgSvg)
      .composite([{ input: resizedLogo, gravity: 'center' }])
      .png({ compressionLevel: 9 })
      .toFile(outPath);

    iconResults.push({
      name: spec.name,
      width: outInfo.width,
      height: outInfo.height,
      kb: +(outInfo.size / 1024).toFixed(1),
    });
  }

  return {
    logo: {
      width: logoInfo.width,
      height: logoInfo.height,
      kb: +(logoInfo.size / 1024).toFixed(1),
    },
    logoDark: {
      width: logoDarkInfo.width,
      height: logoDarkInfo.height,
      kb: +(logoDarkInfo.size / 1024).toFixed(1),
    },
    icons: iconResults,
  };
}

async function findRawFile(baseName) {
  for (const ext of ['.png', '.webp', '.jpg', '.jpeg']) {
    const p = path.join(RAW_EDITORIAL_DIR, `${baseName}${ext}`);
    try {
      await fs.access(p);
      return p;
    } catch {
      // continue
    }
  }
  return null;
}

async function processEditorialIfPresent() {
  await fs.mkdir(OUT_SERVICES, { recursive: true });
  await fs.mkdir(OUT_EDITORIAL, { recursive: true });

  const specs = [
    {
      rawBase: 'cejas',
      outPath: path.join(OUT_SERVICES, 'cejas.webp'),
      width: 960,
      height: 720,
      format: 'webp',
    },
    {
      rawBase: 'pestanas',
      outPath: path.join(OUT_SERVICES, 'pestanas.webp'),
      width: 960,
      height: 720,
      format: 'webp',
    },
    {
      rawBase: 'depilacion',
      outPath: path.join(OUT_SERVICES, 'depilacion.webp'),
      width: 960,
      height: 720,
      format: 'webp',
    },
    {
      rawBase: 'domicilio-cali',
      outPath: path.join(OUT_EDITORIAL, 'domicilio-cali.webp'),
      width: 1200,
      height: 900,
      format: 'webp',
    },
    {
      rawBase: 'og-image-raw',
      outPath: path.join(OUT_PUBLIC, 'og-image.jpg'),
      width: 1200,
      height: 630,
      format: 'jpeg',
    },
  ];

  const processed = [];
  for (const spec of specs) {
    const src = await findRawFile(spec.rawBase);
    if (!src) continue;

    let pipeline = sharp(src)
      .rotate()
      .resize(spec.width, spec.height, { fit: 'cover', position: 'attention' });

    const info =
      spec.format === 'jpeg'
        ? await pipeline.jpeg({ quality: 85, mozjpeg: true }).toFile(spec.outPath)
        : await pipeline.webp({ quality: 82, effort: 6 }).toFile(spec.outPath);

    processed.push({
      name: path.relative(OUT_PUBLIC, spec.outPath).replace(/\\/g, '/'),
      width: info.width,
      height: info.height,
      kb: +(info.size / 1024).toFixed(1),
    });
  }
  return processed;
}

async function main() {
  const droppedSet = await deduplicateMaterial();
  const portfolio = await processPortfolio(droppedSet);
  const reels = await processReels(droppedSet);
  const brand = await processBrandLogoAndFavicons();
  const editorial = await processEditorialIfPresent();

  console.log(
    JSON.stringify({ portfolio, reels, brand, editorial }, null, 2)
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
