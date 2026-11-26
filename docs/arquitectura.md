# Arquitectura — Panel de Cubiko AI (`front`)

**Revisión:** 2026-11-26 · Reemplaza la versión histórica que describía el MVP sobre Supabase. Supabase y Cloudflare R2 ya no forman parte del proyecto.

## 1. Visión

El panel es un cliente del backend propio (`back`, API Express + Prisma + PostgreSQL con RLS). No tiene base de datos ni almacenamiento propios: toda la autorización real vive en la API y en las políticas RLS de Postgres. Cada pantalla obtiene marca, contenido y permisos de la inmobiliaria (tenant) actual.

## 2. Stack

| Capa | Tecnología |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui sobre Radix, lucide-react, sonner |
| Validación | Zod (formularios y Server Actions) |
| Login con Google | Better Auth, sólo para el paso de OAuth; la sesión y los permisos son de la API |
| Mapas | Leaflet |
| Backend | API propia (`API_URL`), sesión en cookies httpOnly con CSRF |
| Archivos | Disco del VPS, a través de la API |

## 3. Cómo habla el panel con la API

```text
Navegador → Server Components / Server Actions de Next → API (/v1)
               (reenvían las cookies de sesión y el token CSRF)

Navegador → URL firmada emitida por la API → API /media/upload   (fotos y adjuntos)
Navegador → ticket firmado emitido por la API → API              (documentos privados)
```

- `src/lib/api.ts` (`apiFetch`) corre sólo en el servidor y reenvía las cookies del usuario. El navegador no llama a `/v1` directamente.
- `src/proxy.ts` protege el grupo `(app)`, renueva la sesión con el refresh token y deja pasar las rutas públicas, `/api/auth/*` y el portal.
- Las mutaciones son Server Actions en `src/actions/`; las lecturas, funciones de `src/lib/queries.ts` usadas desde Server Components.

## 4. Archivos

**Fotos de propiedades y adjuntos de reportes.** Flujo de tres pasos (`src/lib/upload-photos.ts`, `src/lib/upload-attachments.ts`):

1. Una Server Action pide a la API una URL firmada por archivo (`presign`). La respuesta trae `storage_key` y `upload_url`.
2. El navegador redimensiona la imagen (máx. 1600 px, WebP con caída a JPEG; `src/lib/resize-image.ts`) y hace `PUT` a `upload_url`, que apunta a `/media/upload` de la API. La firma autoriza la subida sin cookies.
3. Otra Server Action confirma las claves subidas; la API verifica que el archivo exista, asigna orden y portada.

La API devuelve la URL absoluta de cada foto (`{LOCAL_STORAGE_URL}/{storage_key}`). `next.config.ts` sirve las imágenes sin optimizar y deriva `remotePatterns` de `API_URL` / `NEXT_PUBLIC_API_URL` con la ruta `/media/**`.

**Documentos privados** (contratos, legajos, bóveda). `src/lib/upload-private-file.ts` pide un ticket a la API mediante una Server Action y envía el archivo directo a la URL temporal que devuelve, sin cookies. La descarga pasa por rutas del panel (`/api/documentos/[id]`, `/portal/[slug]/documentos/[id]/descargar`) que consultan la API con la sesión del usuario.

## 5. Estructura

```
src/
  app/
    (auth)/        # ingresar, recuperar, actualizar clave, aceptar invitación
    (app)/         # panel autenticado; (admin)/ y (fichas)/ agrupan pantallas por permiso
    portal/[slug]/ # portal de inquilinos y propietarios
    api/           # Better Auth y descargas de documentos
  actions/         # Server Actions (mutaciones contra la API)
  components/      # UI por dominio + components/ui (shadcn)
  lib/             # transporte a la API, queries, tipos, permisos, subidas
  proxy.ts         # protección de rutas y renovación de sesión
```

## 6. Variables de entorno

Ver `.env.example`. Las principales: `API_URL` (sólo servidor), `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_PUBLIC_SITE_URL` y las de Better Auth/Google. No hay variables de almacenamiento en el panel: dónde se guardan los archivos lo decide la API (`LOCAL_STORAGE_DIR`, `LOCAL_STORAGE_URL`).
