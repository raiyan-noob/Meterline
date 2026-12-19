export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-base-200"
    >
      <div className="meterline-grid absolute inset-0 opacity-75" />
      <div className="meterline-orb-primary absolute -top-32 -left-24 h-[28rem] w-[28rem] rounded-full blur-3xl" />
      <div className="meterline-orb-accent absolute top-1/3 -right-28 h-[26rem] w-[26rem] rounded-full blur-3xl" />
      <div className="meterline-orb-primary absolute -bottom-40 left-1/3 h-[24rem] w-[24rem] rounded-full blur-3xl opacity-60" />
    </div>
  );
}

export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2 font-bold tracking-tight">
      <span
        aria-hidden="true"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-content shadow-sm"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M2.5 11.5L6 7.5L9 9.5L13.5 4.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="13.5" cy="4.5" r="1.5" fill="currentColor" />
        </svg>
      </span>
      <span>Meterline</span>
    </span>
  );
}
