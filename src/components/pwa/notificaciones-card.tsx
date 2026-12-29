"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { BellRing, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { activarPushEnDispositivo, cambiarAvisosPush, enviarAvisoDePrueba, quitarDispositivo } from "@/actions/push";
import { InstalarApp } from "@/components/pwa/instalar-app";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  esAppInstalada,
  esIOS,
  etiquetaDispositivo,
  soportaPush,
  suscribir,
  suscripcionActual,
  useEnNavegador,
} from "@/lib/pwa";
import type { PushEstado } from "@/lib/types";

/**
 * - "listo": el navegador admite push (Chrome/Edge/Firefox, o la app instalada).
 * - "instalar": iPhone sin instalar; Safari solo da push a la app instalada.
 * - "sin-soporte": ni así.
 */
type Entorno = "cargando" | "listo" | "instalar" | "sin-soporte";

type Suscripcion = { endpoint: string; keys: { p256dh: string; auth: string } };

/**
 * Avisos de la campana también en el dispositivo (PWA). Los avisos del panel
 * siguen llegando a la campana siempre; esto suma la notificación del sistema.
 * La API vuelve a validar todo.
 */
export function NotificacionesCard({ estado }: { estado: PushEstado }) {
  const entorno = useEnNavegador<Entorno>(
    () => (soportaPush() ? "listo" : esIOS() && !esAppInstalada() ? "instalar" : "sin-soporte"),
    "cargando"
  );
  const instalada = useEnNavegador(esAppInstalada, false);
  const permisoInicial = useEnNavegador<NotificationPermission | null>(
    () => (soportaPush() ? Notification.permission : null),
    null
  );
  // Después de pedir permiso, el valor nuevo pisa al inicial.
  const [permisoNuevo, setPermiso] = useState<NotificationPermission | null>(null);
  const permiso = permisoNuevo ?? permisoInicial;
  const [pending, startTransition] = useTransition();

  // Con los avisos prendidos y el permiso dado, este dispositivo se vuelve a
  // registrar solo, una vez por visita (el alta es idempotente): cubre volver a
  // entrar después de cerrar sesión, que lo da de baja.
  const resincronizado = useRef(false);
  useEffect(() => {
    if (resincronizado.current) return;
    if (entorno !== "listo" || !estado.notif_push || !estado.vapid_public_key) return;
    if (Notification.permission !== "granted") return;
    resincronizado.current = true;
    void (async () => {
      const sub = await suscripcionActual();
      if (!sub) return;
      const json = sub.toJSON() as Suscripcion;
      await activarPushEnDispositivo({ endpoint: json.endpoint, keys: json.keys, etiqueta: etiquetaDispositivo() });
    })();
  }, [entorno, estado.notif_push, estado.vapid_public_key]);

  const puedeActivar = entorno === "listo" && Boolean(estado.vapid_public_key) && permiso !== "denied";

  function activarEnEsteDispositivo() {
    startTransition(async () => {
      try {
        const sub = await suscribir(estado.vapid_public_key!);
        setPermiso(Notification.permission);
        const json = sub.toJSON() as Suscripcion;
        const error = await activarPushEnDispositivo({
          endpoint: json.endpoint,
          keys: json.keys,
          etiqueta: etiquetaDispositivo(),
        });
        if (error) toast.error(error);
        else toast.success("Listo: los avisos del panel te van a llegar a este dispositivo.");
      } catch {
        setPermiso(typeof Notification !== "undefined" ? Notification.permission : null);
        toast.error("No diste permiso para las notificaciones.");
      }
    });
  }

  function onCambio(checked: boolean) {
    if (checked && !(estado.dispositivos.length > 0 && permiso === "granted")) {
      activarEnEsteDispositivo();
      return;
    }
    startTransition(async () => {
      const error = await cambiarAvisosPush(checked);
      if (error) toast.error(error);
      else toast.success(checked ? "Avisos en el dispositivo activados." : "Avisos en el dispositivo desactivados.");
    });
  }

  return (
    <Card className="rounded-2xl">
      <CardContent className="space-y-4 pt-4">
        <div className="flex items-start gap-3">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><BellRing className="size-5" /></span>
          <div className="space-y-1">
            <h2 className="text-lg leading-tight font-semibold tracking-tight">Avisos en el celular y la computadora</h2>
            <p className="text-sm text-muted-foreground">
              Los mismos avisos de la campana (consultas nuevas y asignadas, entre otros), como notificación del
              dispositivo. En la campana siguen apareciendo siempre.
            </p>
          </div>
        </div>

        <Separator />

        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor="aviso-push" className="flex items-center gap-2">
              <Smartphone className="size-4" />
              Recibir avisos en este dispositivo
            </Label>
            {entorno === "instalar" && (
              <p className="text-xs text-muted-foreground">
                En iPhone los avisos funcionan desde la app instalada. Instalala y activalos desde ahí.
              </p>
            )}
            {entorno === "sin-soporte" && (
              <p className="text-xs text-muted-foreground">
                Este navegador no admite notificaciones. En iPhone hace falta iOS 16.4 o posterior.
              </p>
            )}
            {entorno === "listo" && !estado.vapid_public_key && (
              <p className="text-xs text-muted-foreground">Todavía no están habilitados en el servidor.</p>
            )}
            {entorno === "listo" && permiso === "denied" && (
              <p className="text-xs text-muted-foreground">
                Bloqueaste las notificaciones. Habilitalas en los ajustes del navegador o del celular y volvé a
                esta pantalla.
              </p>
            )}
            {estado.notif_push && !estado.push_activo && (
              <p className="text-xs text-status-warning-fg">
                No tenés ningún dispositivo con avisos activos: activalos en este para recibirlos.
              </p>
            )}
          </div>
          <Switch
            id="aviso-push"
            checked={estado.push_activo}
            disabled={pending || (!estado.push_activo && !puedeActivar)}
            onCheckedChange={onCambio}
          />
        </div>

        {!instalada && <InstalarApp className="w-full sm:w-auto" />}

        {estado.dispositivos.length > 0 && (
          <>
            <Separator />
            <div className="space-y-2">
              <p className="text-sm font-medium">Dispositivos con avisos</p>
              <ul className="space-y-2">
                {estado.dispositivos.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 text-sm">
                    <span>
                      {d.etiqueta ?? "Dispositivo"}
                      <span className="block text-xs text-muted-foreground">
                        Activado el {new Date(d.created_at).toLocaleDateString("es-AR")}
                      </span>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Quitar ${d.etiqueta ?? "dispositivo"}`}
                      disabled={pending}
                      onClick={() =>
                        startTransition(async () => {
                          const error = await quitarDispositivo(d.id);
                          if (error) toast.error(error);
                          else toast.success("Dispositivo quitado.");
                        })
                      }
                    >
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending || !estado.notif_push}
                onClick={() =>
                  startTransition(async () => {
                    const error = await enviarAvisoDePrueba();
                    if (error) toast.error(error);
                    else toast.success("Aviso de prueba enviado. Debería llegarte en unos segundos.");
                  })
                }
              >
                Enviar aviso de prueba
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
