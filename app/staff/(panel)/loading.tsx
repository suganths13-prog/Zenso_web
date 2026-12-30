export default function Loading() {
  return (
    <div
      className="animate-pulse grid gap-5"
      aria-label="Loading staff workspace"
      role="status"
    >
      <div className="bg-light w-48 h-9 rounded" />
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-28 bg-white rounded-xl" />
      ))}
    </div>
  );
}
