interface TechGridPatternProps {
  color?: string;
  opacity?: number;
}

export function TechGridPattern({ color = "currentColor", opacity = 0.1 }: TechGridPatternProps) {
  return (
    <svg className="absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="tech-grid" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <path
            d="M0 20h40M20 0v40M0 0l40 40M40 0L0 40"
            stroke={color}
            strokeWidth="0.5"
            opacity={opacity}
            fill="none"
          />
          <circle cx="20" cy="20" r="2" fill={color} opacity={opacity * 1.5} />
          <circle cx="0" cy="0" r="1" fill={color} opacity={opacity * 1.5} />
          <circle cx="40" cy="0" r="1" fill={color} opacity={opacity * 1.5} />
          <circle cx="0" cy="40" r="1" fill={color} opacity={opacity * 1.5} />
          <circle cx="40" cy="40" r="1" fill={color} opacity={opacity * 1.5} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#tech-grid)" />
    </svg>
  );
}
