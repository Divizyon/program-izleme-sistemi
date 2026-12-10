import { SonGuncellemeBilgisi } from "@/components/SonGuncellemeBilgisi";
import { haftalikDevam } from "@/lib/haftalik-devam";
import { oturumuOku } from "@/lib/oturum";
import { sonGuncellemeyiOku } from "@/lib/son-guncelleme-oku";

import { haftalikGrafikErisimi } from "./erisim";
import { HaftalikGrafik } from "./HaftalikGrafik";
import { grafikVerisiniOku } from "./veri";

/**
 * Haftalık ortalama devam grafiği ekranı (T-30.1 · US-30). Rol sunucuda
 * kontrol edilir; yetkisi olmayan role ekran ve veri hiç render edilmez.
 * Grafikte yalnızca haftalık toplam oranlar var; kişi bazlı veri yok.
 */
export async function HaftalikGrafikEkrani() {
  const erisim = haftalikGrafikErisimi(await oturumuOku());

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

  const [veri, sonGuncelleme] = await Promise.all([
    grafikVerisiniOku(),
    sonGuncellemeyiOku("gunluk"),
  ]);
  const noktalar = veri ? haftalikDevam(veri) : [];
  const veriVar = noktalar.some((n) => n.oran !== null);

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Haftalık devam</h1>
        <p className="text-body-md text-muted-foreground">
          Program başından bugüne her hafta için ortalama devam oranı (Pazartesi
          –Pazar, Türkiye saati). Oranlar etkinlik bazında ortak devam kuralıyla
          hesaplanır; kişi bazlı veri gösterilmez.
        </p>
        <SonGuncellemeBilgisi bilgi={sonGuncelleme} />
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        {veri === null ? (
          <p className="text-body-md text-muted-foreground">
            Katılım verisi henüz bağlı değil.
          </p>
        ) : !veriVar ? (
          <p className="text-body-md text-muted-foreground">
            Henüz devam verisi yok.
          </p>
        ) : (
          <HaftalikGrafik noktalar={noktalar} />
        )}
      </section>
    </main>
  );
}
