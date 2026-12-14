import { notFound } from "next/navigation";
import Garden3DDemo from "./Garden3DDemo";

export default function Garden3DPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return <Garden3DDemo />;
}
