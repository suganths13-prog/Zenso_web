"use client";
export default function Failure({ reset }: { reset: () => void }) {
  return (
    <section className="center">
      <h2>Unable to load this page</h2>
      <button className="action" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
