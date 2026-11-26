import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/api";

export default async function FichasLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user || (user.rol !== "admin" && user.rol !== "agente")) redirect("/");
  return children;
}
