import { DurumEtiketiRozeti } from "@/components/DurumEtiketi";
import { SiralamaBasligi } from "@/components/SiralamaBasligi";
import { SiralanabilirTablo } from "@/components/SiralanabilirTablo";
import { DEVAM_SIRALAMA_ALANI } from "@/lib/devam-siralamasi";
import type { OrtakFiltre } from "@/lib/ortak-filtre";
import { SUREKLI_DUSUS_ETIKETI } from "@/lib/surekli-dusus";

import type { DurumluEkipOzetiSatiri } from "./ozet";

export const BOS_MESAJI = "Henüz ekip yok.";

const TABLO = "w-full text-left text-body-md";

/**
 * Ekip özet tablosu (T-20.1). Ekip adı, mentor, katılımcı sayısı, ekip
 * ortalaması, durum etiketi (T-26.1) ve sürekli düşüş eğilimi (T-33.1) çizilir; katılımcı adı, kişi bazlı
 * sayı ya da katılımcı bağlantısı yok.
 */
export function OzetTablosu({
  satirlar,
  filtre,
}: {
  satirlar: readonly DurumluEkipOzetiSatiri[];
  /** Verilirse "Ortalama Devam" başlığı sıralanabilir (T-29.1). */
  filtre?: OrtakFiltre;
}) {
  if (satirlar.length === 0) {
    return <p className="text-body-md text-muted-foreground">{BOS_MESAJI}</p>;
  }

  const baslik = (
    <thead className="text-label text-muted-foreground">
      <tr className="border-b border-border">
        <th scope="col" className="px-3 py-2">
          Ekip
        </th>
        <th scope="col" className="px-3 py-2">
          Mentor
        </th>
        <th scope="col" className="px-3 py-2 text-right">
          Katılımcı
        </th>
        {filtre ? (
          <SiralamaBasligi filtre={filtre} alan={DEVAM_SIRALAMA_ALANI}>
            Ortalama Devam
          </SiralamaBasligi>
        ) : (
          <th scope="col" className="px-3 py-2 text-right">
            Ortalama Devam
          </th>
        )}
        <th scope="col" className="px-3 py-2">
          Durum
        </th>
        <th scope="col" className="px-3 py-2 text-right">
          Haftalık Değişim
        </th>
      </tr>
    </thead>
  );
  const satir = (s: DurumluEkipOzetiSatiri) => (
    <tr key={s.ekipId} className="border-b border-border hover:bg-muted">
      <td className="px-3 py-2">{s.ad}</td>
      <td
        className={
          s.mentorMetni === "—"
            ? "px-3 py-2 text-muted-foreground"
            : "px-3 py-2"
        }
      >
        {s.mentorMetni}
      </td>
      <td className="px-3 py-2 text-right tabular-nums">{s.katilimciSayisi}</td>
      <td className="px-3 py-2 text-right tabular-nums">{s.oranMetni}</td>
      <td className="px-3 py-2">
        <DurumEtiketiRozeti durum={s.durum} />
      </td>
      <td
        className={
          s.degisim === null
            ? "px-3 py-2 text-right text-muted-foreground"
            : s.degisim.yon === "artis"
              ? "px-3 py-2 text-right text-foreground nokta-success"
              : s.degisim.yon === "dusus"
                ? "px-3 py-2 text-right text-foreground nokta-destructive"
                : "px-3 py-2 text-right"
        }
      >
        {s.degisimIkonu && (
          <span aria-hidden="true" className="mr-1">
            {s.degisimIkonu}
          </span>
        )}
        <span className="tabular-nums">{s.degisimMetni}</span>
        {s.surekliDususMetni && (
          <span className="mt-1 flex flex-col items-end gap-0.5 text-body-sm">
            <span className="inline-flex items-center rounded-sm bg-warning-subtle px-2 py-0.5 text-label text-foreground nokta-warning">
              {SUREKLI_DUSUS_ETIKETI}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {s.surekliDususMetni}
            </span>
          </span>
        )}
      </td>
    </tr>
  );

  // Sıralanabilirse sıralama tarayıcıda (T-0.16); satırlar sunucuda ilk
  // sıralamayla gelir.
  if (filtre) {
    return (
      <SiralanabilirTablo
        filtre={filtre}
        className={TABLO}
        baslik={baslik}
        satirlar={satirlar.map((s) => ({
          anahtar: s.ekipId,
          devam: { oran: s.oran, devamsiz: s.devamsizEtkinlik },
          satir: satir(s),
        }))}
      />
    );
  }
  return (
    <table className={TABLO}>
      {baslik}
      <tbody>{satirlar.map(satir)}</tbody>
    </table>
  );
}
