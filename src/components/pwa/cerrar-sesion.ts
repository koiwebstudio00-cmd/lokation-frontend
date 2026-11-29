import { signOut } from "@/actions/auth";
import { suscripcionActual } from "@/lib/pwa";

/**
 * Cierre de sesión del panel (navegador). Si este dispositivo tenía avisos
 * push, se desuscribe y se da de baja en la API antes de cerrar la sesión.
 */
export async function cerrarSesionPanel(): Promise<void> {
  let endpoint: string | undefined;
  try {
    const sub = await suscripcionActual();
    if (sub) {
      endpoint = sub.endpoint;
      await sub.unsubscribe();
    }
  } catch {
    // Sin service worker o sin permiso: no hay nada que dar de baja.
  }
  await signOut(endpoint);
}
