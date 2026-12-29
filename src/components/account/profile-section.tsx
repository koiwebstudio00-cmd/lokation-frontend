import { KeyRound } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { CanalesPerfil } from "@/components/settings/canales";
import type { Canales } from "@/lib/gestion";
import { updateProfile } from "@/actions/profile";
import { AuthForm } from "@/components/auth/auth-form";
import { ChangePasswordDialog } from "@/components/profile/change-password-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { diaDe, fechaCorta } from "@/lib/cuenta";
import type { Rol } from "@/lib/types";
import { getPerfil, getPushEstado } from "@/lib/queries";
import { NotificacionesCard } from "@/components/pwa/notificaciones-card";
import { CoverCard } from "./cover-card";

const ROL_LABEL: Record<Rol, string> = {
  super_admin: "Soporte",
  community: "Community",
  admin: "Administrador",
  agente: "Vendedor",
};

function getIniciales(nombre: string) {
  const partes = nombre.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes[1]?.[0] ?? "")).toUpperCase();
}

/** Datos personales, contraseña y avisos del usuario. */
export async function ProfileSection() {
  const profile = await getPerfil();
  // Avisos push: solo admin y vendedores (los que tienen campana).
  const [pushEstado, canales] = profile?.rol === "admin" || profile?.rol === "agente"
    ? await Promise.all([getPushEstado(), apiFetch<{ equipo: Canales; personal: Canales }>("/v1/crm/avisos/mios")])
    : [null, null];

  if (!profile) return null;
  return (
    <div className="grid grid-cols-1 items-start gap-5 @4xl:grid-cols-[20rem_minmax(0,1fr)]">
      <CoverCard className="@4xl:sticky @4xl:top-20" title={profile.nombre} description={<p>{profile.email}</p>} media={
        <Avatar className="size-20 rounded-xl"><AvatarFallback className="rounded-xl bg-primary/10 text-2xl font-semibold text-primary">{getIniciales(profile.nombre)}</AvatarFallback></Avatar>
      }>
        <dl className="mt-5 space-y-2 border-t pt-4 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Rol</dt><dd className="font-medium">{ROL_LABEL[profile.rol as Rol]}</dd></div>
          {profile.created_at && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">En Cubiko desde</dt><dd className="font-medium">{fechaCorta(diaDe(profile.created_at))}</dd></div>}
        </dl>
      </CoverCard>
      <div className="min-w-0 space-y-5">
        <Card className="rounded-2xl">
          <CardHeader><CardTitle className="text-lg">Datos personales</CardTitle><CardDescription>Tu nombre se ve en las tareas, las consultas y los recibos.</CardDescription></CardHeader>
          <CardContent>
            <AuthForm action={updateProfile} submitLabel="Guardar cambios" pendingLabel="Guardando..." submitClassName="h-11 sm:w-auto md:h-9">
              <div className="grid gap-4 @lg:grid-cols-2">
                <div className="space-y-2"><Label htmlFor="nombre">Nombre</Label><Input id="nombre" name="nombre" autoComplete="name" defaultValue={profile.nombre} required /></div>
                <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" value={profile.email} disabled /><p className="text-xs text-muted-foreground">Es el de ingreso y no se puede cambiar.</p></div>
              </div>
            </AuthForm>
          </CardContent>
        </Card>
        <Card className="flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><KeyRound className="size-5" /></span>
            <div className="min-w-0"><h2 className="text-lg leading-tight font-semibold tracking-tight">Contraseña</h2><p className="text-sm text-muted-foreground">Al menos 8 caracteres, con números y símbolos.</p></div>
          </div>
          <ChangePasswordDialog />
        </Card>
        {pushEstado && <NotificacionesCard estado={pushEstado} />}
        {canales && <CanalesPerfil {...canales} />}
      </div>
    </div>
  );
}
