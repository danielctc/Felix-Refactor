import { DesignTokens, PartialDesignTokens, ThemeMode } from "./types";

const clone = <T>(value: T): T => {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
};

export const ensureHslFormat = (value: string): string | null => {
  if (!value) return null;
  const trimmed = value.trim();
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
  if (hexMatch.test(trimmed)) {
    return hexToHsl(trimmed);
  }
  const hslMatch = /^-?\d+(?:\.\d+)?\s+-?\d+(?:\.\d+)?%\s+-?\d+(?:\.\d+)?%$/i;
  if (hslMatch.test(trimmed)) {
    return normaliseHsl(trimmed);
  }
  return null;
};

export const normaliseHsl = (value: string): string => {
  const trimmed = value.trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length < 3) {
    return trimmed;
  }
  const [h, s, l] = parts;
  const hue = Number.parseFloat(h);
  const sat = Number.parseFloat(s.replace(/%/g, ""));
  const lig = Number.parseFloat(l.replace(/%/g, ""));
  if ([hue, sat, lig].some((component) => Number.isNaN(component))) {
    return trimmed;
  }
  const clampedHue = ((hue % 360) + 360) % 360;
  const clampedSat = clamp(sat, 0, 100);
  const clampedLig = clamp(lig, 0, 100);
  return `${round(clampedHue)} ${round(clampedSat)}% ${round(clampedLig)}%`;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const round = (value: number) =>
  Number.isFinite(value) ? Number(value.toFixed(2)).toString() : "0";

export const hslToHex = (value: string): string => {
  const match = value.match(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)%\s+(-?\d+(?:\.\d+)?)%/);
  if (!match) return "#000000";
  const h = ((Number.parseFloat(match[1]) % 360) + 360) % 360;
  const s = clamp(Number.parseFloat(match[2]), 0, 100) / 100;
  const l = clamp(Number.parseFloat(match[3]), 0, 100) / 100;

  if (s === 0) {
    const gray = Math.round(l * 255);
    const hex = gray.toString(16).padStart(2, "0");
    return `#${hex}${hex}${hex}`.toUpperCase();
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const r = hue2rgb(p, q, h / 360 + 1 / 3);
  const g = hue2rgb(p, q, h / 360);
  const b = hue2rgb(p, q, h / 360 - 1 / 3);

  return `#${Math.round(r * 255)
    .toString(16)
    .padStart(2, "0")}${Math.round(g * 255)
    .toString(16)
    .padStart(2, "0")}${Math.round(b * 255)
    .toString(16)
    .padStart(2, "0")}`.toUpperCase();
};

export const hexToHsl = (hex: string): string | null => {
  let sanitized = hex.replace("#", "");
  if (sanitized.length === 3) {
    sanitized = sanitized
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (sanitized.length !== 6) return null;

  const r = Number.parseInt(sanitized.substring(0, 2), 16) / 255;
  const g = Number.parseInt(sanitized.substring(2, 4), 16) / 255;
  const b = Number.parseInt(sanitized.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return `${round(h * 360)} ${round(s * 100)}% ${round(l * 100)}%`;
};

export const mergeDesignTokens = (
  base: DesignTokens,
  override?: PartialDesignTokens | null
): DesignTokens => {
  if (!override) return clone(base);
  const result: DesignTokens = clone(base);
  if (override.colors) {
    (Object.keys(override.colors) as ThemeMode[]).forEach((mode) => {
      const modeTokens = override.colors?.[mode];
      if (!modeTokens) return;
      Object.entries(modeTokens).forEach(([token, value]) => {
        if (value) {
          result.colors[mode][token as keyof typeof modeTokens] = value;
        }
      });
    });
  }
  if (override.radii?.base) {
    result.radii.base = override.radii.base;
  }
  if (override.typography) {
    if (override.typography.fontFamilies) {
      result.typography.fontFamilies = {
        ...result.typography.fontFamilies,
        ...override.typography.fontFamilies,
      };
    }
    if (override.typography.baseFontSize) {
      result.typography.baseFontSize = override.typography.baseFontSize;
    }
    if (override.typography.lineHeight) {
      result.typography.lineHeight = override.typography.lineHeight;
    }
  }
  return result;
};

export const areTokensEqual = (a: DesignTokens, b: DesignTokens): boolean => {
  return JSON.stringify(a) === JSON.stringify(b);
};
