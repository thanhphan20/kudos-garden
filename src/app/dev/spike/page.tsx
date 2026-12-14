import { notFound } from "next/navigation";

export default async function SpikePage() {
  if (process.env.NODE_ENV === "production") notFound();

  const { default: SpikeDemo } = await import("./SpikeDemo");
  return <SpikeDemo />;
}
