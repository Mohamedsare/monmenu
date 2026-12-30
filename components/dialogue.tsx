"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function Dialogue({ titre, fermer, children }: { titre: string; fermer: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="dialogue" aria-labelledby={id} onClose={fermer}
      onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <h2 id={id} className="mb-3">{titre}</h2>
      {children}
    </dialog>
  );
}

/** Motif obligatoire : quelques choix rapides, ou un texte libre. */
export function DemandeMotif({ titre, aide, choix, bouton, fermer, valider }: {
  titre: string; aide: string; choix: string[]; bouton: string; fermer: () => void; valider: (motif: string) => Promise<unknown>;
}) {
  const [motif, setMotif] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const id = useId();
  return (
    <Dialogue titre={titre} fermer={fermer}>
      <p className="mu mb-3">{aide}</p>
      <div className="mb-4 grid gap-2">
        {choix.map((c) => <button key={c} type="button" className={motif === c ? "repere on min-h-[44px]" : "repere min-h-[44px]"} aria-pressed={motif === c} onClick={() => setMotif(c)}>{c}</button>)}
      </div>
      <form onSubmit={async (e) => { e.preventDefault(); if (motif.trim().length < 2 || envoi) return; setEnvoi(true); await valider(motif.trim()); setEnvoi(false); }}>
        <div className="champ"><label htmlFor={id}>Motif</label>
          <textarea id={id} value={motif} maxLength={200} onChange={(e) => setMotif(e.target.value)} placeholder="Écrivez le motif" /></div>
        <div className="flex gap-2">
          <button type="button" className="btn ligne flex-1" onClick={fermer}>Retour</button>
          <button className="btn flex-1" disabled={motif.trim().length < 2 || envoi}>{envoi ? "Envoi…" : bouton}</button>
        </div>
      </form>
    </Dialogue>
  );
}
