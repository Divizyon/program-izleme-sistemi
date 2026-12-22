import { z } from "zod";

// Luma kayıtları · E10-T06 (T10.1 ve T10.3'ün Luma kısmı)
//
// Luma'nın API'si yok: Direktörlük etkinliğin kayıt listesini Luma'dan CSV
// olarak indirir, "İçe aktar" ile yükler ve etkinliği ortak.events'ten seçer
// (PO, 13–14 Aralık). Kayıtlar divizyon-veri'de izleme.luma_registrations'a
// kopyalanır (yalnız service_role); bu dosya saf mantıktır:
//   - CSV'yi ayrıştırır ve satırları Zod ile doğrular (geçersiz satır diğerlerini
//     engellemez, satır numarası ve nedeniyle raporlanır),
//   - okunan kayıtları etkinlik başına toplar.
// Kayıt olan = yalnız onaylı (approved); diğerleri saklanır, sayılmaz.
// Katılan Dijital Günlük'ten gelir; Luma check-in yalnız saklanır.

/** import_log'da Luma'nın kaynak adı. */
export const LUMA_KAYNAGI = "luma";

/** Sayılan tek kayıt durumu (Luma: approved). */
export const ONAYLI_DURUM = "approved";

/**
 * Dosya boyutu sınırı. Bir etkinliğin dışa aktarımı birkaç on KB'dir;
 * Server Action gövdesi de varsayılan olarak 1 MB ile sınırlı.
 */
export const LUMA_CSV_EN_BUYUK_BAYT = 512 * 1024;
export const LUMA_CSV_EN_COK_SATIR = 5000;

/** Saklanan sütunlar ve etkinlik kimliğinin okunduğu qr_code_url; başlıkta olmalı. */
export const LUMA_CSV_GEREKLI_SUTUNLAR = [
  "guest_id",
  "name",
  "first_name",
  "last_name",
  "email",
  "created_at",
  "approval_status",
  "checked_in_at",
  "qr_code_url",
  "ticket_name",
] as const;

/** Luma etkinlik kimliği; CSV'de qr_code_url içinde (…/check-in/evt-XyZ?pk=…). */
const EVT = /\b(evt-[A-Za-z0-9]+)/;

/**
 * RFC 4180 CSV: tırnaklı alan, alan içinde virgül, satır sonu ve "" kaçışı.
 * Baştaki BOM atılır; tamamen boş satırlar atlanır. Her satırın dosyadaki
 * (1'den başlayan) satır numarası da döner.
 */
export function csvSatirlari(
  metin: string,
): { satir: number; hucreler: string[] }[] {
  const sonuc: { satir: number; hucreler: string[] }[] = [];
  let hucreler: string[] = [];
  let hucre = "";
  let tirnakta = false;
  let satirNo = 1;
  let baslangicSatiri = 1;
  const bitir = () => {
    hucreler.push(hucre);
    if (hucreler.length > 1 || hucreler[0] !== "") {
      sonuc.push({ satir: baslangicSatiri, hucreler });
    }
    hucreler = [];
    hucre = "";
  };
  const t = metin.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (tirnakta) {
      if (c === '"' && t[i + 1] === '"') {
        hucre += '"';
        i++;
      } else if (c === '"') {
        tirnakta = false;
      } else {
        if (c === "\n") satirNo++;
        hucre += c;
      }
    } else if (c === '"') {
      tirnakta = true;
    } else if (c === ",") {
      hucreler.push(hucre);
      hucre = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      bitir();
      satirNo++;
      baslangicSatiri = satirNo;
    } else {
      hucre += c;
    }
  }
  if (hucre !== "" || hucreler.length > 0) bitir();
  return sonuc;
}

const bosaNull = (d: unknown) =>
  typeof d === "string" ? (d.trim() === "" ? null : d.trim()) : (d ?? null);
