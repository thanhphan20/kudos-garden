import { notFound } from "next/navigation";
import UiShowcase from "./UiShowcase";

export default function UiShowcasePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <UiShowcase />;
}
