import { gunEkle, istanbulGunu, type Gun, type KayitDurumu } from "@/lib/devam";

// Etkinlik başına kayıt, katılım ve katılım oranı · T10.3
// (US-10.2.1: AC-1–7, 10–12 · US-10.2.3: AC-1–6)
//
// Saf kurallar. Sayılar T10.1'in tek okumasından (etkinlikVerisiniOku) gelir;
// burada kişi düzeyinde veri tutulmaz, yalnızca sayılar çıkar. T10.4 (düşük
// katılım) aynı `KatilimSayilari` değerlerini kullanır.

export const KATILIM_METINLERI = {
  kayitOlan: "Kayıt olan",
  etkinlikKatilimi: "Etkinlik katılımı",
  oran: "Etkinlik katılımı oranı",
  kayitYok: "Kayıt yok",
  lumaYok: "Etkinlik verisi henüz alınmadı: Luma kayıtları",
  gerceklesmedi: "Etkinlik henüz gerçekleşmedi",
  kesinlesmedi:
    "Katılım oranı etkinliğin ertesi günü 23:59'dan sonra hesaplanır",
  eslesmedi: (n: number) => `${n} kayıt eşleşmedi`,
  eslesmeyenlereGit: "Eşleşmeyen kayıtları gör",
} as const;

/** Eşleşmeyen Günlük katılımcıları listesi (T-17.2). */
export const ESLESMEYEN_KAYITLAR_ADRESI =
  "/eslesmeyen-kayitlar?kaynak=gunluk&alan=participant";

/** Katılan sayılan durumlar: Katıldı ve Online (E2 ile aynı). */
const KATILAN_DURUMLAR: ReadonlySet<KayitDurumu> = new Set([
  "attended",
  "online",
]);

/** Bir etkinliğin Günlük'ten gelen sayıları (kişi bilgisi yok). */
export interface EtkinlikKatilimi {
  /** Katıldı ya da Online olan eşleşmiş kişi sayısı; kişi bir kez sayılır. */
  katilan: number;
  /** Ortak katılımcı listesinde karşılığı olmayan kişi sayısı. */
  eslesmeyen: number;
  /**
   * Katılan başına, kişinin etkinlik günündeki ekibi (ortak.squads.id);
   * bilinmiyorsa null. Uzunluğu `katilan`'a eşittir. Kişi kimliği yoktur;
   * E10-T05'in ekip kırılımı için.
   */
  katilanEkipleri: (string | null)[];
}

export const BOS_KATILIM: EtkinlikKatilimi = {
  katilan: 0,
  eslesmeyen: 0,
  katilanEkipleri: [],
};

/** Günlük'ün bir katılım kaydı; `kisiId` görünümdeki user_id. */
export interface KatilimKaydi {
  etkinlikId: string;
  kisiId: string;
  /** Ortak katılımcı listesiyle eşleşti mi (T-17.1). */
  eslesti: boolean;
  durum: KayitDurumu;
  /** Kişinin etkinlik günündeki ekibi (Günlük squad_id); yoksa null. */
  ekipId?: string | null;
}

/**
 * @deprecated 21 Aralık: hesap divizyon-veri'de (izleme.gunluk_*). Ekranlar çağırmaz; kaldırma kararı Selçuk'ta.
 *
 * Etkinlik başına katılan ve eşleşmeyen sayısı.
 * - Katılan = Katıldı + Online; Mazeretli ve Katılmadı sayılmaz.
 * - Aynı kişinin aynı etkinlikteki birden çok kaydı bir kez sayılır; ekibi
 *   ilk bilinen kaydından alınır.
 * - Eşleşmeyen kayıt katılana girmez, ayrıca sayılır.
 */
export function etkinlikKatilimlari(
  kayitlar: readonly KatilimKaydi[],
): Map<string, EtkinlikKatilimi> {
  /** etkinlik → kişi → ekip */
  const katilan = new Map<string, Map<string, string | null>>();
  const eslesmeyen = new Map<string, Set<string>>();
  for (const k of kayitlar) {
    if (!k.eslesti) {
      let s = eslesmeyen.get(k.etkinlikId);
      if (!s) eslesmeyen.set(k.etkinlikId, (s = new Set()));
      s.add(k.kisiId);
    } else if (KATILAN_DURUMLAR.has(k.durum)) {
      let m = katilan.get(k.etkinlikId);
      if (!m) katilan.set(k.etkinlikId, (m = new Map()));
      if (m.get(k.kisiId) == null) m.set(k.kisiId, k.ekipId ?? null);
    }
  }
  const sonuc = new Map<string, EtkinlikKatilimi>();
  for (const id of new Set([...katilan.keys(), ...eslesmeyen.keys()])) {
    const kisiler = katilan.get(id);
    sonuc.set(id, {
      katilan: kisiler?.size ?? 0,
      eslesmeyen: eslesmeyen.get(id)?.size ?? 0,
      katilanEkipleri: kisiler ? [...kisiler.values()] : [],
    });
  }
  return sonuc;
}

