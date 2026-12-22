import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Terratio Monitoring",
    short_name: "Terratio",
    lang: "es-AR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f2f6f3",
    theme_color: "#163d31",
    icons: [
      { src: "/icons/terratio-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/terratio-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/terratio-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
