import { gunEkle, haftaAraligi, type Gun } from "@/lib/devam";
import type { TurGrubu } from "@/lib/gunluk-talep";
import type { GunlukTalepVerisi } from "@/lib/gunluk-talep-okuma";
import type { TarihFiltresi } from "@/lib/ortak-filtre";

// Talep sayıları ve yanıt süresi · E4-T03 (US-5, AC-05.1–05.9)
//
// Katılım görünümünde (Günlük aktifliği ekranı) ayrı bölüm. Veri T-18.6 ve
// T-18.7'nin tek okumasından gelir (lib/gunluk-talep-okuma.ts); yanıt durumu
// ve süresi orada, ortak hesapla (lib/yanit-suresi.ts) bulunmuştur. Burada
// yalnızca sayılır:
//   - Gelen: talep. Geri alınan (cancelled) talep okumada düşer; burada da
//     sayılmaz.
//   - Yanıtlanan: ilk yanıtı olan talep (çözülmüş ya da kapatılmış olması
//     gerekmez). Bekleyen: ilk yanıtı olmayan. Yanıtlanan + bekleyen = gelen.
//   - Ortalama yanıt süresi: yanıtlananların açılış → ilk yanıt süresinin
//     ortalaması; bekleyen girmez. Yeniden açılan talepte ilk yanıt esastır.
//   - Hafta: açılış gününün (Türkiye saati) Pazartesi–Pazar haftası. Talep
//     geldiği haftada sayılır; sonradan yanıtlanırsa o haftanın
//     "yanıtlandı" sayısına geçer. Önceki haftaların talepleri düşmez.
//   - Tür: ?talep=oneri|destek ile tek grup; varsayılan ikisi birlikte.
//   - Grafik: seçili tarih aralığıyla kesişen haftalar.
// Talep içeriği, mesajları ve talep sahibi bu modele hiç girmez.

/** Adreste tür seçimi: ?talep=oneri ya da ?talep=destek. */
export const TALEP_TURU_PARAMETRESI = "talep";

export const TALEP_TURU_SECENEKLERI: readonly {
  deger: TurGrubu | "";
  ad: string;
}[] = [
  { deger: "", ad: "Öneri ve Destek" },
  { deger: "oneri", ad: "Öneri" },
  { deger: "destek", ad: "Destek" },
];

/** Adresteki tür seçimi; geçersizse null (ikisi birlikte). */
export function talepTuruSecimi(
  deger: string | string[] | undefined,
): TurGrubu | null {
  const tek = Array.isArray(deger) ? deger[0] : deger;
  return tek === "oneri" || tek === "destek" ? tek : null;
}

export interface TalepSayilari {
  gelen: number;
  yanitlanan: number;
  bekleyen: number;
  /** Yanıtlananların ortalama yanıt süresi (ms); yanıtlanan yoksa null. */
  ortalamaYanitMs: number | null;
}

export interface HaftaTalepSayilari extends TalepSayilari {
  /** Haftanın Pazartesi'si ve Pazar'ı ("YYYY-AA-GG"). */
  baslangic: Gun;
  bitis: Gun;
}

/** Sayılan talepler: geri alınan talep hiçbir sayıya girmez. */
function sayilanlar(
  talepler: readonly GunlukTalepVerisi[],
): GunlukTalepVerisi[] {
  return talepler.filter((t) => t.durum !== "cancelled");
}

export function talepSayilari(
  talepler: readonly GunlukTalepVerisi[],
): TalepSayilari {
  const liste = sayilanlar(talepler);
  const sureler = liste
    .filter((t) => t.yanitDurumu === "yanitlandi")
    .map((t) => t.yanitSuresiMs)
    .filter((s): s is number => s !== null);
  const yanitlanan = liste.filter((t) => t.yanitDurumu === "yanitlandi").length;
  return {
    gelen: liste.length,
    yanitlanan,
    bekleyen: liste.length - yanitlanan,
    ortalamaYanitMs:
      sureler.length === 0
        ? null
        : sureler.reduce((a, b) => a + b, 0) / sureler.length,
  };
}

