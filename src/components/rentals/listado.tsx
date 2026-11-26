import Link from "next/link";
import { Card, CardContent, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";

export function Listado({
  columns,
  rows,
  empty,
}: {
  columns: string[];
  rows: { id: string; cells: React.ReactNode[] }[];
  empty: string;
}) {
  if (!rows.length)
    return (
      <Card className="border-dashed p-8 text-center text-sm text-muted-foreground">
        {empty}
      </Card>
    );
  return (
    <>
      <Card className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col}>{col}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                {row.cells.map((cell, i) => (
                  <TableCell className="whitespace-normal" key={columns[i]}>
                    {cell}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <section className="grid gap-3 md:hidden">
        {rows.map((row) => (
          <Card key={row.id}>
            <CardContent className="space-y-2 pt-4">
              {row.cells.map((cell, i) => (
                <section key={columns[i]}>
                  {i > 0 && columns[i] && (
                    <CardDescription>{columns[i]}</CardDescription>
                  )}
                  {cell}
                </section>
              ))}
            </CardContent>
          </Card>
        ))}
      </section>
    </>
  );
}
export function Ver({ href, label = "Ver" }: { href: string; label?: string }) {
  return (
    <Button asChild size="sm" variant="outline">
      <Link href={href}>{label}</Link>
    </Button>
  );
}
export function Paginas({
  meta,
  query,
}: {
  meta: { page: number; total: number; limit: number };
  query: Record<string, string | undefined>;
}) {
  const url = (page: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (v) q.set(k, v);
    q.set("page", String(page));
    return "?" + q;
  };
  if (meta.total <= meta.limit) return null;
  return (
    <nav
      className="flex items-center justify-center gap-3"
      aria-label="Paginación"
    >
      {meta.page > 1 && <Ver href={url(meta.page - 1)} label="Anterior" />}
      Página {meta.page} de {Math.ceil(meta.total / meta.limit)}
      {meta.page * meta.limit < meta.total && (
        <Ver href={url(meta.page + 1)} label="Siguiente" />
      )}
    </nav>
  );
}
