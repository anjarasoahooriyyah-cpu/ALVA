export interface Theme { light: boolean; opacity: number; violet: string; accent: string; ground?: string; panel?: string; ink?: string; calm?: boolean }

export const PRESETS: { name: string; theme: Theme }[] = [
  { name: 'Améthyste', theme: { light: false, opacity: 0.35, violet: '#7b3fd1', accent: '#e3a13b' } },
  { name: 'Nuit bleue', theme: { light: false, opacity: 0.35, violet: '#2f62c9', accent: '#3fc1c9', ground: '#0b1330', panel: '#24407a' } },
  { name: 'Émeraude', theme: { light: false, opacity: 0.35, violet: '#147a5c', accent: '#d8b45a', ground: '#08211b', panel: '#1b5443' } },
  { name: 'Bordeaux', theme: { light: false, opacity: 0.35, violet: '#a32a55', accent: '#e08a5b', ground: '#240a14', panel: '#6a2239' } },
  { name: 'Graphite', theme: { light: false, opacity: 0.4, violet: '#5d6470', accent: '#c9a86a', ground: '#121316', panel: '#3b3f48' } },
  { name: 'Lilas clair', theme: { light: true, opacity: 0.45, violet: '#9a6be0', accent: '#d9942b' } },
];

export const isHex = (s: string) => /^#[0-9a-f]{6}$/i.test(s);
export const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Contraste entre deux couleurs (norme WCAG) : sous 4,5 le texte se lit mal. */
export function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, bl] = channels(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const shownColors = (t: Theme) => ({
  violet: t.violet, accent: t.accent,
  ground: t.ground ?? (t.light ? '#ece6f6' : '#1a0b33'),
  panel: t.panel ?? (t.light ? '#ffffff' : '#4a2c7a'),
  ink: t.ink ?? (t.light ? '#23123f' : '#f8f4ff'),
});
