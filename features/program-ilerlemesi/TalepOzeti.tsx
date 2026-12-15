import { Ikon } from "@/components/Ikon";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import type { Sprint } from "@/lib/program-secimi";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { yanitSuresiMetni } from "@/lib/yanit-suresi";
import { SAYI_YOK } from "@/lib/yenileme";

import type { EkipSatiri } from "@/lib/program-ilerlemesi-secimi";
import { ekipTalepOzeti, TALEP_OZETI_METINLERI as M } from "./talep-ozeti";
import { talepleriOku } from "./talep-veri";

// Başlık hücresi: krem bant, koyu Montserrat, uçları yuvarlak.
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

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
      style={{ animationDelay: "60ms" }}
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="talep-ozeti-baslik"
          className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary"
        >
          {M.baslik}
        </h2>
        {sonGuncelleme && (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-body-sm text-muted-foreground">
            <Ikon ad="yenile" className="size-3.5" />
            Son güncelleme:{" "}
            <span className="text-foreground tabular-nums">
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
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full border-separate border-spacing-0 text-left text-body-md">
            <caption className="sr-only">
              Seçili sprintte ekiplerin talep sayıları ve ortalama ilk yanıt
              süresi
            </caption>
            <thead>
              <tr className="bg-krem">
                <th scope="col" className={BASLIK}>
                  {M.ekip}
                </th>
                <th scope="col" className={`${BASLIK} text-right`}>
                  {M.toplam}
                </th>
                <th scope="col" className={`${BASLIK} text-right`}>
                  {M.yanitlanan}
                </th>
                <th scope="col" className={`${BASLIK} text-right`}>
                  {M.bekleyen}
                </th>
                <th scope="col" className={`${BASLIK} text-right`}>
                  {M.ortalama}
                </th>
              </tr>
            </thead>
            <tbody>
              {ekipTalepOzeti(okuma.talepler, ekipler, sprint).map((e, i) => (
                <tr
                  key={e.ekipId}
                  style={{ animationDelay: `${Math.min(i, 20) * 30}ms` }}
                  className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3 [&>th]:border-b [&>th]:border-border [&>th]:px-3 [&>th]:py-3`}
                >
                  <th scope="row" className={`font-normal ${ILK_HUCRE}`}>
                    <span
                      className={`flex items-center gap-2 font-medium whitespace-nowrap text-foreground ${ILK_HUCRE_ICERIK}`}
                    >
                      {e.ekipAdi}
                    </span>
                  </th>
                  <td className="text-right tabular-nums">{e.toplam}</td>
                  <td className="text-right tabular-nums">{e.yanitlanan}</td>
                  <td className="text-right tabular-nums">
                    {e.bekleyen > 0 ? (
                      <span className="inline-flex items-center rounded-full bg-warning-subtle px-2.5 py-0.5 text-body-sm text-foreground">
                        {e.bekleyen}
                      </span>
                    ) : (
                      e.bekleyen
                    )}
                  </td>
                  <td className="text-right font-medium tabular-nums">
                    {e.ortalamaYanitMs === null
                      ? SAYI_YOK
                      : yanitSuresiMetni(e.ortalamaYanitMs)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
