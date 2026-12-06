import type { CsvSatirHatasi } from "@/lib/csv";
import { HATA_KODLARI } from "@/lib/dogrulama";

import {
  KATILIM_CSV_SEMA_SURUMU,
  type KatilimCsvSatiri,
  type KatilimDurumKodu,
} from "./sema";
import type { YuklemeSonucu } from "./yukleme";

// CSV'den doğrulanan satırların kaydedilmesi (T-1.4). Bu dosya veritabanını
// bilmez: satırları izleme.attendance kaydına çevirir ve depoya verir. Gerçek
// depo katilim-deposu.ts'te (kullanıcının oturumuyla Supabase); testler sahte
// depo kullanır.

/** izleme.attendance'a yazılacak bir kayıt. Alan adları tablodaki gibi. */
export type KatilimKaydi = {
  participant_id: string;
  /** YYYY-AA-GG takvim günü. */
  program_day: string;
  status: KatilimDurumKodu;
  entry_method: "csv";
  schema_version: typeof KATILIM_CSV_SEMA_SURUMU;
  /** Yükleyen kullanıcı; RLS bunun auth.uid() olmasını ister. */
  entered_by: string;
  /** ISO 8601 zaman. */
  source_updated_at: string;
  /** Yükleme kaydın güncel halidir; pasif kayıt yeniden yüklenince aktifleşir. */
  is_active: true;
};

/**
 * Katılım kayıtlarını saklayan yer. Uygulama aynı katılımcı ve gün için
 * kayıt varsa günceller, yoksa ekler (participant_id + program_day tekildir).
 * Kayıtlar tek seferde yazılır: hata olursa hiçbiri yazılmamış olmalı ve
 * fonksiyon hata fırlatmalı.
 */
export interface KatilimDeposu {
  kaydet(kayitlar: readonly KatilimKaydi[]): Promise<void>;
  /**
   * Verilen kimliklerden ortak.users'ta bulunanları döner. Okunamazsa
   * hata fırlatır.
   */
  bulunanKatilimcilar(
    kimlikler: readonly string[],
  ): Promise<ReadonlySet<string>>;
}

export type GecerliSatir = { satir: number; veri: KatilimCsvSatiri };

export type KaydetmeSonucu =
  | {
      durum: "kaydedildi";
      kaydedilenSayisi: number;
      /** Kaydetmeden önce reddedilen satırlar (tekrar eden kayıt, bulunamayan katılımcı). */
      reddedilenSatirSayisi: number;
      hatalar: CsvSatirHatasi[];
    }
  | {
      /** Depo okuyamadı ya da yazamadı; hiçbir satır kaydedilmedi. */
      durum: "kayit_hatasi";
      mesaj: string;
    };

export const KAYIT_HATASI_MESAJI =
  "Kayıtlar kaydedilemedi; hiçbir satır kaydedilmedi. Lütfen tekrar deneyin.";

const anahtar = (veri: KatilimCsvSatiri) =>
  `${veri.katilimci_id}|${veri.program_gunu}`;

/**
 * Aynı katılımcı ve gün dosyada birden çok satırda varsa o satırların hepsi
 * E11 ile reddedilir; hangisinin doğru olduğu tahmin edilmez.
 */
export function tekrarlariAyir(satirlar: readonly GecerliSatir[]): {
  tekil: GecerliSatir[];
  hatalar: CsvSatirHatasi[];
} {
  const sayac = new Map<string, number>();
  for (const { veri } of satirlar) {
    sayac.set(anahtar(veri), (sayac.get(anahtar(veri)) ?? 0) + 1);
  }

  const tekil: GecerliSatir[] = [];
  const hatalar: CsvSatirHatasi[] = [];
  for (const s of satirlar) {
    if (sayac.get(anahtar(s.veri)) === 1) {
      tekil.push(s);
    } else {
      hatalar.push({
        satir: s.satir,
        alan: "",
        kod: "E11",
        mesaj: HATA_KODLARI.E11,
      });
    }
  }
  return { tekil, hatalar };
}

/** Doğrulanmış CSV satırını izleme.attendance kaydına çevirir. */
export function kayitaCevir(
  veri: KatilimCsvSatiri,
  baglam: { kullaniciId: string; zaman: Date },
): KatilimKaydi {
  return {
    participant_id: veri.katilimci_id,
    program_day: veri.program_gunu,
    status: veri.durum,
    entry_method: "csv",
    schema_version: KATILIM_CSV_SEMA_SURUMU,
    entered_by: baglam.kullaniciId,
    source_updated_at: baglam.zaman.toISOString(),
    is_active: true,
  };
}

/**
 * Katılımcısı ortak.users'ta olmayan satırları E12 ile ayırır. Biçimi doğru
 * ama var olmayan bir kimlik sessizce kaydedilmesin diye (TL kararı, 6 Aralık).
 */
