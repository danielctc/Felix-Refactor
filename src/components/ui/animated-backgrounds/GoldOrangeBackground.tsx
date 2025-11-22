export function GoldOrangeBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Flowing wave patterns */}
      <svg className="absolute inset-0 w-full h-full opacity-15">
        <defs>
          <linearGradient id="waveGradient1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#f97316" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path d="M0,50 Q25,30 50,50 T100,50" stroke="url(#waveGradient1)" strokeWidth="2" fill="none" className="animate-wave-flow" />
        <path d="M0,70 Q25,50 50,70 T100,70" stroke="url(#waveGradient1)" strokeWidth="2" fill="none" className="animate-wave-flow-delayed" />
      </svg>

      {/* Rotating light rays */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-500/10 to-transparent animate-ray-rotate" style={{ transformOrigin: 'center' }} />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-orange-500/10 to-transparent animate-ray-rotate-delayed" style={{ transformOrigin: 'center' }} />
      </div>

      {/* Floating sparkles */}
      <div className="absolute top-1/4 left-1/5 w-2 h-2 animate-sparkle">
        <svg viewBox="0 0 24 24" className="text-amber-400">
          <path fill="currentColor" d="M12,0L14.59,9.41L24,12L14.59,14.59L12,24L9.41,14.59L0,12L9.41,9.41L12,0Z" />
        </svg>
      </div>
      <div className="absolute top-2/3 right-1/4 w-1.5 h-1.5 animate-sparkle-delayed">
        <svg viewBox="0 0 24 24" className="text-orange-400">
          <path fill="currentColor" d="M12,0L14.59,9.41L24,12L14.59,14.59L12,24L9.41,14.59L0,12L9.41,9.41L12,0Z" />
        </svg>
      </div>
      <div className="absolute bottom-1/4 left-1/3 w-1 h-1 animate-sparkle-delayed-2">
        <svg viewBox="0 0 24 24" className="text-yellow-400">
          <path fill="currentColor" d="M12,0L14.59,9.41L24,12L14.59,14.59L12,24L9.41,14.59L0,12L9.41,9.41L12,0Z" />
        </svg>
      </div>

      {/* Gradient mesh morphing */}
      <div className="absolute top-1/3 right-1/4 w-64 h-64 rounded-full bg-gradient-to-br from-amber-500/15 to-orange-500/10 blur-3xl animate-mesh-morph" />
      <div className="absolute bottom-1/3 left-1/4 w-56 h-56 rounded-full bg-gradient-to-tl from-yellow-500/15 to-amber-500/10 blur-2xl animate-mesh-morph-delayed" />

      {/* Radial pulse effects */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full border-2 border-amber-500/20 animate-radial-pulse" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full border border-orange-500/15 animate-radial-pulse-delayed" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full border border-amber-400/10 animate-radial-pulse-delayed-2" />

      {/* Additional warm glow layers */}
      <div className="absolute -top-1/4 left-1/3 w-40 h-40 rounded-full bg-gradient-to-b from-amber-500/20 to-transparent blur-2xl animate-glow-float" />
      <div className="absolute bottom-1/5 right-1/5 w-36 h-36 rounded-full bg-gradient-to-t from-orange-500/20 to-transparent blur-xl animate-glow-float-delayed" />
    </div>
  );
}
