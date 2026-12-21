import { formatOran } from "@/lib/devam";
import type { HaftaNoktasi } from "@/lib/haftalik-devam";
import { aralikMetni, ipucuMetni } from "@/lib/haftalik-grafik";

import { DevamCizgisi } from "./DevamCizgisi";
import { DevamTablosu } from "./DevamTablosu";

/**
 * Haftalık ortalama devam grafiği (T-30.1). Sunucuda SVG olarak çizilir.
 * Noktanın üzerine gelince hafta, tarih aralığı ve kesin oran görünür
 * (SVG <title>). Altında aynı veri tabloda (deneme/ui-ux: tablo görünür).
 */
export function HaftalikGrafik({ noktalar }: { noktalar: HaftaNoktasi[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-center">
      <div className="min-w-0 xl:col-span-8">
        <DevamCizgisi
          etiket="Program haftalarına göre ortalama devam oranı"
          noktalar={noktalar.map((n) => ({
            anahtar: String(n.no),
            etiket: `${n.no}. hafta`,
            oran: n.oran,
            devamEdiyor: n.devamEdiyor,
            ipucu: ipucuMetni(n),
          }))}
        />
      </div>

      <div className="w-full max-w-md xl:col-span-4 xl:max-w-none">
        <DevamTablosu
          baslik="Haftalık ortalama devam"
          ilkSutun="Hafta"
          satirlar={noktalar.map((n) => ({
            anahtar: String(n.no),
            ad: `${n.no}. hafta`,
            aralik: aralikMetni(n.baslangic, n.bitis),
            oran: n.oran,
            oranMetni: n.oran === null ? "Veri yok" : formatOran(n.oran),
            devamEdiyor: n.devamEdiyor,
          }))}
        />
      </div>
    </div>
  );
}
