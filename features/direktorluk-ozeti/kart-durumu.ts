import type { HedefGerceklesenVerisi } from "@/lib/hedef-gerceklesen-oku";
import type { Kaynak, KaynakOkumasi } from "@/lib/kaynak-durumu";
import {
  type OkunanKaynak,
  SON_BASARILI_YOK,
  VERI_YOK,
} from "@/lib/kaynak-uyarisi";
import {
  GUNCELLEME_SONUC_ADLARI,
  type SonGuncellemeVerisi,
} from "@/lib/son-guncelleme";
import { formatTarihSaat } from "@/lib/tarih";

import { destekKartOkumasi, type DestekOkumasi } from "./destek-karti";
import type { GelisimOkumasi } from "./gelisim-karti";
import type { KatilimOkumasi, UretimOkumasi } from "./katilim-uretim";
import {
  kaynakZamani,
  OZET_KARTLARI,
  ozetUstBilgisi,
  type OzetKartKodu,
  type OzetUstBilgisi,
  type UstBilgiGirdisi,
} from "./ozet";

// Kartlara veri güncelliği ve hata durumları (E8-T06 · IZL-US8.1.6)
//
// Saf mantık. Her kart kendi kaynağına göre üç durumdan birindedir:
//   - hata: kaynağa ulaşılamadı (import_log okunamadı ya da son çalışma
//     başarısız) ya da kartın kendi okuması hata verdi. Kartta veri yoktur:
//     0 da, önceden alınmış veri de gösterilmez (AC-2). Hata satırı ve
//     "Tekrar dene" E4'ün ortak bileşenindendir (components/OrtakYenileme,
//     E4-T07 metinleri); E8 kendi hata metnini ya da düğmesini yazmaz.
//     Son başarılı güncelleme import_log'daki son başarılı okumadan gelir;
//     hiç yoksa "—" (Selçuk, 16 Aralık).
//   - bos: kaynakta henüz veri yok. Hata değildir; kartta E4'ün ortak
//     "Veri yok" metni (AC-3).
//   - icerik: kartın içeriği gösterilir. Kaynağın son çalışması kısmi
//     başarılıysa yanında "Bazı kayıtlar alınamadı." çıkar (T-52.2 kararı).
// Her kartta son başarılı güncelleme zamanı yazar (AC-5). Bir kartın durumu
// yalnızca kendi kaynağından ve kendi okumasından gelir; başka kartı
// etkilemez (AC-1). Kural: docs/kurallar/direktorluk-ozeti.md · "Kart durumları".

/** Kaynakta henüz veri yokken kartın gövdesinde (boş durum; hata değil). */
export const KART_VERI_YOK = VERI_YOK;

/**
 * Kartın kendi okumasının sonucu (E8-T02…T05 verir). Verilmezse kartın
 * durumu yalnızca kaynağın import_log'undan çıkar.
 *  - `zaman`: kartın verisinin son değiştiği an. 360°'ta sonucun içeriğinin en
 *    son değiştiği andır (kart tanımı); verilirse import_log zamanının yerini
 *    alır.
 */
export type KartOkumasi =
  | { durum: "hata" }
  | { durum: "bos"; zaman?: Date | null }
  | { durum: "var"; zaman?: Date | null };

export interface OzetKartDurumu {
  tur: "hata" | "bos" | "icerik";
  /**
   * Kartın kaynağı, ortak uyarı metni için (E4-T07). ClickUp için null:
   * ortak bileşen genel metni yazar.
   */
  kaynak: OkunanKaynak | null;
  /** Son başarılı güncelleme (Europe/Istanbul); yoksa "—". */
  sonGuncelleme: SonGuncellemeVerisi;
}

const ZAMAN_YOK: SonGuncellemeVerisi = {
  durum: "yok",
  metin: SON_BASARILI_YOK,
};

function okunanKaynak(kaynak: Kaynak): OkunanKaynak | null {
  return kaynak === "clickup" ? null : kaynak;
}

/**
 * Bir kartın durumu: kaynağın import_log okuması, kaynağın son başarılı
 * güncellemesi (import_log'daki son success/partial satırı) ve (varsa)
 * kartın kendi okumasından.
 */