export function bulunamayanlariAyir(
  satirlar: readonly GecerliSatir[],
  bulunanlar: ReadonlySet<string>,
): { bulunan: GecerliSatir[]; hatalar: CsvSatirHatasi[] } {
  const bulunan: GecerliSatir[] = [];
  const hatalar: CsvSatirHatasi[] = [];
  for (const s of satirlar) {
    if (bulunanlar.has(s.veri.katilimci_id)) {
      bulunan.push(s);
    } else {
      hatalar.push({
        satir: s.satir,
        alan: "katilimci_id",
        kod: "E12",
        mesaj: HATA_KODLARI.E12,
      });
    }
  }
  return { bulunan, hatalar };
}

/**
 * Geçerli satırları kaydeder. Dosyada tekrar eden satırlar (E11) ve
 * katılımcısı bulunamayan satırlar (E12) reddedilir, kalanlar tek seferde
 * depoya yazılır. Kaydedilecek satır yoksa depoya yazılmaz.
 */
export async function katilimlariKaydet(girdi: {
  gecerliSatirlar: readonly GecerliSatir[];
  kullaniciId: string;
  depo: KatilimDeposu;
  simdi?: () => Date;
}): Promise<KaydetmeSonucu> {
  const tekrar = tekrarlariAyir(girdi.gecerliSatirlar);
  const zaman = (girdi.simdi ?? (() => new Date()))();

  let bulunan: GecerliSatir[] = [];
  let bulunamayanHatalari: CsvSatirHatasi[] = [];
  try {
    if (tekrar.tekil.length > 0) {
      const kimlikler = [
        ...new Set(tekrar.tekil.map((s) => s.veri.katilimci_id)),
      ];
      ({ bulunan, hatalar: bulunamayanHatalari } = bulunamayanlariAyir(
        tekrar.tekil,
        await girdi.depo.bulunanKatilimcilar(kimlikler),
      ));
    }
    if (bulunan.length > 0) {
      await girdi.depo.kaydet(
        bulunan.map(({ veri }) =>
          kayitaCevir(veri, { kullaniciId: girdi.kullaniciId, zaman }),
        ),
      );
    }
  } catch {
    return { durum: "kayit_hatasi", mesaj: KAYIT_HATASI_MESAJI };
  }

  const hatalar = [...tekrar.hatalar, ...bulunamayanHatalari].sort(
    (a, b) => a.satir - b.satir,
  );

  return {
    durum: "kaydedildi",
    kaydedilenSayisi: bulunan.length,
    reddedilenSatirSayisi: hatalar.length,
    hatalar,
  };
}

/** Yükleme ekranının gördüğü sonuç: doğrulama ve kaydetme birlikte. */
export type CsvYuklemeSonucu =
  | Exclude<YuklemeSonucu, { durum: "tamamlandi" }>
  | {
      durum: "kaydedildi";
      kaydedilenSayisi: number;
      /** Doğrulamada ve tekrar kontrolünde reddedilen satırlar. */
      reddedilenSatirSayisi: number;
      /** Satır numarasına göre sıralı. */
      hatalar: CsvSatirHatasi[];
    }
  | {
      /** Depo yazamadı; hiçbir satır kaydedilmedi. Satır hataları yine gösterilir. */
      durum: "kayit_hatasi";
      mesaj: string;
      hatalar: CsvSatirHatasi[];
    };

/**
 * Doğrulama sonucunu kaydeder. Dosya hatası ya da yetkisizlik olduğu gibi
 * döner; doğrulama tamamlandıysa geçerli satırlar kaydedilir ve doğrulama
 * hatalarıyla tekrar hataları birleştirilir.
 */
export async function yuklemeyiKaydet(
  sonuc: YuklemeSonucu,
  baglam: { kullaniciId: string; depo: KatilimDeposu; simdi?: () => Date },
): Promise<CsvYuklemeSonucu> {
  if (sonuc.durum !== "tamamlandi") return sonuc;

  const kayit = await katilimlariKaydet({
    gecerliSatirlar: sonuc.gecerliSatirlar,
    ...baglam,
  });
  if (kayit.durum === "kayit_hatasi") {
    return {
      durum: "kayit_hatasi",
      mesaj: kayit.mesaj,
      hatalar: sonuc.hatalar,
    };
  }
  return {
    durum: "kaydedildi",
    kaydedilenSayisi: kayit.kaydedilenSayisi,
    reddedilenSatirSayisi:
      sonuc.reddedilenSatirSayisi + kayit.reddedilenSatirSayisi,
    hatalar: [...sonuc.hatalar, ...kayit.hatalar].sort(
      (a, b) => a.satir - b.satir,
    ),
  };
}
