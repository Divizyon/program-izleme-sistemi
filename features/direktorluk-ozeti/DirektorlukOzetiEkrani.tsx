import type { ReactNode } from "react";

import { CubukGrafik } from "@/components/CubukGrafik";
import { oturumuOku } from "@/lib/oturum";

import { AYRINTI_BAGLANTILARI, ayrintiAdresi } from "./ayrinti-baglantilari";
import { DestekKarti } from "./DestekKarti";
import { direktorlukOzetiErisimi } from "./erisim";
import { destekKarti } from "./destek-karti";
import { gelisimKarti } from "./gelisim-karti";
import { GelisimKarti } from "./GelisimKarti";
import { katilimKarti, uretimKarti } from "./katilim-uretim";
import { KatilimKarti } from "./KatilimKarti";
import {
  metrikDegerleri,
  OZET_METRIKLERI,
  urunGerceklesenDegeri,
} from "./metrikler";
import {
  gelisimAyMesaji,
  katilimAyKarsilastirmasi,
  oncekiAyModeli,
} from "./onceki-ay";
import { OncekiAyBilgisi } from "./OncekiAyBilgisi";
import { OzetKarti } from "./OzetKarti";
import { UretimKarti } from "./UretimKarti";
import { urunHedefiKarti } from "./urun-hedefi-karti";
import { UrunHedefiKarti } from "./UrunHedefiKarti";
import { kartOkumalari, ozetModeli } from "./kart-durumu";
import { EN_ESKI_VERI_ETIKETI, type OzetKartKodu } from "./ozet";
import { ozetVerisiniOku } from "./veri";
import { SAYFA } from "@/components/gorunum";

/**
 * Kartların içerikleri. Sonraki işler kendi kartının içeriğini buraya ekler
 * (E8-T02 katılım ve üretim, E8-T03 gelişim, E8-T04 destek, E8-T05 ürün
 * hedefi); boş kalan kart alanı başlığıyla yer tutucu olarak görünür.
 */
const KART_ICERIKLERI: Partial<Record<OzetKartKodu, ReactNode>> = {};

/**
 * Direktörlük özeti (E8-T01 · IZL-US8.1.1). Rol sunucuda kontrol edilir;
 * yetkisi olmayan role ekran ve veri hiç render edilmez. Ekrana yalnızca dönem
 * bilgisi ve kart başlıkları gider; kişi adı, e-posta ya da kişi bazlı kayıt
 * yoktur.
 */
export async function DirektorlukOzetiEkrani() {
  const erisim = direktorlukOzetiErisimi(await oturumuOku());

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

  const {
    program,
    kaynaklar,
    sonBasarili,
    destek,
    katilim,
    uretim,
    gelisim,
    hedef,
    oncekiAy,
  } = await ozetVerisiniOku();
  // E8-T06: her kartın durumu kendi kaynağından ve kendi okumasından.
  const { ustBilgi, kartlar } = ozetModeli(
    program,
    kaynaklar,
    sonBasarili,
    kartOkumalari({ katilim, uretim, gelisim, destek, hedef }),
  );
  // E8-T07/T08: kartın bugünkü değeri ve önceki ayın saklanan değeri.
  const an = new Date();
  const degerler = metrikDegerleri({
    katilim,
    uretim,
    gelisim,
    destek,
    urunGerceklesen: urunGerceklesenDegeri(hedef),
  });
  const programBaslangici =
    program.durum === "tamam" ? (program.kapsam?.baslangic ?? null) : null;
  const onceki = (kod: OzetKartKodu, not?: string | null) => (
    <OncekiAyBilgisi
      model={oncekiAyModeli(
        kod,
        degerler[kod],
        oncekiAy,
        an,
        programBaslangici,
      )}
      not={not}
    />
  );
  // 182: Katılım kartında aylık karşılaştırma (kartın kendi sayıları).
  const katilimAy = katilimAyKarsilastirmasi(
    degerler.katilim,
    oncekiAy,
    an,
    programBaslangici,
  );
  // Verisi okumadan gelen kartların içeriği (E8-T02: Katılım ve Üretim,
  // E8-T03: Gelişim, E8-T04: Destek, E8-T05: Ürün hedefi).
  const icerikler: Partial<Record<OzetKartKodu, ReactNode>> = {
    ...KART_ICERIKLERI,
    katilim: (
      <>
        <KatilimKarti model={katilimKarti(katilim)} />
        {katilimAy && (
          <CubukGrafik
            ad="Katılım: önceki ay ve bu ayın devam oranı"
            seriler={["Devam oranı"]}
            satirlar={katilimAy}
            ust={100}
            bicim={OZET_METRIKLERI.katilim.bicim}
            kompakt
          />
        )}
        {onceki("katilim")}
      </>
    ),
    uretim: (
      <>
        <UretimKarti model={uretimKarti(uretim)} />
        {onceki("uretim")}
      </>
    ),
    gelisim: (
      <>
        <GelisimKarti model={gelisimKarti(gelisim)} />
        {onceki("gelisim", gelisimAyMesaji(gelisim, an))}
      </>
    ),
    destek: (
      <>
        <DestekKarti model={destekKarti(destek)} />
        {onceki("destek")}
      </>
    ),
    urun_hedefi: (
      <>
        <UrunHedefiKarti model={urunHedefiKarti(hedef)} />
        {onceki("urun_hedefi")}
      </>
    ),
  };

  return (
    <main className={SAYFA}>
      <OzetUstBilgisi
        donem={ustBilgi.donemAdi}
        aralik={ustBilgi.tarihAraligi}
        enEskiVeri={ustBilgi.enEskiVeri}
      />

      <div className={KART_IZGARASI}>
        {kartlar.map((kart) => (
          <OzetKarti
            key={kart.kod}
            kod={kart.kod}
            baslik={kart.baslik}
            ayrinti={{
              adres: ayrintiAdresi(kart.kod, program),
              ad: AYRINTI_BAGLANTILARI[kart.kod].ad,
            }}
            durum={kart.durum}
          >
            {icerikler[kart.kod]}
          </OzetKarti>
        ))}
      </div>
    </main>
  );
}

/** Başlık ve dönem bilgisi; ekran ve iskeleti ortak (iskelette değerler çubuk). */
export function OzetUstBilgisi({
  donem,
  aralik,
  enEskiVeri,
}: {
  donem: ReactNode;
  aralik: ReactNode;
  enEskiVeri: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3">
      <h1 className="font-heading text-heading-lg">Direktörlük özeti</h1>
      <dl
        aria-label="Özet bilgisi"
        className="flex flex-wrap gap-x-8 gap-y-2 text-body-md"
      >
        <div className="flex flex-col">
          <dt className="text-label text-muted-foreground">Dönem</dt>
          <dd data-ozet-bilgi="donem" className="text-foreground">
            {donem}
          </dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-label text-muted-foreground">Tarih aralığı</dt>
          <dd data-ozet-bilgi="aralik" className="text-foreground">
            {aralik}
          </dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-label text-muted-foreground">
            {EN_ESKI_VERI_ETIKETI}
          </dt>
          <dd data-ozet-bilgi="en-eski-veri" className="text-foreground">
            {enEskiVeri}
          </dd>
        </div>
      </dl>
    </header>
  );
}

/** Kart ızgarası; ekran ve iskeleti ortak. */
export const KART_IZGARASI =
  "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3";