export function kartDurumu(
  kaynak: Kaynak,
  okuma: KaynakOkumasi,
  sonBasarili: SonGuncellemeVerisi,
  kart?: KartOkumasi,
): OzetKartDurumu {
  const kaynakDurumu = kaynakZamani(okuma);
  if (kaynakDurumu.durum === "ulasilamadi" || kart?.durum === "hata") {
    return {
      tur: "hata",
      kaynak: okunanKaynak(kaynak),
      // Yalnız zaman: hata satırının yanında kısmi uyarısı çıkmaz.
      sonGuncelleme:
        sonBasarili.durum === "var"
          ? {
              durum: "var",
              zamanMetni: sonBasarili.zamanMetni,
              sonuc: null,
              sonucMetni: null,
            }
          : ZAMAN_YOK,
    };
  }
  // kaynakZamani "ulasildi" döndüyse okuma tamamdır.
  const satir = okuma.durum === "tamam" ? okuma.satir : null;
  // Kaynakta veri yok: import_log'da hiç kaydı yok. Son çalışması henüz
  // bitmemiş (sonucu boş) kaynak boş sayılmaz; önceki çalışmanın verisi
  // vardır, yalnızca zamanı bu okumadan bilinmez.
  const bos = kart === undefined ? satir === null : kart.durum === "bos";
  const zaman = kart?.zaman !== undefined ? kart.zaman : kaynakDurumu.zaman;
  // Kısmi sayısı verilmez: kartta "Bazı kayıtlar alınamadı." (T-52.2).
  const sonuc =
    satir?.result === "success" || satir?.result === "partial"
      ? satir.result
      : null;
  return {
    tur: bos ? "bos" : "icerik",
    kaynak: okunanKaynak(kaynak),
    sonGuncelleme:
      zaman === null
        ? ZAMAN_YOK
        : {
            durum: "var",
            zamanMetni: formatTarihSaat(zaman),
            sonuc: bos ? null : sonuc,
            sonucMetni:
              bos || sonuc === null ? null : GUNCELLEME_SONUC_ADLARI[sonuc],
          },
  };
}

/** Ekrana giden kart: kod, başlık ve durum. Kişi verisi taşımaz (AC-5, E8-T01). */
export interface OzetKartModeli {
  kod: OzetKartKodu;
  baslik: string;
  durum: OzetKartDurumu;
}

/**
 * Bütün kartlar, ekrandaki sırayla. Her kartın durumu kendi kaynağından ve
 * kendi okumasından gelir; bir kartın hatası diğerlerini etkilemez (AC-1).
 */
export function ozetKartlari(
  kaynaklar: Readonly<Record<Kaynak, KaynakOkumasi>>,
  sonBasarili: Readonly<Partial<Record<Kaynak, SonGuncellemeVerisi>>>,
  kartOkumalari: Partial<Record<OzetKartKodu, KartOkumasi>> = {},
): OzetKartModeli[] {
  return OZET_KARTLARI.map(({ kod, baslik, kaynak }) => ({
    kod,
    baslik,
    durum: kartDurumu(
      kaynak,
      kaynaklar[kaynak],
      sonBasarili[kaynak] ?? ZAMAN_YOK,
      kartOkumalari[kod],
    ),
  }));
}

/** Ekrana giden model: üst bilgi ve kartlar. Kişi verisi taşımaz (AC-5, E8-T01). */
export interface OzetModeli {
  ustBilgi: OzetUstBilgisi;
  kartlar: readonly OzetKartModeli[];
}

export function ozetModeli(
  girdi: UstBilgiGirdisi,
  kaynaklar: Readonly<Record<Kaynak, KaynakOkumasi>>,
  sonBasarili: Readonly<Partial<Record<Kaynak, SonGuncellemeVerisi>>>,
  kartOkumalari: Partial<Record<OzetKartKodu, KartOkumasi>> = {},
): OzetModeli {
  return {
    ustBilgi: ozetUstBilgisi(girdi, kaynaklar),
    kartlar: ozetKartlari(kaynaklar, sonBasarili, kartOkumalari),
  };
}

/** Kartların okumalarından kart okumaları; yalnız durum, veri taşımaz. */
export interface KartVerileri {
  katilim: KatilimOkumasi;
  uretim: UretimOkumasi;
  gelisim: GelisimOkumasi;
  destek: DestekOkumasi;
  hedef: HedefGerceklesenVerisi;
}

/**
 * E8-T02…T05 kartlarının kendi okumaları (E8-T06 · AC-1, AC-2). Okuması hata
 * veren kart hata durumuna geçer; başarılı okuma "var" sayılır, boş verinin
 * metnini kartın kendi modeli yazar. Ürün hedefinde program yoksa kartın
 * durumu kaynağından çıkar.
 */
export function kartOkumalari(
  v: KartVerileri,
): Partial<Record<OzetKartKodu, KartOkumasi>> {
  const hataMi = (hata: boolean): KartOkumasi =>
    hata ? { durum: "hata" } : { durum: "var" };
  return {
    katilim: hataMi(v.katilim.durum === "hata"),
    uretim: hataMi(v.uretim.durum === "hata"),
    gelisim:
      v.gelisim.durum === "hata"
        ? { durum: "hata" }
        : { durum: "var", zaman: gelisimZamani(v.gelisim) },
    ...destekKartOkumasi(v.destek),
    ...(v.hedef.durum === "program_yok"
      ? {}
      : { urun_hedefi: hataMi(v.hedef.durum === "hata") }),
  };
}

/**
 * Gelişim kartının zamanı: 360° sonucunun içeriğinin en son değiştiği an
 * (`source_updated_at`, Rev. 19); okunan satırlarda yoksa null (import_log
 * zamanı kalır).
 */
export function gelisimZamani(okuma: GelisimOkumasi): Date | null {
  if (okuma.durum !== "okundu" || okuma.sonuc.durum !== "tamam") return null;
  const anlar = okuma.sonuc.satirlar
    .map((s) => (s.source_updated_at ? Date.parse(s.source_updated_at) : NaN))
    .filter((t) => !Number.isNaN(t));
  return anlar.length === 0 ? null : new Date(Math.max(...anlar));
}
