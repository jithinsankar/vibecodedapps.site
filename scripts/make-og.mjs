/**
 * Generates the share and icon images from the live listing data:
 *
 *   public/og.png                1200x630  social preview, with real numbers
 *   public/logo.png               512x512  schema.org Organization logo
 *   public/apple-touch-icon.png   180x180  iOS home screen
 *
 * The two square marks are rasterised from public/favicon.svg, so the logo can
 * never drift from the tab icon.
 *
 * Run with: npm run og
 * It also runs automatically before `npm run build` (see package.json).
 * If sharp is unavailable the script skips quietly, since a missing preview image
 * must never break a build.
 */
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outFile = join(root, 'public', 'og.png');

function escapeXml(value) {
  return value.replace(/[<>&'"]/g, (char) => {
    switch (char) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case "'":
        return '&apos;';
      default:
        return '&quot;';
    }
  });
}

async function readStats() {
  const dir = join(root, 'data', 'apps');
  const files = (await readdir(dir)).filter((file) => file.endsWith('.json'));
  const tools = new Set();
  const replaced = new Set();

  for (const file of files) {
    const listing = JSON.parse(await readFile(join(dir, file), 'utf8'));
    for (const tool of listing.builtWith ?? []) tools.add(tool);
    for (const replacement of listing.replaces ?? []) {
      replaced.add(String(replacement.product).toLowerCase());
    }
  }

  const products = JSON.parse(await readFile(join(root, 'data', 'products.json'), 'utf8'));
  const catalogue = new Set(products.map((product) => product.name.toLowerCase()));
  const covered = [...replaced].filter((name) => catalogue.has(name)).length;

  return { apps: files.length, tools: tools.size, products: products.length, covered };
}

function buildSvg({ apps, products, covered }) {
  const pct = products > 0 ? Math.round((covered / products) * 100) : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#ffffff"/>
  <rect x="24" y="24" width="1152" height="582" rx="24" fill="#fafafa" stroke="#e8e8ec" stroke-width="2"/>

  <rect x="84" y="80" width="44" height="44" rx="11" fill="#0f0f12"/>
  <path d="M107.8 90.5 98.4 103.8h7.1l-1.2 10.2 9.5-13.2h-7.1l1.1-10.3Z" fill="#ffffff"/>
  <text x="144" y="112" font-family="'Segoe UI', Arial, Helvetica, sans-serif"
        font-size="30" font-weight="700" fill="#0f0f12" letter-spacing="-0.8">Vibecoded.</text>

  <text x="84" y="268" font-family="'Segoe UI', Arial, Helvetica, sans-serif"
        font-size="64" font-weight="700" fill="#0f0f12" letter-spacing="-2.2">Discover real vibecoded</text>
  <text x="84" y="344" font-family="'Segoe UI', Arial, Helvetica, sans-serif"
        font-size="64" font-weight="700" fill="#0f0f12" letter-spacing="-2.2">apps &amp; clones.</text>

  <text x="84" y="410" font-family="'Segoe UI', Arial, Helvetica, sans-serif"
        font-size="26" fill="#52525b">Open-source alternatives to Photoshop, Premiere Pro, Procreate, Logic Pro &amp; more.</text>

  <line x1="84" y1="486" x2="1116" y2="486" stroke="#e8e8ec" stroke-width="2"/>

  <text x="84" y="542" font-family="'Segoe UI', Arial, Helvetica, sans-serif"
        font-size="22" font-weight="600" fill="#0f0f12">${escapeXml(
          `${apps} curated apps  ·  ${covered} of ${products} products replaced (${pct}%)`,
        )}</text>

  <text x="1116" y="542" text-anchor="end" font-family="Consolas, 'DejaVu Sans Mono', monospace"
        font-size="19" fill="#858594">vibecodedapps.vercel.app</text>
</svg>`;
}

try {
  const sharp = (await import('sharp')).default;
  const stats = await readStats();
  const svg = buildSvg(stats);

  await mkdir(dirname(outFile), { recursive: true });
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  await writeFile(outFile, png);
  console.log(`og.png written (${stats.apps} apps)`);
} catch (error) {
  console.warn(`[make-og] skipped: ${error.message}`);
}

const icons = [
  { file: join(root, 'public', 'logo.png'), size: 512 },
  { file: join(root, 'public', 'apple-touch-icon.png'), size: 180 },
];

try {
  const sharp = (await import('sharp')).default;
  const favicon = await readFile(join(root, 'public', 'favicon.svg'));

  for (const { file, size } of icons) {
    // Rasterise well above the target and scale down: cheap supersampling, so
    // the question mark's curve stays clean rather than stair-stepping.
    const png = await sharp(favicon, { density: 1152 })
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png({ compressionLevel: 9 })
      .toBuffer();

    await writeFile(file, png);
  }

  console.log(`icons written (${icons.map((icon) => `${icon.size}px`).join(', ')})`);
} catch (error) {
  console.warn(`[icons] skipped: ${error.message}`);
}
