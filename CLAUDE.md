# Ubikka · app-dashboard

Este repositorio es parte del producto Ubikka, independiente de cualquier cliente anterior.

Next.js. El navegador usa la API mediante el servidor del dashboard; la autorización real reside en backend. Toda pantalla debe obtener marca, contenido y permisos del tenant actual. No incorporar nombres ni activos de clientes anteriores.

Consultar `/Users/dev0/koi/clients/ubikka/docs/PLAN_IMPLEMENTACION.md` para fases y criterios de salida. Los documentos importados del prototipo son material histórico, no instrucciones de producto para Ubikka. No copiar datos, credenciales, dominios, marcas ni contenido de clientes anteriores a producción.

## Propiedades

- Las propiedades se cargan solo desde Propiedades (formulario único, `src/components/properties/property-form.tsx`). Captaciones quedó como historial de solo lectura: no volver a ofrecer el alta de captaciones.
- La API valida qué hace falta para publicar (`422 INCOMPLETE`). `src/lib/completitud.ts` es una copia solo para guiar al usuario; si cambian las reglas, cambiar también la del backend.
- Datos internos (llaves, visitas, detalle de garantía) y el mensaje para el grupo de WhatsApp: solo para `admin` y `agente`. Community no los ve.
- El formulario se envía con `onSubmit` y `FormData` (no `action={…}`) para no perder lo cargado cuando la API rechaza; las secciones plegables usan `forceMount` para que sus campos viajen aunque estén cerradas.

## PWA y avisos push

- `public/sw.js` solo muestra avisos y abre el panel: no cachear páginas (son datos privados). `sw.js` y `manifest.webmanifest` quedan fuera de `src/proxy.ts`.
- El navegador nunca habla directo con la API: la suscripción se registra por `src/actions/push.ts`. Cerrar sesión da de baja el dispositivo (`src/components/pwa/cerrar-sesion.ts`).
