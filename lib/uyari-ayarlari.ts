import { z } from "zod";

import {
  KRITIK_ESIK_EN_AZ,
  KRITIK_ESIK_EN_COK,
  kritikEsikDogrula,
  VARSAYILAN_KRITIK_ESIK,
  type KritikEsik,
} from "@/lib/kritik-esik";
import { UYARI_TURLERI, type UyariTuru } from "@/lib/uyari";

// Uyarı türü ayarları · E7-T06 (AC-06.1–06.4, 07.1–07.7)
//
// Saf çekirdek; veritabanı dışarıdan verilir ki akış test edilebilsin.
// Uyarılar sayfasının ayarlar bölümü 12 türü aç / kapat seçeneği, kuralı ve
// eşiğiyle listeler.
//
// - Aç / kapat ve Epic 7'nin kendi üç eşiği izleme.alert_types'ta
//   (divizyon-veri#259). Güncellemede updated_by dolu olmalı; değişiklik
//   geçmişini (alert_type_changes) tetikleyici yazar. Tür kapatılınca açık
//   uyarılarını da tetikleyici kapatır (type_disabled); uygulama kapatmaz.
// - Devam eşiği izleme.critical_thresholds'ta kalır (T-25.1): yeni satır
//   eklenir, kim ve ne zaman satırda durur. "İlerleme yok" eşiği yetkinlik
//   başınadır ve competency_thresholds'ta kalır (E5-T06); düzenlemesi
//   Eşikler ekranındadır.
// - Kayıttan sonra sayfa yenilenir; açılışta çalışan hesaplama (E7-T01) yeni
//   eşikle yeniden çalışır, koşulu artık sağlamayan uyarılar kapanır.

/** Epic 7 eşiğinin birimi (alert_types.threshold_unit). */
export type EsikBirimi = "percent" | "days" | "periods";

/** Bir türün eşiği nerede ve nasıl gösterilir. */
export type TurEsigi =
  /** alert_types.threshold_value; bu ekrandan düzenlenir. */
  | { tur: "epic7"; ad: string }
  /** critical_thresholds (T-25.1); bu ekrandan düzenlenir. */
  | { tur: "devam"; ad: string }
  /** competency_thresholds (E5-T06); yetkinlik başına, Eşikler ekranında. */
  | { tur: "yetkinlik"; ad: string; adres: string }
  /** Kuralın içinde sabit; görünür, düzenlenmez. */
  | { tur: "sabit"; ad: string; deger: string }
  /** Eşiği yok. */
  | { tur: "yok" };

export const DEVAM_ESIGI_UYARISI = `Devam eşiği ${KRITIK_ESIK_EN_AZ} ile ${KRITIK_ESIK_EN_COK} arasında bir tam sayı olmalıdır.`;

const DEVAM_ESIGI: TurEsigi = { tur: "devam", ad: "Devam eşiği (%)" };

/**
 * Türlerin kuralı ve eşiği. Kural metni kuralın kendi epicindeki belgeden
 * kısaltıldı (docs/kurallar/); eşik değerleri o kuralların kodundaki değerler.
 */
export const UYARI_TURU_KURALLARI: Readonly<
  Record<UyariTuru, { kural: string; esik: TurEsigi }>
