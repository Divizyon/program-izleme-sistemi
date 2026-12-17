// Raporlar · aylık rapor ve sprint özeti dosyaları · E9-T05
// (US-9.1.3, US-9.2.3; dosya kısmı US-9.1.4)
//
// Saf kısım: dosyanın içeriği, biçimden bağımsız. Excel ve PDF aynı modelden
// yazılır; bu yüzden ikisi aynı üst bilgiyi, aynı satırları ve aynı değerleri
// taşır. Kuralın yazılı hali docs/kurallar/rapor-dosyasi.md'de.
//
//   - Aylık dosyada yalnız seçilen göstergeler: ad, değer, birim, kaynak
//     görünüm ve ay. Değeri olmayan gösterge "Veri yok" (E9-T01 kuralı; metin
//     çağırandan hazır gelir).
//   - Sprint dosyasında ekrandaki özetin bütün bölümleri ve her ekip için
//     ayrı satır: planlanan, tamamlanan, bekleyen.
//   - Üst bilgi: program adı, rapor türü, ay (ya da sprint adı ve tarih
//     aralığı), alınma tarihi ve saati (Europe/Istanbul), verinin son
//     güncellenme zamanı, raporu alan Direktör.
//   - "Ay tamamlanmadı", "Sprint devam ediyor" ve veri olmayan göstergeler
//     uyarısı dosyada raporun başında (notlar).
//   - Dosya adı rapor türünü ve ayı (ya da sprint adını) taşır.
//   - Kişi adı yok: raporu alan Direktör dışında hiçbir alan kişi taşımaz.

import { formatGun, formatTarihSaat } from "@/lib/tarih";

export type RaporTuru = "aylik" | "sprint";

export const RAPOR_TURU_ADLARI: Record<RaporTuru, string> = {
  aylik: "Aylık gösterge raporu",
  sprint: "Sprint özeti",
};

export type DosyaBicimi = "xlsx" | "pdf";

export const DOSYA_BICIMI_ADLARI: Record<DosyaBicimi, string> = {
  xlsx: "Excel",
  pdf: "PDF",
};

/** Bilinmeyen değer metni (ör. verinin son güncellenme zamanı yoksa). */
export const BILINMIYOR = "bilinmiyor";

/** Üst bilgide görünen ay ya da sprint. */
export type RaporDonemi =
  | {
      tur: "ay";
      /** "2026-12" */
      ay: string;
      /** "Aralık 2026" */
      ad: string;
    }
  | {
      tur: "sprint";
      /** "Sprint 4" */
      ad: string;
      /** "YYYY-AA-GG" (Europe/Istanbul) */
      baslangic: string;
      bitis: string;
    };

export interface UstBilgiGirdisi {
  programAdi: string;
  donem: RaporDonemi;
  /** Raporun alındığı an. */
  alinmaAni: Date;
  /** Kaynakların son güncellenme zamanı (E9-T01 · verinin tarihi). */
  veriGuncellenme: Date | null;
  /** Raporu alan Direktör; dosyadaki tek kişi adı. */
  direktorAdi: string;
}

/** Bir tablo: başlık satırı ve satırlar; hücreler metin. */
export interface RaporTablosu {
  baslik: string;
  sutunlar: string[];
  satirlar: string[][];
}

/** Biçimden bağımsız dosya içeriği. */
export interface RaporDosyasi {
  tur: RaporTuru;
  /** Uzantısız dosya adı: "aylik-gosterge-raporu-2026-12". */
  dosyaAdi: string;
  /** "Aylık gösterge raporu · Aralık 2026" */
  baslik: string;
  /** Etiket–değer çiftleri, sırayla. */
  ustBilgi: Array<[string, string]>;
  /** Raporun başındaki notlar ("Ay tamamlanmadı · …", veri yok uyarısı). */
  notlar: string[];
  tablolar: RaporTablosu[];
}

function donemMetni(donem: RaporDonemi): string {
  return donem.tur === "ay"
    ? donem.ad
    : `${donem.ad} (${formatGun(donem.baslangic)} – ${formatGun(donem.bitis)})`;
}

function ustBilgi(tur: RaporTuru, g: UstBilgiGirdisi): Array<[string, string]> {
  return [
    ["Program", g.programAdi],
    ["Rapor türü", RAPOR_TURU_ADLARI[tur]],
    g.donem.tur === "ay" ? ["Ay", g.donem.ad] : ["Sprint", donemMetni(g.donem)],
    ["Alınma tarihi ve saati", formatTarihSaat(g.alinmaAni)],
    [
      "Verinin son güncellenme zamanı",
      g.veriGuncellenme ? formatTarihSaat(g.veriGuncellenme) : BILINMIYOR,
    ],
    ["Raporu alan", g.direktorAdi],
  ];
}

const TR_HARFLER: Record<string, string> = {
  ç: "c",
  ğ: "g",
  ı: "i",
  ö: "o",
  ş: "s",
  ü: "u",
};

