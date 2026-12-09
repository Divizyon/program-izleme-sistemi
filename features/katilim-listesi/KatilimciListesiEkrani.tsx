import { DonemKisayollari } from "@/components/DonemKisayollari";
import { EkipCokluSecim } from "@/components/EkipCokluSecim";
import { FiltreleriSifirla } from "@/components/FiltreleriSifirla";
import { TarihAraligiSecici } from "@/components/TarihAraligiSecici";
import { BOS_SONUC_MESAJLARI, sifirlaGosterilsinMi } from "@/lib/bos-sonuc";
import {
  filtreyiDegistir,
  ORTAK_FILTRE_VARSAYILAN,
  ortakFiltreSorgusu,
  type AdresParametreleri,
} from "@/lib/ortak-filtre";
import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";

import { katilimciListesineEris } from "./erisim";
import { listeVerisiniOku } from "./veri";

const UYARILAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  503: "Erişim kaydı yazılamadığı için liste gösterilemiyor.",
} as const;

/**
 * Katılımcı devam listesi ekranı (T-21.1, US-21). Rol sunucuda kontrol edilir;
 * Direktörlük dışındaki hesaplara ekran hiç render edilmez. Listede görünen
 * her katılımcı için erişim kaydı yazılır.
 */
export async function KatilimciListesiEkrani({
  parametreler,
}: {
  parametreler: AdresParametreleri;
}) {
  const sonuc = await katilimciListesineEris({
    oturum: await oturumuOku(),
    parametreler,
    veriOku: listeVerisiniOku,
    depo: erisimKaydiDeposu,
  });

  if (sonuc.durum !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {UYARILAR[sonuc.durum]}
        </p>
      </main>
    );
  }

  const { veriVar, secenekler, filtre, sinir, kisayol, bosSonuc, satirlar } =
    sonuc;
  // Formda olmayan ortak filtreler (devam, sıralama) form gönderilince
  // kaybolmasın diye gizli alan olarak taşınır; ekip ve tarih formun içinde.
  const digerFiltreler = [
    ...new URLSearchParams(
      ortakFiltreSorgusu(
        filtreyiDegistir(filtre, {
          ekipler: [],
          tarih: ORTAK_FILTRE_VARSAYILAN.tarih,
        }),
      ),
    ),
  ];
  const kayitEksikVar = satirlar.some((s) => s.kayitEksikGun > 0);

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">
          Katılımcı devam listesi
        </h1>
        <p className="text-body-md text-muted-foreground">
          Seçilen ekiplerdeki ya da tüm programdaki katılımcıların katıldığı ve
          devamsız olduğu program günleri ile devam oranı.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        <DonemKisayollari filtre={filtre} girdi={kisayol} />
        <form method="get" className="flex flex-wrap items-end gap-3">
          <EkipCokluSecim
            key={filtre.ekipler.join("|")}
            secenekler={secenekler}
            secili={filtre.ekipler}
          />
          <TarihAraligiSecici
            key={ortakFiltreSorgusu(
              filtreyiDegistir(ORTAK_FILTRE_VARSAYILAN, {
                tarih: filtre.tarih,
              }),
            )}
            tarih={filtre.tarih}
            sinir={sinir}
          />
          {digerFiltreler.map(([ad, deger], i) => (
            <input key={`${ad}-${i}`} type="hidden" name={ad} value={deger} />
          ))}
          <button
            type="submit"
            className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md text-primary-foreground hover:bg-primary-hover font-medium"
          >
            Göster
          </button>
          <FiltreleriSifirla
            filtre={filtre}
            gorunur={sifirlaGosterilsinMi(filtre, bosSonuc)}
          />
        </form>

        {!veriVar ? (
          <p className="text-body-md text-muted-foreground">
            Katılım verisi henüz bağlı değil.
          </p>
        ) : bosSonuc !== null ? (
          <p role="status" className="text-body-md text-muted-foreground">
            {BOS_SONUC_MESAJLARI[bosSonuc]}
          </p>
        ) : (
          <table className="w-full text-left text-body-md">
            <thead className="text-label text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="px-3 py-2">
                  Ad Soyad
                </th>
                <th scope="col" className="px-3 py-2">
                  Rol
                </th>
                <th scope="col" className="px-3 py-2">
                  Ekip
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Katıldığı Program Günü
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Devamsız Olduğu Gün
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Devam Oranı (%)
                </th>
              </tr>
            </thead>
            <tbody>
              {satirlar.map((s) => (
                <tr
                  key={s.id}
                  className="border-b border-border hover:bg-muted"
                >
                  <td className="px-3 py-2">{s.ad}</td>
                  <td className="px-3 py-2">{s.rol}</td>
                  <td className="px-3 py-2">{s.ekip ?? "—"}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {s.katildigiGun}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {s.devamsizGun}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {s.oranMetni}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {kayitEksikVar && (
          <p className="text-body-sm text-muted-foreground">
            Kaydı eksik olan günler (o gün kaynağın başarılı senkronu yok)
            katıldığı ya da devamsız günlere ve orana sayılmaz.
          </p>
        )}
      </section>
    </main>
  );
}
