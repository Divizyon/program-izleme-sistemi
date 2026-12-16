import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { FiltreFormu } from "@/components/FiltreFormu";
import { GosterSatiri } from "@/components/GosterSatiri";
import { Ikon } from "@/components/Ikon";
import { KatlanirTekliSecim } from "@/components/TekliSecimListesi";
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

// Filtre kutusundaki tikli listeler; boş değer "Hepsi" (süzme yok).
const KAYNAK_SECENEKLERI = [
  { deger: "", etiket: "Hepsi" },
  ...Object.entries(KAYNAKLAR).map(([anahtar, ad]) => ({
    deger: anahtar,
    etiket: ad,
  })),
];
const ALAN_SECENEKLERI = [
  { deger: "", etiket: "Hepsi" },
  ...Object.entries(ALANLAR).map(([anahtar, ad]) => ({
    deger: anahtar,
    etiket: ad,
  })),
];

/** Seçenek değerinin adı; boşsa ya da bilinmiyorsa "Tüm …". */
function secenekAdi(
  secenekler: readonly { deger: string; etiket: string }[],
  deger: string | null | undefined,
  tumu: string,
): string {
  return (deger && secenekler.find((s) => s.deger === deger)?.etiket) || tumu;
}

// Başlık hücresi: krem bant, Montserrat; uçları yuvarlak (Ekip özeti tablosu).
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground";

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
  const kaynakAdi = secenekAdi(
    KAYNAK_SECENEKLERI,
    suzme.kaynak,
    "Tüm kaynaklar",
  );
  const alanAdi = secenekAdi(ALAN_SECENEKLERI, suzme.alan, "Tüm alanlar");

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
        className="kart border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
      >
        {/* Ortak filtre kavramı (deneme/ui-ux): Kaynak ve Alan "Filtrele"
            kutusunda tikli liste; "Süz" kutunun dışında da görünür kalır. */}
        <FiltreFormu>
          <AcilirFiltre
            etkinSayisi={(suzme.kaynak ? 1 : 0) + (suzme.alan ? 1 : 0)}
            sol={
              <p className="inline-flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
                Gösterilen:{" "}
                <span className="inline-flex items-center gap-1.5 bg-muted px-3 py-1 text-body-sm font-medium text-foreground">
                  <Ikon
                    ad="filtre"
                    className="size-3.5 text-muted-foreground"
                  />
                  {`${kaynakAdi} · ${alanAdi}`}
                </span>
              </p>
            }
            sag={
              <button
                type="submit"
                className="group/suz inline-flex h-9 items-center justify-center gap-2 bg-brand ps-4 pe-3.5 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 motion-reduce:transition-none"
              >
                Süz
                <span className="transition-transform duration-200 ease-out group-hover/suz:translate-x-0.5 motion-reduce:transition-none">
                  <Ikon ad="ok" />
                </span>
              </button>
            }
          >
            <div className="flex flex-col gap-2 divide-y divide-border">
              <KatlanirTekliSecim
                baslik="Kaynak"
                ikon="filtre"
                name="kaynak"
                secili={suzme.kaynak ?? ""}
                secenekler={KAYNAK_SECENEKLERI}
              />
              <KatlanirTekliSecim
                baslik="Alan"
                ikon="ayar"
                sira={1}
                name="alan"
                secili={suzme.alan ?? ""}
                secenekler={ALAN_SECENEKLERI}
              />
              <GosterSatiri />
            </div>
          </AcilirFiltre>
        </FiltreFormu>
      </section>

      <section
        style={{ animationDelay: "60ms" }}
        className="kart flex flex-col gap-4 border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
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
                        <span className="inline-flex items-center bg-muted px-2.5 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground">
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