/** Dosya adında güvenli parça: küçük harf, Türkçe harfler sadeleşir, tire. */
export function dosyaAdiParcasi(metin: string): string {
  return metin
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (h) => TR_HARFLER[h] ?? h)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** "aylik-gosterge-raporu-2026-12" ya da "sprint-ozeti-sprint-4". */
export function raporDosyaAdi(tur: RaporTuru, donem: RaporDonemi): string {
  const donemParcasi =
    donem.tur === "ay" ? donem.ay : dosyaAdiParcasi(donem.ad);
  return `${dosyaAdiParcasi(RAPOR_TURU_ADLARI[tur])}-${donemParcasi || "rapor"}`;
}

/** Uzantılı dosya adı. */
export function tamDosyaAdi(dosya: RaporDosyasi, bicim: DosyaBicimi): string {
  return `${dosya.dosyaAdi}.${bicim}`;
}

export interface AylikGosterge {
  ad: string;
  /** Biçimlenmiş değer; verisi yoksa "Veri yok" (E9-T01 · gostergeMetni). */
  deger: string;
  /** "%", "adet", "saat"; birimsizse boş. */
  birim: string;
  /** Kaynak görünüm: "gunluk.pizle_gunluk_katilim_v1". */
  kaynak: string;
  /** Değerin nereden alındığı (ör. sprint adı); yoksa boş. */
  aciklama: string;
  /** Önceki aya göre değişim (E8); değişimi olmayan göstergede boş. */
  degisim: string;
}

export interface AylikRaporGirdisi {
  ustBilgi: UstBilgiGirdisi & { donem: Extract<RaporDonemi, { tur: "ay" }> };
  /** Yalnız seçilen göstergeler, ekrandaki sırayla. */
  gostergeler: readonly AylikGosterge[];
  /** E9-T01 notları: "Ay tamamlanmadı · Verinin tarihi: …", veri yok uyarısı. */
  notlar: readonly string[];
}

export const AYLIK_SUTUNLAR = [
  "Gösterge",
  "Değer",
  "Birim",
  "Açıklama",
  "Önceki aya göre",
  "Kaynak",
  "Ay",
];

/** Aylık gösterge raporunun dosyası. Seçilen gösterge yoksa hata verir. */
export function aylikRaporDosyasi(g: AylikRaporGirdisi): RaporDosyasi {
  if (g.gostergeler.length === 0) {
    throw new Error("Rapor için en az bir gösterge seçilmeli");
  }
  const { donem } = g.ustBilgi;
  return {
    tur: "aylik",
    dosyaAdi: raporDosyaAdi("aylik", donem),
    baslik: `${RAPOR_TURU_ADLARI.aylik} · ${donem.ad}`,
    ustBilgi: ustBilgi("aylik", g.ustBilgi),
    notlar: [...g.notlar],
    tablolar: [
      {
        baslik: "Göstergeler",
        sutunlar: AYLIK_SUTUNLAR,
        satirlar: g.gostergeler.map((x) => [
          x.ad,
          x.deger,
          x.birim,
          x.aciklama,
          x.degisim,
          x.kaynak,
          donem.ad,
        ]),
      },
    ],
  };
}

export interface SprintOzetiBolumu {
  baslik: string;
  /** Etiket–değer satırları: ["Planlanan iş", "42"]. */
  satirlar: ReadonlyArray<readonly [string, string]>;
}

export interface EkipSatiri {
  ekip: string;
  planlanan: string;
  tamamlanan: string;
  bekleyen: string;
}

export interface SprintOzetiGirdisi {
  ustBilgi: UstBilgiGirdisi & {
    donem: Extract<RaporDonemi, { tur: "sprint" }>;
  };
  /** Ekrandaki özetin bütün bölümleri, sırayla. */
  bolumler: readonly SprintOzetiBolumu[];
  ekipler: readonly EkipSatiri[];
  /** E9-T01 notları: "Sprint devam ediyor · Verinin tarihi: …". */
  notlar: readonly string[];
}

export const EKIP_SUTUNLARI = ["Ekip", "Planlanan", "Tamamlanan", "Bekleyen"];

/** Sprint özetinin dosyası: bölümler, sonra ekip kırılımı. */
export function sprintOzetiDosyasi(g: SprintOzetiGirdisi): RaporDosyasi {
  const { donem } = g.ustBilgi;
  return {
    tur: "sprint",
    dosyaAdi: raporDosyaAdi("sprint", donem),
    baslik: `${RAPOR_TURU_ADLARI.sprint} · ${donem.ad}`,
    ustBilgi: ustBilgi("sprint", g.ustBilgi),
    notlar: [...g.notlar],
    tablolar: [
      ...g.bolumler.map((b) => ({
        baslik: b.baslik,
        sutunlar: ["Gösterge", "Değer"],
        satirlar: b.satirlar.map(([etiket, deger]) => [etiket, deger]),
      })),
      {
        baslik: "Ekip kırılımı",
        sutunlar: EKIP_SUTUNLARI,
        satirlar: g.ekipler.map((e) => [
          e.ekip,
          e.planlanan,
          e.tamamlanan,
          e.bekleyen,
        ]),
      },
    ],
  };
}
