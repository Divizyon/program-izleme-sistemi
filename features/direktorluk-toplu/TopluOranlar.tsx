import { CubukGrafik } from "@/components/CubukGrafik";
import { formatOran } from "@/lib/devam";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import type { DirektorlukOzeti } from "@/lib/direktorluk-toplu";
import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";

export const PROGRAM_BASLIGI = "Program Geneli Ortalama Devam";
export const EKIP_BASLIGI = "Squad Bazlı Toplu Oranlar";

// Bölüm kartı: yuvarlak köşe, hafif gölge; açılışta aşağıdan yükselerek belirir.
const KART = `${KUTU} flex flex-col gap-4`;

// Bölüm başlığı: solda marka renkli kısa çubuk (BaslikIpucu'nun h2'siyle aynı).

// Tablo başlığı tek şerit: krem bant, koyu Montserrat, uçları yuvarlak.
const TABLO_BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm text-foreground";

const TABLO_HUCRE = "border-b border-border px-3 py-2.5";

/**
 * Direktörlük toplu görünümünün içeriği (T-23.1).
 *
 * Yalnızca program ve ekip düzeyinde değer gösterir: kişi adı, kişi bazlı
 * sayı, kişi bazlı uyarı ya da katılımcı detayına bağlantı yoktur (AC-23.2).
 */
export function TopluOranlar({
  ozet,
  esik,
}: {
  ozet: DirektorlukOzeti;
  /** 182: kritik eşik; grafikte kesikli çizgi. */
  esik: number;
}) {
  return (
    <>
      <section aria-labelledby="program-geneli" className={KART}>
        <h2 id="program-geneli" className={BOLUM_BASLIGI}>
          {PROGRAM_BASLIGI}
        </h2>
        <p className="font-heading text-display text-foreground tabular-nums">
          {ozet.programOraniMetni}
        </p>
      </section>

      <section
        aria-labelledby="squad-bazli"
        style={{ animationDelay: "60ms" }}
        className={KART}
      >
        <h2 id="squad-bazli" className={BOLUM_BASLIGI}>
          {EKIP_BASLIGI}
        </h2>

        {ozet.ekipler.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            Henüz devam verisi yok.
          </p>
        ) : (
          <>
            <CubukGrafik
              ad="Squad bazlı ortalama devam oranı ve kritik eşik"
              seriler={["Ortalama devam"]}
              satirlar={ozet.ekipler.map((e) => ({
                ad: e.ekipAdi,
                degerler: [e.oran],
              }))}
              ust={100}
              bicim={(d) => formatOran(d)}
              esik={{ deger: esik, ad: `Kritik eşik %${esik}` }}
              aciklama="Kesikli çizgi kritik eşik; oranlar aşağıdaki tabloyla aynı."
            />
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full border-separate border-spacing-0 text-left text-body-md">
                <thead>
                  <tr className="bg-krem">
                    <th scope="col" className={TABLO_BASLIK}>
                      Squad
                    </th>
                    <th scope="col" className={`${TABLO_BASLIK} text-right`}>
                      Ortalama devam
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ozet.ekipler.map((ekip) => (
                    <tr key={ekip.ekipId} className={SATIR}>
                      <th
                        scope="row"
                        className={`${TABLO_HUCRE} font-medium ${ILK_HUCRE}`}
                      >
                        <span className={`block ${ILK_HUCRE_ICERIK}`}>
                          {ekip.ekipAdi}
                        </span>
                      </th>
                      <td className={`${TABLO_HUCRE} text-right tabular-nums`}>
                        {ekip.oranMetni}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </>
  );
}
