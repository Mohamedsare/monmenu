"use client";
import type { ReactNode } from "react";
import { toast } from "./toast";

export async function copier(t: string) {
  try { await navigator.clipboard.writeText(t); }
  catch {
    // Navigateur intégré à WhatsApp ou Facebook : ancienne méthode.
    const z = document.createElement("textarea");
    z.value = t; z.style.position = "fixed"; z.style.opacity = "0"; document.body.append(z); z.select();
    const ok = document.execCommand("copy"); z.remove();
    if (!ok) return toast("Copie impossible. Appuyez longuement sur le texte pour le copier.");
  }
  toast("Copié");
}
export const Copier = ({ texte, className, children }: { texte: string; className: string; children: ReactNode }) =>
  <button type="button" className={className} onClick={() => copier(texte)}>{children}</button>;
