import { BaslikIpucu } from "@/components/BaslikIpucu";
import { SAYFA } from "@/components/gorunum";
import { oturumuOku } from "@/lib/oturum";
import { EKRANLAR, erisimDurumu } from "@/lib/yetki";

import { AyarlarBolumu } from "./AyarlarBolumu";

/**
 * Uyarı ayarları (E7-T06). 22 Aralık'ta Uyarılar'dan ayrıldı; hesap
 * menüsündeki Ayarlar'dan pencerede açılır. Rol sunucuda kontrol edilir;
 * ayarları görme ve değiştirme izni AyarlarBolumu'nda aranır.
 */
export async function UyariAyarlariEkrani() {
  const erisim = erisimDurumu(
    await oturumuOku(),
    EKRANLAR.uyari_ayarlari.adres,
  );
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
  return (
    <main className={SAYFA}>
      <BaslikIpucu
        baslik="Uyarı Ayarları"
        aciklama={[
          "Uyarı türleri açılıp kapatılır, eşikleri değiştirilir. Değişiklik bir sonraki hesaplamada uygulanır.",
        ]}
      />
      <AyarlarBolumu />
    </main>
  );
}
