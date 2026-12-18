export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="7" fill="#0F172A" stroke="#1E3A8A" strokeWidth="1.5" />
      <path d="M8 22L14 10L18.5 17.5L24 9" stroke="#3B82F6" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 9H24V13" stroke="#10B981" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 24.5H24" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
