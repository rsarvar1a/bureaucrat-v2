/** Colour as the picker works it: `#rrggbb` on the outside, hue, saturation and value inside. Pure. */
export type Hsv = { h: number; s: number; v: number };

/** `#rgb` or `#rrggbb`, with or without the hash, as `#rrggbb`; null if it is neither. */
export const parseHex = (typed: string): string | null => {
  const text = typed.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(text)) return `#${[...text].map((digit) => digit + digit).join('')}`;
  return /^[0-9a-f]{6}$/.test(text) ? `#${text}` : null;
};

/** Hue in degrees (0 to 360), saturation and value from 0 to 1. A grey has no hue of its own: 0. */
export const hexToHsv = (hex: string): Hsv => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const spread = max - Math.min(r, g, b);
  let h = 0;
  if (spread > 0) {
    if (max === r) h = ((g - b) / spread) % 6;
    else if (max === g) h = (b - r) / spread + 2;
    else h = (r - g) / spread + 4;
  }
  return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : spread / max, v: max };
};

export const hsvToHex = ({ h, s, v }: Hsv): string => {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    const value = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
};
