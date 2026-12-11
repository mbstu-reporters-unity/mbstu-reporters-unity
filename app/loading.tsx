export default function Loading() {
  return (
    <div
      className="pointer-events-none min-h-screen w-full transition-opacity duration-200 animate-in fade-in"
      style={{ backgroundColor: 'var(--theme-bg-solid, #ffffff)' }}
      aria-busy="true"
      aria-label="লোড হচ্ছে"
    >
      {/* উপরের নন-ব্লকিং লোডিং প্রোগ্রেস বার */}
      <div
        className="fixed top-0 inset-x-0 z-[100] h-0.5 overflow-hidden"
        style={{ backgroundColor: 'var(--theme-brand-soft, rgba(11, 110, 125, 0.12))' }}
      >
        <div
          className="h-full w-2/5 animate-pulse"
          style={{ backgroundColor: 'var(--theme-brand, #0b6e7d)' }}
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 space-y-4">
        <div
          className="h-12 w-full border animate-pulse"
          style={{
            backgroundColor: 'var(--theme-surface-2, rgba(148, 163, 184, 0.16))',
            borderColor: 'var(--theme-card-border, rgba(148, 163, 184, 0.2))',
          }}
        />
        <div
          className="h-56 w-full border animate-pulse"
          style={{
            backgroundColor: 'var(--theme-surface-2, rgba(148, 163, 184, 0.16))',
            borderColor: 'var(--theme-card-border, rgba(148, 163, 184, 0.2))',
          }}
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div
            className="h-44 border animate-pulse"
            style={{
              backgroundColor: 'var(--theme-surface-2, rgba(148, 163, 184, 0.16))',
              borderColor: 'var(--theme-card-border, rgba(148, 163, 184, 0.2))',
            }}
          />
          <div
            className="h-44 border animate-pulse"
            style={{
              backgroundColor: 'var(--theme-surface-2, rgba(148, 163, 184, 0.16))',
              borderColor: 'var(--theme-card-border, rgba(148, 163, 184, 0.2))',
            }}
          />
          <div
            className="h-44 border animate-pulse"
            style={{
              backgroundColor: 'var(--theme-surface-2, rgba(148, 163, 184, 0.16))',
              borderColor: 'var(--theme-card-border, rgba(148, 163, 184, 0.2))',
            }}
          />
        </div>
      </div>
    </div>
  )
}
