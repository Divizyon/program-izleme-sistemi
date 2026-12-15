import { AcilirSecim } from "@/components/AcilirSecim";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { Ikon } from "@/components/Ikon";
import { oturumuOku } from "@/lib/oturum";
import { formatGun } from "@/lib/tarih";
import { hedefMetni, programDonemiAdi } from "@/lib/urun-hedefi";

import { urunHedefiErisimi } from "./erisim";
import { HedefGecmisiTablosu } from "./HedefGecmisiTablosu";
import { UrunHedefiFormu } from "./UrunHedefiFormu";
import { urunHedefiVerisiniOku } from "./veri";

const KART =
  "flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

const BOLUM_BASLIGI =
  "flex flex-wrap items-center gap-x-2 gap-y-1 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-primary";

/**
 * Ürün hedefi ekranı (E6-T09 · F6.4 AC-01). Rol sunucuda kontrol edilir;
 * yetkisi olmayan role ekran hiç render edilmez. Hedef program dönemi içindir
 * (son iterasyonun bitişine kadar; Showcase sayılmaz); dönem adresten (?program=) seçilir,
 * yoksa bugünkü program dönemi. Hedef girilmemişse "Hedef girilmedi" yazar.
 */
export async function UrunHedefiEkrani({
  program: programParametresi,
}: {
  program: string | string[] | undefined;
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

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Ürün hedefi"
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
            <form
              method="get"
              className="flex flex-wrap items-end gap-3 motion-safe:animate-belir"
            >
              <label className="flex flex-col gap-1.5 text-label text-muted-foreground">
                Program dönemi
                <AcilirSecim
                  name="program"
                  varsayilan={String(veri.program.anahtar)}
                  secenekler={veri.programlar.map((p) => ({
                    deger: String(p.anahtar),
                    etiket: programDonemiAdi(p),
                  }))}
                />
              </label>
              <button
                type="submit"
                className="group/goster inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand ps-5 pe-4 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover motion-reduce:transition-none"
              >
                Göster
                <span className="transition-transform duration-200 ease-out group-hover/goster:translate-x-0.5 motion-reduce:transition-none">
                  <Ikon ad="ok" />
                </span>
              </button>
            </form>
          )}

          <section className={KART}>
            <h2 className={BOLUM_BASLIGI}>
              {programDonemiAdi(veri.program)}{" "}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 font-sans text-body-sm font-normal text-muted-foreground tabular-nums">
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
