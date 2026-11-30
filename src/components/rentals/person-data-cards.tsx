"use client";

/**
 * Pestaña Datos de la ficha de una persona: tarjetas simples, cada una con su
 * botón para editar en un modal. Qué tarjetas y opciones se muestran depende
 * del rol (inquilino, propietario, garante):
 * - Contacto e Identidad: todos.
 * - Cobro de alquileres e Inmuebles: propietarios (o si ya tienen datos).
 * - Documentación: todos; el tipo «Ingresos» para inquilinos y garantes, y
 *   «Legitimación» para propietarios.
 */
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Home, IdCard, Landmark, Mail, MessageCircle, Paperclip, Pencil, Phone, Plus } from "lucide-react";
import { toast } from "sonner";
import { guardarFicha } from "@/actions/fic";
import { saveRentalPerson } from "@/actions/rental-people";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import type { Client } from "@/lib/clients";
import type { FichaAdministrativa, PerfilFiscal } from "@/lib/fic";
import { SearchPicker } from "./search-picker";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "./responsive-dialog";

const PROFILE_FIELDS = ["dni", "cuit", "whatsapp", "modalidad", "entidad", "titular", "cuenta"] as const;

export const CARACTER: Record<string, { label: string; hint: string }> = {
  titular: { label: "Titular", hint: "Es dueño o dueña del inmueble." },
  "condómino": { label: "Condómino", hint: "Es dueño o dueña de una parte, junto con otras personas." },
  apoderado: { label: "Apoderado", hint: "Actúa en nombre del dueño con un poder." },
  heredero: { label: "Heredero", hint: "Lo recibe por una sucesión en curso o terminada." },
};

const DOC_TYPES: Record<string, { label: string; hint: string }> = {
  identidad: { label: "Identidad", hint: "DNI o pasaporte." },
  ingresos: { label: "Ingresos", hint: "Recibos de sueldo, monotributo u otros comprobantes de ingresos." },
  "legitimación": { label: "Legitimación", hint: "Escritura, poder o declaratoria de herederos: acredita que puede alquilar el inmueble." },
};

const MODALIDAD: Record<string, string> = { transferencia: "Transferencia", efectivo: "Efectivo" };

const digits = (value: string) => value.replace(/\D/g, "");

/**
 * Campos del perfil que el modal no edita, como ocultos: la API reemplaza el
 * perfil completo, así no se pierde lo que se cargó en otra tarjeta.
 */
function ProfileHidden({ profile, omit }: { profile: PerfilFiscal | null; omit: string[] }) {
  return (
    <>
      {PROFILE_FIELDS.filter((k) => !omit.includes(k)).map((k) => (
        <input key={k} type="hidden" name={k} value={profile?.[k] ?? ""} />
      ))}
      {!omit.includes("same_phone") && profile?.same_phone && <input type="hidden" name="same_phone" value="on" />}
    </>
  );
}

