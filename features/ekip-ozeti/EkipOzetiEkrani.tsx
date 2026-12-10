import Link from "next/link";

import { SonGuncellemeBilgisi } from "@/components/SonGuncellemeBilgisi";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { oturumuOku } from "@/lib/oturum";
import { sonGuncellemeyiOku } from "@/lib/son-guncelleme-oku";
import { EKRANLAR } from "@/lib/yetki";

import { ekipOzetiErisimi } from "./erisim";
import { durumluEkipOzeti } from "./ozet";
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

  const [veri, esik, sonGuncelleme] = await Promise.all([
    ekipOzetiVerisiniOku(),
    kritikEsigiOku(),
    sonGuncellemeyiOku("gunluk"),
  ]);

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Ekip özeti</h1>
        <p className="text-body-md text-muted-foreground">
          Her ekibin mentoru, katılımcı sayısı ve ortalama devamı. Oranlar son
          gerçekleşen etkinliğe kadar, etkinlik bazında ortak devam kuralıyla
          hesaplanır. Haftalık değişim son biten haftanın bir önceki haftaya
          göre farkıdır (puan). Katılımcı bazlı veri gösterilmez.
        </p>
        <p className="text-body-md text-muted-foreground">
          Kritik eşik: %{esik}. Ortalaması eşiğin altındaki ekip Kritik, eşikte
          olan Sınırda, üstündeki Normal görünür.{" "}
          <Link
            href={EKRANLAR.kritik_esik.adres}
            className="text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
          >
            Eşiği değiştir
          </Link>
        </p>
        <SonGuncellemeBilgisi bilgi={sonGuncelleme} />
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        {veri === null ? (
          <p
            role="alert"
            className="text-body-md text-foreground nokta-destructive"
          >
            Devam verisi okunamadı. Sayfayı yenileyip tekrar deneyin.
          </p>
        ) : (
          <OzetTablosu satirlar={durumluEkipOzeti(veri, esik)} />
        )}
      </section>
    </main>
  );
}
