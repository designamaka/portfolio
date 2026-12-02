import Link from "next/link";

export default function NotFound() {
  return (
    <section className="column pt-16">
      <h1 className="text-2xl font-semibold text-fg">That page is not here</h1>
      <p className="mt-2 mb-5 text-muted">The link may be old</p>
      <Link href="/" className="btn btn-solid">Go home</Link>
    </section>
  );
}