const zorunlu = z.preprocess(bosaNull, z.string());
const secimli = z.preprocess(bosaNull, z.string().nullable());
const an = z.preprocess(bosaNull, z.iso.datetime({ offset: true }).nullable());

const lumaCsvSatirSemasi = z.object({
  guest_id: zorunlu,
  name: secimli,
  first_name: secimli,
  last_name: secimli,
  email: z.preprocess(bosaNull, z.email().nullable()),
  created_at: an,
  approval_status: zorunlu,
  checked_in_at: an,
  qr_code_url: secimli,
  ticket_name: secimli,
});

/** izleme.import_luma_registrations'ın p_rows satırı (saklanan alanlar). */
export interface LumaKayitSatiri {
  guest_id: string;
  name: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  registered_at: string | null;
  approval_status: string;
  checked_in_at: string | null;
  ticket_name: string | null;
}

/** Reddedilen satır: dosyadaki satır numarası ve neden (kişisel veri yok). */
export interface SatirHatasi {
  satir: number;
  neden: string;
}

export type LumaCsvSonucu =
  /** Dosya bütünüyle reddedildi; hiçbir satır alınmaz. */
  | { durum: "gecersiz"; neden: string; satirSayisi: number }
  | {
      durum: "tamam";
      lumaEtkinlikId: string;
      satirlar: LumaKayitSatiri[];
      reddedilenler: SatirHatasi[];
    };

/**
 * Luma CSV'sini ayrıştırır. Dosya şu durumlarda bütünüyle reddedilir: boş,
 * gerekli sütun eksik, satır sınırı aşıldı, geçerli satır yok ya da satırlar
 * birden çok Luma etkinliği taşıyor (PO: bütün satırlar aynı evt kimliğini
 * taşımalı). Satır düzeyindeki hata (boş guest_id, bozuk e-posta ya da tarih,
 * evt kimliği yok, tekrar eden guest_id) yalnız o satırı reddeder.
 */
export function lumaCsvAyristir(metin: string): LumaCsvSonucu {
  const [baslik, ...govde] = csvSatirlari(metin);
  if (!baslik)
    return { durum: "gecersiz", neden: "Dosya boş.", satirSayisi: 0 };
  const sutunlar = baslik.hucreler.map((h) => h.trim());
  const eksik = LUMA_CSV_GEREKLI_SUTUNLAR.filter((s) => !sutunlar.includes(s));
  if (eksik.length > 0) {
    return {
      durum: "gecersiz",
      neden: `Luma kayıt dosyası değil; eksik sütun: ${eksik.join(", ")}.`,
      satirSayisi: govde.length,
    };
  }
  if (govde.length > LUMA_CSV_EN_COK_SATIR) {
    return {
      durum: "gecersiz",
      neden: `Dosyada en çok ${LUMA_CSV_EN_COK_SATIR} kayıt olabilir.`,
      satirSayisi: govde.length,
    };
  }

  const satirlar: LumaKayitSatiri[] = [];
  const reddedilenler: SatirHatasi[] = [];
  const evtler = new Set<string>();
  const gorulen = new Set<string>();
  for (const { satir, hucreler } of govde) {
    if (hucreler.length !== sutunlar.length) {
      reddedilenler.push({ satir, neden: "Sütun sayısı başlıkla uyuşmuyor." });
      continue;
    }
    const ham = Object.fromEntries(sutunlar.map((s, i) => [s, hucreler[i]]));
    const sonuc = lumaCsvSatirSemasi.safeParse(ham);
    if (!sonuc.success) {
      const alanlar = [
        ...new Set(sonuc.error.issues.map((h) => String(h.path[0]))),
      ];
      reddedilenler.push({
        satir,
        neden: `Geçersiz ya da boş alan: ${alanlar.join(", ")}.`,
      });
      continue;
    }
    const d = sonuc.data;
    const evt = d.qr_code_url?.match(EVT)?.[1];
    if (!evt) {
      reddedilenler.push({
        satir,
        neden: "qr_code_url'de Luma etkinlik kimliği (evt-…) yok.",
      });
      continue;
    }
    if (gorulen.has(d.guest_id)) {
      reddedilenler.push({ satir, neden: "guest_id dosyada tekrar ediyor." });
      continue;
    }
    gorulen.add(d.guest_id);
    evtler.add(evt);
    satirlar.push({
      guest_id: d.guest_id,
      name: d.name,
      first_name: d.first_name,
      last_name: d.last_name,
      email: d.email,
      registered_at: d.created_at,
      approval_status: d.approval_status,
      checked_in_at: d.checked_in_at,
      ticket_name: d.ticket_name,
    });
  }

  if (evtler.size > 1) {
    return {
      durum: "gecersiz",
      neden:
        "Dosyada birden fazla Luma etkinliği var; her dosya tek etkinliğin kayıtları olmalı.",
      satirSayisi: govde.length,
    };
  }
  const [lumaEtkinlikId] = evtler;
  if (!lumaEtkinlikId) {
    return {
      durum: "gecersiz",
      neden: "Dosyada geçerli kayıt yok.",
      satirSayisi: govde.length,
    };
  }
  return { durum: "tamam", lumaEtkinlikId, satirlar, reddedilenler };
}

