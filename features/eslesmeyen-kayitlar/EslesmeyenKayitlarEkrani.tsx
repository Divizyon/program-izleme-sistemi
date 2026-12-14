import { BaslikIpucu } from "@/components/BaslikIpucu";
import { FiltreFormu } from "@/components/FiltreFormu";
import { Ikon } from "@/components/Ikon";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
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
  "h-10 min-w-44 rounded-full border border-border bg-card px-4 text-body-md text-foreground transition-colors duration-200 hover:bg-muted focus-visible:border-ring motion-reduce:transition-none";

const ETIKET =
  "flex flex-col gap-1.5 text-body-sm font-medium text-muted-foreground";

// Başlık hücresi: krem bant, Montserrat; uçları yuvarlak (Ekip özeti tablosu).
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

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
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Eşleşmeyen kayıtlar"
          aciklama={[
            "Kaynak sistemlerden gelip ortak katılımcı, ekip ya da sprint listesinde karşılığı bulunamayan kayıtlar.",
            "Kayıt sonradan eşleşirse listeden kendiliğinden kalkar.",
          ]}
        />
      </header>

      <section
        aria-label="Filtreler"
        className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
      >
        <FiltreFormu className="flex flex-wrap items-end gap-3">
          <label className={ETIKET}>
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
          <label className={ETIKET}>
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
            className="group/suz inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand ps-5 pe-4 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 motion-reduce:transition-none"
          >
            Süz
            <span className="transition-transform duration-200 ease-out group-hover/suz:translate-x-0.5 motion-reduce:transition-none">
              <Ikon ad="ok" />
            </span>
          </button>
        </FiltreFormu>
      </section>

      <section
        style={{ animationDelay: "60ms" }}
        className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
      >
        {!veriVar ? (
          <p className="text-body-md text-muted-foreground">
            Eşleşmeyen kayıtlar okunamadı.
          </p>
        ) : satirlar.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            Bu seçimde eşleşmeyen kayıt yok.
          </p>
        ) : (
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full border-separate border-spacing-0 text-left text-body-md">
              <thead>
                <tr className="bg-krem">
                  <th scope="col" className={BASLIK}>
                    Kaynak
                  </th>
                  <th scope="col" className={BASLIK}>
                    Kaynak kaydı
                  </th>
                  <th scope="col" className={BASLIK}>
                    Kayıt özeti
                  </th>
                  <th scope="col" className={BASLIK}>
                    Alan
                  </th>
                  <th scope="col" className={BASLIK}>
                    Neden
                  </th>
                  <th scope="col" className={BASLIK}>
                    İlk görülme
                  </th>
                </tr>
              </thead>
              <tbody>
                {satirlar.map((s, i) => (
                  <tr
                    key={s.id}
                    style={{
                      animationDelay: `${120 + Math.min(i, 20) * 45}ms`,
                    }}
                    className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3`}
                  >
                    <td className={ILK_HUCRE}>
                      <span
                        className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}
                      >
                        <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground">
                          {s.kaynak}
                        </span>
                      </span>
                    </td>
                    <td className="tabular-nums">{s.kaynakKaydi}</td>
                    <td
                      className={
                        s.ozet === "—" ? "text-muted-foreground" : undefined
                      }
                    >
                      {s.ozet}
                    </td>
                    <td>{s.alan}</td>
                    <td>{s.neden}</td>
                    <td className="whitespace-nowrap tabular-nums text-muted-foreground">
                      {s.ilkGorulme}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
