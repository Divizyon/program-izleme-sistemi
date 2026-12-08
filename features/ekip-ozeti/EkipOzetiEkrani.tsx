import { oturumuOku } from "@/lib/oturum";

import { ekipOzetiErisimi } from "./erisim";
import { ekipOzeti } from "./ozet";
import { OzetTablosu } from "./OzetTablosu";
import { ekipOzetiVerisiniOku } from "./veri";

/**
 * Ekip özet tablosu ekranı (T-20.1 · US-20). Rol sunucuda kontrol edilir;
 * yetkisi olmayan role ekran ve veri hiç render edilmez.
 */
export async function EkipOzetiEkrani() {
  const erisim = ekipOzetiErisimi(await oturumuOku());

  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p role="alert" className="text-heading-md text-destructive">
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      </main>
    );
  }

  const veri = await ekipOzetiVerisiniOku();

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-heading-lg">Ekip özeti</h1>
        <p className="text-body-md text-muted-foreground">
          Her ekibin mentoru, katılımcı sayısı ve ortalama devamı. Oranlar son
          gerçekleşen etkinliğe kadar, etkinlik bazında ortak devam kuralıyla
          hesaplanır. Haftalık değişim son biten haftanın bir önceki haftaya
          göre farkıdır (puan). Katılımcı bazlı veri gösterilmez.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-6">
        {veri === null ? (
          <p role="alert" className="text-body-md text-destructive">
            Devam verisi okunamadı. Sayfayı yenileyip tekrar deneyin.
          </p>
        ) : (
          <OzetTablosu satirlar={ekipOzeti(veri)} />
        )}
      </section>
    </main>
  );
}
