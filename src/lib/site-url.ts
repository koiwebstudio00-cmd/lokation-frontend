const root = (process.env.PUBLIC_SITE_URL ?? process.env.NEXT_PUBLIC_PUBLIC_SITE_URL ?? "http://localhost:3002").replace(/\/+$/, "");

/** Web de una inmobiliaria: su subdominio si `PUBLIC_SITE_URL` es `https://*.dominio`; si no, `/s/<slug>`. Solo en el servidor. */
export const siteUrl = (slug: string) => root.includes("://*.") ? root.replace("*", slug) : `${root}/s/${slug}`;
