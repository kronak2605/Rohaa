export default function RohaaLogo({ size = 28 }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <path d="M4 4H14V16L4 6V4Z" fill="var(--forest)" />
        <path
          d="M14 4H20C24.4 4 28 7.3 28 11.5C28 15.7 24.4 19 20 19H14V4Z"
          fill="var(--forest)"
          fillOpacity="0.82"
        />
        <polygon
          points="4,10 14,20 14,28 4,28"
          fill="var(--forest)"
          fillOpacity="0.62"
        />
        <polygon points="16,19 28,28 16,28" fill="var(--accent)" />
      </svg>
      <span className="text-lg font-bold tracking-tight">
        <span style={{ color: 'var(--ink)' }}>Ro</span>
        <span style={{ color: 'var(--accent)' }}>haa</span>
      </span>
    </span>
  );
}