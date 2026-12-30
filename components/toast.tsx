"use client";
import { useEffect, useState } from "react";

const EVT = "monmenu:toast";
export const toast = (t: string) => window.dispatchEvent(new CustomEvent(EVT, { detail: t }));

/** Messages courts et bandeau « hors ligne », présents sur tous les écrans. */
export function Messages() {
  const [t, setT] = useState("");
  const [coupe, setCoupe] = useState(false);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const voir = (e: Event) => { setT((e as CustomEvent<string>).detail); clearTimeout(id); id = setTimeout(() => setT(""), 3500); };
    const reseau = () => setCoupe(!navigator.onLine);
    reseau();
    addEventListener(EVT, voir); addEventListener("online", reseau); addEventListener("offline", reseau);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => { clearTimeout(id); removeEventListener(EVT, voir); removeEventListener("online", reseau); removeEventListener("offline", reseau); };
  }, []);
  return (
    <>
      <div role="status" aria-live="polite">{t && <div className="toast">{t}</div>}</div>
      {coupe && <div role="alert" className="fixed inset-x-0 top-0 z-40 bg-encre px-4 py-2 text-center text-[.9375rem] font-semibold text-white">Pas de réseau. L’écran se mettra à jour au retour de la connexion.</div>}
    </>
  );
}
