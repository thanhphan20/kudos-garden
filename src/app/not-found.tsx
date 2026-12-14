import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-8">
      <h1 className="font-heading text-3xl font-semibold">Page not found</h1>
      <Link
        className="mt-5 inline-block font-medium text-rust underline underline-offset-4"
        href="/"
      >
        Back home
      </Link>
    </main>
  );
}
