import localFont from "next/font/local";

// San Francisco ne peut pas être hébergée (licence Apple) : les iPhone, iPad et Mac utilisent la leur, voir --font-titre et --font-texte dans globals.css.
// Inter, très proche, la remplace sur les autres appareils.
export const police = localFont({ src: "./polices/inter.woff2", weight: "400 800", variable: "--police", display: "swap" });
