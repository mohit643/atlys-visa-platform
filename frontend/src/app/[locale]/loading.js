export default function Loading() {
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" role="status" aria-label="Loading page">
    <span className="sr-only">Loading TripPermit</span>
    <div className="skeleton h-8 w-64 rounded-lg" />
    <div className="mt-4 skeleton h-5 max-w-xl rounded-lg" />
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, index) => <div key={index} className="skeleton h-64 rounded-2xl" />)}</div>
  </div>;
}
