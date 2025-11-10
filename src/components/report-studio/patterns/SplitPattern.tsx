interface SplitPatternProps {
  color?: string;
  opacity?: number;
}

export function SplitPattern({ color = "currentColor", opacity = 0.1 }: SplitPatternProps) {
  return (
    <svg className="absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="split-pattern" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
          <path
            d="M0 0L40 40L0 80M80 0L40 40L80 80"
            stroke={color}
            strokeWidth="1"
            opacity={opacity}
            fill="none"
          />
          <line x1="40" y1="0" x2="40" y2="80" stroke={color} strokeWidth="2" opacity={opacity * 1.5} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#split-pattern)" />
    </svg>
  );
}
