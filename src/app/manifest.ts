import type { MetadataRoute } from "next";

/**
 * Manifiesto de la app instalable (PWA). Con esto el panel se puede agregar a
 * la pantalla de inicio y se abre como app, sin la barra del navegador. Next lo
 * sirve en /manifest.webmanifest (fuera del proxy: el navegador lo pide sin
 * sesión). Marca de la plataforma, no de cada inmobiliaria.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Cubiko AI",
    short_name: "Cubiko",
    description: "Plataforma de gestión inmobiliaria",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "es-AR",
    background_color: "#fffaf3",
    theme_color: "#ff5a00",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
