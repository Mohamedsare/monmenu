import type { NextConfig } from "next";

const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "http://127.0.0.1:54321");
const local = ["127.0.0.1", "localhost"].includes(supabase.hostname);

const config: NextConfig = {
  images: {
    remotePatterns: [new URL("/storage/v1/object/public/photos/**", supabase)],
    formats: ["image/webp"],
    // Seulement pour un Supabase lancé sur la même machine.
    dangerouslyAllowLocalIP: local,
  },
  poweredByHeader: false,
  turbopack: { root: __dirname },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(self), microphone=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
      // Le jeton de suivi est dans l'adresse : ne jamais l'envoyer à un autre site.
      { source: "/suivi/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      { source: "/motdepasse/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
    ];
  },
};
export default config;
