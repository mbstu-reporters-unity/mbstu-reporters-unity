export default function Loading() {
  return (
    <div
      className="min-h-screen w-full"
      style={{ backgroundColor: 'var(--theme-bg-solid, #ffffff)' }}
      aria-busy="true"
      aria-label="লোড হচ্ছে"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 space-y-4">
        <div className="h-12 w-full rounded-xl bg-slate-200/60 animate-pulse" />
        <div className="h-56 w-full rounded-2xl bg-slate-200/60 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-44 rounded-2xl bg-slate-200/60 animate-pulse" />
          <div className="h-44 rounded-2xl bg-slate-200/60 animate-pulse" />
          <div className="h-44 rounded-2xl bg-slate-200/60 animate-pulse" />
        </div>
      </div>
    </div>
  )
}
