import { notFound } from "next/navigation";

export default async function Garden3DPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const { default: Garden3DDemo } = await import("./Garden3DDemo");
  return <Garden3DDemo />;
}
