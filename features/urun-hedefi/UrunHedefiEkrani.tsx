import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { GosterSatiri } from "@/components/GosterSatiri";
import { Ikon } from "@/components/Ikon";
import { TekliSecimListesi } from "@/components/TekliSecimListesi";
import { OzeteDon } from "@/components/OzeteDon";
import { guvenliGeriAdresi } from "@/lib/geri-adresi";
import { oturumuOku } from "@/lib/oturum";
import { formatGun } from "@/lib/tarih";
import { hedefMetni, programDonemiAdi } from "@/lib/urun-hedefi";

import { urunHedefiErisimi } from "./erisim";
import { HedefGecmisiTablosu } from "./HedefGecmisiTablosu";
import { UrunHedefiFormu } from "./UrunHedefiFormu";
import { urunHedefiVerisiniOku } from "./veri";
import {
  KUTU,
  SAYFA,
  BOLUM_BASLIGI as ORTAK_BOLUM_BASLIGI,
} from "@/components/gorunum";

const KART = `${KUTU} flex flex-col gap-4`;

// Uzun başlık alt satıra inebilir (ortak başlık + flex-wrap).
const BOLUM_BASLIGI = `${ORTAK_BOLUM_BASLIGI} flex-wrap gap-y-1`;

/**
 * Ürün hedefi ekranı (E6-T09 · F6.4 AC-01). Rol sunucuda kontrol edilir;
 * yetkisi olmayan role ekran hiç render edilmez. Hedef program dönemi içindir
 * (son iterasyonun bitişine kadar; Showcase sayılmaz); dönem adresten (?program=) seçilir,
 * yoksa bugünkü program dönemi. Hedef girilmemişse "Hedef girilmedi" yazar.
 */
export async function UrunHedefiEkrani({
  program: programParametresi,
  geri,
}: {
  program: string | string[] | undefined;
  /** Özetten gelindiyse dönüş adresi (?geri=, E8-T10). */
  geri?: string | string[];
}) {
  const erisim = urunHedefiErisimi(await oturumuOku());

  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      </main>
    );
  }

  const veri = await urunHedefiVerisiniOku(programParametresi);
  // Adreste dönem seçildiyse "Filtrele" rozetinde sayılır (açılışta bugünkü dönem).
  const programSecildi =
    typeof programParametresi === "string" && programParametresi !== "";

  return (
    <main className={SAYFA}>
      <OzeteDon adres={guvenliGeriAdresi(geri)} />
      <header className="flex flex-wrap items-center justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Ürün Hedefi"
          aciklama={[
            "Program döneminde (son iterasyonun bitişine kadar; Showcase sayılmaz) yayımlanması beklenen ürün adedi. Hedefi Direktörlük bir kez girer ve gerektiğinde günceller; her değişiklik kim, ne zaman, eski ve yeni değeriyle kayda geçer.",
          ]}
        />
      </header>

      {veri.durum === "hata" ? (
        <p
          role="alert"
          className="text-body-md text-foreground nokta-destructive"
        >
          Ürün hedefi okunamadı. Biraz sonra sayfayı yenileyin.
        </p>
      ) : veri.program === null ? (
        <p className="text-body-md text-muted-foreground">
          Henüz program dönemi yok.
        </p>
      ) : (
        <>
          {veri.programlar.length > 1 && (
            // Program dönemi seçimi ortak filtre kavramında (deneme/ui-ux):
            // "Filtrele" kutusunda tikli liste, altta Göster.
            <form method="get" className="motion-safe:animate-belir">
              <AcilirFiltre
                etkinSayisi={programSecildi ? 1 : 0}
                sol={
                  <p className="inline-flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
                    Gösterilen:{" "}
                    <span className="inline-flex items-center gap-1.5 py-1 text-body-sm font-medium text-foreground">
                      <Ikon
                        ad="takvim"
                        className="size-3.5 text-muted-foreground"
                      />
                      {programDonemiAdi(veri.program)}
                    </span>
                  </p>
                }
              >
                <div className="flex flex-col gap-2">
                  <fieldset className="flex flex-col gap-2">
                    <legend className="flex w-full items-center justify-between px-2 pb-2 font-heading text-heading-sm text-foreground">
                      Program dönemi
                      <span className="font-sans text-body-sm font-normal text-muted-foreground">
                        {veri.programlar.length} dönem
                      </span>
                    </legend>
                    <TekliSecimListesi
                      name="program"
                      secili={String(veri.program.anahtar)}
                      secenekler={veri.programlar.map((p) => ({
                        deger: String(p.anahtar),
                        etiket: programDonemiAdi(p),
                      }))}
                    />
                  </fieldset>
                  <GosterSatiri />
                </div>
              </AcilirFiltre>
            </form>
          )}

          <section className={KART}>
            <h2 className={BOLUM_BASLIGI}>
              {programDonemiAdi(veri.program)}{" "}
              <span className="inline-flex items-center gap-1.5 bg-muted px-2.5 py-0.5 font-sans text-body-sm font-normal text-muted-foreground tabular-nums">
                <Ikon ad="takvim" className="size-3.5" />
                {formatGun(veri.program.baslangic)} –{" "}
                {formatGun(veri.program.bitis)}
              </span>
            </h2>
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-body-md text-muted-foreground">
              Geçerli hedef:{" "}
              <span
                className={
                  veri.hedef === null
                    ? "text-muted-foreground"
                    : "font-heading text-display text-foreground tabular-nums"
                }
              >
                {hedefMetni(veri.hedef)}
              </span>
            </p>
            <UrunHedefiFormu
              programAnahtari={veri.program.anahtar}
              mevcut={veri.hedef}
            />
          </section>

          <section style={{ animationDelay: "60ms" }} className={KART}>
            <h2 className={BOLUM_BASLIGI}>Değişiklik geçmişi</h2>
            <HedefGecmisiTablosu gecmis={veri.gecmis} />
          </section>
        </>
      )}
    </main>
  );
}
