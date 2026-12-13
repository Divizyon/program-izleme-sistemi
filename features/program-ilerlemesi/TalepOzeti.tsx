import type { Sprint } from "@/lib/program-secimi";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { yanitSuresiMetni } from "@/lib/yanit-suresi";
import { SAYI_YOK } from "@/lib/yenileme";

import type { EkipSatiri } from "./liste";
import { ekipTalepOzeti, TALEP_OZETI_METINLERI as M } from "./talep-ozeti";
import { talepleriOku } from "./talep-veri";

/**
 * Ekip bazında talep özeti (E6-T08 · F6.3 AC-02–05). Ekip tablosunun altında
 * ayrı bölüm; sprint ve ekip sırası tabloyla aynı. Günlük'e ulaşılamazsa
 * yalnızca bu bölümde "Veri yok" yazar. Talep içeriği ve talep sahibi
 * gösterilmez; yalnızca sayı ve süre.
 */
export async function TalepOzeti({
  ekipler,
  sprint,
}: {
  ekipler: readonly EkipSatiri[];
  sprint: Sprint | null;
}) {
  const okuma = await talepleriOku();
  // Talep okunmadıysa Günlük'ün son güncellemesi bu bölüm için yanıltıcı
  // olur (#194, Selçuk): zaman yalnızca veri varken gösterilir.
  const sonGuncelleme =
    okuma.durum === "tamam" ? await okumaGuncellemesi("gunluk") : null;

  return (
    <section
      aria-labelledby="talep-ozeti-baslik"
      className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="talep-ozeti-baslik" className="font-heading text-heading-md">
          {M.baslik}
        </h2>
        {sonGuncelleme && (
          <p className="text-body-sm text-muted-foreground">
            Son güncelleme:{" "}
            <span className="tabular-nums">
              {sonGuncelleme.durum === "var"
                ? sonGuncelleme.zamanMetni
                : sonGuncelleme.metin}
            </span>
          </p>
        )}
      </div>

      {okuma.durum === "veri_yok" ? (
        <p className="text-body-md text-muted-foreground">{M.veriYok}</p>
      ) : sprint === null ? (
        <p className="text-body-md text-muted-foreground">{M.sprintYok}</p>
      ) : (
        <table className="w-full text-left text-body-md">
          <caption className="sr-only">
            Seçili sprintte ekiplerin talep sayıları ve ortalama ilk yanıt
            süresi
          </caption>
          <thead className="text-label text-muted-foreground">
            <tr className="border-b border-border">
              <th scope="col" className="px-3 py-2">
                {M.ekip}
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                {M.toplam}
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                {M.yanitlanan}
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                {M.bekleyen}
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                {M.ortalama}
              </th>
            </tr>
          </thead>
          <tbody>
            {ekipTalepOzeti(okuma.talepler, ekipler, sprint).map((e) => (
              <tr key={e.ekipId} className="border-b border-border">
                <th scope="row" className="px-3 py-2 font-normal">
                  {e.ekipAdi}
                </th>
                <td className="px-3 py-2 text-right tabular-nums">
                  {e.toplam}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {e.yanitlanan}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {e.bekleyen}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {e.ortalamaYanitMs === null
                    ? SAYI_YOK
                    : yanitSuresiMetni(e.ortalamaYanitMs)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
