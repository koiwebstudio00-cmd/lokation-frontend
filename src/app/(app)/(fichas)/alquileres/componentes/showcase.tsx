"use client";

import * as React from "react";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import {
  ChevronRight,
  FileText,
  Home,
  MoreHorizontal,
  Plus,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
} from "@/components/ui/item";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Combobox,
  type ComboboxOption,
} from "@/components/rentals/combobox";
import { DatePicker } from "@/components/rentals/date-picker";
import { PrimaryActionBar } from "@/components/rentals/primary-action-bar";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "@/components/rentals/responsive-dialog";

// Datos ficticios, solo para ver las piezas.
const ars = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const money = (n: number) => `ARS ${ars.format(n)}`;

const INQUILINOS: ComboboxOption[] = [
  { value: "p1", label: "Ana Gómez", description: "DNI ····678 · Av. Siempre Viva 742" },
  { value: "p2", label: "Bruno Díaz", description: "DNI ····215 · San Martín 1250, 3.º B" },
  { value: "p3", label: "Carla Fernández", description: "DNI ····903 · Belgrano 88" },
  { value: "p4", label: "Diego Ramírez Montes de Oca", description: "DNI ····441 · Calle con un nombre muy largo 4567, departamento 12" },
  { value: "p5", label: "Elena Suárez", description: "DNI ····320 · Mitre 15" },
];

const ESTADOS = [
  { value: "vigentes", label: "Vigentes", count: 12 },
  { value: "borradores", label: "Borradores", count: 2 },
  { value: "finalizados", label: "Finalizados", count: 5 },
  { value: "rescindidos", label: "Rescindidos", count: 1 },
  { value: "eliminados", label: "Eliminados", count: 0 },
  { value: "todos", label: "Todos", count: 20 },
];

const COBROS = [
  { id: "c1", propiedad: "Depto. 2 ambientes en Centro", inquilino: "Ana Gómez", periodo: "nov. 2026", importe: 420000, estado: "Vencido" as const },
  { id: "c2", propiedad: "Casa con patio en Yerba Buena", inquilino: "Bruno Díaz", periodo: "nov. 2026", importe: 650000, estado: "Pendiente" as const },
  { id: "c3", propiedad: "Local comercial sobre avenida con vidriera doble", inquilino: "Diego Ramírez Montes de Oca", periodo: "oct. y nov. 2026", importe: 1840000.5, estado: "Al día" as const },
];

const ESTADO_PAGO = {
  Vencido: "destructive",
  Pendiente: "warning",
  "Al día": "success",
} as const;

const SERIE = [
  { mes: "jun.", esperado: 4800000, cobrado: 4600000 },
  { mes: "jul.", esperado: 4800000, cobrado: 4800000 },
  { mes: "ago.", esperado: 5000000, cobrado: 4700000 },
  { mes: "sep.", esperado: 5000000, cobrado: 5000000 },
  { mes: "oct.", esperado: 5100000, cobrado: 4900000 },
  { mes: "nov.", esperado: 5100000, cobrado: 4200000 },
];

const chartConfig = {
  // --chart-3 es casi del color de la tarjeta en oscuro: ahí se usa el gris del texto secundario.
  esperado: {
    label: "Esperado",
    theme: { light: "var(--chart-3)", dark: "var(--muted-foreground)" },
  },
  cobrado: { label: "Cobrado", color: "var(--chart-1)" },
} satisfies ChartConfig;

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="min-w-0">{children}</CardContent>
    </Card>
  );
}

