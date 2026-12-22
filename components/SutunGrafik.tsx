import { SIFIR_METNI } from "@/lib/cubuk-grafik";
import { VERI_YOK } from "@/lib/kaynak-uyarisi";

import { GrafikBilgiKutusu } from "./GrafikBilgiKutusu";

// Tek serili sütun grafik (182 · Sayfalara eksik grafikleri ekle), ör.
// haftalık katılım. Tek serili grafik marka sarısı (DESIGN_RULES §3.2).
// Olmayan değer (null) sütun almaz, "—" yazar; hiç değer yoksa "Veri yok".
// Kesin değer sütunun üzerine gelince sağdaki kutuda; aynı veri gizli
// tabloda. Sayılar sayfanın kendi hesabından gelir.

export interface Sutun {
  /** Eksen etiketi (kısa), ör. "07.12". */
  etiket: string;
  /** Bilgi kutusu ve tablo başlığı, ör. "07.12.2026 – 13.12.2026". */
  baslik: string;
  deger: number | null;
}

const DEGER_YOK = "—";

export function SutunGrafik({
  ad,
  seriAdi,
  sutunlar,
  bicim = (d) => d.toLocaleString("tr-TR"),
  aciklama,
}: {
  ad: string;
  seriAdi: string;
  sutunlar: readonly Sutun[];
  bicim?: (deger: number) => string;
  aciklama?: string;
}) {
  const sayilar = sutunlar
    .map((s) => s.deger)
    .filter((d): d is number => typeof d === "number" && d >= 0);
  if (sayilar.length === 0) {
    return <p className="text-body-md text-muted-foreground">{VERI_YOK}</p>;
  }
  const ust = Math.max(...sayilar);
  if (ust <= 0) {
    return <p className="text-body-md text-muted-foreground">{SIFIR_METNI}</p>;
  }
  const metin = (d: number | null) => (d === null ? DEGER_YOK : bicim(d));

  return (
    <GrafikBilgiKutusu bosMetin="Bir sütunun üzerine gelin: kesin değer burada görünür.">
      <figure className="flex w-full flex-col gap-3">
        <p className="flex items-center gap-2 text-body-sm font-medium text-foreground">
          <span
            aria-hidden="true"
            className="inline-block size-2.5 bg-grafik"
          />
          {seriAdi}
        </p>
        <div
          aria-hidden="true"
          className="flex h-40 items-end gap-1 border-b border-border"
        >
          {sutunlar.map((s, i) => (
            <div
              key={`${s.baslik}-${i}`}
              data-baslik={s.baslik}
              data-satirlar={`${seriAdi} · ${metin(s.deger)}`}
              className="flex h-full min-w-0 flex-1 items-end justify-center transition-colors duration-150 hover:bg-uzerine motion-reduce:transition-none"
            >
              {s.deger !== null && s.deger > 0 && ust > 0 && (
                <div
                  className="w-3/4 max-w-10 bg-grafik"
                  style={{ height: `${(s.deger / ust) * 100}%` }}
                />
              )}
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="flex gap-1">
          {sutunlar.map((s, i) => (
            <span
              key={`${s.baslik}-${i}`}
              className="min-w-0 flex-1 truncate text-center text-label text-muted-foreground tabular-nums"
            >
              {s.etiket}
            </span>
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
              <th scope="col">Dönem</th>
              <th scope="col">{seriAdi}</th>
            </tr>
          </thead>
          <tbody>
            {sutunlar.map((s, i) => (
              <tr key={`${s.baslik}-${i}`}>
                <th scope="row">{s.baslik}</th>
                <td>{metin(s.deger)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figure>
    </GrafikBilgiKutusu>
  );
}
