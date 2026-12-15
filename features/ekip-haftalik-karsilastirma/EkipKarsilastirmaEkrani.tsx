import { BaslikIpucu } from "@/components/BaslikIpucu";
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
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="flex flex-col gap-3 motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Ekiplerin haftalık devamı"
          aciklama={[
            "Her ekibin program başından bugüne haftalık devam oranı (Pazartesi–Pazar, Türkiye saati).",
            "Katılımcı, etkinliğin gününde hangi ekipteyse o ekipte sayılır. Kişi bazlı veri gösterilmez.",
          ]}
        />
        <SonGuncellemeBilgisi bilgi={sonGuncelleme} />
      </header>

      <section className="flex w-full max-w-4xl flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
        <KarsilastirmaIcerigi veri={veri} />
      </section>
    </main>
  );
}