/**
 * [ilk, son] günlerini kapsayan bütün haftalar, eskiden yeniye; talebi
 * olmayan hafta 0 ile gelir.
 */
export function haftalikTalepSayilari(
  talepler: readonly GunlukTalepVerisi[],
  ilk: Gun,
  son: Gun,
): HaftaTalepSayilari[] {
  if (ilk > son) return [];
  const gruplar = new Map<Gun, GunlukTalepVerisi[]>();
  for (const t of sayilanlar(talepler)) {
    const { baslangic } = haftaAraligi(t.acilisGunu);
    const g = gruplar.get(baslangic);
    if (g) g.push(t);
    else gruplar.set(baslangic, [t]);
  }
  const haftalar: HaftaTalepSayilari[] = [];
  for (let h = haftaAraligi(ilk).baslangic; h <= son; h = gunEkle(h, 7)) {
    haftalar.push({
      baslangic: h,
      bitis: gunEkle(h, 6),
      ...talepSayilari(gruplar.get(h) ?? []),
    });
  }
  return haftalar;
}

/** Hafta seçili tarih aralığıyla kesişiyor mu (Tüm Program: her hafta). */
function araliktaMi(h: HaftaTalepSayilari, tarih: TarihFiltresi): boolean {
  return (
    tarih.tur === "tum-program" ||
    (h.bitis >= tarih.baslangic && h.baslangic <= tarih.bitis)
  );
}

export interface TalepGirdisi {
  talepler: readonly GunlukTalepVerisi[];
  /** Programın ilk günü; yoksa ilk talebin günü. */
  programBaslangici: Gun | null;
  /** Okumanın Türkiye günü. */
  bugun: Gun;
}

export interface TalepGorunumu {
  tur: TurGrubu | null;
  /** Programın başından bu yana. */
  toplam: TalepSayilari;
  /** Programın bütün haftaları, en yeni üstte. */
  haftalar: HaftaTalepSayilari[];
  /** Seçili aralıktaki haftalar, eskiden yeniye (grafik). */
  grafik: HaftaTalepSayilari[];
}

export function talepGorunumu(
  girdi: TalepGirdisi,
  tur: TurGrubu | null,
  tarih: TarihFiltresi,
): TalepGorunumu {
  // Tür süzmesi lib/gunluk-talep.ts · tureGoreSuz ile aynı kural (boş seçim:
  // ikisi birlikte); yanıt alanları korunsun diye burada.
  const talepler =
    tur === null
      ? [...girdi.talepler]
      : girdi.talepler.filter((t) => t.turGrubu === tur);
  const ilk =
    girdi.programBaslangici ??
    talepler.map((t) => t.acilisGunu).sort()[0] ??
    girdi.bugun;
  const haftalar = haftalikTalepSayilari(talepler, ilk, girdi.bugun);
  return {
    tur,
    toplam: talepSayilari(talepler),
    haftalar: [...haftalar].reverse(),
    grafik: haftalar.filter((h) => araliktaMi(h, tarih)),
  };
}

export const TALEP_METINLERI = {
  baslik: "Talepler",
  aciklama:
    "Dijital Günlük'teki Öneri ve Destek talepleri. Yanıtlanan: ilk yanıtı verilmiş talep (kapatılmış olması gerekmez). Ortalama yanıt süresi: açılıştan ilk yanıta, yalnızca yanıtlananlar. Geri alınan talepler sayılmaz; talep içeriği ve sahibi gösterilmez.",
  gelen: "Gelen",
  yanitlanan: "Yanıtlanan",
  bekleyen: "Yanıt bekleyen",
  ortalama: "Ortalama yanıt süresi",
  hafta: "Hafta",
  toplam: "Programın başından bu yana",
  haftalik: "Haftalık",
  grafik: "Seçilen aralıkta haftalık",
  sonOkuma: "Son okuma",
  veriYok: "Talep verisi henüz yok.",
  yetkisiz: "Talep verisini görme izniniz yok.",
  haftaYok: "Bu aralıkta hafta yok.",
} as const;
