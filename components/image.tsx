import { getImageProps } from "next/image";
import { Utensils } from "lucide-react";
import { initiales, photo } from "@/lib/format";

/** En rem, pour suivre la réduction générale sur téléphone. */
const rem = (px: number) => `${px / 16}rem`;

/** Photo d'un plat, réduite par le serveur à la taille affichée. */
export function PhotoPlat({ url, taille, alt = "", className = "", tout = false, prioritaire = false }: { url: string | null; taille: number; alt?: string; className?: string; tout?: boolean; prioritaire?: boolean }) {
  const src = photo(url);
  const style = tout ? { width: "100%", height: "100%" } : { width: rem(taille), height: rem(taille) };
  if (!src) return <span className={`sans-photo flex-none ${className}`} style={{ ...style, borderRadius: tout ? 0 : "var(--r-s)" }} role={alt ? "img" : undefined} aria-label={alt || undefined}><Utensils className="ic" /></span>;
  const { props } = getImageProps({ src, alt, width: taille, height: tout ? Math.round(taille * 0.75) : taille, quality: 75, loading: prioritaire ? "eager" : "lazy" });
  return <img {...props} alt={alt} className={className} style={{ ...style, objectFit: "cover" }} />;
}

export function Logo({ nom, url, taille = 60 }: { nom: string; url: string | null; taille?: number }) {
  const src = photo(url);
  return (
    <span className="logo-r" style={taille === 60 ? undefined : { width: rem(taille), height: rem(taille), fontSize: rem(taille / 2.7) }}>
      {src ? <img {...getImageProps({ src, alt: "", width: taille, height: taille, quality: 75 }).props} alt="" /> : initiales(nom)}
    </span>
  );
}