function CobroForm({ desktop }: { desktop?: "dialog" | "sheet" }) {
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [persona, setPersona] = React.useState("");
  const [fecha, setFecha] = React.useState<Date | undefined>(() => new Date());
  const [error, setError] = React.useState(false);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!persona) {
      setError(true);
      return;
    }
    setPending(true);
    setTimeout(() => {
      setPending(false);
      setOpen(false);
      toast.success("Cobro registrado", {
        description: `${money(420000)} · ${INQUILINOS.find((p) => p.value === persona)?.label}`,
      });
    }, 900);
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen} desktop={desktop}>
      <ResponsiveDialogTrigger asChild>
        <Button variant={desktop === "sheet" ? "outline" : "default"}>
          {desktop === "sheet" ? "Formulario largo (sheet)" : "Registrar cobro"}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Registrar cobro</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Los datos de prueba no se guardan.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form className="contents" onSubmit={onSubmit} noValidate>
          <ResponsiveDialogBody>
            <FieldGroup>
              <Field data-invalid={error || undefined}>
                <FieldLabel htmlFor="cobro-persona">¿De quién?</FieldLabel>
                <Combobox
                  id="cobro-persona"
                  name="persona"
                  title="Elegí el inquilino"
                  placeholder="Buscá por inquilino o propiedad"
                  options={INQUILINOS}
                  value={persona}
                  onValueChange={(v) => {
                    setPersona(v);
                    setError(false);
                  }}
                  aria-invalid={error || undefined}
                />
                {error && <FieldError>Elegí quién pagó.</FieldError>}
              </Field>
              <div className="grid gap-6 md:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="cobro-importe">Importe</FieldLabel>
                  <InputGroup className="h-11 md:h-9">
                    <InputGroupAddon>
                      <InputGroupText>ARS</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      id="cobro-importe"
                      name="importe"
                      inputMode="decimal"
                      defaultValue="420.000,00"
                      className="text-right tabular-nums"
                    />
                  </InputGroup>
                </Field>
                <Field>
                  <FieldLabel htmlFor="cobro-fecha">Fecha</FieldLabel>
                  <DatePicker
                    id="cobro-fecha"
                    name="fecha"
                    value={fecha}
                    onValueChange={setFecha}
                  />
                </Field>
              </div>
              <FieldSet>
                <FieldLegend variant="label">Medio</FieldLegend>
                <RadioGroup
                  name="medio"
                  defaultValue="transferencia"
                  className="grid grid-cols-2 gap-3 md:grid-cols-3"
                >
                  {["Transferencia", "Efectivo", "Depósito", "Cheque", "Mercado Pago", "Otro"].map(
                    (m) => {
                      const id = `medio-${m}`;
                      return (
                        <Field key={m} orientation="horizontal">
                          <RadioGroupItem value={m.toLowerCase()} id={id} />
                          <FieldLabel htmlFor={id} className="font-normal">
                            {m}
                          </FieldLabel>
                        </Field>
                      );
                    },
                  )}
                </RadioGroup>
              </FieldSet>
              <Field>
                <FieldLabel htmlFor="cobro-nota">Nota</FieldLabel>
                <Textarea id="cobro-nota" name="nota" rows={3} />
                <FieldDescription>Opcional. La ve solo el equipo.</FieldDescription>
              </Field>
            </FieldGroup>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Cancelar
              </Button>
            </ResponsiveDialogClose>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner />}
              {pending ? "Guardando…" : "Guardar cobro"}
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function ServerSearchDemo() {
  const [options, setOptions] = React.useState<ComboboxOption[]>(INQUILINOS);
  const [loading, setLoading] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  function search(q: string) {
    clearTimeout(timer.current);
    setLoading(true);
    timer.current = setTimeout(() => {
      const t = q.trim().toLowerCase();
      setOptions(INQUILINOS.filter((o) => o.label.toLowerCase().includes(t)));
      setLoading(false);
    }, 500);
  }

  return (
    <Combobox
      id="demo-servidor"
      title="Buscar persona"
      placeholder="Búsqueda en el servidor"
      options={options}
      onSearchChange={search}
      loading={loading}
    />
  );
}

