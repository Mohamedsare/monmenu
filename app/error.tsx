"use client";
import { Erreur } from "@/components/erreur";
export default function Page({ reset }: { error: Error; reset: () => void }) {
  return <main className="pt-14"><Erreur reessayer={() => { reset(); location.reload(); }} /></main>;
}
