import { PanoKarti, PanoMesaji } from "@/components/PanoKarti";
import type { MarketplaceOkumaSonucu } from "@/lib/marketplace-urunleri";
import { oturumuOku } from "@/lib/oturum";
import { marketplaceUrunleriniGetir } from "@/lib/supabase/marketplace-deposu";
import { EKRANLAR } from "@/lib/yetki";

import { uretimUrunleriErisimi } from "./erisim";
import {
  filtrele,
  olgunlukDagilimi,
  urunSatiri,
  VARSAYILAN_FILTRE,
  type OlgunlukSeviyesi,
} from "./urunler";

/** Seviyenin çubuktaki ve göstergedeki rengi (grafik serisi renkleri). */
const SEVIYE_RENGI: Record<OlgunlukSeviyesi, string> = {
  demo: "bg-chart-2",
  beta: "bg-chart-1",
  live: "bg-chart-4",
  discontinued: "bg-chart-5",
};

/**
 * Ana sayfadaki "Ürün olgunluğu" kartı (deneme/ui-ux). Ürünler ekranının
 * olgunluk dağılımı (US-7) açılış filtresiyle (yalnızca Yayımlandı); geçmiş
 * dönem ürünleri sayılmaz.
 *
 * Ürünler ekranı ekip üyelerinin adlarını gösterdiği için bireyseldir ve
 * erişim kaydı yazar. Bu kart yalnızca seviye başına ürün sayısını gösterir:
 * üye adları okunmaz (boş ad haritası), kişi verisi ekrana gitmez; bu yüzden
 * erişim kaydı yazılmaz (rol-ve-ekran-yetkileri.md, "toplu").
 */
export async function UrunOlgunluguKarti({ sira = 0 }: { sira?: number }) {
  if (uretimUrunleriErisimi(await oturumuOku()) !== 200) return null;

  let sonuc: MarketplaceOkumaSonucu | null;
  try {
    sonuc = await marketplaceUrunleriniGetir();
  } catch (hata) {
    console.error(hata);
    sonuc = null;
  }
  if (sonuc?.durum === "yetkisiz") return null;

  const dagilim =
    sonuc?.durum === "tamam"
      ? olgunlukDagilimi(
          filtrele(
            sonuc.urunler.map((u) => urunSatiri(u, new Map(), new Map())),
            VARSAYILAN_FILTRE,
          ),
        )
      : null;

  return (
    <PanoKarti
      baslik="Ürün olgunluğu"
      adres={EKRANLAR.uretim_urunleri.adres}
      adresAdi="Ürünler"
      sira={sira}
      sag={
        dagilim ? (
          <span className="text-body-sm text-muted-foreground tabular-nums">
            {dagilim.sayilan} ürün
          </span>
        ) : null
      }
    >
      {sonuc?.durum === "gorunum_yok" ? (
        <PanoMesaji>Marketplace görünümü henüz yok.</PanoMesaji>
      ) : dagilim === null ? (
        <PanoMesaji hata>Ürün verisi alınamadı.</PanoMesaji>
      ) : dagilim.sayilan === 0 ? (
        <PanoMesaji>Yayımlanmış ürün yok.</PanoMesaji>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="flex h-3 gap-1 overflow-hidden rounded-full"
          >
            {dagilim.seviyeler
              .filter((s) => s.sayi > 0)
              .map((s) => (
                <span
                  key={s.kod}
                  className={`block h-full origin-left rounded-full motion-safe:animate-dolum ${SEVIYE_RENGI[s.kod]}`}
                  style={{ flexGrow: s.sayi }}
                />
              ))}
            {dagilim.seviyesiz > 0 && (
              <span
                className="block h-full rounded-full bg-muted"
                style={{ flexGrow: dagilim.seviyesiz }}
              />
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            {dagilim.seviyeler.map((s) => (
              <div key={s.kod} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`size-2.5 shrink-0 rounded-full ${SEVIYE_RENGI[s.kod]}`}
                />
                <dt className="text-body-sm text-muted-foreground">{s.ad}</dt>
                <dd className="ms-auto font-heading text-heading-sm text-foreground tabular-nums">
                  {s.sayi}
                </dd>
              </div>
            ))}
            {dagilim.seviyesiz > 0 && (
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full bg-muted"
                />
                <dt className="text-body-sm text-muted-foreground">
                  Belirtilmemiş
                </dt>
                <dd className="ms-auto font-heading text-heading-sm text-foreground tabular-nums">
                  {dagilim.seviyesiz}
                </dd>
              </div>
            )}
          </dl>
        </>
      )}
    </PanoKarti>
  );
}
