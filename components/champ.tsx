import { useId, type ComponentProps, type ReactNode } from "react";

type Base = { label: string; erreur?: string; aide?: ReactNode };

export function Champ({ label, erreur, aide, ...p }: Base & ComponentProps<"input">) {
  const id = useId();
  return (
    <div className={erreur ? "champ err" : "champ"}>
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={!!erreur} aria-describedby={erreur || aide ? id + "m" : undefined} {...p} />
      {erreur ? <span className="msg" id={id + "m"}>{erreur}</span> : aide ? <span className="pt mu" id={id + "m"}>{aide}</span> : null}
    </div>
  );
}

/** Numéro WhatsApp : +226 déjà écrit, 8 chiffres à saisir, groupés par deux. */
export function ChampTelephone({ erreur, value, onChange, name = "telephone" }: { erreur?: string; value: string; onChange: (v: string) => void; name?: string }) {
  const id = useId();
  const saisir = (s: string) => {
    let c = s.replace(/\D/g, "");
    if (c.length > 8 && c.startsWith("00226")) c = c.slice(5);
    else if (c.length > 8 && c.startsWith("226")) c = c.slice(3);
    onChange(c.slice(0, 8).replace(/(\d\d)(?=\d)/g, "$1 "));
  };
  return (
    <div className={erreur ? "champ err" : "champ"}>
      <label htmlFor={id}>Numéro WhatsApp</label>
      <div className="pref">
        <span aria-hidden="true">+226</span>
        <input id={id} name={name} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="70 00 00 00" value={value}
          onChange={(e) => saisir(e.target.value)} aria-invalid={!!erreur} aria-describedby={erreur ? id + "m" : undefined} />
      </div>
      {erreur && <span className="msg" id={id + "m"}>{erreur}</span>}
    </div>
  );
}
export const telSaisie = (t: string) => t.replace(/^\+226/, "").replace(/(\d\d)(?=\d)/g, "$1 ");
