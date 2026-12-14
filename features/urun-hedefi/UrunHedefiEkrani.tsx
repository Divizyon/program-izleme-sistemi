import { oturumuOku } from "@/lib/oturum";
import { formatGun } from "@/lib/tarih";
import { hedefMetni, programDonemiAdi } from "@/lib/urun-hedefi";

import { urunHedefiErisimi } from "./erisim";
import { HedefGecmisiTablosu } from "./HedefGecmisiTablosu";
import { UrunHedefiFormu } from "./UrunHedefiFormu";
import { urunHedefiVerisiniOku } from "./veri";

const SECIM =
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";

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
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Ürün hedefi</h1>
        <p className="text-body-md text-muted-foreground">
          Program döneminde (son iterasyonun bitişine kadar; Showcase sayılmaz)
          yayımlanması beklenen ürün adedi. Hedefi Direktörlük bir kez girer ve
          gerektiğinde günceller; her değişiklik kim, ne zaman, eski ve yeni
          değeriyle kayda geçer.
        </p>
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
            <form method="get" className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-label text-muted-foreground">
                Program dönemi
                <select
                  name="program"
                  defaultValue={String(veri.program.anahtar)}
                  className={SECIM}
                >
                  {veri.programlar.map((p) => (
                    <option key={p.anahtar} value={String(p.anahtar)}>
                      {programDonemiAdi(p)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md text-primary-foreground hover:bg-primary-hover font-medium"
              >
                Göster
              </button>
            </form>
          )}

          <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
            <h2 className="font-heading text-heading-md">
              {programDonemiAdi(veri.program)}{" "}
              <span className="text-body-md font-normal text-muted-foreground tabular-nums">
                {formatGun(veri.program.baslangic)} –{" "}
                {formatGun(veri.program.bitis)}
              </span>
            </h2>
            <p className="text-body-md">
              Geçerli hedef:{" "}
              <span
                className={
                  veri.hedef === null
                    ? "text-muted-foreground"
                    : "font-medium tabular-nums"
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

          <section className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card">
            <h2 className="font-heading text-heading-md">Değişiklik geçmişi</h2>
            <HedefGecmisiTablosu gecmis={veri.gecmis} />
          </section>
        </>
      )}
    </main>
  );
}
