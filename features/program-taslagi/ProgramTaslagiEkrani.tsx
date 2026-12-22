import { SAYFA } from "@/components/gorunum";
import { UstSeritBasligi } from "@/components/UstSeritBasligi";
import { oturumuOku } from "@/lib/oturum";
import { EKRANLAR, erisimDurumu } from "@/lib/yetki";

/**
 * İçeriği henüz belli olmayan programın sayfası (Yeni Medya, Animasyon;
 * CU-z8r3feekud): yalnız başlık, gövde boş. Rol öteki ekranlar gibi sunucuda
 * kontrol edilir; veri okunmaz.
 */
export async function ProgramTaslagiEkrani({
  ekran,
}: {
  ekran: "yeni_medya_programi" | "animasyon_programi";
}) {
  const { ad, adres } = EKRANLAR[ekran];
  const erisim = erisimDurumu(await oturumuOku(), adres);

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
      <UstSeritBasligi>
        <h1 className="font-heading text-heading-lg font-bold text-baslik">
          {ad}
        </h1>
      </UstSeritBasligi>
    </main>
  );
}
