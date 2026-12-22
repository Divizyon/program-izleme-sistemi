import { KUTU } from "@/components/gorunum";
import { gunlukAktiflikVerisiniOku } from "@/features/gunluk-aktiflik/veri";
import {
  ekipProgrami,
  GELISIM_PROGRAMLARI,
  programlaraAyir,
  type ProgramUrunSayilari,
} from "@/lib/gelisim-programi";
import { gunlukOranlar } from "@/lib/gunluk-aktiflik-orani";
import { hedefGerceklesenVerisiniOku } from "@/lib/hedef-gerceklesen-oku";
import { ornekAktiflik, ornekMi } from "@/lib/ornek-program-verisi";
import { programUrunSayilariniOku } from "@/lib/supabase/marketplace-deposu";

import { AktifKatilimciKutusu } from "./AktifKatilimciKutusu";
import { Bos, Kutu, KUTU_BASLIGI } from "./ozet-parcalari";

const GUN_SAYISI = 5;

/** Hedef–gerçekleşen ve aynı dönemin programlara dağılımı. */
async function urunleriOku() {
  const urun = await hedefGerceklesenVerisiniOku();
  if (urun.durum !== "tamam" || urun.bolum.durum !== "tamam")
    return { bolum: null, dagilim: null, hata: urun.durum === "hata" };
  return {
    bolum: urun.bolum,
    dagilim: await programUrunSayilariniOku(urun.donem),
    hata: false,
  };
}

/**
 * Ana sayfa · Programın özeti (Dashboard V1):
 * - Aktif katılımcı: Günlük aktiflik oranının (E4-T01) son gerçekleşmiş
 *   program günleri; o gün kayıt bırakan / programa başlamış katılımcı.
 *   Program filtresi ekiplerin programıyla süzer; Animasyon ve Yeni Medya
 *   örnek veridir ve Tümü'ye girmez.
 * - Çıkan ürün / hedef: Program İlerlemesi'nin hedef–gerçekleşen okuması
 *   (E6-T11). Hedef program dönemi için tek (E6-T09); programlara ayrı hedef
 *   ve aylık hedef yok. Programın ürünü kategorisinin birimindendir.
 * Yeni hesap yok; tarayıcıya yalnız sayılar gider.
 */
export async function ProgramOzeti() {
  const [aktiflik, urun] = await Promise.all([
    gunlukAktiflikVerisiniOku(),
    urunleriOku(),
  ]);
  const sonGunler = (ekipler: ReadonlySet<string> | null) =>
    aktiflik.durum === "tamam"
      ? gunlukOranlar(aktiflik.girdi, ekipler)
          .filter((g) => !g.gelecek && g.payda)
          .slice(-GUN_SAYISI)
      : [];
  const ekipler = aktiflik.durum === "tamam" ? aktiflik.girdi.ekipler : [];
  const tumu = sonGunler(null);
  const { bolum, dagilim } = urun;

  return (
    <section
      aria-labelledby="program-ozeti"
      className={`${KUTU} flex flex-col gap-3`}
    >
      <h2 id="program-ozeti" className={KART_BASLIGI}>
        Programın özeti
      </h2>
      <div className="grid flex-1 gap-2.5 sm:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]">
        <AktifKatilimciKutusu
          tumu={tumu}
          programlar={programlaraAyir((p) =>
            ornekMi(p)
              ? ornekAktiflik(
                  p,
                  tumu.map((g) => g.gun),
                )
              : sonGunler(
                  new Set(
                    ekipler
                      .filter((e) => ekipProgrami(e.id) === p)
                      .map((e) => e.id),
                  ),
                ),
          )}
          hata={aktiflik.durum === "hata"}
        />
        <Kutu>
          <h3 className={KUTU_BASLIGI}>Çıkan ürün</h3>
          {bolum ? (
            <>
              <p className="font-heading text-heading-lg font-semibold text-foreground tabular-nums">
                {bolum.gerceklesen}{" "}
                <span className="text-body-md font-normal text-muted-foreground">
                  /{" "}
                  {bolum.hedef === null
                    ? bolum.hedefMetni
                    : `Hedef ${bolum.hedef}`}
                </span>
              </p>
              <p className="-mt-2 text-label font-normal text-muted-foreground">
                Program dönemi
                {bolum.tamamlanmaYuzdesi !== null &&
                  ` · hedefin %${bolum.tamamlanmaYuzdesi}'i`}
              </p>
              {dagilim ? (
                <UrunGrafigi dagilim={dagilim} />
              ) : (
                <p className="text-body-sm text-muted-foreground">
                  Program dağılımı alınamadı.
                </p>
              )}
            </>
          ) : (
            <Bos hata={urun.hata} />
          )}
        </Kutu>
      </div>
    </section>
  );
}

/** Kart başlığı: çizgisiz (Direktörlük Özeti, PO tasarımı 21 Aralık). */
const KART_BASLIGI = "font-heading text-heading-md text-foreground";

/** Tümü ve üç program tek grafikte; çubuklar Tümü'ye göre uzar. */
function UrunGrafigi({ dagilim }: { dagilim: ProgramUrunSayilari }) {
  const satirlar = [
    { ad: "Tümü", sayi: dagilim.toplam, dolgu: "bg-chart-1" },
    ...GELISIM_PROGRAMLARI.map((p) => ({
      ad: p.ad,
      sayi: dagilim.programlar[p.kod],
      dolgu: "bg-chart-1/50",
    })),
  ];
  return (
    <div className="flex flex-1 flex-col justify-evenly gap-3">
      <dl className="flex flex-1 flex-col justify-evenly gap-3">
        {satirlar.map((s) => (
          <div key={s.ad} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="min-w-0 truncate text-body-sm text-foreground">
                {s.ad}
              </dt>
              <dd className="font-heading text-body-sm font-semibold text-foreground tabular-nums">
                {s.sayi}
              </dd>
            </div>
            <div
              aria-hidden="true"
              className="h-2.5 overflow-hidden rounded-sm bg-muted"
            >
              <div
                className={`h-full rounded-sm motion-safe:animate-cubuk-dol origin-left ${s.dolgu}`}
                style={{
                  width: `${dagilim.toplam ? (s.sayi / dagilim.toplam) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
        ))}
      </dl>
      {dagilim.belirsiz > 0 && (
        <p className="text-label font-normal text-muted-foreground">
          {dagilim.belirsiz} ürünün programı belirtilmemiş; yalnız Tümü&apos;de
          sayılır.
        </p>
      )}
    </div>
  );
}
