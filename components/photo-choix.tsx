"use client";
import { useRef, useState } from "react";
import { Camera, ImagePlus } from "lucide-react";
import { clientNavigateur } from "@/lib/supabase/navigateur";
import { photo as sure } from "@/lib/format";
import { toast } from "./toast";

const COTE = 1200, POIDS = 300 * 1024;
const versBlob = (c: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));

/** Réduit dans le téléphone : 1 200 px et 300 Ko au plus, en WebP (JPEG si le navigateur ne sait pas l'écrire). */
export async function reduire(fichier: File): Promise<Blob> {
  const url = URL.createObjectURL(fichier);
  try {
    const img = new Image(); img.src = url; await img.decode();
    let echelle = Math.min(1, COTE / Math.max(img.naturalWidth, img.naturalHeight));
    let dernier: Blob | null = null;
    for (let tour = 0; tour < 5; tour++, echelle *= 0.75) {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * echelle)); c.height = Math.max(1, Math.round(img.naturalHeight * echelle));
      const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      for (const q of [0.82, 0.7, 0.55]) {
        let b = await versBlob(c, "image/webp", q);
        if (b?.type !== "image/webp") b = await versBlob(c, "image/jpeg", q);
        dernier = b;
        if (b && b.size <= POIDS) return b;
      }
    }
    if (dernier) return dernier;
    throw new Error("image");
  } finally { URL.revokeObjectURL(url); }
}

export function ChoixPhoto({ restaurant, url, onChange, logo = false }: { restaurant: string; url: string | null; onChange: (u: string | null) => void; logo?: boolean }) {
  const champ = useRef<HTMLInputElement>(null);
  const [envoi, setEnvoi] = useState(false);
  async function choisir(f?: File) {
    if (!f) return;
    setEnvoi(true);
    try {
      let b: Blob;
      try { b = await reduire(f); } catch { toast("Cette image ne peut pas être lue. Choisissez-en une autre."); return; }
      const s = clientNavigateur().storage.from("photos");
      const chemin = `${restaurant}/${logo ? "logo-" : ""}${crypto.randomUUID()}.${b.type === "image/webp" ? "webp" : "jpg"}`;
      const { error } = await s.upload(chemin, b, { contentType: b.type, cacheControl: "31536000" });
      if (error) { toast("La photo n’est pas partie. Vérifiez votre connexion, puis réessayez."); return; }
      onChange(s.getPublicUrl(chemin).data.publicUrl);
    } catch { toast("La photo n’est pas partie. Vérifiez votre connexion, puis réessayez."); }
    finally { setEnvoi(false); if (champ.current) champ.current.value = ""; }
  }
  const src = sure(url);
  const entree = <input ref={champ} type="file" accept="image/*" hidden aria-label={logo ? "Logo" : "Photo du plat"} onChange={(e) => choisir(e.target.files?.[0])} />;
  if (logo) return (
    <div className="champ"><span className="lab">Logo (facultatif)</span>
      <div className="flex items-center gap-3">
        {src && <span className="logo-r"><img src={src} alt="Votre logo" /></span>}
        <button className="btn ligne flex-1" type="button" disabled={envoi} onClick={() => champ.current?.click()}><ImagePlus className="ic" />{envoi ? "Envoi…" : src ? "Changer le logo" : "Ajouter un logo"}</button>
      </div>{entree}</div>
  );
  return (
    <div className="mb-[18px]">
      <button type="button" disabled={envoi} onClick={() => champ.current?.click()} className="btn ligne plein min-h-[150px] flex-col overflow-hidden border-2 border-dashed border-[#B9A5B0] p-0 shadow-none!">
        {src && !envoi ? <img src={src} alt="Photo du plat" className="h-[220px] w-full object-cover" /> : <><Camera width={32} height={32} />{envoi ? "Envoi de la photo…" : "Prendre ou choisir une photo"}</>}
      </button>
      {src && !envoi && <button type="button" className="lien border-0 bg-transparent" onClick={() => champ.current?.click()}>Changer la photo</button>}
      {entree}
    </div>
  );
}