> = {
  ekip_kritik: {
    kural: "Ekibin devam oranı devam eşiğinin altında.",
    esik: DEVAM_ESIGI,
  },
  kritik_devamsizlik: {
    kural: "Katılımcının devam oranı devam eşiğinin altında.",
    esik: DEVAM_ESIGI,
  },
  surekli_dusus: {
    kural:
      "Ekibin devam oranı son üç program haftasında üst üste iki kez düştü.",
    esik: { tur: "sabit", ad: "Hafta sayısı", deger: "3 program haftası" },
  },
  ekip_geride: {
    kural: "Ekibin aktif sprintte gecikmiş kartı var.",
    esik: { tur: "sabit", ad: "Gecikmiş kart", deger: "En az 1" },
  },
  ilerleme_yok: {
    kural: "Yetkinlikteki değişim 0 ile yetkinliğin eşiği arasında.",
    esik: {
      tur: "yetkinlik",
      ad: "İlerleme yok eşiği",
      adres: "/degerlendirme/esikler",
    },
  },
  geriledi: {
    kural: "Yetkinlikteki değişim 0'ın altında.",
    esik: { tur: "sabit", ad: "Değişim", deger: "0'ın altı" },
  },
  talep_yanit_bekliyor: {
    kural: "Ekibin süreyi aşmış ve ilk yanıtı olmayan talebi var.",
    esik: { tur: "epic7", ad: "Talep süresi (gün)" },
  },
  dusuk_katilimli_etkinlik: {
    kural: "Sprint dışı etkinlikte katılım oranı eşiğin altında.",
    esik: { tur: "sabit", ad: "Katılım oranı", deger: "%20" },
  },
  uretim_verisi_eksik: {
    kural: "Ekibin üretim verisi eksik.",
    esik: { tur: "yok" },
  },
  donemlik_ilerleme_yok: {
    kural:
      "Aynı yetkinlikte art arda dönem sayısı kadar dönem ilerleme yok ya da geriledi.",
    esik: { tur: "epic7", ad: "Dönem sayısı" },
  },
  ekip_dikkat: {
    kural:
      "Ekip aktif sprintte Kritik, Geride ya da İlerleme yok / Geriledi durumunda.",
    esik: { tur: "yok" },
  },
  urun_hedefi_gerisinde: {
    kural:
      "Programın yarısı geçti, gerçekleşen ürün hedefin eşik yüzdesinin altında.",
    esik: { tur: "epic7", ad: "Ürün hedefi (%)" },
  },
};

/** izleme.alert_types satırının ekranın kullandığı kısmı. */
export interface TurAyariSatiri {
  key: string;
  name: string;
  is_enabled: boolean;
  threshold_unit: EsikBirimi | null;
  threshold_value: number | string | null;
  threshold_default: number | string | null;
}

/** Ekrandaki bir tür satırı. */
export interface TurAyari {
  kod: UyariTuru;
  ad: string;
  acik: boolean;
  kural: string;
  esik:
    | (Extract<TurEsigi, { tur: "epic7" }> & {
        birim: EsikBirimi;
        deger: number;
        varsayilan: number;
      })
    | (Extract<TurEsigi, { tur: "devam" }> & {
        deger: KritikEsik;
        varsayilan: KritikEsik;
      })
    | Exclude<TurEsigi, { tur: "epic7" } | { tur: "devam" }>;
}

function sayi(d: number | string | null): number | null {
  if (d === null) return null;
  const n = Number(d);
  return Number.isFinite(n) ? n : null;
}

/**
 * Ekranın tür listesi: UYARI_TURLERI sırasıyla, kayıttaki aç / kapat ve
 * eşikle. Kayıtta satırı olmayan tür listeye girmez (ayarı yazılamaz).
 * Epic 7 eşiği olması gerekirken kayıtta boşsa satır eşiksiz görünür.
 */
export function turAyarlari(
  satirlar: readonly TurAyariSatiri[],
  devamEsigi: KritikEsik,
): TurAyari[] {
  const kayit = new Map(satirlar.map((s) => [s.key, s]));
  const liste: TurAyari[] = [];
  for (const t of UYARI_TURLERI) {
    const s = kayit.get(t.kod);
    if (!s) continue;
    const { kural, esik } = UYARI_TURU_KURALLARI[t.kod];
    let gosterilen: TurAyari["esik"];
    if (esik.tur === "epic7") {
      const deger = sayi(s.threshold_value);
      const varsayilan = sayi(s.threshold_default);
      gosterilen =
        s.threshold_unit && deger !== null && varsayilan !== null
          ? { ...esik, birim: s.threshold_unit, deger, varsayilan }
          : { tur: "yok" };
    } else if (esik.tur === "devam") {
      gosterilen = {
        ...esik,
        deger: devamEsigi,
        varsayilan: VARSAYILAN_KRITIK_ESIK,
      };
    } else {
      gosterilen = esik;
    }
    liste.push({
      kod: t.kod,
      ad: s.name,
      acik: s.is_enabled,
      kural,
      esik: gosterilen,
    });
  }
  return liste;
}