/* ------------------------------------------------------------- Okuma */

/** izleme.luma_events satırı. */
export interface LumaBaglantisi {
  luma_event_id: string;
  event_id: number;
}

/** izleme.luma_registrations'ın okunan alanları (yalnız onaylılar okunur). */
export interface OkunanLumaKaydi {
  luma_event_id: string;
  name: string | null;
  first_name: string | null;
  last_name: string | null;
  approval_status: string;
  user_id: string | null;
}

/** Bir etkinliğin onaylı Luma kayıtları. */
export interface LumaKayitlari {
  sayi: number;
  /** Kayıt olanların adları, Türkçe alfabe sırasıyla; adı olmayan sayılır ama listede yok. */
  adlar: string[];
  /** E-postayla eşleşen kayıt olanların ortak.users kimlikleri. */
  kullaniciIdleri: string[];
  /** E-postası eşleşmeyen kayıt olanların adları (ayrı "Eşleşmedi" grubu). */
  eslesmeyenAdlar: string[];
}

const tr = new Intl.Collator("tr", { sensitivity: "base" });

export function lumaKisiAdi(
  k: Pick<OkunanLumaKaydi, "name" | "first_name" | "last_name">,
): string | null {
  const ad = k.name?.trim();
  if (ad) return ad;
  const parcalar = [k.first_name, k.last_name]
    .map((p) => p?.trim())
    .filter((p): p is string => Boolean(p));
  return parcalar.length > 0 ? parcalar.join(" ") : null;
}

/**
 * @deprecated 22 Aralık: hesap divizyon-veri'de (izleme.luma_*). Ekranlar
 * çağırmaz; kaldırma kararı Selçuk'ta.
 *
 * Kayıtları etkinlik başına toplar: anahtar ortak.events kimliği (metin).
 * Dosyası yüklenmiş her etkinlik sonuçta yer alır; onaylı kaydı yoksa sayısı
 * 0'dır (ekranda "Kayıt yok"). Onaylı olmayan kayıt sayılmaz.
 */
export function lumaKayitlariniTopla(
  baglantilar: readonly LumaBaglantisi[],
  kayitlar: readonly OkunanLumaKaydi[],
): Map<string, LumaKayitlari> {
  const etkinligi = new Map(
    baglantilar.map((b) => [b.luma_event_id, String(b.event_id)]),
  );
  const sonuc = new Map<string, LumaKayitlari>();
  for (const id of etkinligi.values()) {
    sonuc.set(id, {
      sayi: 0,
      adlar: [],
      kullaniciIdleri: [],
      eslesmeyenAdlar: [],
    });
  }
  for (const k of kayitlar) {
    if (k.approval_status !== ONAYLI_DURUM) continue;
    const id = etkinligi.get(k.luma_event_id);
    const toplam = id === undefined ? undefined : sonuc.get(id);
    if (!toplam) continue;
    toplam.sayi += 1;
    const ad = lumaKisiAdi(k);
    if (ad) toplam.adlar.push(ad);
    if (k.user_id) toplam.kullaniciIdleri.push(k.user_id);
    else if (ad) toplam.eslesmeyenAdlar.push(ad);
  }
  for (const t of sonuc.values()) {
    t.adlar.sort(tr.compare);
    t.eslesmeyenAdlar.sort(tr.compare);
  }
  return sonuc;
}

