import "./katilimcilar.css";

import { BaslikIpucu } from "@/components/BaslikIpucu";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { KUTU, SAYFA } from "@/components/gorunum";
import { BOS_SONUC_MESAJLARI } from "@/lib/bos-sonuc";
import { oturumuOku } from "@/lib/oturum";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import type { AdresParametreleri } from "@/lib/ortak-filtre";

import { AGAC_KUTUSU_EN_AZ_YUKSEKLIK } from "./agac-yerlesimi";
import { katilimcilarAgaciniKur } from "./agac-erisim";
import { DevamTrendiKarti } from "./DevamTrendiKarti";
import { IskeletBoyutuKaydet } from "./IskeletBoyutu";
import { KatilimciAgaci } from "./KatilimciAgaci";
import { KatilimcilarFiltreleri } from "./KatilimcilarFiltreleri";
import { listeVerisiniOku } from "./veri";

const UYARILAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  503: "Erişim kaydı yazılamadığı için katılımcılar gösterilemiyor.",
} as const;

/** Sayfa başlığı ve açıklaması; ekran ve iskeleti ortak. */
export const KATILIMCILAR_BASLIGI = {
  baslik: "Katılımcılar",
  aciklama: [
    "Katılımcılar ekiplerine göre bir ağaçta görünür; ekibe tıklayınca kişileri açılır, kişiye tıklayınca kişi kartı açılır.",
    "Oranlar seçili tarih aralığındaki etkinliklerle hesaplanır; her katılımcı için yalnızca programa başladığı tarihten sonraki etkinlikler sayılır.",
    "Kritik eşik bu ekrana özeldir (%50, %60 ya da %70; varsayılan %60). Sistemin ayarlanabilir kritik eşiği bu ekranda kullanılmaz.",
  ],
} as const;

/**
 * Katılım → Katılımcılar (196). Rol sunucuda kontrol edilir; Direktörlük
 * dışındaki hesaplara ekran ve veri hiç render edilmez. Ağaçta görünen her
 * katılımcı için erişim kaydı yazılır.
 */
export async function KatilimcilarEkrani({
  parametreler,
}: {
  parametreler: AdresParametreleri;
}) {
  const sonuc = await katilimcilarAgaciniKur({
    oturum: await oturumuOku(),
    parametreler,
    veriOku: listeVerisiniOku,
    depo: erisimKaydiDeposu,
  });
  // Son güncelleme okumanın kendisinden; okumadan sonra (Performans 2).
  const sonGuncelleme = await okumaGuncellemesi("gunluk");

  if (sonuc.durum !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {UYARILAR[sonuc.durum]}
        </p>
      </main>
    );
  }

  const {
    veriDurumu,
    secenekler,
    filtre,
    esik,
    sinir,
    kisayol,
    bosSonuc,
    agac,
    trend,
  } = sonuc;
  const hata = veriDurumu === "hata";

  return (
    <main className={SAYFA} data-katilimcilar-ekrani>
      <header className="motion-safe:animate-belir">
        <BaslikIpucu {...KATILIMCILAR_BASLIGI} />
      </header>

      <section
        aria-label="Katılımcı ağacı"
        data-katilimcilar-agac-kutusu
        className={`${KUTU} relative p-0!`}
        style={{ minHeight: AGAC_KUTUSU_EN_AZ_YUKSEKLIK }}
      >
        <h2 className="absolute top-3.5 left-4 font-heading text-heading-md font-bold text-foreground">
          Katılımcı ağacı
        </h2>
        <div className="absolute top-11.5 left-4 z-30">
          <KatilimcilarFiltreleri
            filtre={filtre}
            esik={esik}
            secenekler={secenekler}
            sinir={sinir}
            kisayol={kisayol}
          />
        </div>

        <div className="flex flex-col gap-3 py-2.5">
          {veriDurumu === "gorunum_yok" && (
            <p className="px-4 pt-28 text-body-sm text-muted-foreground">
              Dijital Günlük katılım görünümü henüz yok; oranlar &quot;veri
              yok&quot; görünüyor.
            </p>
          )}
          {hata ? (
            <div className="px-4 pt-28">
              <IlkYuklemeHatasi metin="Katılımcıların devam oranları" />
            </div>
          ) : veriDurumu === "yetkisiz" ? (
            <p
              role="alert"
              className="px-4 pt-28 text-body-md text-foreground nokta-destructive"
            >
              Katılım verisini görme izniniz yok.
            </p>
          ) : bosSonuc !== null ? (
            <p
              role="status"
              className="px-4 pt-28 text-body-md text-muted-foreground"
            >
              {BOS_SONUC_MESAJLARI[bosSonuc]}
            </p>
          ) : agac.ekipSayisi === 0 ? (
            <p
              role="status"
              className="px-4 pt-28 text-body-md text-muted-foreground"
            >
              Gösterilecek ekip yok.
            </p>
          ) : (
            <KatilimciAgaci
              agac={agac}
              esik={esik}
              yalnizcaKritik={filtre.devamFiltresi}
            />
          )}
        </div>
      </section>

      <section
        aria-label="Devam trendi"
        data-katilimcilar-trend-kutusu
        className={`${KUTU} px-5.5 pt-4.5 pb-5`}
      >
        <DevamTrendiKarti
          trend={trend}
          esik={esik}
          hata={hata}
          sonGuncelleme={sonGuncelleme}
        />
      </section>
      <IskeletBoyutuKaydet
        ekipSayisi={agac.ekipSayisi}
        kisiSayisi={agac.kisiSayisi}
      />
    </main>
  );
}