/** Birimin kuralı (alert_types check'iyle aynı): yüzde 0–100, gün / dönem en az 1. */
export function esikAraligi(birim: EsikBirimi): {
  enAz: number;
  enCok: number | null;
} {
  return birim === "percent"
    ? { enAz: 0, enCok: 100 }
    : { enAz: 1, enCok: null };
}

export function esikUyarisi(birim: EsikBirimi): string {
  return birim === "percent"
    ? "Yüzde 0 ile 100 arasında bir tam sayı olmalıdır."
    : birim === "days"
      ? "Gün en az 1 olan bir tam sayı olmalıdır."
      : "Dönem sayısı en az 1 olan bir tam sayı olmalıdır.";
}

/**
 * Formdaki eşik. Yalnızca rakamlar kabul edilir ("12,5", "-1", "1e2", "%50"
 * ve boş değer reddedilir); baştaki ve sondaki boşluk yok sayılır.
 */
export function epic7EsikDogrula(
  birim: EsikBirimi,
  girdi: unknown,
): { basarili: true; deger: number } | { basarili: false; uyari: string } {
  const uyari = esikUyarisi(birim);
  const { enAz, enCok } = esikAraligi(birim);
  const sema = z
    .string()
    .trim()
    .regex(/^\d{1,6}$/)
    .transform(Number)
    .pipe(
      enCok === null
        ? z.number().int().min(enAz)
        : z.number().int().min(enAz).max(enCok),
    );
  const sonuc = sema.safeParse(girdi);
  return sonuc.success
    ? { basarili: true, deger: sonuc.data }
    : { basarili: false, uyari };
}

const TUR_KODLARI = UYARI_TURLERI.map((t) => t.kod) as [
  UyariTuru,
  ...UyariTuru[],
];

/** Server Action girdisi (Zod). */
export const ayarIstegiSemasi = z.discriminatedUnion("islem", [
  z.object({
    islem: z.literal("ac_kapat"),
    tur: z.enum(TUR_KODLARI),
    acik: z.enum(["true", "false"]).transform((d) => d === "true"),
  }),
  z.object({
    islem: z.literal("esik"),
    tur: z.enum(TUR_KODLARI),
    deger: z.string(),
  }),
  z.object({ islem: z.literal("varsayilan"), tur: z.enum(TUR_KODLARI) }),
  z.object({ islem: z.literal("devam_esik"), deger: z.string() }),
  z.object({ islem: z.literal("devam_varsayilan") }),
]);

export type AyarIstegi = z.infer<typeof ayarIstegiSemasi>;

export const AYAR_KAYDEDILEMEDI =
  "Ayar kaydedilemedi. Biraz sonra tekrar deneyin.";
export const AYAR_GECERSIZ = "Geçersiz istek.";

export type AyarKaydetSonucu =
  | { durum: "bos" }
  | { durum: "kaydedildi"; mesaj: string }
  | { durum: "uyari"; uyari: string; girilen: string }
  | { durum: "hata"; mesaj: string }
  | { durum: 401 | 403 };

/** alert_types'ta güncellenecek alanlar (updated_by her zaman dolu). */
export type TurGuncellemesi =
  | { is_enabled: boolean; updated_by: string }
  | { threshold_value: number; updated_by: string };

export interface AyarKaydetBagimliliklari {
  /** has_permission('izleme', 'alert_types', 'update'), kullanıcının oturumuyla. */
  guncellemeIzniVar(): Promise<boolean>;
  /** Türün kayıttaki satırı; yoksa null. */
  turuOku(tur: UyariTuru): Promise<TurAyariSatiri | null>;
  /** alert_types satırını günceller; hata fırlatırsa kayıt yapılmamış sayılır. */
  turuGuncelle(tur: UyariTuru, alanlar: TurGuncellemesi): Promise<void>;
  /** critical_thresholds'a yeni satır (kullanıcının oturumuyla; RLS). */
  devamEsigiEkle(satir: { value: KritikEsik; set_by: string }): Promise<void>;
}

function girilen(istek: Record<string, unknown>): string {
  return typeof istek.deger === "string" ? istek.deger : "";
}

