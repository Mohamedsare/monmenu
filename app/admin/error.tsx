"use client";
import { startTransition } from "react";
import { useRouter } from "next/navigation";
import { Erreur } from "@/components/erreur";
export default function Page({ reset }: { error: Error; reset: () => void }) {
  const r = useRouter();
  return <Erreur reessayer={() => startTransition(() => { r.refresh(); reset(); })} />;
}