/** Tarjeta con título, ícono y un botón a la derecha (editar o agregar). */
function DataCard({ icon: Icon, title, description, action, children }: {
  icon: React.ComponentType<{ className?: string }>; title: string; description?: string; action?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex items-center gap-2 text-base">
            <Icon className="size-4 text-muted-foreground" />
            {title}
          </CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 border-b py-2 last:border-b-0 md:min-h-10">
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="truncate text-sm">{children}</dd>
      </div>
    </div>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <span className="text-muted-foreground">{children}</span>;

/** Modal de edición: guarda, avisa y refresca la ficha. `save` devuelve el error o "". */
function EditDialog({ title, description, label = "Editar", icon: Icon = Pencil, save, children }: {
  title: string; description?: string; label?: string; icon?: React.ComponentType<{ className?: string }>;
  save: (form: FormData) => Promise<string>; children: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <ResponsiveDialog open={open} onOpenChange={(next) => { setOpen(next); if (next) setError(""); }}>
      <Button type="button" variant="ghost" size="sm" className="h-11 shrink-0 md:h-8" onClick={() => setOpen(true)}>
        <Icon />
        {label}
      </Button>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          {description && <ResponsiveDialogDescription>{description}</ResponsiveDialogDescription>}
        </ResponsiveDialogHeader>
        <form className="contents" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          start(async () => {
            const message = await save(form);
            if (message) { setError(message); return; }
            toast.success("Cambios guardados.");
            setOpen(false);
            router.refresh();
          });
        }}>
          <ResponsiveDialogBody>
            <FieldGroup>
              {children}
              {error && <FieldError>{error}</FieldError>}
            </FieldGroup>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild><Button type="button" variant="outline" disabled={pending}>Cancelar</Button></ResponsiveDialogClose>
            <Button type="submit" disabled={pending}>{pending && <Spinner />}Guardar</Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** Botón de acción de contacto (escribir, llamar, WhatsApp). */
function ContactAction({ href, icon: Icon, label, external }: {
  href: string; icon: React.ComponentType<{ className?: string }>; label: string; external?: boolean;
}) {
  return (
    <Button asChild variant="outline" size="sm" className="h-11 shrink-0 md:h-8">
      <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        <Icon /> {label}
      </a>
    </Button>
  );
}

function ContactCard({ person, profile, canEdit }: { person: Client; profile: PerfilFiscal | null; canEdit: boolean }) {
  const whatsapp = profile?.same_phone ? person.telefono : profile?.whatsapp;
  const [same, setSame] = useState(profile?.same_phone ?? false);
  return (
    <DataCard icon={Phone} title="Contacto" action={canEdit && (
      <EditDialog title="Editar contacto" description="Email, teléfono y WhatsApp de la persona." save={async (form) => {
        const personForm = new FormData();
        personForm.set("nombre", person.nombre);
        personForm.set("email", String(form.get("email") ?? ""));
        personForm.set("telefono", String(form.get("telefono") ?? ""));
        for (const role of person.roles) personForm.append("roles", role);
        const result = await saveRentalPerson(person.id, {}, personForm);
        if (result.error) return result.error;
        return guardarFicha(person.id, "datos", form);
      }}>
        <ProfileHidden profile={profile} omit={["whatsapp", "same_phone"]} />
        <Field>
          <FieldLabel htmlFor="contacto-email">Email</FieldLabel>
          <Input id="contacto-email" name="email" type="email" defaultValue={person.email ?? ""} />
        </Field>
        <Field>
          <FieldLabel htmlFor="contacto-telefono">Teléfono</FieldLabel>
          <Input id="contacto-telefono" name="telefono" type="tel" defaultValue={person.telefono ?? ""} />
        </Field>
        <Field orientation="horizontal">
          <Checkbox id="contacto-same" name="same_phone" checked={same} onCheckedChange={(v) => setSame(v === true)} />
          <FieldLabel htmlFor="contacto-same" className="font-normal">El WhatsApp es el mismo teléfono</FieldLabel>
        </Field>
        {!same && (
          <Field>
            <FieldLabel htmlFor="contacto-whatsapp">WhatsApp</FieldLabel>
            <Input id="contacto-whatsapp" name="whatsapp" type="tel" defaultValue={profile?.whatsapp ?? ""} />
            <FieldDescription>Con código de país y de área, por ejemplo 54 9 381 555 1234.</FieldDescription>
          </Field>
        )}
      </EditDialog>
    )}>
      <dl>
        <Row label="Email">{person.email ?? <Empty>Sin email</Empty>}</Row>
        <Row label="Teléfono">{person.telefono ?? <Empty>Sin teléfono</Empty>}</Row>
        <Row label="WhatsApp">{whatsapp ?? <Empty>Sin WhatsApp</Empty>}</Row>
      </dl>
      {(person.email || person.telefono || whatsapp) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {person.email && <ContactAction href={`mailto:${person.email}`} icon={Mail} label="Enviar email" />}
          {person.telefono && <ContactAction href={`tel:${person.telefono.replace(/[^\d+]/g, "")}`} icon={Phone} label="Llamar" />}
          {whatsapp && digits(whatsapp) && (
            <ContactAction href={`https://wa.me/${digits(whatsapp)}`} icon={MessageCircle} label="WhatsApp" external />
          )}
        </div>
      )}
    </DataCard>
  );
}

function IdentityCard({ id, profile, canEdit }: { id: string; profile: PerfilFiscal | null; canEdit: boolean }) {
  return (
    <DataCard icon={IdCard} title="Identidad" action={canEdit && (
      <EditDialog title="Editar identidad" description="DNI y CUIT/CUIL. El CUIT se valida con su dígito verificador."
        save={(form) => guardarFicha(id, "datos", form)}>
        <ProfileHidden profile={profile} omit={["dni", "cuit"]} />
        <Field>
          <FieldLabel htmlFor="identidad-dni">DNI</FieldLabel>
          <Input id="identidad-dni" name="dni" inputMode="numeric" defaultValue={profile?.dni ?? ""} />
        </Field>
        <Field>
          <FieldLabel htmlFor="identidad-cuit">CUIT/CUIL</FieldLabel>
          <Input id="identidad-cuit" name="cuit" inputMode="numeric" defaultValue={profile?.cuit ?? ""} />
        </Field>
      </EditDialog>
    )}>
      <dl>
        <Row label="DNI">{profile?.dni ?? <Empty>Sin cargar</Empty>}</Row>
        <Row label="CUIT/CUIL">{profile?.cuit ?? <Empty>Sin cargar</Empty>}</Row>
      </dl>
    </DataCard>
  );
}

function PayoutCard({ id, profile, canEdit }: { id: string; profile: PerfilFiscal | null; canEdit: boolean }) {
  const [method, setMethod] = useState(profile?.modalidad ?? "");
  return (
    <DataCard icon={Landmark} title="Cobro de alquileres"
      description="Cómo le entrega la inmobiliaria lo que cobra al inquilino, al liquidarle cada mes."
      action={canEdit && (
        <EditDialog title="Cobro de alquileres" description="Si cobra por transferencia, cargá la cuenta donde se le deposita."
          save={(form) => guardarFicha(id, "datos", form)}>
          <ProfileHidden profile={profile} omit={["modalidad", "entidad", "titular", "cuenta"]} />
          <Field>
            <FieldLabel htmlFor="cobro-modalidad">Forma de cobro</FieldLabel>
            <NativeSelect id="cobro-modalidad" name="modalidad" value={method || "pendiente"}
              onChange={(e) => setMethod(e.target.value === "pendiente" ? "" : e.target.value)} className="w-full">
              <NativeSelectOption value="pendiente">Sin definir</NativeSelectOption>
              <NativeSelectOption value="transferencia">Transferencia</NativeSelectOption>
              <NativeSelectOption value="efectivo">Efectivo</NativeSelectOption>
            </NativeSelect>
          </Field>
          {method === "transferencia" && (
            <>
              <Field>
                <FieldLabel htmlFor="cobro-entidad">Banco o billetera</FieldLabel>
                <Input id="cobro-entidad" name="entidad" required defaultValue={profile?.entidad ?? ""} />
              </Field>
              <Field>
                <FieldLabel htmlFor="cobro-titular">Titular de la cuenta</FieldLabel>
                <Input id="cobro-titular" name="titular" required defaultValue={profile?.titular ?? ""} />
              </Field>
              <Field>
                <FieldLabel htmlFor="cobro-cuenta">CBU, CVU o alias</FieldLabel>
                <Input id="cobro-cuenta" name="cuenta" required defaultValue={profile?.cuenta ?? ""} />
              </Field>
            </>
          )}
        </EditDialog>
      )}>
      <dl>
        <Row label="Forma de cobro">{profile?.modalidad ? MODALIDAD[profile.modalidad] : <Empty>Sin definir</Empty>}</Row>
        {profile?.modalidad === "transferencia" && (
          <>
            <Row label="Banco o billetera">{profile.entidad ?? <Empty>—</Empty>}</Row>
            <Row label="Titular">{profile.titular ?? <Empty>—</Empty>}</Row>
            <Row label="CBU, CVU o alias">{profile.cuenta ?? <Empty>—</Empty>}</Row>
          </>
        )}
      </dl>
    </DataCard>
  );
}

function PropertiesCard({ id, relations, canEdit }: { id: string; relations: FichaAdministrativa["relations"]; canEdit: boolean }) {
  return (
    <DataCard icon={Home} title="Inmuebles y carácter"
      description="Con qué carácter interviene en cada inmueble: define quién puede firmar y a quién se le liquida."
      action={canEdit && (
        <EditDialog title="Vincular un inmueble" label="Agregar" icon={Plus} save={(form) => guardarFicha(id, "inmueble", form)}>
          <SearchPicker name="inmueble" kind="managed" title="Inmueble administrado" />
          <Field>
            <FieldLabel htmlFor="inmueble-caracter">Carácter</FieldLabel>
            <NativeSelect id="inmueble-caracter" name="caracter" defaultValue="titular" className="w-full">
              {Object.entries(CARACTER).map(([value, { label, hint }]) => (
                <NativeSelectOption key={value} value={value}>{label} — {hint}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </EditDialog>
      )}>
      {relations.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin inmuebles vinculados.</p>
      ) : (
        <dl>
          {relations.map((r) => (
            <Row key={r.id} label={CARACTER[r.caracter]?.label ?? r.caracter}>{r.titulo}</Row>
          ))}
        </dl>
      )}
    </DataCard>
  );
}

function DocumentsCard({ id, roles, documents, relations, canEdit }: {
  id: string; roles: Client["roles"]; documents: FichaAdministrativa["documents"]; relations: FichaAdministrativa["relations"]; canEdit: boolean;
}) {
  const owner = roles.includes("propietario");
  const types = Object.entries(DOC_TYPES).filter(([value]) =>
    value === "identidad" ||
    (value === "ingresos" && (roles.includes("inquilino") || roles.includes("garante"))) ||
    (value === "legitimación" && owner) ||
    // Sin esos roles se ofrecen todos.
    !roles.some((r) => r === "inquilino" || r === "garante" || r === "propietario"),
  );
  const [type, setType] = useState("identidad");
  return (
    <DataCard icon={Paperclip} title="Documentación privada" description="Solo la ve el equipo de la inmobiliaria."
      action={canEdit && (
        <EditDialog title="Adjuntar documento" label="Adjuntar" icon={Plus} save={(form) => guardarFicha(id, "documento", form)}>
          <Field>
            <FieldLabel htmlFor="doc-tipo">Qué documento es</FieldLabel>
            <NativeSelect id="doc-tipo" name="tipo" value={type} onChange={(e) => setType(e.target.value)} className="w-full">
              {types.map(([value, { label }]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
            </NativeSelect>
            <FieldDescription>{DOC_TYPES[type]?.hint}</FieldDescription>
          </Field>
          {type === "legitimación" && relations.length > 0 ? (
            <Field>
              <FieldLabel htmlFor="doc-relacion">Inmueble que acredita</FieldLabel>
              <NativeSelect id="doc-relacion" name="relacion" defaultValue={relations[0]!.id} className="w-full">
                {relations.map((r) => (
                  <NativeSelectOption key={r.id} value={r.id}>{r.titulo} · {CARACTER[r.caracter]?.label ?? r.caracter}</NativeSelectOption>
                ))}
                <NativeSelectOption value="persona">Ninguno en particular</NativeSelectOption>
              </NativeSelect>
            </Field>
          ) : (
            <input type="hidden" name="relacion" value="persona" />
          )}
          <Field>
            <FieldLabel htmlFor="doc-archivo">Archivo (PDF o imagen, hasta 4 MB)</FieldLabel>
            <Input id="doc-archivo" required type="file" name="archivo" accept=".pdf,.jpg,.jpeg,.png,.webp" />
          </Field>
        </EditDialog>
      )}>
      {documents.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin documentos.</p>
      ) : (
        <ul className="space-y-1">
          {documents.map((d) => {
            const relation = relations.find((r) => r.id === d.relation_id);
            return (
              <li key={d.id} className="flex min-h-11 items-center gap-2 md:min-h-9">
                <FileText className="size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <Link prefetch={false} download href={`/alquileres/personas/${id}/documentos/${d.id}`}
                    className="block truncate text-sm underline-offset-4 hover:underline">
                    {d.nombre}
                  </Link>
                  <span className="block truncate text-xs text-muted-foreground">
                    {DOC_TYPES[d.tipo]?.label ?? d.tipo}{relation ? ` · ${relation.titulo}` : ""}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </DataCard>
  );
}

/**
 * Pestaña Datos: tarjetas según el rol de la persona. Sin `ficha` (persona
 * cargada por otro vendedor) se muestra solo el contacto.
 */
export function PersonDataCards({ person, ficha, canEdit }: { person: Client; ficha: FichaAdministrativa | null; canEdit: boolean }) {
  if (!ficha) {
    return (
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <ContactCard person={person} profile={null} canEdit={false} />
        <DataCard icon={IdCard} title="Datos administrativos">
          <p className="text-sm text-muted-foreground">
            Esta persona la cargó otro usuario. Ves su contacto por participar en un contrato de tus inmuebles; la identidad,
            el cobro y la documentación los administra quien la cargó o el Admin.
          </p>
        </DataCard>
      </div>
    );
  }
  const profile = ficha.profile;
  const owner = person.roles.includes("propietario");
  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-2">
      <ContactCard person={person} profile={profile} canEdit={canEdit} />
      <IdentityCard id={person.id} profile={profile} canEdit={canEdit} />
      {(owner || profile?.modalidad) && <PayoutCard id={person.id} profile={profile} canEdit={canEdit} />}
      {(owner || ficha.relations.length > 0) && <PropertiesCard id={person.id} relations={ficha.relations} canEdit={canEdit} />}
      <DocumentsCard id={person.id} roles={person.roles} documents={ficha.documents} relations={ficha.relations} canEdit={canEdit} />
    </div>
  );
}
