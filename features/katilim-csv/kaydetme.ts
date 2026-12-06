import type { CsvSatirHatasi } from "@/lib/csv";
import { istanbulGunu } from "@/lib/devam";
import { HATA_KODLARI, type HataKodu } from "@/lib/dogrulama";

import {
  KATILIM_CSV_SEMA_SURUMU,
  KATILIM_ETKINLIK_TURLERI,
  type KatilimCsvSatiri,
  type KatilimDurumKodu,
} from "./sema";
import type { YuklemeSonucu } from "./yukleme";

// CSV'den doğrulanan satırların kaydedilmesi (T-1.4). Bu dosya veritabanını
// bilmez: satırları izleme.attendance kaydına çevirir ve depoya verir. Gerçek
// depo katilim-deposu.ts'te (kullanıcının oturumuyla Supabase); testler sahte
// depo kullanır.
//
// Katılım etkinlik bazındadır (PO, Sıla Ergezen, 6 Aralık 12:45): tekil
// anahtar katılımcı + etkinlik. Aynı kişinin aynı gündeki farklı etkinlikleri
// ayrı kayıttır.

/** izleme.attendance'a yazılacak bir kayıt. Alan adları tablodaki gibi. */
export type KatilimKaydi = {
  participant_id: string;
  /** ortak.events.id */
  event_id: number;
  /** Etkinliğin günü, Europe/Istanbul'a göre (YYYY-AA-GG). */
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

/** Depodan okunan etkinlik: türü ve başlangıç anı. */
export type Etkinlik = { tur: string; baslangic: string };

/**
 * Katılım kayıtlarını saklayan yer. Uygulama aynı katılımcı ve etkinlik için
 * kayıt varsa günceller, yoksa ekler (participant_id + event_id tekildir).
 * Kayıtlar tek seferde yazılır: hata olursa hiçbiri yazılmamış olmalı ve
 * fonksiyon hata fırlatmalı. Okuma fonksiyonları okuyamazsa hata fırlatır.
 */
export interface KatilimDeposu {
  kaydet(kayitlar: readonly KatilimKaydi[]): Promise<void>;
  /** Verilen kimliklerden ortak.users'ta bulunanlar. */
  bulunanKatilimcilar(
    kimlikler: readonly string[],
  ): Promise<ReadonlySet<string>>;
  /** Verilen kimliklerden ortak.events'te bulunanlar, kimliğe göre. */
  bulunanEtkinlikler(
    kimlikler: readonly number[],
  ): Promise<ReadonlyMap<number, Etkinlik>>;
}

export type GecerliSatir = { satir: number; veri: KatilimCsvSatiri };

/**
 * Dosyada aynı katılımcı ve etkinlik birden çok satırdaysa ve durumları
 * farklıysa verilen uyarı. Son satır kaydedilir, öncekiler yok sayılır.
 */
export type CsvSatirUyarisi = {
  /** Kaydedilen (son) satır. */
  satir: number;
  /** Aynı katılımcı ve etkinliğin bütün satırları, sıralı. */
  satirlar: number[];
  mesaj: string;
};

export type KaydetmeSonucu =
  | {
      durum: "kaydedildi";
      kaydedilenSayisi: number;
      /** Kaydetmeden önce reddedilen satırlar (E12, E13, E14). */
      reddedilenSatirSayisi: number;
      hatalar: CsvSatirHatasi[];
      uyarilar: CsvSatirUyarisi[];
    }
  | {
      /** Depo okuyamadı ya da yazamadı; hiçbir satır kaydedilmedi. */
      durum: "kayit_hatasi";
      mesaj: string;
    };

export const KAYIT_HATASI_MESAJI =
  "Kayıtlar kaydedilemedi; hiçbir satır kaydedilmedi. Lütfen tekrar deneyin.";

const anahtar = (veri: KatilimCsvSatiri) =>
  `${veri.katilimci_id}|${veri.etkinlik_id}`;

/** [3, 7] → "3. ve 7.", [3, 5, 7] → "3., 5. ve 7." */
function satirListesi(satirlar: readonly number[]): string {
  const yazi = satirlar.map((s) => `${s}.`);
  return yazi.length === 1
    ? yazi[0]
    : `${yazi.slice(0, -1).join(", ")} ve ${yazi.at(-1)}`;
}

/**
 * Aynı katılımcı ve etkinlik dosyada birden çok satırdaysa son satır kalır
 * (PO kararı). Durumlar farklıysa uyarı verilir; hepsi aynıysa kayıt bir kez
 * yazılır ve uyarı verilmez. Kalan satırlar satır sırasıyla döner.
 */
export function tekrarlariBirlestir(satirlar: readonly GecerliSatir[]): {
  tekil: GecerliSatir[];
  uyarilar: CsvSatirUyarisi[];
} {
  const gruplar = new Map<string, GecerliSatir[]>();
  for (const s of satirlar) {
    const grup = gruplar.get(anahtar(s.veri));
    if (grup) grup.push(s);
    else gruplar.set(anahtar(s.veri), [s]);
  }

  const tekil: GecerliSatir[] = [];
  const uyarilar: CsvSatirUyarisi[] = [];
  for (const grup of gruplar.values()) {
    const son = grup.at(-1)!;
    tekil.push(son);
    if (grup.some((s) => s.veri.durum !== son.veri.durum)) {
      const numaralar = grup.map((s) => s.satir);
      uyarilar.push({
        satir: son.satir,
        satirlar: numaralar,
        mesaj: `${satirListesi(numaralar)} satırda aynı katılımcı ve etkinlik var; ${son.satir}. satır kaydedildi.`,
      });
    }
  }
  tekil.sort((a, b) => a.satir - b.satir);
  uyarilar.sort((a, b) => a.satir - b.satir);
  return { tekil, uyarilar };
}

/** Doğrulanmış CSV satırını izleme.attendance kaydına çevirir. */
export function kayitaCevir(
  veri: KatilimCsvSatiri,
  baglam: { etkinlik: Etkinlik; kullaniciId: string; zaman: Date },
): KatilimKaydi {
  return {
    participant_id: veri.katilimci_id,
    event_id: veri.etkinlik_id,
    program_day: istanbulGunu(new Date(baglam.etkinlik.baslangic)),
    status: veri.durum,
    entry_method: "csv",
    schema_version: KATILIM_CSV_SEMA_SURUMU,
    entered_by: baglam.kullaniciId,
    source_updated_at: baglam.zaman.toISOString(),
    is_active: true,
  };
}

function hata(satir: number, alan: string, kod: HataKodu): CsvSatirHatasi {
  return { satir, alan, kod, mesaj: HATA_KODLARI[kod] };
}

/**
 * Satırların katılımcısını ve etkinliğini kontrol eder. Katılımcı
 * ortak.users'ta yoksa E12 (TL kararı, 6 Aralık), etkinlik ortak.events'te
 * yoksa E13, etkinliğin türü katılıma uygun değilse E14. Bir satır en fazla
 * bir hata alır.
 */
export function satirlariKontrolEt(
  satirlar: readonly GecerliSatir[],
  katilimcilar: ReadonlySet<string>,
  etkinlikler: ReadonlyMap<number, Etkinlik>,
): {
  gecenler: Array<GecerliSatir & { etkinlik: Etkinlik }>;
  hatalar: CsvSatirHatasi[];
} {
  const gecenler: Array<GecerliSatir & { etkinlik: Etkinlik }> = [];
  const hatalar: CsvSatirHatasi[] = [];
  for (const s of satirlar) {
    const etkinlik = etkinlikler.get(s.veri.etkinlik_id);
    if (!katilimcilar.has(s.veri.katilimci_id)) {
      hatalar.push(hata(s.satir, "katilimci_id", "E12"));
    } else if (!etkinlik) {
      hatalar.push(hata(s.satir, "etkinlik_id", "E13"));
    } else if (!KATILIM_ETKINLIK_TURLERI.has(etkinlik.tur)) {
      hatalar.push(hata(s.satir, "etkinlik_id", "E14"));
    } else {
      gecenler.push({ ...s, etkinlik });
    }
  }
  return { gecenler, hatalar };
}

/**
 * Geçerli satırları kaydeder. Dosyada tekrar eden katılımcı + etkinlik
 * birleştirilir (son satır), katılımcısı ya da etkinliği uygun olmayan
 * satırlar reddedilir, kalanlar tek seferde depoya yazılır. Kaydedilecek
 * satır yoksa depoya yazılmaz.
 */
export async function katilimlariKaydet(girdi: {
  gecerliSatirlar: readonly GecerliSatir[];
  kullaniciId: string;
  depo: KatilimDeposu;
  simdi?: () => Date;
}): Promise<KaydetmeSonucu> {
  const { tekil, uyarilar } = tekrarlariBirlestir(girdi.gecerliSatirlar);
  const zaman = (girdi.simdi ?? (() => new Date()))();

  let kontrol: ReturnType<typeof satirlariKontrolEt> = {
    gecenler: [],
    hatalar: [],
  };
  try {
    if (tekil.length > 0) {
      const [katilimcilar, etkinlikler] = await Promise.all([
        girdi.depo.bulunanKatilimcilar([
          ...new Set(tekil.map((s) => s.veri.katilimci_id)),
        ]),
        girdi.depo.bulunanEtkinlikler([
          ...new Set(tekil.map((s) => s.veri.etkinlik_id)),
        ]),
      ]);
      kontrol = satirlariKontrolEt(tekil, katilimcilar, etkinlikler);
    }
    if (kontrol.gecenler.length > 0) {
      await girdi.depo.kaydet(
        kontrol.gecenler.map(({ veri, etkinlik }) =>
          kayitaCevir(veri, {
            etkinlik,
            kullaniciId: girdi.kullaniciId,
            zaman,
          }),
        ),
      );
    }
  } catch {
    return { durum: "kayit_hatasi", mesaj: KAYIT_HATASI_MESAJI };
  }

  return {
    durum: "kaydedildi",
    kaydedilenSayisi: kontrol.gecenler.length,
    reddedilenSatirSayisi: kontrol.hatalar.length,
    hatalar: kontrol.hatalar,
    uyarilar,
  };
}

/** Yükleme ekranının gördüğü sonuç: doğrulama ve kaydetme birlikte. */
export type CsvYuklemeSonucu =
  | Exclude<YuklemeSonucu, { durum: "tamamlandi" }>
  | {
      durum: "kaydedildi";
      kaydedilenSayisi: number;
      /** Doğrulamada ve kaydetmeden önceki kontrollerde reddedilen satırlar. */
      reddedilenSatirSayisi: number;
      /** Satır numarasına göre sıralı. */
      hatalar: CsvSatirHatasi[];
      /** Dosyada tekrar eden katılımcı + etkinlik; satır sırasıyla. */
      uyarilar: CsvSatirUyarisi[];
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
 * hatalarıyla kaydetme öncesi hatalar birleştirilir.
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
    uyarilar: kayit.uyarilar,
  };
}
