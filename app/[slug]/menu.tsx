"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Clock, Plus } from "lucide-react";
import { PhotoPlat } from "@/components/image";
import { toast } from "@/components/toast";
import { CATEGORIES, francs, pluriel } from "@/lib/format";
import { chiffrer, usePanier } from "@/lib/panier";
import type { Categorie, PlatDuJour } from "@/lib/types";

export function Menu({ slug, nom, plats, blocage }: { slug: string; nom: string; plats: PlatDuJour[]; blocage: string | null }) {
  const [cat, setCat] = useState<Categorie | "">("");
  const [ouvert, setOuvert] = useState<PlatDuJour | null>(null);
  const panier = usePanier(slug);
  const { l, nombre, total } = chiffrer(panier.lignes, plats);
  const quantites = new Map<string, number>();
  l.forEach((x) => quantites.set(x.plat_id, (quantites.get(x.plat_id) ?? 0) + x.quantite));
  const cats = CATEGORIES.filter((c) => plats.some((p) => p.categorie === c.v));

  // Le bouton « retour » du téléphone ferme la fiche au lieu de quitter le menu.
  useEffect(() => { const f = () => setOuvert(null); addEventListener("popstate", f); return () => removeEventListener("popstate", f); }, []);
  const ouvrir = (p: PlatDuJour) => { history.pushState(null, ""); setOuvert(p); };

  return (
    <>
      {cats.length > 1 && <nav className="cats" aria-label="Catégories"><div>
        {[{ v: "" as const, nom: "Tout" }, ...cats].map((c) => <button key={c.v} className={cat === c.v ? "on" : ""} aria-pressed={cat === c.v} onClick={() => setCat(c.v)}>{c.nom}</button>)}
      </div></nav>}
      <main className="cadre menu-l">
        <div>
          {blocage && <div className="note mb-2"><Clock className="ic" /><span><b>Commandes fermées</b><br />{blocage}</span></div>}
          <ul className="plats">
            {plats.filter((p) => !cat || p.categorie === cat).map((p, i) => (
              <li key={p.id} className={p.epuise ? "plat epuise" : "plat"}>
                <div className="min-w-0"><h3 className="wrap-anywhere"><button className="min-h-11 border-0 bg-transparent p-0 text-left font-[inherit] tracking-[inherit] -my-2" onClick={() => ouvrir(p)}>{p.nom}</button></h3>
                  <p className="mu wrap-anywhere line-clamp-3">{p.description}</p><span className="prix">{francs(p.prix)}</span></div>
                <div className="img">
                  <button className="border-0 bg-transparent p-0" onClick={() => ouvrir(p)} tabIndex={-1} aria-hidden="true"><PhotoPlat url={p.photo_url} taille={112} prioritaire={i < 3} className="rounded-moyen!" /></button>
                  {p.epuise ? <span className="st ann absolute inset-x-0 bottom-2 m-auto w-max">Épuisé</span>
                    : <button className="plus" aria-label={`Ajouter ${p.nom}${quantites.get(p.id) ? `, déjà ${quantites.get(p.id)}` : ""}`} onClick={() => { panier.ajouter(p); toast(`${p.nom} ajouté`); }}>{quantites.get(p.id) ?? <Plus className="ic" />}</button>}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <aside className="panier-cote" aria-label="Votre commande">
          <h2 className="mb-3">Votre commande</h2>
          {l.length ? l.map((x) => <div className="tot" key={x.i}><span className={x.dispo ? "" : "line-through"}>{x.quantite} × {x.plat?.nom ?? x.nom}{x.note && <small className="mu block">{x.note}</small>}</span><b className="num whitespace-nowrap">{x.dispo ? francs(x.quantite * x.plat!.prix) : "Épuisé"}</b></div>)
            : <p className="mu">Choisissez un plat pour commencer.</p>}
          {!!l.length && <><div className="tot g"><span>Total</span><span>{francs(total)}</span></div>
            <a className="btn plein mt-3" href={`/${slug}/commander`}>Commander</a><a className="lien" href={`/${slug}/panier`}>Modifier les quantités</a></>}
        </aside>
      </main>
      <div className="barre b-menu" hidden={!nombre}><a className="btn panier" href={`/${slug}/panier`}><span>{pluriel(nombre, "plat")}</span><span>Voir ma commande</span><span className="num">{francs(total)}</span></a></div>
      {ouvert && <Fiche plat={ouvert} resto={nom} fermer={() => history.back()} ajouter={(q, note) => { panier.ajouter(ouvert, q, note); toast(`${ouvert.nom} ajouté`); history.back(); }} />}
    </>
  );
}

function Fiche({ plat, resto, fermer, ajouter }: { plat: PlatDuJour; resto: string; fermer: () => void; ajouter: (q: number, note: string) => void }) {
  const [q, setQ] = useState(1);
  const [note, setNote] = useState("");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);
  return (
    <dialog ref={ref} className="panneau" aria-label={plat.nom} onCancel={(e) => { e.preventDefault(); fermer(); }} onClick={(e) => e.target === ref.current && fermer()}>
      <header className="retour"><button className="rond" onClick={fermer} aria-label="Retour au menu"><ArrowLeft className="ic" /></button><h1>{resto}</h1></header>
      <div className="etroit">
        <div className="mb-[18px] aspect-4/3 overflow-hidden rounded-grand"><PhotoPlat url={plat.photo_url} taille={640} tout alt={plat.nom} prioritaire /></div>
        <div className="rang items-start!"><h2 className="text-[1.625rem] wrap-anywhere">{plat.nom}</h2><span className="prix text-[1.375rem]!">{francs(plat.prix)}</span></div>
        <p className="mu mt-2 mb-[22px] wrap-anywhere">{plat.description}</p>
        {!plat.epuise && <div className="champ"><label htmlFor="precision">Une précision pour la cuisine ? (facultatif)</label><textarea id="precision" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Exemple : sans piment" /></div>}
      </div>
      <div className="barre">{plat.epuise ? <p className="text-center"><span className="st ann">Épuisé</span></p>
        : <div className="flex items-center gap-3">
          <div className="qte"><button aria-label="Moins" onClick={() => setQ(Math.max(1, q - 1))}>−</button><b aria-live="polite">{q}</b><button aria-label="Plus" onClick={() => setQ(Math.min(50, q + 1))}>+</button></div>
          <button className="btn flex-1" onClick={() => ajouter(q, note.trim())}>Ajouter <span className="num">{francs(q * plat.prix)}</span></button>
        </div>}</div>
    </dialog>
  );
}
