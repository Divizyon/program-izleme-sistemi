import { BaslikIpucu } from "@/components/BaslikIpucu";
import { KUTU } from "@/components/gorunum";
import { oturumuOku } from "@/lib/oturum";
import { talepDestekVerisiniOku } from "@/lib/supabase/talep-destek-deposu";
import { EKRANLAR, erisimDurumu } from "@/lib/yetki";

import { TalepDestekGorunumu } from "./TalepDestekGorunumu";

export const TALEP_DESTEK_BASLIGI = {
  baslik: "Talep ve Destek",
  aciklama: [
    "Program dönemi içinde Dijital Günlük'ten gelen talepler; programın bitişinden sonra açılanlar ve iptal edilenler sayılmaz. Talep içeriği ve talep sahibi gösterilmez.",
    "Öneri = proje önerisi; Destek = teknik destek, mentorluk ve mekân talepleri.",
  ],
} as const;

const MESAJLAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  404: "403 Yetkisiz Erişim",
} as const;

/** Talep ve Destek V2 (tuval, 20 Aralık). Toplu veri, kişi yok; erişim kaydı gerekmez. */
export async function TalepDestekEkrani() {
  const erisim = erisimDurumu(await oturumuOku(), EKRANLAR.talep_destek.adres);
  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {MESAJLAR[erisim]}
        </p>
      </main>
    );
  }

  const veri = await talepDestekVerisiniOku();
  return (
    <main className="flex flex-1 flex-col gap-3 p-4">
      <header className="motion-safe:animate-belir">
        <BaslikIpucu {...TALEP_DESTEK_BASLIGI} />
      </header>
      {veri.durum !== "tamam" || veri.talepler.length === 0 ? (
        <section className={KUTU}>
          <p className="text-body-md text-muted-foreground">Veri yok</p>
        </section>
      ) : (
        <TalepDestekGorunumu
          talepler={veri.talepler}
          bugun={veri.bugun}
          ilkGun={veri.donemBasi ?? undefined}
        />
      )}
    </main>
  );
}
