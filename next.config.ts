import type { NextConfig } from "next";

/**
 * Las fotos se sirven desde la API, en `${API_URL}/media/...` (disco del VPS).
 * Con `unoptimized` estos patterns no se aplican, pero se dejan derivados de la
 * URL de la API por si se reactiva la optimización de next/image.
 */
const mediaPatterns = [process.env.API_URL, process.env.NEXT_PUBLIC_API_URL]
  .filter((value): value is string => Boolean(value))
  .flatMap((value) => {
    try {
      const url = new URL(value);
      return [{
        protocol: url.protocol.replace(":", "") as "http" | "https",
        hostname: url.hostname,
        ...(url.port ? { port: url.port } : {}),
        pathname: "/media/**",
      }];
    } catch {
      return [];
    }
  });

const nextConfig: NextConfig = {
  // Las notificaciones antiguas siguen enlazando al nombre anterior del módulo.
  async rewrites() {
    return [{ source: "/sugerencias-y-reportes/:path*", destination: "/feedback/:path*" }];
  },
  async redirects() {
    return [
      { source: "/alquileres/mantenimiento", destination: "/alquileres/solicitudes?tipo=reparacion", permanent: true },
      { source: "/alquileres/mantenimiento/:id", destination: "/alquileres/solicitudes/:id", permanent: true },
      { source: "/alquileres/consultas", destination: "/alquileres/solicitudes", permanent: true },
      // Plan de Alquileres §5.2. La página puente de /alquileres/propiedades/:id llega en la Etapa 2.
      { source: "/alquileres/propiedades", destination: "/alquileres/contratos", permanent: false },
      { source: "/alquileres/cobros", destination: "/alquileres/pagos?vista=por-cobrar", permanent: false },
      { source: "/alquileres/contratos/:id/pagadores", destination: "/alquileres/contratos/:id?tab=personas", permanent: true },
      { source: "/perfil", destination: "/cuenta?seccion=perfil", permanent: true },
      { source: "/login/:path*", destination: "/ingresar/:path*", permanent: true },
      // Clientes se retiró: las personas se gestionan en Alquileres → Personas.
      { source: "/clientes", has: [{ type: "query", key: "role", value: "vendedor" }], destination: "/alquileres/personas?rol=propietario", permanent: true },
      { source: "/clientes", has: [{ type: "query", key: "role", value: "(?<rol>comprador|contacto|alquiler|inquilino|propietario|garante)" }], destination: "/alquileres/personas?rol=:rol", permanent: true },
      { source: "/clientes/:id/documentos/:documento", destination: "/alquileres/personas/:id/documentos/:documento", permanent: true },
      { source: "/clientes/:id", has: [{ type: "query", key: "seccion", value: "contratos" }], destination: "/alquileres/personas/:id?tab=alquileres", permanent: true },
      { source: "/clientes/:id", has: [{ type: "query", key: "seccion", value: "(?<tab>operaciones|portal|datos)" }], destination: "/alquileres/personas/:id?tab=:tab", permanent: true },
      { source: "/clientes", destination: "/alquileres/personas", permanent: true },
      { source: "/clientes/:id", destination: "/alquileres/personas/:id", permanent: true },
      { source: "/api/rental-documents/:id", destination: "/api/documentos/:id", permanent: true },
      { source: "/whatsapp/conectar/callback", destination: "/whatsapp/conectar/confirmacion", permanent: false },
    ];
  },
  /**
   * El service worker (PWA) no se cachea: si no, un cambio en `sw.js` tardaría
   * días en llegar a los celulares que ya instalaron la app.
   */
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
  experimental: { serverActions: { bodySizeLimit: "11mb" } },
  devIndicators: { position: "bottom-right" },
  logging: { incomingRequests: { ignore: [/\/api\/auth\/callback\//] } },
  images: {
    // Las fotos ya llegan optimizadas: el navegador las redimensiona a 1600px y
    // las pasa a WebP (~150 KB) antes de subirlas. Volver a pasarlas por la
    // optimización de imágenes de Next no aporta nada y suma carga al servidor.
    // Por eso se sirven sin optimizar: next/image apunta directo a /media de la API.
    unoptimized: true,
    remotePatterns: mediaPatterns,
  },
};

export default nextConfig;
