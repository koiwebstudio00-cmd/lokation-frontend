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
      if (cerrada || refresco) return;
      refresco = setTimeout(() => {
        refresco = undefined;
        router.refresh();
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
      try {
        const { ticket, url } = await solicitarTicketBandeja();
        if (cerrada) return;
        socket = io(url, { path: "/bandeja/socket.io", transports: ["websocket"],
          reconnection: false, forceNew: true, auth: { ticket } });
        socket.on("bandeja.actualizada", () => { espera = 500; actualizar(); });
        socket.on("connect_error", reintentar);
        socket.on("disconnect", () => { actualizar(); reintentar(); });
      } catch {
        reintentar();
      }
    }
    void conectar();
    return () => {
      cerrada = true;
      clearTimeout(reconexion);
      clearTimeout(refresco);
      socket?.removeAllListeners();
      socket?.disconnect();
    };
  }, [router]);
  return null;
}
