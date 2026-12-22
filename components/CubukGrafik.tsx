import {
  cubukModeli,
  esikKonumu,
  SIFIR_METNI,
  type CubukSatiri,
  type CubukTuru,
} from "@/lib/cubuk-grafik";
import { VERI_YOK } from "@/lib/kaynak-uyarisi";

import { GrafikBilgiKutusu } from "./GrafikBilgiKutusu";

// Yatay çubuk grafik (182 · Sayfalara eksik grafikleri ekle).
//
// DESIGN_RULES §3.2 ve "Grafik": tek serili grafik temanın grafik rengi; çok serili
// grafik paletten sırayla. Renk tek başına bilgi taşımaz: komşu seri farklı
// desen alır (dolu / içi boş kenarlı), seri adı lejantta, değerler gizli
// tabloda. Kesin değer, satırın üzerine gelince sağdaki kutuda görünür
// (GrafikBilgiKutusu). Sayılar sayfanın tablosundan gelir, burada
// hesaplanmaz.

const TEK_SERI = { cubuk: "bg-grafik", isaret: "bg-grafik" };

// Paletin ilk rengi (chart-1, tek serili grafiğin tonu) ikinci sıraya alınır.
// Çift sıradaki seri dolu, tek sıradaki içi boş kenarlı.
const SERILER = [
  { cubuk: "bg-chart-2", isaret: "bg-chart-2" },
  {
    cubuk: "border-2 border-chart-1 bg-card",
    isaret: "border-2 border-chart-1 bg-card",
  },
  { cubuk: "bg-chart-3", isaret: "bg-chart-3" },
  {
    cubuk: "border-2 border-chart-4 bg-card",
    isaret: "border-2 border-chart-4 bg-card",
  },
  { cubuk: "bg-chart-5", isaret: "bg-chart-5" },
  {
    cubuk: "border-2 border-chart-6 bg-card",
    isaret: "border-2 border-chart-6 bg-card",
  },
  { cubuk: "bg-chart-7", isaret: "bg-chart-7" },
  {
    cubuk: "border-2 border-chart-8 bg-card",
    isaret: "border-2 border-chart-8 bg-card",
  },
] as const;

export interface CubukGrafikProps {
  /** Grafiğin adı: ekran okuyucu ve gizli tablonun başlığı. */
  ad: string;
  /** Seri adları (lejant ve tablo sütunları). */
  seriler: readonly string[];
  satirlar: readonly CubukSatiri[];
  tur?: CubukTuru;
  /** Ölçeğin üst sınırı (ör. oran için 100); verilmezse en büyük değer. */
  ust?: number;
  /** Değerin metni (ör. "%82", "12 iş"). */
  bicim?: (deger: number) => string;
  /** Dikey eşik çizgisi (ör. %80 devam eşiği). */
  esik?: { deger: number; ad: string };
  /** Grafiğin altındaki kısa açıklama. */
  aciklama?: string;
  /**
   * Dar alan (ör. özet kartı): yan bilgi kutusu yok, değer çubuğun yanında
   * hep yazar. Yalnız tek serili grafikte.
   */
  kompakt?: boolean;
}

const DEGER_YOK = "—";

