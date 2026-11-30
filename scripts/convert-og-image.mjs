import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, '..', 'public');
const MAX_BYTES = 150 * 1024;

async function toJpegUnderBudget(pngBuffer, startQuality = 80) {
  let quality = startQuality;
  let jpg = await sharp(pngBuffer).jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:2:0' }).toBuffer();
  while (jpg.length > MAX_BYTES && quality > 45) {
    quality -= 5;
    jpg = await sharp(pngBuffer).jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:2:0' }).toBuffer();
  }
  if (jpg.length > MAX_BYTES) {
    // Last resort: slightly shrink then recompress.
    jpg = await sharp(pngBuffer)
      .resize({ width: 1200, withoutEnlargement: true })
      .jpeg({ quality: 45, mozjpeg: true, chromaSubsampling: '4:2:0' })
      .toBuffer();
  }
  return { jpg, quality };
}

for (const [name, width] of [['og-image', 1200], ['og-image-square', 1080]]) {
  const svg = readFileSync(join(publicDir, `${name}.svg`), 'utf-8');
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();
  const { jpg, quality } = await toJpegUnderBudget(Buffer.from(png));
  const out = join(publicDir, `${name}.jpg`);
  writeFileSync(out, jpg);
  const kb = (jpg.length / 1024).toFixed(1);
  console.log(`Created ${name}.jpg (${width}px wide, ${kb} KB, jpeg quality ${quality})`);
  if (jpg.length > MAX_BYTES) {
    console.error(`WARNING: ${name}.jpg is still over ${MAX_BYTES} bytes`);
    process.exitCode = 1;
  }
}
