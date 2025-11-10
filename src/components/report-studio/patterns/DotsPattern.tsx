interface DotsPatternProps {
  color?: string;
  opacity?: number;
}

export function DotsPattern({ color = "currentColor", opacity = 0.1 }: DotsPatternProps) {
  return (
    <svg className="absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="dots-pattern" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="12" cy="12" r="2" fill={color} opacity={opacity} />
          <circle cx="0" cy="0" r="1.5" fill={color} opacity={opacity * 0.7} />
          <circle cx="24" cy="0" r="1.5" fill={color} opacity={opacity * 0.7} />
          <circle cx="0" cy="24" r="1.5" fill={color} opacity={opacity * 0.7} />
          <circle cx="24" cy="24" r="1.5" fill={color} opacity={opacity * 0.7} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#dots-pattern)" />
    </svg>
  );
}
