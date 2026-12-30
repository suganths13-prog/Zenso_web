export default function Loading() {
  return (
    <section
      role="status"
      aria-label="Loading your account"
      className="grid gap-4 motion-safe:animate-pulse"
    >
      <div className="w-1/2 h-10 bg-light" />
      <div className="h-36 bg-white" />
      <div className="h-36 bg-white" />
    </section>
  );
}
