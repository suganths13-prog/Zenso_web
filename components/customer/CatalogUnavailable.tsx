export default function CatalogUnavailable({ href }: { href: string }) {
  return (
    <section className="center">
      <h1>We couldn’t load the collection</h1>
      <p role="alert">
        Your saved items haven’t been changed. Please try again.
      </p>
      {process.env.NODE_ENV === "development" && (
        <p>
          In the project terminal, run{" "}
          <code>node scripts/check-catalog.mjs</code> to check Supabase.
        </p>
      )}
      <a className="action" href={href}>
        Try again
      </a>
    </section>
  );
}
