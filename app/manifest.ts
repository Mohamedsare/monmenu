import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MonMenu", short_name: "MonMenu", description: "Votre menu du jour tient dans un lien.", lang: "fr",
    start_url: "/app", display: "standalone", background_color: "#FAF6F8", theme_color: "#7A0E3E",
    icons: [
      { src: "/img-monmenu/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/img-monmenu/icone-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