/** Etkinlik başına onaylı kayıt sayısı (izleme.luma_etkinlik_sayilari). */
export type LumaSayiSonucu =
  /** Okuma başarısız; ekran uyarı gösterir, son başarılı veri kalır. */
  | { durum: "hata" }
  | {
      durum: "tamam";
      /** ortak.events kimliği → sayı; dosyası yüklenmemiş etkinlik yok ("Kayıt yok"). */
      sayilar: ReadonlyMap<string, number>;
    };

const etkinlikKayitlariSemasi = z
  .object({
    kayit: z.number().int().nonnegative(),
    adlar: z.array(z.string()),
    kullanici_idleri: z.array(z.string()),
    eslesmeyen_adlar: z.array(z.string()),
  })
  .nullable();

/** izleme.luma_etkinlik_kayitlari'nın sonucu, Türkçe alfabe sırasıyla; bağlantı yoksa null. */
export function lumaEtkinlikKayitlari(ham: unknown): LumaKayitlari | null {
  const k = etkinlikKayitlariSemasi.parse(ham);
  return (
    k && {
      sayi: k.kayit,
      adlar: k.adlar.sort(tr.compare),
      kullaniciIdleri: k.kullanici_idleri,
      eslesmeyenAdlar: k.eslesmeyen_adlar.sort(tr.compare),
    }
  );
}

/** Okumanın dış işleri; server-only depoda gerçeklenir (lib/supabase/luma-deposu.ts). */
export interface LumaOkumaBagimliliklari {
  baglantilariOku(): Promise<readonly LumaBaglantisi[]>;
  /** Onaylı kayıtlar. */
  kayitlariOku(): Promise<readonly OkunanLumaKaydi[]>;
}

export type LumaOkumaSonucu =
  /** Okuma başarısız; ekran uyarı gösterir, son başarılı veri kalır. */
  | { durum: "hata" }
  | {
      durum: "tamam";
      /** ortak.events kimliği → kayıtlar; dosyası yüklenmemiş etkinlik yok ("Kayıt yok"). */
      kayitlar: Map<string, LumaKayitlari>;
    };

/**
 * Okuma hatasını sunucu log'una yazar: yalnızca aşama ve mesaj; kayıt ya da
 * kişi adı yazılmaz.
 */
export function lumaHatasiniKaydet(asama: string, hata: unknown): void {
  const mesaj = hata instanceof Error ? hata.message : String(hata);
  console.error("[luma] okuma hatası", { asama, mesaj });
}

/**
 * @deprecated 22 Aralık: ham satır okur; ekranlar lumaSayilariniOku kullanır.
 *
 * Luma kayıtlarını okur. Kendi tablomuzdan okunduğu için okuma import_log'a
 * yazılmaz: Luma'nın "son güncellemesi" son CSV aktarımıdır.
 */
export async function lumaKayitlariniOku(
  b: LumaOkumaBagimliliklari,
): Promise<LumaOkumaSonucu> {
  try {
    const [baglantilar, kayitlar] = await Promise.all([
      b.baglantilariOku(),
      b.kayitlariOku(),
    ]);
    return {
      durum: "tamam",
      kayitlar: lumaKayitlariniTopla(baglantilar, kayitlar),
    };
  } catch (hata) {
    lumaHatasiniKaydet("okuma", hata);
    return { durum: "hata" };
  }
}
