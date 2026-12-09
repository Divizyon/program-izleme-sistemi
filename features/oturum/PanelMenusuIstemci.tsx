"use client";

import { usePathname } from "next/navigation";

import { aktifOge, type MenuGrubu } from "@/lib/panel-menusu";

import { PanelMenusu } from "./PanelMenusu";

/** Bulunulan sayfayı menüde işaretler (T-0.7). Yalnızca adres okunur. */
export function PanelMenusuIstemci({
  gruplar,
}: {
  gruplar: readonly MenuGrubu[];
}) {
  const yol = usePathname();
  return <PanelMenusu gruplar={gruplar} aktif={aktifOge(gruplar, yol)} />;
}
