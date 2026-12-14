import { formatOran } from "@/lib/devam";
import { aralikMetni } from "@/lib/haftalik-grafik";
import type { SprintNoktasi } from "@/lib/sprint-devam";

import { DevamCizgisi } from "./DevamCizgisi";
import { DevamTablosu } from "./DevamTablosu";

/** Noktanın üzerine gelince görünen metin: sprint, tarih aralığı, kesin oran. */
export function sprintIpucuMetni(n: SprintNoktasi): string {
  const oran = n.oran === null ? "veri yok" : formatOran(n.oran);
  const devam = n.devamEdiyor ? " (sprint devam ediyor)" : "";
  return `${n.ad} · ${aralikMetni(n.baslangic, n.bitis)} · ${oran}${devam}`;
}

/**
 * Sprint bazlı ortalama devam (T-34.1): haftalık grafikle aynı çizim, x
 * ekseninde programın sprintleri. Altında her sprintin tarih aralığı,
 * ortalaması ve önceki sprinte göre değişimi tabloda.
 */
export function SprintGrafigi({ noktalar }: { noktalar: SprintNoktasi[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-center">
      <div className="min-w-0 xl:col-span-8">
        <DevamCizgisi
          etiket="Program sprintlerine göre ortalama devam oranı"
          noktalar={noktalar.map((n) => ({
            anahtar: String(n.id),
            etiket: n.ad,
            oran: n.oran,
            devamEdiyor: n.devamEdiyor,
            ipucu: sprintIpucuMetni(n),
          }))}
        />
      </div>

      <div className="w-full max-w-md xl:col-span-4 xl:max-w-none">
        <DevamTablosu
          baslik="Sprint bazlı ortalama devam"
          ilkSutun="Sprint"
          satirlar={noktalar.map((n) => ({
            anahtar: String(n.id),
            ad: n.ad,
            aralik: aralikMetni(n.baslangic, n.bitis),
            oran: n.oran,
            oranMetni: formatOran(n.oran),
            devamEdiyor: n.devamEdiyor,
            degisim: n.degisim,
          }))}
        />
      </div>
    </div>
  );
}
