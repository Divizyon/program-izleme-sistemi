import { BaslikIpucu } from "@/components/BaslikIpucu";
import { KUTU, SAYFA } from "@/components/gorunum";
import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { devamla } from "@/lib/devam-sayilari";
import { gunlukAktifliginiGetir } from "@/lib/supabase/gunluk-aktiflik-deposu";

import { ornekliModel, ornekliYetkinlik } from "./ornek-liste";
import { tumListeModeli } from "./tum-liste";
import { katilimciTumListesiErisimi } from "./tum-liste-erisim";
import { TumListeGorunumu } from "./TumListeGorunumu";
import { listeVerisiniOku } from "./veri";
import { yetkinlikVerisiniOku } from "./yetkinlik-verisi";

export const KATILIMCI_TUM_LISTESI_BASLIGI = {
  baslik: "Katılımcı Listesi",
  aciklama: [
    "Programdaki katılımcılar; karşılaştırmak için 2–4 kişi seçin.",
    "Sprint durumu sprintin program günlerindeki devamdan: %80 ve üstü Tam, üstü 0 Kısmen.",
    "Bu ekranın her açılışı erişim kaydına yazılır.",
  ],
} as const;

const MESAJLAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  404: "403 Yetkisiz Erişim",
  503: "Erişim kaydı yazılamadı; kişi verisi gösterilmiyor. Biraz sonra yeniden deneyin.",
  hata: "Katılımcı verisi okunamadı.",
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

/**
 * Katılım › Katılımcı listesi V1 (z8r3fedvdk). Sıra: rol, veri, erişim kaydı
 * (açılış başına tek satır, kişi kolonları boş), gösterim. Kayıt yazılamazsa
 * kişi verisi gösterilmez (503).
 */
export async function KatilimciTumListesiEkrani() {
  const oturum = await oturumuOku();
  const erisim = katilimciTumListesiErisimi(oturum);
  if (erisim !== 200 || oturum === null) {
    return <Mesaj metin={MESAJLAR[erisim === 200 ? 401 : erisim]} />;
  }

  const listeSozu = listeVerisiniOku();
  const [liste, aktiflik, yetkinlik] = await Promise.all([
    listeSozu,
    gunlukAktifliginiGetir(),
    yetkinlikVerisiniOku(
      listeSozu.then(
        (l) =>
          new Map(
            "girdi" in l
              ? (l.girdi.sprintler ?? []).map((s) => [String(s.id), s.ad])
              : [],
          ),
      ),
    ),
  ]);
  if (liste.durum === "yetkisiz") return <Mesaj metin={MESAJLAR[403]} />;
  if (
    liste.durum === "hata" ||
    liste.durum === "program_yok" ||
    !("girdi" in liste)
  ) {
    return (
      <Mesaj
        metin={MESAJLAR[liste.durum === "program_yok" ? "program_yok" : "hata"]}
      />
    );
  }

  try {
    await erisimKaydiDeposu.ekleAcilis({
      kullaniciId: oturum.kullaniciId,
      ekran: "katilimci_tum_listesi",
      zaman: new Date(),
    });
  } catch (hata) {
    console.error(hata);
    return <Mesaj metin={MESAJLAR[503]} />;
  }

  // Animasyon ve Yeni Medya'nın kişileri henüz yok: örnek veri (ornek-liste.ts).
  const gercekModel = await devamla(liste.girdi, () =>
    tumListeModeli(
      liste.girdi,
      aktiflik.durum === "tamam"
        ? new Map(aktiflik.kisiler.map((k) => [k.kullaniciId, k.gunler]))
        : null,
      aktiflik.durum === "tamam" ? aktiflik.programGunleri : [],
    ),
  );
  const model = ornekliModel(gercekModel);
  const yetkinlikler = ornekliYetkinlik(yetkinlik, model.sprintAdlari);

  return (
    <main className={SAYFA}>
      <header className="flex flex-col gap-3 motion-safe:animate-belir">
        <BaslikIpucu {...KATILIMCI_TUM_LISTESI_BASLIGI} />
      </header>
      {model.kisiler.length === 0 ? (
        <section className={KUTU}>
          <p className="text-body-md text-muted-foreground">
            Programda aktif katılımcı yok.
          </p>
        </section>
      ) : (
        <TumListeGorunumu model={model} yetkinlik={yetkinlikler} />
      )}
    </main>
  );
}
