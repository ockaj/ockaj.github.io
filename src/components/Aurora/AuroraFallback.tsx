function AuroraFallback() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full overflow-hidden bg-bg contain-strict"
    >
      <img
        src="/aurora-fallback.webp"
        alt=""
        width={3840}
        height={2160}
        decoding="async"
        fetchPriority="high"
        className="size-full object-cover"
      />
    </div>
  );
}

export default AuroraFallback;
