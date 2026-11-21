export function CatalogSkeleton() {
  return <div role="status" aria-label="A carregar artigos" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
    {Array.from({ length: 8 }, (_, index) => (
      <div key={index} aria-hidden="true" className="rounded-2xl border border-line bg-surface p-3 motion-safe:animate-pulse">
        <div className="aspect-square rounded-xl bg-surface-2" />
        <div className="mt-4 h-3 w-4/5 rounded bg-surface-2" />
        <div className="my-3 h-4 w-2/5 rounded bg-surface-2" />
      </div>
    ))}
  </div>;
}
