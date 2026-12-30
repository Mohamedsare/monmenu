"use client";
export function Erreur({ reessayer }: { reessayer: () => void }) {
  return (
    <div className="vide" role="alert">
      <h1>La page n’a pas pu s’afficher</h1>
      <p className="mu">Vérifiez votre connexion, puis réessayez. Rien n’est perdu.</p>
      <button className="btn" onClick={reessayer}>Réessayer</button>
    </div>
  );
}
