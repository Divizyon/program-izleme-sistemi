import { BaslikIpucu } from "@/components/BaslikIpucu";
import { kaynakDurumlariniOku } from "@/lib/kaynak-durumu-oku";
import { oturumuOku } from "@/lib/oturum";

import { kaynakDurumuErisimi } from "./erisim";
import { KaynakDurumuTablosu } from "./KaynakDurumuTablosu";

/**
 * Kaynak durumu ekranı (T-12.3 · US-12). Rol sunucuda kontrol edilir;
 * yetkisi olmayan role ekran ve veri hiç render edilmez.
 */
export async function KaynakDurumuEkrani() {
  const erisim = kaynakDurumuErisimi(await oturumuOku());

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

  const durumlar = await kaynakDurumlariniOku();

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Kaynak durumu"
          aciklama={[
            "Her veri kaynağının aktarım log'undaki son güncellemesi (Türkiye saati) ve sonucu.",
            "Dijital Günlük ve Marketplace için son güncelleme, verinin en son okunduğu andır.",
          ]}
        />
      </header>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
        <KaynakDurumuTablosu durumlar={durumlar} />
      </section>
    </main>
  );
}
