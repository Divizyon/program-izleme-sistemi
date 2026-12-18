// Direktörlük özeti · önceki aya göre değişim · E8-T07 (IZL-US8.2.1)
//
// Saf hesap; kartlar (E8-T02–T05) bağlanınca her kart kendi metriğini
// buraya verir. Önceki ayın değerinin nereden okunacağı (saklanan ay sonu
// değeri, E8-T09) bu dosyanın konusu değil: değer dışarıdan gelir.
//
//   - Ay: takvim ayı, Europe/Istanbul ("YYYY-AA").
//   - Fark birimi metriğe göre: oranlarda puan (%60 → %66 "+6 puan"),
//     sayılarda adet, sürelerde saat. Fark bir ondalıkla yazılır.
//   - Yön işaretle (artış/azalış/değişmedi) ve metinle verilir; iyi/kötü
//     metriğe göre (yanıt süresi artarsa kötü). Renk tek başına anlam
//     taşımaz: ekran yönü ikon ve erişilebilir metinle de gösterir (AC-4).
//   - İçinde bulunulan ay "bugüne kadar" etiketini alır (AC-5).
//   - Önceki ayın değeri yoksa değişim hesaplanmaz; o durumun ekrandaki
//     metni E8-T08'in (lib/onceki-ay-durumu.ts).

/** Takvim ayı: "YYYY-AA". */
export type Ay = string;

const AY = /^(\d{4})-(\d{2})$/;

const ayBicimi = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
});

/** Bir anın Türkiye saatine göre takvim ayı: "2026-12". */
export function istanbulAyi(an: Date): Ay {
  const p = ayBicimi.formatToParts(an);
  const yil = p.find((x) => x.type === "year")?.value;
  const ay = p.find((x) => x.type === "month")?.value;
  return `${yil}-${ay}`;
}

function ayParcalari(ay: Ay): [number, number] {
  const m = AY.exec(ay);
  if (!m) throw new Error(`Geçersiz ay: ${ay}`);
  return [Number(m[1]), Number(m[2])];
}

/** Önceki takvim ayı: "2026-01" → "2025-12". */
export function oncekiAy(ay: Ay): Ay {
  const [yil, a] = ayParcalari(ay);
  return a === 1 ? `${yil - 1}-12` : `${yil}-${String(a - 1).padStart(2, "0")}`;
}

export const AY_ADLARI = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
] as const;

export const BUGUNE_KADAR = "bugüne kadar";

/**
 * Ayın ekrandaki adı: "Kasım 2026"; içinde bulunulan ay için
 * "Aralık 2026 (bugüne kadar)" (AC-5).
 */
export function ayEtiketi(ay: Ay, buAy: Ay): string {
  const [yil, a] = ayParcalari(ay);
  const ad = `${AY_ADLARI[a - 1]} ${yil}`;
  return ay === buAy ? `${ad} (${BUGUNE_KADAR})` : ad;
}

/**
 * Metriğin türü; fark birimini belirler.
 *   oran: yüzde (0–100), fark puan
 *   sayi: adet, fark adet
 *   sure: milisaniye, fark saat
 */
export type MetrikTuru = "oran" | "sayi" | "sure";

/** Metriğin iyi yönü: katılım oranı artınca iyi, yanıt süresi azalınca iyi. */
export type IyiYon = "artis" | "azalis";

export interface Metrik {
  tur: MetrikTuru;
  iyiYon: IyiYon;
}

export type Yon = "artis" | "azalis" | "degismedi";

/** Değişimin anlamı; değişmediyse nötr. */
export type Anlam = "iyi" | "kotu" | "notr";

export type AylikDegisim =
  /** İçinde bulunulan ayın değeri yok: değişim gösterilmez. */
  | { durum: "yok" }
  /** Önceki ayın değeri yok (E8-T08 metni gösterir). */
  | { durum: "onceki_yok" }
  | {
      durum: "var";
      /** Birimdeki fark (puan, adet ya da saat), bir ondalığa yuvarlanmış. */
      fark: number;
      yon: Yon;
      anlam: Anlam;
      /** "+6 puan", "−3 adet", "+2,5 saat", "0 puan". */
      farkMetni: string;
      /** Ekran okuyucu ve renk körü için: "Önceki aya göre 6 puan arttı, iyi yönde." */
      aciklama: string;
    };

const BIRIM: Record<MetrikTuru, string> = {
  oran: "puan",
  sayi: "adet",
  sure: "saat",
};

const SAAT_MS = 60 * 60 * 1000;

const farkBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 1,
});

function birimdekiDeger(tur: MetrikTuru, deger: number): number {
  return tur === "sure" ? deger / SAAT_MS : deger;
}

/**
 * Bir ondalığa yuvarlar; yarım sıfırdan uzağa (−2,25 → −2,3, +2,25 → +2,3)
 * ki artış ve azalış aynı yuvarlansın. -0'ı 0 yapar.
 *
 * Kayan nokta çıkarması yarımı biraz aşağıda bırakabilir (82,35 − 82 =
 * 0,34999…). Bu hata farkın değil, çıkarılan sayıların büyüklüğüyle orantılı
 * (82,35 − 82'de ~73 Number.EPSILON); sabit bir EPSILON payı yetmez. Önce 12
 * anlamlı basamağa indirilir: hata atılır, gerçek basamaklar kalır.
 */
function yuvarla(n: number): number {
  const m = Number((Math.abs(n) * 10).toPrecision(12));
  const r = (Math.sign(n) * Math.round(m)) / 10;
  return r === 0 ? 0 : r;
}

/**
 * Önceki aya göre değişim. Fark birimde hesaplanıp bir ondalığa yuvarlanır;
 * yuvarlanmış fark 0 ise "değişmedi" (nötr).
 */
export function aylikDegisim(
  metrik: Metrik,
  simdiki: number | null,
  onceki: number | null,
): AylikDegisim {
  if (simdiki === null) return { durum: "yok" };
  if (onceki === null) return { durum: "onceki_yok" };

  const fark = yuvarla(
    birimdekiDeger(metrik.tur, simdiki) - birimdekiDeger(metrik.tur, onceki),
  );
  const birim = BIRIM[metrik.tur];
  const yon: Yon = fark > 0 ? "artis" : fark < 0 ? "azalis" : "degismedi";
  const anlam: Anlam =
    yon === "degismedi" ? "notr" : yon === metrik.iyiYon ? "iyi" : "kotu";

  const mutlak = farkBicimi.format(Math.abs(fark));
  const isaret = fark > 0 ? "+" : fark < 0 ? "−" : "";
  const farkMetni = `${isaret}${mutlak} ${birim}`;
  const aciklama =
    yon === "degismedi"
      ? "Önceki aya göre değişmedi."
      : `Önceki aya göre ${mutlak} ${birim} ${yon === "artis" ? "arttı" : "azaldı"}, ${anlam === "iyi" ? "iyi" : "kötü"} yönde.`;

  return { durum: "var", fark, yon, anlam, farkMetni, aciklama };
}
