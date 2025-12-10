import { Card, CardContent } from "@/components/ui/card";

interface MaturityLevel {
  level: number;
  label: string;
  completion: number; // 0-100
  color?: string;
}

interface RadialProgressChartProps {
  title?: string;
  description?: string;
  levels: MaturityLevel[];
  currentLevel?: number;
  targetLevel?: number;
}

// Theme-aware colors that work in both light and dark mode
const THEME_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

export function RadialProgressChart({ 
  title, 
  description, 
  levels,
  currentLevel = 1,
  targetLevel = 5
}: RadialProgressChartProps) {
  // Use theme-aware colors instead of passed colors
  const getThemeColor = (index: number) => THEME_COLORS[index % THEME_COLORS.length];
  const centerX = 250;
  const centerY = 250;
  const maxRadius = 200;
  const minRadius = 60;
  const ringThickness = (maxRadius - minRadius) / levels.length;

  const getArcPath = (level: number, completion: number) => {
    const radius = maxRadius - (level - 1) * ringThickness;
    const innerRadius = radius - ringThickness + 8;
    const angle = (completion / 100) * 270; // 270 degrees max for visual appeal
    const startAngle = 135; // Start from bottom-left

    const endAngle = startAngle + angle;
    const largeArcFlag = angle > 180 ? 1 : 0;

    // Convert to radians
    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    // Outer arc
    const x1 = centerX + radius * Math.cos(startRad);
    const y1 = centerY + radius * Math.sin(startRad);
    const x2 = centerX + radius * Math.cos(endRad);
    const y2 = centerY + radius * Math.sin(endRad);

    // Inner arc
    const x3 = centerX + innerRadius * Math.cos(endRad);
    const y3 = centerY + innerRadius * Math.sin(endRad);
    const x4 = centerX + innerRadius * Math.cos(startRad);
    const y4 = centerY + innerRadius * Math.sin(startRad);

    return `
      M ${x1} ${y1}
      A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}
      L ${x3} ${y3}
      A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x4} ${y4}
      Z
    `;
  };

  const getTextPosition = (level: number) => {
    const radius = maxRadius - (level - 1) * ringThickness - ringThickness / 2;
    const angle = 45; // Position text at 45 degrees
    const rad = (angle * Math.PI) / 180;
    
    return {
      x: centerX + (radius + 25) * Math.cos(rad),
      y: centerY + (radius + 25) * Math.sin(rad)
    };
  };

  return (
    <Card className="mb-8 pdf-break-before pdf-no-break">
      {(title || description) && (
        <div className="p-6 pb-2">
          {title && <h3 className="text-lg font-semibold mb-2">{title}</h3>}
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
      )}
      <CardContent className="p-10">
        <div className="flex items-center justify-center">
          <svg width="500" height="500" viewBox="0 0 500 500">
            {/* Background rings */}
            {levels.map((level, idx) => {
              const radius = maxRadius - idx * ringThickness;
              const innerRadius = radius - ringThickness + 8;
              return (
                <circle
                  key={`bg-${level.level}`}
                  cx={centerX}
                  cy={centerY}
                  r={(radius + innerRadius) / 2}
                  fill="none"
                  stroke="hsl(var(--muted))"
                  strokeWidth={ringThickness - 10}
                  opacity={0.2}
                />
              );
            })}

            {/* Progress arcs */}
            {levels.map((level, idx) => (
              <g key={level.level}>
                <path
                  d={getArcPath(level.level, level.completion)}
                  fill={getThemeColor(idx)}
                  opacity={0.8}
                  className="transition-all duration-300"
                />
              </g>
            ))}

            {/* Level labels */}
            {levels.map((level) => {
              const pos = getTextPosition(level.level);
              const isCurrent = level.level === currentLevel;
              const isTarget = level.level === targetLevel;
              
              return (
                <g key={`label-${level.level}`}>
                  <text
                    x={pos.x}
                    y={pos.y}
                    textAnchor="middle"
                    className="text-xs font-medium"
                    fill="hsl(var(--foreground))"
                  >
                    {level.label}
                  </text>
                  <text
                    x={pos.x}
                    y={pos.y + 15}
                    textAnchor="middle"
                    className="text-xs"
                    fill="hsl(var(--muted-foreground))"
                  >
                    {level.completion}%
                  </text>
                  {isCurrent && (
                    <text
                      x={pos.x}
                      y={pos.y + 30}
                      textAnchor="middle"
                      className="text-xs font-semibold"
                      fill={getThemeColor(levels.findIndex(l => l.level === level.level))}
                    >
                      Current
                    </text>
                  )}
                  {isTarget && (
                    <text
                      x={pos.x}
                      y={pos.y + 30}
                      textAnchor="middle"
                      className="text-xs font-semibold"
                      fill={getThemeColor(levels.findIndex(l => l.level === level.level))}
                    >
                      Target
                    </text>
                  )}
                </g>
              );
            })}

            {/* Center text */}
            <text
              x={centerX}
              y={centerY - 10}
              textAnchor="middle"
              className="text-2xl font-bold"
              fill="hsl(var(--foreground))"
            >
              Maturity
            </text>
            <text
              x={centerX}
              y={centerY + 15}
              textAnchor="middle"
              className="text-lg"
              fill="hsl(var(--muted-foreground))"
            >
              Progression
            </text>
          </svg>
        </div>

        {/* Legend */}
        <div className="mt-6 grid grid-cols-5 gap-4">
          {levels.map((level, idx) => (
            <div key={level.level} className="flex items-center gap-2">
              <div 
                className="w-4 h-4 rounded-full" 
                style={{ backgroundColor: getThemeColor(idx) }}
              />
              <span className="text-sm">Level {level.level}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
