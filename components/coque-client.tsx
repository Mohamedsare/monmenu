import Link from "next/link";

export function Retour({ href, titre, code = false }: { href: string; titre: string; code?: boolean }) {
  return <div className="flex min-w-0 items-center gap-3"><Link className="rond" href={href} aria-label="Retour"><Fleche /></Link><h1 className={code ? "code text-[1.875rem]!" : "wrap-anywhere"}>{titre}</h1></div>;
}
const Fleche = () => <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></svg>;
