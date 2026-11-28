import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PrimaryActionBar } from "./primary-action-bar";

export type HeaderAction = { label: string; href: string; download?: boolean; separated?: boolean };

/**
 * Encabezado de pantalla de Alquileres (plan §4.2): título, una línea de
 * contexto, botón principal y menú «Acciones».
 * Celular: el botón principal pasa a la barra fija inferior y «Acciones» queda
 * como ícono junto al título. Escritorio: todo a la derecha.
 */
export function RentalPageHeader({
  title,
  description,
  primary,
  actions = [],
}: {
  title: string;
  description?: React.ReactNode;
  primary?: React.ReactNode;
  actions?: HeaderAction[];
}) {
  const menu = (trigger: React.ReactNode) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map((action) => (
          <span key={action.label} className="contents">
            {action.separated && <DropdownMenuSeparator />}
            <DropdownMenuItem asChild>
              {action.download ? (
                <a href={action.href} download>
                  {action.label}
                </a>
              ) : (
                <Link href={action.href} prefetch={false}>
                  {action.label}
                </Link>
              )}
            </DropdownMenuItem>
          </span>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description &&
            (typeof description === "string" ? (
              <p className="text-sm text-muted-foreground">{description}</p>
            ) : (
              <div className="text-sm text-muted-foreground">{description}</div>
            ))}
        </div>
        {actions.length > 0 &&
          menu(
            <Button variant="ghost" size="icon" className="size-11 shrink-0 md:hidden" aria-label="Acciones">
              <MoreHorizontal />
            </Button>,
          )}
      </div>
      {(primary || actions.length > 0) && (
        <div className="flex shrink-0 items-center gap-2">
          {actions.length > 0 &&
            menu(
              <Button variant="outline" className="hidden md:inline-flex">
                Acciones
              </Button>,
            )}
          {primary && <PrimaryActionBar>{primary}</PrimaryActionBar>}
        </div>
      )}
    </header>
  );
}
