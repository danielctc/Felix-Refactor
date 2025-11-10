interface GeometricPatternProps {
  color?: string;
  opacity?: number;
}

export function GeometricPattern({ color = "currentColor", opacity = 0.08 }: GeometricPatternProps) {
  return (
    <svg className="absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="geometric-pattern" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="30" height="30" fill={color} opacity={opacity} />
          <rect x="30" y="30" width="30" height="30" fill={color} opacity={opacity} />
          <path
            d="M30 0L60 30M0 30L30 60"
            stroke={color}
            strokeWidth="1"
            opacity={opacity * 1.5}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#geometric-pattern)" />
    </svg>
  );
}