export function ComponentShowcase() {
  const [estado, setEstado] = React.useState("vigentes");

  return (
    <div className="min-w-0 space-y-6">
      {/* Encabezado de página (§4.2) con la barra de acción principal. */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">
              Componentes de Alquileres
            </h1>
            <p className="text-sm text-muted-foreground">
              Pantalla de prueba de la Etapa 0 · solo en desarrollo
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-11 md:hidden" aria-label="Acciones">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Nuevo alquiler</DropdownMenuItem>
              <DropdownMenuItem>Exportar CSV</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="hidden md:inline-flex">
                Acciones
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Nuevo alquiler</DropdownMenuItem>
              <DropdownMenuItem>Exportar CSV</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">Eliminar borrador</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <PrimaryActionBar>
            <CobroForm />
          </PrimaryActionBar>
        </div>
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <Section title="Badge" description="Variantes de estado (§3.3), en claro y oscuro.">
          <div className="flex flex-wrap gap-2">
            <Badge variant="success">Vigente</Badge>
            <Badge variant="info">Comienza 01/12/2026</Badge>
            <Badge variant="warning">Rescindido</Badge>
            <Badge variant="destructive">Eliminado</Badge>
            <Badge variant="secondary">Borrador</Badge>
            <Badge variant="outline">Sin invitar</Badge>
            <Badge>Default</Badge>
          </div>
        </Section>

        <Section title="Combobox y fecha" description="Popover en escritorio, drawer en celular.">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="demo-local">Filtrado local</FieldLabel>
              <Combobox id="demo-local" title="Elegí el inquilino" placeholder="Elegí un inquilino" options={INQUILINOS} />
            </Field>
            <Field>
              <FieldLabel htmlFor="demo-servidor">Filtrado en el servidor</FieldLabel>
              <ServerSearchDemo />
            </Field>
            <Field>
              <FieldLabel htmlFor="demo-fecha">Fecha</FieldLabel>
              <DatePicker id="demo-fecha" />
            </Field>
          </FieldGroup>
        </Section>

        <Section title="Filtros" description="toggle-group con desplazamiento horizontal en celular.">
          <div className="space-y-4">
            <ScrollArea className="w-full whitespace-nowrap">
              <ToggleGroup
                type="single"
                variant="outline"
                value={estado}
                onValueChange={(v) => v && setEstado(v)}
                className="w-max"
              >
                {ESTADOS.map((e) => (
                  <ToggleGroupItem key={e.value} value={e.value} className="h-11 px-3 md:h-9">
                    {e.label}
                    <span className="text-muted-foreground tabular-nums">{e.count}</span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
            <InputGroup className="h-11 md:h-9">
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput placeholder="Buscar por propiedad, dirección, inquilino o propietario" />
            </InputGroup>
          </div>
        </Section>

        <Section title="Diálogos" description="dialog o sheet en escritorio; drawer en celular.">
          <div className="flex flex-wrap gap-2">
            <CobroForm />
            <CobroForm desktop="sheet" />
            <Button disabled>
              <Spinner />
              Enviando…
            </Button>
          </div>
        </Section>
      </div>

      <Section title="Pestañas" description="TabsList dentro de scroll-area en celular.">
        <Tabs defaultValue="resumen">
          <ScrollArea className="w-full whitespace-nowrap">
            <TabsList className="w-max">
              {["Resumen", "Pagos", "Solicitudes", "Documentos", "Historial"].map((t) => (
                <TabsTrigger key={t} value={t.toLowerCase()} className="min-h-9">
                  {t}
                </TabsTrigger>
              ))}
            </TabsList>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          {["Resumen", "Pagos", "Solicitudes", "Documentos", "Historial"].map((t) => (
            <TabsContent key={t} value={t.toLowerCase()} className="pt-2 text-sm text-muted-foreground">
              Contenido de la pestaña {t}.
            </TabsContent>
          ))}
        </Tabs>
      </Section>

      <Section title="Lista con item" description="Así se ven las tablas en celular (§4.3): hasta tres datos por ítem.">
        <ItemGroup className="rounded-lg border">
          {COBROS.map((c, i) => (
            <React.Fragment key={c.id}>
              {i > 0 && <ItemSeparator />}
              <Item asChild size="sm">
                <a href="#" className="min-h-11">
                  <ItemContent className="min-w-0">
                    <ItemTitle className="w-full truncate">{c.propiedad}</ItemTitle>
                    <ItemDescription className="truncate">
                      {c.inquilino} · {c.periodo}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions className="flex-col items-end gap-1">
                    <span className="text-sm font-medium tabular-nums">{money(c.importe)}</span>
                    <Badge variant={ESTADO_PAGO[c.estado]}>{c.estado}</Badge>
                  </ItemActions>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </a>
              </Item>
            </React.Fragment>
          ))}
        </ItemGroup>
        <Pagination className="mt-4">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="#" text="Anterior" />
            </PaginationItem>
            <PaginationItem className="hidden md:list-item">
              <PaginationLink href="#" isActive>1</PaginationLink>
            </PaginationItem>
            <PaginationItem className="hidden md:list-item">
              <PaginationLink href="#">2</PaginationLink>
            </PaginationItem>
            <PaginationItem className="hidden md:list-item">
              <PaginationEllipsis />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#" text="Siguiente" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </Section>

      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <Section title="Gráfico" description="Cobros de los últimos 6 meses: esperado y cobrado.">
          <ChartContainer config={chartConfig} className="aspect-auto h-56 w-full">
            <BarChart data={SERIE} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="mes" tickLine={false} axisLine={false} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, name) => (
                      <div className="flex w-full justify-between gap-4">
                        <span className="text-muted-foreground">
                          {chartConfig[name as keyof typeof chartConfig]?.label}
                        </span>
                        <span className="font-medium tabular-nums">{money(Number(value))}</span>
                      </div>
                    )}
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="esperado" fill="var(--color-esperado)" radius={4} />
              <Bar dataKey="cobrado" fill="var(--color-cobrado)" radius={4} />
            </BarChart>
          </ChartContainer>
        </Section>

        <Section title="Estado vacío">
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Home />
              </EmptyMedia>
              <EmptyTitle>Todavía no cargaste alquileres</EmptyTitle>
              <EmptyDescription>
                Cargá el primero para ver acá su estado, cobros y vencimientos.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button>
                <Plus />
                Nuevo alquiler
              </Button>
            </EmptyContent>
          </Empty>
        </Section>
      </div>

      <Section title="Datos de lectura con item">
        <ItemGroup>
          <Item variant="outline" size="sm">
            <ItemContent>
              <ItemDescription>Alquiler vigente</ItemDescription>
              <ItemTitle className="tabular-nums">{money(420000)}</ItemTitle>
            </ItemContent>
          </Item>
          <Item variant="outline" size="sm" className="mt-2">
            <ItemContent>
              <ItemDescription>Vigencia</ItemDescription>
              <ItemTitle className="tabular-nums">01/03/2026 al 28/02/2028</ItemTitle>
            </ItemContent>
            <ItemActions>
              <Badge variant="info">Faltan 456 días</Badge>
            </ItemActions>
          </Item>
          <Item variant="outline" size="sm" className="mt-2">
            <ItemContent>
              <ItemDescription>Comprobante</ItemDescription>
              <ItemTitle>transferencia-nov-2026.pdf</ItemTitle>
            </ItemContent>
            <ItemActions>
              <Button variant="ghost" size="icon" aria-label="Ver comprobante">
                <FileText />
              </Button>
            </ItemActions>
          </Item>
        </ItemGroup>
      </Section>
    </div>
  );
}
