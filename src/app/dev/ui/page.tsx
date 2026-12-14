import { notFound } from "next/navigation";

export default async function UiShowcasePage() {
  if (process.env.NODE_ENV === "production") notFound();

  const { default: UiShowcase } = await import("./UiShowcase");
  return <UiShowcase />;
}
