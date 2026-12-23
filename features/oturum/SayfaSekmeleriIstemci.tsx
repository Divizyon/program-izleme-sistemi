"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { KayanSecim } from "@/components/KayanSecim";
import {
  aktifOge,
  seciliSekme,
  type MenuGrubu,
  type Sekme,
} from "@/lib/panel-menusu";
import type { Ekran } from "@/lib/yetki";

/** Bulunulan menü öğesinin sekmeleri; sekmesi yoksa hiçbir şey çizilmez. */
export function SayfaSekmeleriIstemci({
  gruplar,
  sekmeler,
}: {
  gruplar: readonly MenuGrubu[];
  sekmeler: Partial<Record<Ekran, Sekme[]>>;
}) {
  const yol = usePathname();
  const oge = aktifOge(gruplar, yol);
  const liste = oge ? sekmeler[oge] : undefined;
  // Değerlendirme sonuçları kendi başlık çerçevesiyle başlar (PO tasarımı, 20
  // Aralık); eşiklere Uyarılar'ın ayarlarından gidilir. Dört sayfası
  // /degerlendirme/<program>/<sayfa>'da (23 Ara).
  const degerlendirme =
    yol === "/degerlendirme" ||
    (yol.startsWith("/degerlendirme/") && yol !== "/degerlendirme/esikler");
  if (!liste || degerlendirme) return null;
  const secili = seciliSekme(liste, yol);

  return (
    <div className="overflow-x-auto px-6 pt-4">
      <KayanSecim
        aria-label="Sayfa sekmeleri"
        className="inline-flex w-fit items-center gap-1 bg-muted p-1"
      >
        {liste.map((s) => {
          const bu = s.ekran === secili;
          return (
            <Link
              key={s.ekran}
              href={s.adres}
              aria-current={bu ? "page" : undefined}
              className={`inline-flex h-8 items-center px-4 text-body-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-out motion-reduce:transition-none ${
                bu
                  ? "bg-secili font-semibold text-secili-yazi shadow-card"
                  : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
              }`}
            >
              {s.ad}
            </Link>
          );
        })}
      </KayanSecim>
    </div>
  );
}