/**
 * Katılım verisi kesinleşti mi: etkinliğin ertesi günü 23:59'a kadar (Türkiye
 * saati) Online ve Mazeretli işaretleri tamamlanır; ertesi günün ertesinde
 * kesinleşmiş sayılır.
 */
export function katilimKesinlesti(gun: Gun, simdi: Date): boolean {
  return istanbulGunu(simdi) > gunEkle(gun, 1);
}

/**
 * T10.3 ve T10.4'ün ortak değerleri. `null`: o değer bu etkinlikte yok
 * (henüz gerçekleşmedi, sprint etkinliği, kayıt bilinmiyor ya da yok).
 */
export interface KatilimSayilari {
  katilan: number | null;
  kayit: number | null;
  /** Bir ondalıklı yüzde; yalnızca kesinleşmiş, kaydı olan, sprint dışı etkinlikte. */
  oran: number | null;
  kesinlesti: boolean;
}

/** Luma kayıt bilgisi, adlar olmadan (tarayıcıya giden hali). */
export type KayitSayisi =
  | { durum: "var"; sayi: number }
  | { durum: "kayit_yok" }
  | { durum: "bilinmiyor" };

export interface KatilimGirdisi {
  gun: Gun;
  /** Planlanan bitiş geçti mi (T10.2 etkinlik durumu). */
  gerceklesti: boolean;
  /** Teknik Atölye: yalnızca katılan sayısı. */
  sprint: boolean;
  kayit: KayitSayisi;
  /** Günlük'te katılım kaydı yoksa null: katılan "Kayıt yok", oran yok. */
  katilim: EtkinlikKatilimi | null;
}

/** Ekranın göstereceği alanlar; metinler KATILIM_METINLERI'nden. */
export interface KatilimGorunumu {
  sayilar: KatilimSayilari;
  /** Sprint etkinliğinde gösterilmez. */
  kayit: KayitSayisi | null;
  katilan:
    | { durum: "sayi"; sayi: number }
    | { durum: "gerceklesmedi" }
    | { durum: "kayit_yok" };
  /** Gerçekleşmemiş ve sprint etkinliğinde gösterilmez. */
  oran:
    | { durum: "yuzde"; yuzde: number }
    | { durum: "kesinlesmedi" }
    | { durum: "kayit_yok" }
    | { durum: "bilinmiyor" }
    | null;
  /** 0 ise uyarı gösterilmez. */
  eslesmeyen: number;
}

/**
 * Oranın ekrandaki değeri: bir ondalık (#205, PO kararı 13 Aralık 2026).
 * Düşük katılım karşılaştırması bu değerle değil, yuvarlanmamış oranla yapılır.
 */
export function birOndalik(yuzde: number): number {
  return Math.round(yuzde * 10) / 10;
}

const YUZDE_BICIMI = new Intl.NumberFormat("tr-TR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** "%19,6"; tam sayı da bir ondalıkla yazılır: "%20,0". */
export function yuzdeMetni(yuzde: number): string {
  return `%${YUZDE_BICIMI.format(yuzde)}`;
}

/** Kayıt sayısı 0 olan Luma etkinliği de "Kayıt yok" sayılır. */
function kayitSayisi(k: KayitSayisi): number | null {
  return k.durum === "var" && k.sayi > 0 ? k.sayi : null;
}

export function katilimGorunumu(
  g: KatilimGirdisi,
  simdi: Date,
): KatilimGorunumu {
  const kesinlesti = g.gerceklesti && katilimKesinlesti(g.gun, simdi);
  const kayit: KayitSayisi | null = g.sprint
    ? null
    : g.kayit.durum === "var" && g.kayit.sayi === 0
      ? { durum: "kayit_yok" }
      : g.kayit;
  const kayitSayi = g.sprint ? null : kayitSayisi(g.kayit);

  if (!g.gerceklesti || g.katilim === null) {
    return {
      sayilar: { katilan: null, kayit: kayitSayi, oran: null, kesinlesti },
      kayit,
      katilan: { durum: g.gerceklesti ? "kayit_yok" : "gerceklesmedi" },
      oran: null,
      eslesmeyen: 0,
    };
  }

  const katilan = g.katilim.katilan;
  let oran: KatilimGorunumu["oran"] = null;
  let oranSayi: number | null = null;
  if (!g.sprint) {
    if (kayit?.durum === "bilinmiyor") oran = { durum: "bilinmiyor" };
    else if (kayitSayi === null) oran = { durum: "kayit_yok" };
    else if (!kesinlesti) oran = { durum: "kesinlesmedi" };
    else {
      oranSayi = birOndalik((katilan / kayitSayi) * 100);
      oran = { durum: "yuzde", yuzde: oranSayi };
    }
  }

  return {
    sayilar: { katilan, kayit: kayitSayi, oran: oranSayi, kesinlesti },
    kayit,
    katilan: { durum: "sayi", sayi: katilan },
    oran,
    eslesmeyen: g.katilim.eslesmeyen,
  };
}
