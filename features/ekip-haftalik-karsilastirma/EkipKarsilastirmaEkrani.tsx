import { SonGuncellemeBilgisi } from "@/components/SonGuncellemeBilgisi";
import { oturumuOku } from "@/lib/oturum";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";

import { ekipKarsilastirmaErisimi } from "./erisim";
import { KarsilastirmaIcerigi } from "./KarsilastirmaIcerigi";
import { karsilastirmaVerisiniOku } from "./veri";

/**
 * Ekiplerin haftalık devam karşılaştırması ekranı (T-32.1 · US-32). Rol
 * sunucuda kontrol edilir; yetkisi olmayan role ekran ve veri hiç render
 * edilmez. Oranlar sunucuda hesaplanır; tarayıcıya yalnızca ekip adı ve
 * haftalık ekip oranları gider, kişi bazlı veri gitmez.
 */
export async function EkipKarsilastirmaEkrani() {
  const erisim = ekipKarsilastirmaErisimi(await oturumuOku());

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

  const veri = await karsilastirmaVerisiniOku();
  // Son güncelleme okumanın kendisinden (Performans 2); okumadan sonra.
  const sonGuncelleme = await okumaGuncellemesi("gunluk");

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">
          Ekiplerin haftalık devamı
        </h1>
        <p className="text-body-md text-muted-foreground">
          Her ekibin program başından bugüne haftalık devam oranı (Pazartesi
          –Pazar, Türkiye saati). Katılımcı, etkinliğin gününde hangi ekipteyse
          o ekipte sayılır. Kişi bazlı veri gösterilmez.
        </p>
        <SonGuncellemeBilgisi bilgi={sonGuncelleme} />
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        <KarsilastirmaIcerigi veri={veri} />
      </section>
    </main>
  );
}
