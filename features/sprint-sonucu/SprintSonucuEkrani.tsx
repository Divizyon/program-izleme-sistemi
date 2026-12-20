import { BaslikIpucu } from "@/components/BaslikIpucu";
import { KUTU, SAYFA } from "@/components/gorunum";
import { oturumuOku } from "@/lib/oturum";
import { squadIlerlemeVerisiniOku } from "@/lib/sprint-squad-ilerlemesi-oku";
import { EKRANLAR, erisimDurumu } from "@/lib/yetki";

import { SprintSonucuGorunumu } from "./SprintSonucuGorunumu";

export const SPRINT_SONUCU_BASLIGI = {
  baslik: "Sprint sonucu",
  aciklama: [
    "Programın sprintlerine eşli epic kartları squad bazında: son sprintin sonuna kadar tamamlanan, sonradan tamamlanan ve hâlâ açık olan.",
    "Tamamlanan = ClickUp'ta Closed; kritik eşik %80.",
  ],
} as const;

const MESAJLAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  404: "403 Yetkisiz Erişim",
  hata: "Sprint verisi okunamadı.",
  program_yok: "Bugün devam eden bir program yok.",
} as const;

function Mesaj({ metin }: { metin: string }) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <p
        role="alert"
        className="text-heading-md text-foreground nokta-destructive"
      >
        {metin}
      </p>
    </main>
  );
}

/** Sprint › Sprint sonucu V1. Toplu veri, kişi yok; erişim kaydı gerekmez. */
export async function SprintSonucuEkrani() {
  const erisim = erisimDurumu(
    await oturumuOku(),
    EKRANLAR.kapanis_sonucu.adres,
  );
  if (erisim !== 200) return <Mesaj metin={MESAJLAR[erisim]} />;

  const veri = await squadIlerlemeVerisiniOku();
  if (veri.durum !== "tamam") return <Mesaj metin={MESAJLAR[veri.durum]} />;

  return (
    <main className={SAYFA}>
      <header className="flex flex-col gap-3 motion-safe:animate-belir">
        <BaslikIpucu {...SPRINT_SONUCU_BASLIGI} />
      </header>
      {veri.haftalar.length === 0 || veri.squadlar.length === 0 ? (
        <section className={KUTU}>
          <p className="text-body-md text-muted-foreground">Veri yok</p>
        </section>
      ) : (
        <SprintSonucuGorunumu
          haftalar={veri.haftalar}
          squadlar={veri.squadlar}
        />
      )}
    </main>
  );
}
