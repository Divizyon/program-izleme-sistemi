import "./katilimcilar.css";

import { BaslikIpucu } from "@/components/BaslikIpucu";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { KUTU, SAYFA } from "@/components/gorunum";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { BOS_SONUC_MESAJLARI } from "@/lib/bos-sonuc";
import { oturumuOku } from "@/lib/oturum";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import type { AdresParametreleri } from "@/lib/ortak-filtre";

import { katilimcilarAgaciniKur } from "./agac-erisim";
import { DevamTrendi } from "./DevamTrendi";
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
        className={`${KUTU} flex flex-col gap-4`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="font-heading text-heading-md text-foreground">
            Katılımcı ağacı
          </h2>
          <KatilimcilarFiltreleri
            filtre={filtre}
            esik={esik}
            secenekler={secenekler}
            sinir={sinir}
            kisayol={kisayol}
          />
        </div>

        {veriDurumu === "gorunum_yok" && (
          <p className="text-body-sm text-muted-foreground">
            Dijital Günlük katılım görünümü henüz yok; oranlar &quot;veri
            yok&quot; görünüyor.
          </p>
        )}
        {hata ? (
          <IlkYuklemeHatasi metin="Katılımcıların devam oranları" />
        ) : veriDurumu === "yetkisiz" ? (
          <p
            role="alert"
            className="text-body-md text-foreground nokta-destructive"
          >
            Katılım verisini görme izniniz yok.
          </p>
        ) : bosSonuc !== null ? (
          <p role="status" className="text-body-md text-muted-foreground">
            {BOS_SONUC_MESAJLARI[bosSonuc]}
          </p>
        ) : agac.ekipSayisi === 0 ? (
          <p role="status" className="text-body-md text-muted-foreground">
            Gösterilecek ekip yok.
          </p>
        ) : (
          <>
            <KatilimciAgaci
              agac={agac}
              esik={esik}
              yalnizcaKritik={filtre.devamFiltresi}
            />
            <p className="text-label text-muted-foreground">
              Kritik eşik %{esik}
            </p>
          </>
        )}
      </section>

      <section
        aria-label="Devam trendi"
        className={`${KUTU} flex flex-col gap-3`}
      >
        <h2 className="font-heading text-heading-md text-foreground">
          Devam trendi
        </h2>
        <OrtakYenileme
          hata={hata}
          sonGuncelleme={sonGuncelleme}
          kaynak="gunluk"
          bos={<IlkYuklemeHatasi metin="Devam trendi" />}
        >
          {hata ? null : <DevamTrendi trend={trend} esik={esik} />}
        </OrtakYenileme>
      </section>
    </main>
  );
}
