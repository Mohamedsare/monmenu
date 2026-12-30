import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Messages } from "@/components/toast";
import { site } from "@/lib/format";
import { texte, titre } from "./polices";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: site() ? new URL(site()) : undefined,
  title: { default: "MonMenu", template: "%s | MonMenu" },
  description: "Le menu du jour et la commande en ligne des restaurants du Burkina Faso.",
  icons: { icon: "/img-monmenu/favicon.svg", apple: "/img-monmenu/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#7A0E3E", colorScheme: "light" };

export default function Racine({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${titre.variable} ${texte.variable}`}>
      <body>{children}<Messages /></body>
    </html>
  );
}
