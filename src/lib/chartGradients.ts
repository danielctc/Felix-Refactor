export interface ChartGradient {
  id: string;
  type: 'linear' | 'radial';
  colors: string[];
  angle?: number; // For linear gradients (0-360)
  stops?: number[]; // Optional custom stop positions (0-100)
}

export interface ChartConfig {
  colors: string[];
  useGradients: boolean;
  gradients: ChartGradient[];
}

export function createLinearGradient(
  id: string,
  colors: string[],
  angle: number = 90
): ChartGradient {
  return {
    id,
    type: 'linear',
    colors,
    angle,
  };
}

export function createRadialGradient(
  id: string,
  colors: string[]
): ChartGradient {
  return {
    id,
    type: 'radial',
    colors,
  };
}

export function generateGradientsFromColors(colors: string[]): ChartGradient[] {
  return colors.map((color, index) => {
    // Create a lighter version of the color for gradient
    const lighterColor = adjustColorLightness(color, 20);
    return createLinearGradient(
      `chart-gradient-${index + 1}`,
      [color, lighterColor],
      135
    );
  });
}

function adjustColorLightness(hslColor: string, amount: number): string {
  // Parse HSL string like "hsl(var(--chart-1))" or "hsl(220 70% 50%)"
  if (hslColor.includes('var(')) {
    // For CSS variables, return a complementary gradient
    return hslColor;
  }
  
  const match = hslColor.match(/hsl\((\d+)\s+(\d+)%\s+(\d+)%\)/);
  if (!match) return hslColor;
  
  const [, h, s, l] = match;
  const newL = Math.min(100, parseInt(l) + amount);
  return `hsl(${h} ${s}% ${newL}%)`;
}

export function applyGradientToChart(gradient: ChartGradient): string {
  return `url(#${gradient.id})`;
}

// Preset gradient palettes
export const GRADIENT_PRESETS = {
  vibrant: [
    createLinearGradient('vibrant-1', ['hsl(0 84% 60%)', 'hsl(15 90% 65%)'], 135),
    createLinearGradient('vibrant-2', ['hsl(200 84% 60%)', 'hsl(220 90% 65%)'], 135),
    createLinearGradient('vibrant-3', ['hsl(280 84% 60%)', 'hsl(300 90% 65%)'], 135),
  ],
  sunset: [
    createLinearGradient('sunset-1', ['hsl(25 95% 53%)', 'hsl(0 84% 60%)'], 90),
    createLinearGradient('sunset-2', ['hsl(340 82% 52%)', 'hsl(280 80% 50%)'], 90),
    createLinearGradient('sunset-3', ['hsl(45 93% 47%)', 'hsl(25 95% 53%)'], 90),
  ],
  ocean: [
    createLinearGradient('ocean-1', ['hsl(200 84% 60%)', 'hsl(220 84% 60%)'], 180),
    createLinearGradient('ocean-2', ['hsl(180 84% 60%)', 'hsl(200 84% 60%)'], 180),
    createLinearGradient('ocean-3', ['hsl(240 84% 60%)', 'hsl(260 84% 60%)'], 180),
  ],
  forest: [
    createLinearGradient('forest-1', ['hsl(142 76% 36%)', 'hsl(142 71% 45%)'], 135),
    createLinearGradient('forest-2', ['hsl(160 76% 36%)', 'hsl(160 71% 45%)'], 135),
    createLinearGradient('forest-3', ['hsl(120 76% 36%)', 'hsl(120 71% 45%)'], 135),
  ],
};
