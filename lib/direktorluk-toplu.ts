// Direktörlük toplu katılım görünümü · T-23.1
//
// US-23: Direktörlük, bireysel katılımcı verisine girmeden program geneli
// ortalama devamı ve squad bazlı toplu oranları görür (Kural 6).
// Squad, US-20'deki ekiptir; kodda repodaki diğer kurallar gibi "ekip" denir.
// Kuralın yazılı hali docs/kurallar/direktorluk-toplu-gorunum.md'de.
//
// Veri, kişi bilgisi içermeyen ayrı bir görünümden okunur: her satır bir
// ekibin toplamıdır (ekip, Katıldı toplamı, payda toplamı). Bu dosya
//   1. görünümden gelen satırı sıkı şemayla doğrular: kişiye ait bir alan
//      (ad, kimlik, kişi bazlı sayı ya da uyarı) gelirse satır reddedilir;
//   2. program geneli ortalamayı ve ekip oranlarını ortak devam kuralıyla
//      (lib/devam.ts) hesaplar;
//   3. görünümün hesaplaması gereken ekip toplamının referansını verir.

import { z } from "zod";

import {
  ekipDevami,
  formatOran,
  oranHesapla,
  type DevamGirdisi,
  type Katilimci,
} from "./devam";

/**
 * Görünümün bir satırı. Şema sıkıdır (`strictObject`): burada sayılmayan
 * her alan hatadır. Görünüme kişi adı, katılımcı kimliği ya da kişi bazlı
 * bir sayı eklenirse ekran açılmaz; veri Direktörlüğe hiç ulaşmaz.
 */
export const topluSatirSemasi = z.strictObject({
  ekip_id: z.string().min(1),
  ekip_adi: z.string().trim().min(1),
  /** Ekibin aktif üyelerinin Katıldı günleri toplamı. */
  katildi: z.number().int().nonnegative(),
  /** Ekibin aktif üyelerinin paydaları toplamı (Katıldı + Katılmadı). */
  payda: z.number().int().nonnegative(),
});

export type TopluSatir = z.infer<typeof topluSatirSemasi>;

/** Görünüm satırlarını doğrular. Tek bir satır bile uymazsa hata fırlatır. */
export function topluSatirlariDogrula(veri: unknown): TopluSatir[] {
  const sonuc = z.array(topluSatirSemasi).safeParse(veri);
  if (!sonuc.success) {
    const alanlar = [
      ...new Set(
        sonuc.error.issues.flatMap((i) =>
          i.code === "unrecognized_keys" ? i.keys : [i.path.join(".")],
        ),
      ),
    ];
    throw new Error(
      `Direktörlük toplu görünümü beklenmeyen ya da hatalı alan içeriyor: ${alanlar.join(", ")}.`,
    );
  }

  const satirlar = sonuc.data;
  for (const s of satirlar) {
    if (s.katildi > s.payda) {
      throw new Error(
        `Direktörlük toplu görünümü: "${s.ekip_adi}" için Katıldı paydadan büyük.`,
      );
    }
  }
  const idler = satirlar.map((s) => s.ekip_id);
  if (new Set(idler).size !== idler.length) {
    throw new Error(
      "Direktörlük toplu görünümü: aynı ekip birden çok kez var.",
    );
  }
  return satirlar;
}

export interface EkipOrani {
  ekipId: string;
  ekipAdi: string;
  /** 0–100 arası; payda 0 ise null ("—"). */
  oran: number | null;
  /** Ekrandaki metin: "%80,0" ya da "—". */
  oranMetni: string;
}

export interface DirektorlukOzeti {
  /** Program Geneli Ortalama Devam. */
  programOrani: number | null;
  programOraniMetni: string;
  /** Squad Bazlı Toplu Oranlar, ekip adına göre sıralı. */
  ekipler: EkipOrani[];
}

const adSiralama = new Intl.Collator("tr-TR", { sensitivity: "base" });

/**
 * Ekranın gösterdiği her şey. Program geneli ortalama, ekip oranlarının
 * ortalaması değildir; ekip ortalaması gibi günler üzerinden hesaplanır:
 * bütün ekiplerin Katıldı toplamı / bütün ekiplerin payda toplamı × 100.
 *
 * Çıktıda yalnızca ekip ve program düzeyinde değer vardır.
 */
export function direktorlukOzeti(
  satirlar: readonly TopluSatir[],
): DirektorlukOzeti {
  let katildi = 0;
  let payda = 0;
  const ekipler: EkipOrani[] = [];

  for (const s of satirlar) {
    katildi += s.katildi;
    payda += s.payda;
    const oran = oranHesapla(s.katildi, s.payda);
    ekipler.push({
      ekipId: s.ekip_id,
      ekipAdi: s.ekip_adi,
      oran,
      oranMetni: formatOran(oran),
    });
  }

  ekipler.sort((a, b) => adSiralama.compare(a.ekipAdi, b.ekipAdi));
  const programOrani = oranHesapla(katildi, payda);
  return {
    programOrani,
    programOraniMetni: formatOran(programOrani),
    ekipler,
  };
}

export interface EkipUyeleri {
  ekipId: string;
  ekipAdi: string;
  uyeler: readonly Katilimci[];
}

/**
 * Görünümün bir ekip için üretmesi gereken satır. Görünüm veritabanında
 * (divizyon-veri) yazılır; bu fonksiyon onun referansıdır ve testlerde
 * görünümle aynı sonucu verdiğini göstermek için kullanılır.
 * Ortak devam kuralının ekip ortalamasıyla (US-20) aynı sayımı yapar: pasif üyeler
 * ve eşleşmemiş kayıtlar girmez, Kayıt eksik günler paydadan düşer.
 */
export function ekipToplami(
  ekip: EkipUyeleri,
  girdi: DevamGirdisi,
): TopluSatir {
  const sonuc = ekipDevami(ekip.uyeler, girdi);
  return {
    ekip_id: ekip.ekipId,
    ekip_adi: ekip.ekipAdi,
    katildi: sonuc.katildi,
    payda: sonuc.payda,
  };
}
