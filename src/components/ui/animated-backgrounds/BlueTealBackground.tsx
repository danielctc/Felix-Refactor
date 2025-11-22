export function BlueTealBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Grid lines with pulsing light */}
      <svg className="absolute inset-0 w-full h-full opacity-20">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="0.5" className="text-blue-400" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        <line x1="0" y1="0" x2="100%" y2="100%" stroke="currentColor" strokeWidth="1" className="text-cyan-400 animate-grid-pulse" />
        <line x1="100%" y1="0" x2="0" y2="100%" stroke="currentColor" strokeWidth="1" className="text-blue-400 animate-grid-pulse-delayed" />
      </svg>

      {/* Floating geometric shapes */}
      <div className="absolute top-1/4 left-1/4 w-16 h-16 opacity-10 animate-float-1">
        <svg viewBox="0 0 100 100" className="text-blue-400">
          <polygon points="50,10 90,30 90,70 50,90 10,70 10,30" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>
      
      <div className="absolute top-2/3 right-1/4 w-12 h-12 rounded-full border-2 border-cyan-400 opacity-10 animate-float-2" />
      
      <div className="absolute bottom-1/4 left-1/3 w-10 h-10 opacity-10 animate-float-3">
        <svg viewBox="0 0 100 100" className="text-teal-400">
          <rect x="10" y="10" width="80" height="80" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>

      <div className="absolute top-1/2 right-1/3 w-14 h-14 opacity-10 animate-float-4">
        <svg viewBox="0 0 100 100" className="text-blue-300">
          <polygon points="50,10 90,30 90,70 50,90 10,70 10,30" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>

      {/* Connection lines network */}
      <svg className="absolute inset-0 w-full h-full opacity-15">
        <line x1="20%" y1="30%" x2="80%" y2="70%" stroke="currentColor" strokeWidth="1" className="text-cyan-400 animate-pulse-line" />
        <line x1="70%" y1="20%" x2="30%" y2="80%" stroke="currentColor" strokeWidth="1" className="text-blue-400 animate-pulse-line-delayed" />
        <line x1="10%" y1="60%" x2="90%" y2="40%" stroke="currentColor" strokeWidth="1" className="text-teal-400 animate-pulse-line-delayed-2" />
      </svg>

      {/* Twinkling particles */}
      <div className="absolute top-1/5 left-1/5 w-1 h-1 rounded-full bg-blue-400 animate-twinkle" />
      <div className="absolute top-3/5 right-1/5 w-1 h-1 rounded-full bg-cyan-400 animate-twinkle-delayed" />
      <div className="absolute bottom-1/5 left-2/5 w-1 h-1 rounded-full bg-teal-400 animate-twinkle-delayed-2" />
      <div className="absolute top-2/5 right-2/5 w-1 h-1 rounded-full bg-blue-300 animate-twinkle-delayed-3" />
      <div className="absolute bottom-2/5 left-3/5 w-1 h-1 rounded-full bg-cyan-300 animate-twinkle" />
    </div>
  );
}
