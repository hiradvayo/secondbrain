import { notFound } from "next/navigation";

// Unknown addresses render the translated "not found" page.
export default function CatchAll() {
  notFound();
}
