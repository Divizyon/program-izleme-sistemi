import Link from "next/link";

import { oturumuOku } from "@/lib/oturum";
import { formatTarihSaat } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";
import { esikMetni, VARSAYILAN_ILERLEME_ESIGI } from "@/lib/yetkinlik-esigi";

import { esikEkraniErisimi } from "./erisim";
import { EsikFormu } from "./EsikFormu";
import { esikEkraniniOku } from "./veri";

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
    <main className="flex flex-1 flex-col gap-4 p-6">
      <Link
        href={EKRANLAR.degerlendirme_360.adres}
        className="text-body-sm text-muted-foreground underline-offset-2 hover:underline"
      >
        ← Değerlendirme sonuçları
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">İlerleme yok eşikleri</h1>
        <p className="text-body-md text-muted-foreground">
          İlerlemesi eşiğin altında kalan yetkinlik program, ekip ve katılımcı
          düzeyinde &quot;ilerleme yok&quot;, düşen yetkinlik
          &quot;geriledi&quot; olarak işaretlenir. Her yetkinlik kendi eşiğine
          göre işaretlenir. Eşik değişince işaretler yeni eşikle yeniden
          hesaplanır. Eşiği belirlenmemiş yetkinlikte varsayılan eşik (
          {esikMetni(VARSAYILAN_ILERLEME_ESIGI)}) kullanılır.
        </p>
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
        <div className="overflow-x-auto rounded-md border border-border bg-card shadow-card">
          <table className="w-full text-body-md">
            <thead>
              <tr className="border-b border-border text-left text-body-sm text-muted-foreground">
                <th scope="col" className="px-4 py-2 font-medium">
                  Yetkinlik
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Güncel eşik
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Son değişiklik
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Yeni eşik
                </th>
              </tr>
            </thead>
            <tbody>
              {veri.satirlar.map((s) => (
                <tr
                  key={s.yetkinlikId}
                  className="border-b border-border last:border-0 align-top"
                >
                  <th scope="row" className="px-4 py-2 text-left font-normal">
                    {s.yetkinlikAdi}
                  </th>
                  <td className="px-4 py-2 tabular-nums">
                    {esikMetni(s.esik)}
                    {s.varsayilan && (
                      <span className="ml-2 text-body-sm text-muted-foreground">
                        Varsayılan
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-body-sm text-muted-foreground">
                    {s.degisti === null ? "—" : formatTarihSaat(s.degisti)}
                  </td>
                  <td className="px-4 py-2">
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
      )}
      <p className="text-body-sm text-muted-foreground">
        Her değişiklik ayrı kayıt olarak saklanır; eski değerler silinmez.
      </p>
    </main>
  );
}
