"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { aktifAdres, type MenuGrubu } from "@/lib/panel-menusu";

import { PanelMenusu } from "./PanelMenusu";

/** Bulunulan sayfayı menüde işaretler (T-0.7). Yalnızca adres okunur. */
export function PanelMenusuIstemci({
  gruplar,
}: {
  gruplar: readonly MenuGrubu[];
}) {
  const yol = usePathname();
  const router = useRouter();

  // Kapalı grupların (ve dar menünün) bağlantıları görünmediği için Link
  // onları önceden yüklemez; tıklamada sayfa kabuğu gelene kadar ~0,3–0,4 s
  // hiçbir şey olmaz. Bütün menü adresleri yalnız statik kabukla (Link'in
  // varsayılanı, veri okumaz) bir kez önceden yüklenir. /degerlendirme/
  // adresleri hariç: dinamik parçaları (@modal ile) ön yüklemeyi durmadan
  // yineliyor (e2e/istek-sayisi.spec.ts).
  useEffect(() => {
    for (const grup of gruplar)
      for (const oge of grup.ogeler)
        if (oge.adres && !oge.adres.startsWith("/degerlendirme/"))
          router.prefetch(oge.adres);
  }, [router, gruplar]);

  return <PanelMenusu gruplar={gruplar} aktif={aktifAdres(gruplar, yol)} />;
}
