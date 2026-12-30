"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "@/components/toast";

/** Dessine une affiche A4 dans le navigateur, prête à imprimer. */
async function dessiner(nom: string, lien: string, court: string) {
  const QR = (await import("qrcode")).default;
  const [W, H] = [1240, 1754], c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d")!, titre = getComputedStyle(document.documentElement).getPropertyValue("--police-titre"), texte = getComputedStyle(document.documentElement).getPropertyValue("--police-texte");
  await Promise.all([document.fonts.load(`800 90px ${titre}`), document.fonts.load(`600 40px ${texte}`)]);
  const ecrire = (t: string, y: number, taille: number, police: string, poids: number, couleur: string) => {
    let s = taille; x.fillStyle = couleur; x.textAlign = "center";
    do { x.font = `${poids} ${s}px ${police}`; s -= 2; } while (x.measureText(t).width > W - 160 && s > 20);
    x.fillText(t, W / 2, y);
  };
  x.fillStyle = "#7A0E3E"; x.fillRect(0, 0, W, H);
  ecrire(nom, 220, 120, titre, 800, "#ffffff"); ecrire("Notre menu du jour, sur votre téléphone", 310, 46, texte, 600, "#F6DCE7");
  x.fillStyle = "#ffffff"; x.beginPath(); x.roundRect(220, 400, 800, 800, 48); x.fill();
  const q = document.createElement("canvas"); await QR.toCanvas(q, lien, { width: 700, margin: 0, errorCorrectionLevel: "M", color: { dark: "#2B0B1B", light: "#ffffff" } }); x.drawImage(q, 270, 450, 700, 700);
  ecrire("Scannez, choisissez, commandez", 1330, 60, titre, 700, "#FFB51F"); ecrire(court, 1420, 54, titre, 700, "#ffffff"); ecrire("Vous payez à la livraison", 1500, 40, texte, 500, "#F6DCE7");
  const logo = new Image(); logo.src = "/img-monmenu/monmenu-logo-blanc.png"; await logo.decode(); const h = 64, w = (logo.naturalWidth / logo.naturalHeight) * h; x.drawImage(logo, (W - w) / 2, 1620, w, h);
  return new Promise<Blob>((ok, non) => c.toBlob((b) => (b ? ok(b) : non(new Error("affiche"))), "image/png"));
}

export function Affiche({ nom, lien, court, fichier }: { nom: string; lien: string; court: string; fichier: string }) {
  const [envoi, setEnvoi] = useState(false);
  return <button className="btn ligne" disabled={envoi} onClick={async () => {
    setEnvoi(true);
    try { const u = URL.createObjectURL(await dessiner(nom, lien, court)); const a = document.createElement("a"); a.href = u; a.download = `affiche-${fichier}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10_000); toast("Affiche téléchargée"); }
    catch { toast("L’affiche n’a pas pu être créée. Réessayez."); } finally { setEnvoi(false); }
  }}><Download className="ic" />{envoi ? "Création…" : "Télécharger l’affiche"}</button>;
}
