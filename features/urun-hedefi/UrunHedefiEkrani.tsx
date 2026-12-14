import { oturumuOku } from "@/lib/oturum";
import { formatGun } from "@/lib/tarih";
import { hedefMetni } from "@/lib/urun-hedefi";

import { urunHedefiErisimi } from "./erisim";
import { HedefGecmisiTablosu } from "./HedefGecmisiTablosu";
import { UrunHedefiFormu } from "./UrunHedefiFormu";
import { urunHedefiVerisiniOku } from "./veri";

const SECIM =
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";

/**
 * Ürün hedefi ekranı (E6-T09 · F6.4 AC-01). Rol sunucuda kontrol edilir;
 * yetkisi olmayan role ekran hiç render edilmez. Dönem adresten (?donem=)
 * seçilir; yoksa bugünkü dönem. Hedef girilmemişse "Hedef girilmedi" yazar.
 */
export async function UrunHedefiEkrani({
  donem: donemParametresi,
}: {
  donem: string | string[] | undefined;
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

  const veri = await urunHedefiVerisiniOku(donemParametresi);

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Ürün hedefi</h1>
        <p className="text-body-md text-muted-foreground">
          Program döneminde yayımlanması beklenen ürün adedi. Hedefi Direktörlük
          girer ve günceller; her değişiklik kim, ne zaman, eski ve yeni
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
      ) : veri.donem === null ? (
        <p className="text-body-md text-muted-foreground">Henüz dönem yok.</p>
      ) : (
        <>
          {veri.donemler.length > 1 && (
            <form method="get" className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-label text-muted-foreground">
                Dönem
                <select
                  name="donem"
                  defaultValue={String(veri.donem.id)}
                  className={SECIM}
                >
                  {veri.donemler.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.ad}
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
              {veri.donem.ad}{" "}
              <span className="text-body-md font-normal text-muted-foreground tabular-nums">
                {formatGun(veri.donem.baslangic)} –{" "}
                {formatGun(veri.donem.bitis)}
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
            <UrunHedefiFormu donemId={veri.donem.id} mevcut={veri.hedef} />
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
