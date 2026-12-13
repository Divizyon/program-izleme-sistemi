import { FiltreFormu } from "@/components/FiltreFormu";
import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";

import { eslesmeyenKayitlaraEris } from "./erisim";
import { ALANLAR, KAYNAKLAR, suzmeCoz } from "./liste";
import { eslesmeyenKayitlariOku } from "./veri";

const UYARILAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  503: "Erişim kaydı yazılamadığı için liste gösterilemiyor.",
} as const;

const secimSinifi =
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";

/**
 * Eşleşmeyen kayıtlar ekranı (T-17.2, US-17). Yalnızca gösterir: eşleştirme,
 * onaylama ya da yok sayma düğmesi yoktur. Rol sunucuda kontrol edilir.
 * Kayıt özeti gösterilir; kişi bilgisi gösterilen satırlar erişim kaydına
 * geçer (PO kararı, 8 Aralık).
 */
export async function EslesmeyenKayitlarEkrani({
  kaynak,
  alan,
}: {
  kaynak: string | string[] | undefined;
  alan: string | string[] | undefined;
}) {
  const suzme = suzmeCoz({ kaynak, alan });
  const sonuc = await eslesmeyenKayitlaraEris({
    oturum: await oturumuOku(),
    suzme,
    veriOku: eslesmeyenKayitlariOku,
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

  const { veriVar, satirlar } = sonuc;

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Eşleşmeyen kayıtlar</h1>
        <p className="text-body-md text-muted-foreground">
          Kaynak sistemlerden gelip ortak katılımcı, ekip ya da sprint
          listesinde karşılığı bulunamayan kayıtlar. Kayıt sonradan eşleşirse
          listeden kendiliğinden kalkar.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        <FiltreFormu className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-label text-muted-foreground">
            Kaynak
            <select
              name="kaynak"
              defaultValue={suzme.kaynak ?? ""}
              className={secimSinifi}
            >
              <option value="">Hepsi</option>
              {Object.entries(KAYNAKLAR).map(([anahtar, ad]) => (
                <option key={anahtar} value={anahtar}>
                  {ad}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-label text-muted-foreground">
            Alan
            <select
              name="alan"
              defaultValue={suzme.alan ?? ""}
              className={secimSinifi}
            >
              <option value="">Hepsi</option>
              {Object.entries(ALANLAR).map(([anahtar, ad]) => (
                <option key={anahtar} value={anahtar}>
                  {ad}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md text-primary-foreground hover:bg-primary-hover font-medium"
          >
            Süz
          </button>
        </FiltreFormu>

        {!veriVar ? (
          <p className="text-body-md text-muted-foreground">
            Eşleşmeyen kayıtlar okunamadı.
          </p>
        ) : satirlar.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            Bu seçimde eşleşmeyen kayıt yok.
          </p>
        ) : (
          <table className="w-full text-left text-body-md">
            <thead className="text-label text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="px-3 py-2">
                  Kaynak
                </th>
                <th scope="col" className="px-3 py-2">
                  Kaynak kaydı
                </th>
                <th scope="col" className="px-3 py-2">
                  Kayıt özeti
                </th>
                <th scope="col" className="px-3 py-2">
                  Alan
                </th>
                <th scope="col" className="px-3 py-2">
                  Neden
                </th>
                <th scope="col" className="px-3 py-2">
                  İlk görülme
                </th>
              </tr>
            </thead>
            <tbody>
              {satirlar.map((s) => (
                <tr
                  key={s.id}
                  className="border-b border-border hover:bg-muted"
                >
                  <td className="px-3 py-2">{s.kaynak}</td>
                  <td className="px-3 py-2 tabular-nums">{s.kaynakKaydi}</td>
                  <td
                    className={
                      s.ozet === "—"
                        ? "px-3 py-2 text-muted-foreground"
                        : "px-3 py-2"
                    }
                  >
                    {s.ozet}
                  </td>
                  <td className="px-3 py-2">{s.alan}</td>
                  <td className="px-3 py-2">{s.neden}</td>
                  <td className="px-3 py-2 tabular-nums">{s.ilkGorulme}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
