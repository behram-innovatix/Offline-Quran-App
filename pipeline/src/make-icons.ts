/**
 * Generates the app icon and splash images from one original vector design:
 * a gold eight-pointed star (Rub el Hizb shape) around an open book, on deep green.
 * No text is drawn (in particular, no Quran text).
 *
 *   npm run pipeline:icons
 */
import path from 'node:path';

import sharp from 'sharp';

import { PROJECT_DIR } from './lib.ts';

export const BRAND = {
  green: '#004F3B' /* emerald-900 */,
  greenLight: '#006045' /* emerald-800 */,
  gold: '#FFB900' /* amber-400 */,
  paper: '#FFFBEB' /* amber-50 */,
  paperShade: '#FEF3C6' /* amber-100 */,
};

const SIZE = 1024;
const C = SIZE / 2;

/** Eight-pointed star made of two overlapping squares, circumradius `r`. */
function star(r: number, fill: string, stroke: string, strokeWidth: number): string {
  const half = r / Math.SQRT2;
  const square = `M ${C - half} ${C - half} H ${C + half} V ${C + half} H ${C - half} Z`;
  return `
    <g fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round">
      <path d="${square}" />
      <path d="${square}" transform="rotate(45 ${C} ${C})" />
    </g>
    <path d="${square}" fill="${fill}" stroke="none" />
    <path d="${square}" fill="${fill}" stroke="none" transform="rotate(45 ${C} ${C})" />`;
}

/** Open book centred at (C, C + dy), width w. */
function book(w: number, dy: number, paper: string, shade: string, line: string): string {
  const x0 = C - w / 2;
  const x1 = C + w / 2;
  const top = C - w * 0.22 + dy;
  const bottom = C + w * 0.2 + dy;
  const dip = w * 0.07;
  const left = `M ${C} ${top + dip}
    C ${C - w * 0.18} ${top - dip} ${x0 + w * 0.12} ${top - dip} ${x0} ${top}
    L ${x0} ${bottom}
    C ${x0 + w * 0.12} ${bottom - dip * 1.6} ${C - w * 0.18} ${bottom - dip * 1.6} ${C} ${bottom + dip * 0.4} Z`;
  const right = `M ${C} ${top + dip}
    C ${C + w * 0.18} ${top - dip} ${x1 - w * 0.12} ${top - dip} ${x1} ${top}
    L ${x1} ${bottom}
    C ${x1 - w * 0.12} ${bottom - dip * 1.6} ${C + w * 0.18} ${bottom - dip * 1.6} ${C} ${bottom + dip * 0.4} Z`;
  // Faint ruled lines on each page (decorative, not text).
  const lines = [0.32, 0.5, 0.68]
    .map((f) => {
      const y = top + (bottom - top) * f;
      return `<path d="M ${x0 + w * 0.08} ${y} Q ${C - w * 0.2} ${y - dip * 0.6} ${C - w * 0.05} ${y + dip * 0.3}" />
              <path d="M ${x1 - w * 0.08} ${y} Q ${C + w * 0.2} ${y - dip * 0.6} ${C + w * 0.05} ${y + dip * 0.3}" />`;
    })
    .join('');
  return `
    <path d="${left}" fill="${paper}" />
    <path d="${right}" fill="${shade}" />
    <g fill="none" stroke="${line}" stroke-width="${w * 0.012}" stroke-linecap="round" opacity="0.55">${lines}</g>
    <path d="M ${C} ${top + dip} L ${C} ${bottom + dip * 0.4}" stroke="${line}" stroke-width="${w * 0.014}" />`;
}

/** The emblem (star + book) at a given scale, in brand colours or a single colour. */
function emblem(scale: number, mono?: string): string {
  const r = 330 * scale;
  return `
    ${star(r, mono ? 'none' : BRAND.greenLight, mono ?? BRAND.gold, 34 * scale)}
    ${book(430 * scale, 10 * scale, mono ?? BRAND.paper, mono ?? BRAND.paperShade, mono ? 'none' : BRAND.green)}`;
}

function svg(content: string, background?: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
    ${background ? `<rect width="${SIZE}" height="${SIZE}" fill="${background}" />` : ''}
    ${content}
  </svg>`;
}

async function png(file: string, content: string): Promise<void> {
  const out = path.join(PROJECT_DIR, 'assets', 'images', file);
  await sharp(Buffer.from(content)).png({ compressionLevel: 9 }).toFile(out);
  console.log(`  ${path.relative(PROJECT_DIR, out)}`);
}

async function main(): Promise<void> {
  console.log('Generating icons and splash...');
  // App icon (iOS + legacy Android): full-bleed, no transparency.
  await png('icon.png', svg(emblem(1.0), BRAND.green));
  // Android adaptive icon: the launcher masks a circle/squircle, so the emblem stays
  // inside the central safe zone (about 66% of the canvas).
  await png('android-icon-foreground.png', svg(emblem(0.85)));
  await png('android-icon-background.png', svg('', BRAND.green));
  await png('android-icon-monochrome.png', svg(emblem(0.85, '#FFFFFF')));
  // Splash image (shown centred on the brand-green background).
  await png('splash-icon.png', svg(emblem(1.0)));
  await png('favicon.png', svg(emblem(1.0), BRAND.green));
  // Android status-bar notification icon: white silhouette on transparent, 96x96.
  const notif = path.join(PROJECT_DIR, 'assets', 'images', 'notification-icon.png');
  await sharp(Buffer.from(svg(emblem(1.25, '#FFFFFF'))))
    .resize(96, 96)
    .png()
    .toFile(notif);
  console.log(`  ${path.relative(PROJECT_DIR, notif)}`);
  console.log('Done.');
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
