import { notFound } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import { Pagadores } from "@/components/clients/ficha-administrativa";
import type { Pagador } from "@/lib/fic";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let rows: Pagador[];
  try {
    const { data } = await apiFetch<{ data: Pagador[] }>(
      "/v1/fichas/contratos/" + id + "/pagadores",
    );
    rows = data;
  } catch (e) {
    if (e instanceof ApiError && [400, 404].includes(e.status)) notFound();
    throw e;
  }
  return <Pagadores id={id} rows={rows} />;
}
