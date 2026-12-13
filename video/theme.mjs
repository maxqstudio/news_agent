// Tema layout bersama untuk CLI (Node) dan komposisi Remotion (browser).
// Jangan impor modul Node di sini.

export const formats = {
  '9:16': {width: 1080, height: 1920, label: 'Vertikal (Reels, Shorts, TikTok, Story)'},
  '4:5': {width: 1080, height: 1350, label: 'Potret feed (Facebook, Instagram)'},
  '1:1': {width: 1080, height: 1080, label: 'Persegi (feed)'},
  '16:9': {width: 1920, height: 1080, label: 'Lanskap (YouTube, web)'},
};

export const googleFonts = ['Inter', 'Montserrat', 'Poppins', 'Oswald', 'Bebas Neue', 'Plus Jakarta Sans', 'Roboto', 'Lato', 'Anton', 'Open Sans'];
export const fonts = ['Arial', ...googleFonts];
export const colorKeys = ['background', 'panel', 'accent', 'text', 'muted', 'line'];
export const logoPositions = ['kiri-atas', 'kanan-atas', 'tidak'];
export const watermarkPositions = ['kiri-atas', 'kanan-atas', 'kiri-bawah', 'kanan-bawah', 'tidak'];
export const datePositions = ['header', 'footer', 'tidak'];
export const safezoneModes = ['reels', 'tidak'];

export const templates = {
  klasik: {
    description: 'Header atas, judul besar, visual di tengah, subtitle dan kredit di bawah. Tampilan bawaan v1.1.',
    colors: {background: '#0b151e', panel: '#060c11', accent: '#f6c15d', text: '#f4f3ed', muted: '#b1c3cd', line: '#36505f'},
    fonts: {heading: 'Arial', body: 'Arial'},
    logo: 'tidak',
  },
  sorot: {
    description: 'Visual layar penuh dengan gradasi gelap, label berwarna dan judul di bagian bawah. Cocok untuk footage kuat.',
    colors: {background: '#000000', panel: '#000000', accent: '#e63946', text: '#ffffff', muted: '#d6d6d6', line: '#e63946'},
    fonts: {heading: 'Montserrat', body: 'Inter'},
    logo: 'kiri-atas',
  },
  kartu: {
    description: 'Latar terang, visual di dalam kartu membulat, judul tebal di bawah visual. Bersih dan mudah dibaca.',
    colors: {background: '#f4f1ea', panel: '#ffffff', accent: '#1d4ed8', text: '#111827', muted: '#4b5563', line: '#d6d3cc'},
    fonts: {heading: 'Plus Jakarta Sans', body: 'Inter'},
    logo: 'kanan-atas',
  },
};

const hex = /^#[0-9a-f]{6}$/i;

// Gabungkan pengaturan tersimpan dengan bawaan template. Proyek lama tanpa tema
// tetap memakai klasik 9:16 sehingga hasil render tidak berubah.
export function resolveTheme(raw = {}) {
  const template = templates[raw.template] ? raw.template : 'klasik';
  const base = templates[template];
  const format = formats[raw.format] ? raw.format : '9:16';
  const colors = {...base.colors};
  for (const key of colorKeys) if (hex.test(raw.colors?.[key] ?? '')) colors[key] = raw.colors[key].toLowerCase();
  const pickFont = value => (typeof value === 'string' && (fonts.includes(value) || /^file:[\w.-]+\.(ttf|otf|woff2?)$/i.test(value)) ? value : null);
  const fontSet = {heading: pickFont(raw.fonts?.heading) ?? base.fonts.heading, body: pickFont(raw.fonts?.body) ?? base.fonts.body};
  const logo = logoPositions.includes(raw.logo) ? raw.logo : base.logo;
  const watermark = watermarkPositions.includes(raw.watermark) ? raw.watermark : 'tidak';
  const opacity = Number(raw.watermarkOpacity);
  const watermarkOpacity = Number.isFinite(opacity) && opacity >= 0.1 && opacity <= 1 ? opacity : 0.8;
  const date = datePositions.includes(raw.date) ? raw.date : 'header';
  const safezone = safezoneModes.includes(raw.safezone) ? raw.safezone : 'reels';
  return {template, format, ...formats[format], colors, fonts: fontSet, logo, watermark, watermarkOpacity, date, safezone, configured: Boolean(raw.template)};
}

function luminance(color) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return Math.round((x + 0.05) / (y + 0.05) * 100) / 100;
}

// Peringatan keterbacaan (WCAG AA 4,5:1 untuk teks, 3:1 untuk aksen).
export function themeWarnings(theme) {
  const {colors} = theme;
  const warnings = [];
  if (contrast(colors.text, colors.background) < 4.5) warnings.push(`Kontras text/background ${contrast(colors.text, colors.background)}:1 di bawah 4,5:1`);
  if (contrast(colors.muted, colors.background) < 3) warnings.push(`Kontras muted/background ${contrast(colors.muted, colors.background)}:1 di bawah 3:1`);
  if (contrast(colors.accent, colors.background) < 3) warnings.push(`Kontras accent/background ${contrast(colors.accent, colors.background)}:1 di bawah 3:1`);
  if (theme.template === 'kartu' && contrast(colors.text, colors.panel) < 4.5) warnings.push('Kontras text/panel di bawah 4,5:1');
  return warnings;
}
