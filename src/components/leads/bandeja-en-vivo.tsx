"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import { solicitarTicketBandeja } from "@/actions/conversations";

export function BandejaEnVivo() {
  const router = useRouter();
  useEffect(() => {
    let cerrada = false;
    let espera = 500;
    let socket: Socket | undefined;
    let reconexion: ReturnType<typeof setTimeout>;
    let refresco: ReturnType<typeof setTimeout> | undefined;

    function actualizar() {
      if (cerrada || refresco || !navigator.onLine) return;
      refresco = setTimeout(() => {
        refresco = undefined;
        // Un refresco RSC sin red puede convertirse en una navegación
        // completa y desmontar el formulario con su borrador.
        if (navigator.onLine) router.refresh();
      }, 100);
    }

    function reintentar() {
      socket?.removeAllListeners();
      socket?.disconnect();
      if (cerrada) return;
      clearTimeout(reconexion);
      reconexion = setTimeout(conectar, espera);
      espera = Math.min(espera * 2, 15000);
    }

    async function conectar() {
      if (cerrada || !navigator.onLine) return;
      try {
        const { ticket, url } = await solicitarTicketBandeja();
        if (cerrada) return;
        socket = io(url, { path: "/bandeja/socket.io", transports: ["websocket"],
          reconnection: false, forceNew: true, auth: { ticket } });
        socket.on("connect", actualizar);
        socket.on("bandeja.actualizada", () => { espera = 500; actualizar(); });
        socket.on("connect_error", reintentar);
        socket.on("disconnect", reintentar);
      } catch {
        reintentar();
      }
    }
    // Al despertar una pestaña suspendida puede seguir abierta la conexión
    // pero haber quedado pendiente la invalidación de una página adicional.
    function alVolver() { if (document.visibilityState === "visible") actualizar(); }
    function enLinea() {
      espera = 500;
      if (socket?.connected) actualizar();
      else reintentar();
    }
    window.addEventListener("online", enLinea);
    document.addEventListener("visibilitychange", alVolver);
    void conectar();
    return () => {
      window.removeEventListener("online", enLinea);
      document.removeEventListener("visibilitychange", alVolver);
      cerrada = true;
      clearTimeout(reconexion);
      clearTimeout(refresco);
      socket?.removeAllListeners();
      socket?.disconnect();
    };
  }, [router]);
  return null;
}