/**
 * Ayarlar bölümünün kaydetme akışı.
 *   1. Oturum yoksa 401; rol ya da izin yoksa 403. Değer doğrulanmaz.
 *   2. İstek Zod ile çözülür; eşik birimin kuralıyla doğrulanır. Geçersizse
 *      uyarı döner, hiçbir şey yazılmaz (önceki değer korunur).
 *   3. Yazılır; veritabanındaki check ikinci kez korur.
 */
export async function uyariAyariniKaydet({
  oturum,
  form,
  bagimliliklar,
}: {
  oturum: { kullaniciId: string; rol: string | null } | null;
  form: Record<string, unknown>;
  bagimliliklar: AyarKaydetBagimliliklari;
}): Promise<AyarKaydetSonucu> {
  if (oturum === null) return { durum: 401 };
  if (oturum.rol !== "direktor") return { durum: 403 };

  let izin: boolean;
  try {
    izin = await bagimliliklar.guncellemeIzniVar();
  } catch {
    return { durum: "hata", mesaj: AYAR_KAYDEDILEMEDI };
  }
  if (!izin) return { durum: 403 };

  const cozum = ayarIstegiSemasi.safeParse(form);
  if (!cozum.success) return { durum: "hata", mesaj: AYAR_GECERSIZ };
  const istek = cozum.data;
  const kim = oturum.kullaniciId;

  try {
    switch (istek.islem) {
      case "devam_esik":
      case "devam_varsayilan": {
        let deger: KritikEsik = VARSAYILAN_KRITIK_ESIK;
        if (istek.islem === "devam_esik") {
          const d = kritikEsikDogrula(istek.deger);
          if (!d.basarili) {
            return {
              durum: "uyari",
              uyari: DEVAM_ESIGI_UYARISI,
              girilen: girilen(form),
            };
          }
          deger = d.deger;
        }
        await bagimliliklar.devamEsigiEkle({ value: deger, set_by: kim });
        return {
          durum: "kaydedildi",
          mesaj: `Devam eşiği %${deger} olarak kaydedildi.`,
        };
      }
      case "ac_kapat": {
        const satir = await bagimliliklar.turuOku(istek.tur);
        if (!satir) return { durum: "hata", mesaj: AYAR_GECERSIZ };
        await bagimliliklar.turuGuncelle(istek.tur, {
          is_enabled: istek.acik,
          updated_by: kim,
        });
        return {
          durum: "kaydedildi",
          mesaj: istek.acik
            ? `${satir.name} açıldı. Süren durumlar hesaplamada uyarı olarak gelir.`
            : `${satir.name} kapatıldı. Açık uyarıları Geçmiş uyarılar'a taşındı.`,
        };
      }
      case "esik":
      case "varsayilan": {
        const satir = await bagimliliklar.turuOku(istek.tur);
        const birim = satir?.threshold_unit ?? null;
        if (
          !satir ||
          birim === null ||
          UYARI_TURU_KURALLARI[istek.tur].esik.tur !== "epic7"
        ) {
          return { durum: "hata", mesaj: AYAR_GECERSIZ };
        }
        let deger: number;
        if (istek.islem === "esik") {
          const d = epic7EsikDogrula(birim, istek.deger);
          if (!d.basarili) {
            return { durum: "uyari", uyari: d.uyari, girilen: girilen(form) };
          }
          deger = d.deger;
        } else {
          const v = sayi(satir.threshold_default);
          if (v === null) return { durum: "hata", mesaj: AYAR_GECERSIZ };
          deger = v;
        }
        await bagimliliklar.turuGuncelle(istek.tur, {
          threshold_value: deger,
          updated_by: kim,
        });
        return {
          durum: "kaydedildi",
          mesaj: `${satir.name} eşiği ${esikMetni(birim, deger)} olarak kaydedildi.`,
        };
      }
    }
  } catch {
    return { durum: "hata", mesaj: AYAR_KAYDEDILEMEDI };
  }
}

/** Eşiğin ekrandaki yazısı: "%50", "10 gün", "2 dönem". */
export function esikMetni(birim: EsikBirimi, deger: number): string {
  return birim === "percent"
    ? `%${deger}`
    : birim === "days"
      ? `${deger} gün`
      : `${deger} dönem`;
}
