import Link from "next/link";

import { BaslikIpucu } from "@/components/BaslikIpucu";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { oturumuOku } from "@/lib/oturum";
import { formatTarihSaat } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";
import { esikMetni, VARSAYILAN_ILERLEME_ESIGI } from "@/lib/yetkinlik-esigi";

import { esikEkraniErisimi } from "./erisim";
import { EsikFormu } from "./EsikFormu";
import { esikEkraniniOku } from "./veri";

// Başlık hücresi: öteki tablolarla aynı krem şerit (globals.css'teki thead
// taban stilinin yerine geçer).
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

function Uyari({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="text-body-md text-foreground nokta-destructive">
      {children}
    </p>
  );
}

/**
 * "İlerleme yok" eşikleri (E5-T06 · US-5.4.8). Bütün yetkinliklerin güncel
 * eşiği tek listede; Direktörlük her birini ayrı değiştirir. Eşiği
 * belirlenmemiş yetkinlikte varsayılan yazar ve "Varsayılan" olarak
 * belirtilir. Her eşiğin son değişiklik zamanı görünür.
 */
export async function EsikEkrani() {
  const erisim = esikEkraniErisimi(await oturumuOku());
  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <Uyari>
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </Uyari>
      </main>
    );
  }

  const veri = await esikEkraniniOku();

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="flex flex-col items-start gap-3 motion-safe:animate-belir">
        <Link
          href={EKRANLAR.degerlendirme_360.adres}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card ps-3 pe-4 text-body-sm font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none"
        >
          ← Değerlendirme sonuçları
        </Link>
        <BaslikIpucu
          baslik="İlerleme yok eşikleri"
          aciklama={[
            'İlerlemesi eşiğin altında kalan yetkinlik program, ekip ve katılımcı düzeyinde "ilerleme yok", düşen yetkinlik "geriledi" olarak işaretlenir.',
            "Her yetkinlik kendi eşiğine göre işaretlenir. Eşik değişince işaretler yeni eşikle yeniden hesaplanır.",
            `Eşiği belirlenmemiş yetkinlikte varsayılan eşik (${esikMetni(VARSAYILAN_ILERLEME_ESIGI)}) kullanılır.`,
          ]}
        />
      </header>

      {veri.durum === "izin_yok" && (
        <Uyari>360° sonuçlarını görme izniniz yok.</Uyari>
      )}
      {veri.durum === "hata" && (
        <Uyari>Eşikler okunamadı. Biraz sonra tekrar deneyin.</Uyari>
      )}
      {veri.durum === "tamam" && veri.satirlar.length === 0 && (
        <p className="text-body-md text-muted-foreground">
          Henüz 360° sonucunda yetkinlik yok.
        </p>
      )}
      {veri.durum === "tamam" && veri.satirlar.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full border-separate border-spacing-0 text-left text-body-md">
              <thead>
                <tr className="bg-krem">
                  <th scope="col" className={BASLIK}>
                    Yetkinlik
                  </th>
                  <th scope="col" className={BASLIK}>
                    Güncel eşik
                  </th>
                  <th scope="col" className={BASLIK}>
                    Son değişiklik
                  </th>
                  <th scope="col" className={BASLIK}>
                    Yeni eşik
                  </th>
                </tr>
              </thead>
              <tbody>
                {veri.satirlar.map((s, i) => (
                  <tr
                    key={s.yetkinlikId}
                    style={{ animationDelay: `${120 + i * 45}ms` }}
                    className={`${SATIR} align-top motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3 [&>th]:border-b [&>th]:border-border`}
                  >
                    <th
                      scope="row"
                      className={`px-3 py-3 text-left font-medium text-foreground ${ILK_HUCRE}`}
                    >
                      <span
                        className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}
                      >
                        {s.yetkinlikAdi}
                      </span>
                    </th>
                    <td className="tabular-nums">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-heading-sm text-foreground">
                          {esikMetni(s.esik)}
                        </span>
                        {s.varsayilan && (
                          <span className="rounded-full bg-muted px-2.5 py-0.5 text-body-sm text-muted-foreground">
                            Varsayılan
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="text-body-sm whitespace-nowrap text-muted-foreground">
                      {s.degisti === null ? "—" : formatTarihSaat(s.degisti)}
                    </td>
                    <td>
                      <EsikFormu
                        yetkinlikId={s.yetkinlikId}
                        yetkinlikAdi={s.yetkinlikAdi}
                        mevcut={s.esik}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <p className="text-body-sm text-muted-foreground">
        Her değişiklik ayrı kayıt olarak saklanır; eski değerler silinmez.
      </p>
    </main>
  );
}
