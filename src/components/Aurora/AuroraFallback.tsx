const FALLBACK_SVG = (
  <svg
    width="100%"
    height="100%"
    viewBox="0 0 1200 800"
    preserveAspectRatio="xMidYMid slice"
    className="size-full"
  >
    <defs>
      <linearGradient
        id="aurora-fallback-grad"
        x1="0%"
        y1="0%"
        x2="100%"
        y2="0%"
      >
        <stop offset="0%" stopColor="#1E1B4B" stopOpacity={0.95} />
        <stop offset="30%" stopColor="#312E81" stopOpacity={0.9} />
        <stop offset="65%" stopColor="#6667AB" stopOpacity={0.85} />
        <stop offset="100%" stopColor="#A78BFA" stopOpacity={0.8} />
      </linearGradient>
    </defs>

    <path
      d="M-123.1,304.7C-55.9,295.4 97.2,149.1 145.7,165.4C280.5,210.7 271.2,477.5 433,381.9C550.4,267.1 540.9,226.6 610.5,198.3C639.4,186.5 648.9,203.9 748.7,142.8C832.9,169.8 903.9,250.7 903.9,250.7C903.9,250.7 996.7,191.7 1027.1,216.9C1195,355.7 1324.9,396.4 1382.2,367.8L1400,-100L-100,-100L-123.1,304.7Z"
      fill="url(#aurora-fallback-grad)"
    />
  </svg>
);

function AuroraFallback() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full overflow-hidden bg-bg"
    >
      <div className="size-full scale-110 opacity-90 blur-3xl">
        {FALLBACK_SVG}
      </div>
    </div>
  );
}

export default AuroraFallback;
