export function PurplePinkBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Layered gradient orbs */}
      <div className="absolute top-1/4 -left-1/4 w-96 h-96 rounded-full bg-gradient-to-br from-purple-500/20 to-transparent blur-3xl animate-orb-rotate" />
      <div className="absolute -top-1/4 right-1/4 w-80 h-80 rounded-full bg-gradient-to-bl from-pink-500/20 to-transparent blur-3xl animate-orb-rotate-delayed" />
      <div className="absolute bottom-1/4 right-1/3 w-64 h-64 rounded-full bg-gradient-to-tr from-purple-400/15 to-transparent blur-2xl animate-orb-scale" />
      
      {/* Floating bubbles */}
      <div className="absolute top-1/3 left-1/5 w-20 h-20 rounded-full bg-purple-400/10 blur-md animate-bubble-float-1" />
      <div className="absolute top-2/3 right-1/4 w-16 h-16 rounded-full bg-pink-400/10 blur-md animate-bubble-float-2" />
      <div className="absolute bottom-1/4 left-2/5 w-24 h-24 rounded-full bg-purple-300/8 blur-lg animate-bubble-float-3" />
      <div className="absolute top-1/2 right-1/3 w-12 h-12 rounded-full bg-pink-300/10 blur-sm animate-bubble-float-4" />

      {/* Shimmer sweep effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shimmer-sweep" style={{ width: '200%' }} />

      {/* Center glow pulses */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full bg-purple-500/10 blur-2xl animate-glow-pulse" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-60 h-60 rounded-full bg-pink-500/8 blur-3xl animate-glow-pulse-delayed" />

      {/* Additional floating orbs */}
      <div className="absolute bottom-1/3 left-1/4 w-32 h-32 rounded-full bg-gradient-to-t from-purple-500/15 to-transparent blur-2xl animate-orb-float" />
      <div className="absolute top-1/5 right-1/5 w-28 h-28 rounded-full bg-gradient-to-b from-pink-500/15 to-transparent blur-xl animate-orb-float-delayed" />
    </div>
  );
}