export function CubukGrafik({
  ad,
  seriler,
  satirlar,
  tur = "yigin",
  ust,
  bicim = (d) => d.toLocaleString("tr-TR"),
  esik,
  aciklama,
  kompakt = false,
}: CubukGrafikProps) {
  const model = cubukModeli(satirlar, tur, ust);
  if (model.veriYok) {
    return <p className="text-body-md text-muted-foreground">{VERI_YOK}</p>;
  }
  if (model.hepsiSifir) {
    return <p className="text-body-md text-muted-foreground">{SIFIR_METNI}</p>;
  }

  const stil = (i: number) =>
    seriler.length === 1 ? TEK_SERI : SERILER[i % SERILER.length];
  const esikYeri = esik ? esikKonumu(esik.deger, model.ust) : null;
  const metin = (d: number | null | undefined) =>
    typeof d === "number" && Number.isFinite(d) ? bicim(d) : DEGER_YOK;

  const yanDeger = kompakt && seriler.length === 1;

  const grafik = (
    <figure className="flex w-full flex-col gap-3">
      <ul
        className={`flex flex-wrap gap-x-4 gap-y-1 ${yanDeger && !esik ? "sr-only" : ""}`}
      >
        {seriler.map((s, i) => (
          <li
            key={s}
            className="flex items-center gap-2 text-body-sm font-medium text-foreground"
          >
            <span
              aria-hidden="true"
              className={`inline-block size-2.5 ${stil(i).isaret}`}
            />
            {s}
          </li>
        ))}
        {esik && esikYeri !== null && (
          <li className="flex items-center gap-2 text-body-sm font-medium text-foreground">
            <span
              aria-hidden="true"
              className="inline-block h-3 border-l-2 border-dashed border-foreground"
            />
            {esik.ad}
          </li>
        )}
      </ul>

      <div aria-hidden="true" className="flex flex-col gap-2">
        {model.satirlar.map((satir, r) => (
          <div
            key={`${satir.ad}-${r}`}
            data-baslik={satir.ad}
            data-satirlar={seriler
              .map((s, i) => `${s} · ${metin(satirlar[r]?.degerler[i])}`)
              .join("\n")}
            className={
              yanDeger
                ? "flex flex-col gap-1"
                : "grid grid-cols-3 items-center gap-3 px-1 py-0.5 transition-colors duration-150 hover:bg-uzerine motion-reduce:transition-none sm:grid-cols-4"
            }
          >
            <span className="truncate text-body-sm text-foreground">
              {satir.ad}
            </span>
            <div
              className={`relative ${
                yanDeger
                  ? "flex items-center gap-2"
                  : tur === "yan-yana" && seriler.length > 1
                    ? "col-span-2 flex flex-col gap-0.5 sm:col-span-3"
                    : "col-span-2 h-4 sm:col-span-3"
              }`}
            >
              {yanDeger ? (
                <>
                  <div className="relative h-4 flex-1 bg-muted">
                    {satir.parcalar[0] && satir.parcalar[0].genislik > 0 && (
                      <div
                        className={`h-full ${TEK_SERI.cubuk}`}
                        style={{ width: `${satir.parcalar[0].genislik}%` }}
                      />
                    )}
                  </div>
                  <span className="w-14 shrink-0 text-right text-body-sm font-medium text-foreground tabular-nums">
                    {metin(satirlar[r]?.degerler[0])}
                  </span>
                </>
              ) : satir.bos ? (
                <span className="text-body-sm text-muted-foreground">
                  {DEGER_YOK}
                </span>
              ) : tur === "yan-yana" && seriler.length > 1 ? (
                seriler.map((_, i) => {
                  const p = satir.parcalar.find((x) => x.seri === i);
                  return (
                    <div key={i} className="h-2.5">
                      {p && p.genislik > 0 && (
                        <div
                          className={`h-full ${stil(i).cubuk}`}
                          style={{ width: `${p.genislik}%` }}
                        />
                      )}
                    </div>
                  );
                })
              ) : (
                satir.parcalar.map((p) =>
                  p.genislik > 0 ? (
                    <div
                      key={p.seri}
                      className={`absolute inset-y-0 ${stil(p.seri).cubuk}`}
                      style={{
                        left: `${p.baslangic}%`,
                        width: `${p.genislik}%`,
                      }}
                    />
                  ) : null,
                )
              )}
              {esikYeri !== null && (
                <div
                  className="pointer-events-none absolute -inset-y-1 border-l-2 border-dashed border-foreground"
                  style={{ left: `${esikYeri}%` }}
                />
              )}
            </div>
          </div>
        ))}
      </div>

      {aciklama && (
        <figcaption className="text-body-sm text-muted-foreground">
          {aciklama}
        </figcaption>
      )}

      <table className="sr-only">
        <caption>{ad}</caption>
        <thead>
          <tr>
            <th scope="col">Ad</th>
            {seriler.map((s) => (
              <th key={s} scope="col">
                {s}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {satirlar.map((satir, r) => (
            <tr key={`${satir.ad}-${r}`}>
              <th scope="row">{satir.ad}</th>
              {seriler.map((s, i) => (
                <td key={s}>{metin(satir.degerler[i])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );

  return yanDeger ? (
    grafik
  ) : (
    <GrafikBilgiKutusu bosMetin="Bir çubuğun üzerine gelin: kesin değerler burada görünür.">
      {grafik}
    </GrafikBilgiKutusu>
  );
}
