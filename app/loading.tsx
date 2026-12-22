export default function Loading() {
  return (
    <div
      className="pointer-events-none min-h-[75vh] w-full transition-opacity duration-150 animate-in fade-in"
      style={{ backgroundColor: 'var(--theme-bg-solid, #ffffff)' }}
      aria-busy="true"
      aria-label="লোড হচ্ছে"
    >
      {/* উপরের পরিচ্ছন্ন নন-ব্লকিং লোডিং প্রোগ্রেস বার */}
      <div
        className="fixed top-0 inset-x-0 z-[100] h-1 overflow-hidden"
        style={{ backgroundColor: 'var(--theme-brand-soft, rgba(11, 110, 125, 0.14))' }}
      >
        <div
          className="h-full w-1/2 animate-pulse"
          style={{ backgroundColor: 'var(--theme-brand, #0b6e7d)' }}
        />
      </div>

      <div className="mx-auto max-w-4xl px-4 py-6 space-y-5">
        <div
          className="h-6 w-40 rounded opacity-70 animate-pulse"
          style={{ backgroundColor: 'var(--theme-surface-2, rgba(148, 163, 184, 0.18))' }}
        />
        <div
          className="h-10 w-5/6 rounded opacity-75 animate-pulse"
          style={{ backgroundColor: 'var(--theme-surface-2, rgba(148, 163, 184, 0.18))' }}
        />
        <div
          className="h-52 sm:h-64 w-full border opacity-65 animate-pulse"
          style={{
            backgroundColor: 'var(--theme-surface-2, rgba(148, 163, 184, 0.16))',
            borderColor: 'var(--theme-card-border, rgba(148, 163, 184, 0.2))',
          }}
        />
        <div className="space-y-2.5 pt-1">
          <div
            className="h-4 w-full rounded opacity-60 animate-pulse"
            style={{ backgroundColor: 'var(--theme-surface-2, rgba(148, 163, 184, 0.16))' }}
          />
          <div
            className="h-4 w-11/12 rounded opacity-60 animate-pulse"
            style={{ backgroundColor: 'var(--theme-surface-2, rgba(148, 163, 184, 0.16))' }}
          />
          <div
            className="h-4 w-3/4 rounded opacity-60 animate-pulse"
            style={{ backgroundColor: 'var(--theme-surface-2, rgba(148, 163, 184, 0.16))' }}
          />
        </div>
      </div>
    </div>
  )
}
