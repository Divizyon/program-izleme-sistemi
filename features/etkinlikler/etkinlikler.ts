import { gunEkle, haftaAraligi, istanbulGunu, type Gun } from "@/lib/devam";
import {
  katilimKesinlesti,
  type EtkinlikKatilimi,
  type KayitSayisi,
} from "@/lib/etkinlik-katilimi";
import {
  katilimToplamlari,
  type OzetEtkinligi,
} from "@/lib/etkinlik-katilim-ozeti";
import type { EtkinlikSatiri } from "@/lib/etkinlik-verisi";
import {
  ETKINLIK_TURU_GRUPLARI,
  etkinlikTuruGrubu,
  type EtkinlikTuruGrubu,
  type EtkinlikTuruGrupKodu,
} from "@/lib/etkinlik-turu";
import { formatGun } from "@/lib/tarih";

// Etkinlikler ekranının kuralları · T10.2
// (US-10.1.1: AC-1–7, US-10.1.2: AC-1–4, US-10.1.3: AC-1–5, US-10.1.5: AC-1–8)
//
// Saf fonksiyonlar: durum, tür, filtre, plan özeti, haftalara gruplama ve ay
// takvimi. Liste ve Takvim aynı süzülmüş etkinliklerden çizilir; plan özeti
// de aynı listeden sayılır, bu yüzden iki görünümde sayılar aynı kalır.

export const ETKINLIK_EKRANI_METINLERI = {
  henuzYok: "Henüz etkinlik yok",
  filtreyeUyanYok: "Bu filtreye uyan etkinlik yok",
  aydaYok: "Bu ayda etkinlik yok",
  filtreleriTemizle: "Filtreleri temizle",
  dahaFazla: (n: number) => `+${n} etkinlik daha`,
} as const;

/* ---------------------------------------------------------------- Durum */

export const ETKINLIK_DURUMLARI = [
  { kod: "planlandi", ad: "Planlandı" },
  { kod: "gerceklesti", ad: "Gerçekleşti" },
] as const;

export type EtkinlikDurumu = (typeof ETKINLIK_DURUMLARI)[number]["kod"];

export function durumAdi(durum: EtkinlikDurumu): string {
  return durum === "gerceklesti" ? "Gerçekleşti" : "Planlandı";
}

/**
 * Etkinliğin durumu: planlanan bitiş anı geçince Gerçekleşti, ondan önce
 * (başlamış olsa bile) Planlandı. Katılım kaydına bakılmaz. Bitiş anının
 * kendisi henüz "geçmiş" sayılmaz: 22.00'de biten etkinlik 22.00'de
 * Planlandı, 22.01'de Gerçekleşti.
 *
 * Bitişi eksik etkinlikte (Günlük'te `event_ends_at` boş) etkinlik günü
 * (Türkiye saati) bitince Gerçekleşti sayılır. Bu PO'ya soruldu (PR açıklaması).
 */
export function etkinlikDurumu(
  e: Pick<EkranEtkinligi, "gun" | "bitisAni">,
  simdi: Date,
): EtkinlikDurumu {
  if (e.bitisAni !== null) {
    const bitis = new Date(e.bitisAni).getTime();
    if (!Number.isNaN(bitis)) {
      return simdi.getTime() > bitis ? "gerceklesti" : "planlandi";
    }
  }
  return istanbulGunu(simdi) > e.gun ? "gerceklesti" : "planlandi";
}

/* ------------------------------------------------------------------ Tür */

/**
 * Epic 10'un dört etkinlik türü (PO rehberi, 11 Aralık 2026). Günlük'ün tür
 * değeri bu adlardan biriyle (Türkçe büyük/küçük harf ve boşluk farkı
 * gözetilmeden) aynıysa o türe girer; değilse tür filtresinde hiçbirine
 * uymaz ve ekranda Günlük'teki değer olduğu gibi görünür. Günlük'ün hangi
 * kodla geleceği açık soru (PR açıklaması); kod gelince yalnızca `esler`
 * genişler.
 */
export const ETKINLIK_TURLERI = [
  {
    kod: "teknik_atolye",
    ad: "Teknik Atölye (sprint etkinliği)",
    esler: ["Teknik Atölye", "Teknik Atölye (sprint etkinliği)"],
  },
  {
    kod: "topluluk_bulusmasi",
    ad: "Topluluk Buluşması",
    esler: ["Topluluk Buluşması"],
  },
  {
    kod: "farkindalik_etkinligi",
    ad: "Farkındalık Etkinliği",
    esler: ["Farkındalık Etkinliği"],
  },
  {
    kod: "urun_beceri_atolyesi",
    ad: "Ürün ve Beceri Geliştirme Atölyesi",
    esler: ["Ürün ve Beceri Geliştirme Atölyesi"],
  },
] as const;

export type EtkinlikTuru = (typeof ETKINLIK_TURLERI)[number]["kod"];

function sadelestir(metin: string): string {
  return metin.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr");
}

/** Günlük'teki tür değerinin dört türden hangisi olduğu; hiçbiri değilse null. */
export function turKodu(tur: string): EtkinlikTuru | null {
  const s = sadelestir(tur);
  for (const t of ETKINLIK_TURLERI) {
    if (t.esler.some((e) => sadelestir(e) === s)) return t.kod;
  }
  return null;
}

/* ------------------------------------------------------- Ekran etkinliği */

/**
 * Tarayıcıya giden etkinlik. Kayıt olanların adları (Luma, kişi düzeyi)
 * buraya girmez; yalnızca kayıt ve katılım sayıları gelir (T10.3).
 */
export interface EkranEtkinligi {
  id: string;
  /** Başlangıç günü, Türkiye saati. */
  gun: Gun;
  ad: string;
  /** Ekranda görünen tür: dört türden biriyse onun adı, değilse Günlük'teki değer. */
  turAdi: string;
  turKodu: EtkinlikTuru | null;
  /** Takvim türü (ortak.events.kind → lib/etkinlik-turu.ts). */
  turGrubu: EtkinlikTuruGrupKodu;
  baslangicAni: string;
  bitisAni: string | null;
  /** "GG.AA.YYYY" */
  tarihMetni: string;
  /** "SS:dd" ya da "Belirtilmemiş" */
  baslangicSaati: string;
  bitisSaati: string;
  /** Luma kayıt sayısı, adlar olmadan. */
  kayit: KayitSayisi;
  /** Günlük'te katılım kaydı yoksa null (ortak.events'ten eklenen). */
  katilim: EtkinlikKatilimi | null;
}

export function ekranEtkinligi(s: EtkinlikSatiri): EkranEtkinligi {
  const kod = turKodu(s.tur);
  return {
    id: s.id,
    gun: s.gun,
    ad: s.ad,
    turAdi: kod ? ETKINLIK_TURLERI.find((t) => t.kod === kod)!.ad : s.tur,
    turKodu: kod,
    turGrubu: etkinlikTuruGrubu(s.tur).kod,
    baslangicAni: s.baslangicAni,
    bitisAni: s.bitisAni,
    tarihMetni: s.tarihMetni,
    baslangicSaati: s.baslangicSaati,
    bitisSaati: s.bitisSaati,
    kayit:
      s.kayit.durum === "var"
        ? { durum: "var", sayi: s.kayit.sayi }
        : { durum: s.kayit.durum },
    katilim: s.katilim,
  };
}

/** Planlanan tarih-saat: "19.12.2026 19:00 – 22:00". */
export function planlananZamanMetni(e: EkranEtkinligi): string {
  return `${e.tarihMetni} ${e.baslangicSaati} – ${e.bitisSaati}`;
}

/** Gün ve başlangıç anı sırası; eşitse kimlik. */
export function etkinlikSirasi(a: EkranEtkinligi, b: EkranEtkinligi): number {
  return (
    a.gun.localeCompare(b.gun) ||
    a.baslangicAni.localeCompare(b.baslangicAni) ||
    Number(a.id) - Number(b.id) ||
    a.id.localeCompare(b.id)
  );
}

/* --------------------------------------------------------------- Sprint */

export interface SprintSecenegi {
  id: string;
  ad: string;
  baslangic: Gun;
  bitis: Gun;
}

/** "Sprint 3 · 08.12.2026 – 21.12.2026" */
export function sprintEtiketi(s: SprintSecenegi): string {
  return `${s.ad} · ${formatGun(s.baslangic)} – ${formatGun(s.bitis)}`;
}

/* --------------------------------------------------------------- Filtre */

export interface EtkinlikFiltresi {
  baslangic: Gun;
  bitis: Gun;
  /** Seçili sprint; seçiliyse tarih aralığı sprintin aralığıdır. */
  sprintId: string | null;
  turler: readonly EtkinlikTuru[];
  durumlar: readonly EtkinlikDurumu[];
}

/** Ayın ilk ve son günü. */
export function ayAraligi(gun: Gun): { baslangic: Gun; bitis: Gun } {
  const [y, a] = gun.split("-").map(Number);
  const baslangic = `${y}-${String(a).padStart(2, "0")}-01`;
  const sonraki = new Date(Date.UTC(y, a, 1)).toISOString().slice(0, 10);
  return { baslangic, bitis: gunEkle(sonraki, -1) };
}

/** Ayı kaydırır: ayKaydir("2026-12-15", 1) → "2027-01-01". */
export function ayKaydir(gun: Gun, adet: number): Gun {
  const [y, a] = gun.split("-").map(Number);
  return new Date(Date.UTC(y, a - 1 + adet, 1)).toISOString().slice(0, 10);
}

/** Açılış filtresi: bulunulan ay, başka filtre yok. */
export function varsayilanFiltre(bugun: Gun): EtkinlikFiltresi {
  return { ...ayAraligi(bugun), sprintId: null, turler: [], durumlar: [] };
}

/** Sprint seçimi tarih aralığını sprintin aralığına çeker; null seçim bulunulan aya döner. */
export function sprintSec(
  f: EtkinlikFiltresi,
  sprint: SprintSecenegi | null,
  bugun: Gun,
): EtkinlikFiltresi {
  if (sprint === null) return { ...f, ...ayAraligi(bugun), sprintId: null };
  return {
    ...f,
    baslangic: sprint.baslangic,
    bitis: sprint.bitis,
    sprintId: sprint.id,
  };
}

/** Tarih elle değişince sprint seçimi kalkar; ters aralık düzeltilir. */
export function tarihSec(
  f: EtkinlikFiltresi,
  baslangic: Gun,
  bitis: Gun,
): EtkinlikFiltresi {
  const [b, s] = baslangic <= bitis ? [baslangic, bitis] : [bitis, baslangic];
  return { ...f, baslangic: b, bitis: s, sprintId: null };
}

/** Takvimde gösterilen ay tarih filtresinin yerine geçer (US-10.1.5). */
export function aySec(f: EtkinlikFiltresi, ayinBirGunu: Gun): EtkinlikFiltresi {
  return { ...f, ...ayAraligi(ayinBirGunu), sprintId: null };
}

export function filtrele(
  etkinlikler: readonly EkranEtkinligi[],
  f: EtkinlikFiltresi,
  simdi: Date,
): EkranEtkinligi[] {
  return etkinlikler
    .filter(
      (e) =>
        f.baslangic <= e.gun &&
        e.gun <= f.bitis &&
        (f.turler.length === 0 ||
          (e.turKodu !== null && f.turler.includes(e.turKodu))) &&
        (f.durumlar.length === 0 ||
          f.durumlar.includes(etkinlikDurumu(e, simdi))),
    )
    .sort(etkinlikSirasi);
}

/** Listenin üstündeki seçili filtre çipi; `kaldir` o filtre kalkınca kalan filtre. */
export interface FiltreCipi {
  anahtar: string;
  metin: string;
  kaldir: EtkinlikFiltresi;
}

/**
 * Seçili filtreler. Tarih çipi yalnızca açılış ayından farklıysa çıkar ve
 * kaldırılınca bulunulan aya döner (tarih filtresi hiç boş kalmaz). Sprint
 * çipi kaldırılınca da bulunulan aya dönülür.
 */
export function filtreCipleri(
  f: EtkinlikFiltresi,
  sprintler: readonly SprintSecenegi[],
  bugun: Gun,
): FiltreCipi[] {
  const v = varsayilanFiltre(bugun);
  const cipler: FiltreCipi[] = [];
  const sprint = sprintler.find((s) => s.id === f.sprintId) ?? null;
  if (sprint) {
    cipler.push({
      anahtar: "sprint",
      metin: `Sprint: ${sprintEtiketi(sprint)}`,
      kaldir: sprintSec(f, null, bugun),
    });
  } else if (f.baslangic !== v.baslangic || f.bitis !== v.bitis) {
    cipler.push({
      anahtar: "tarih",
      metin: `Tarih: ${formatGun(f.baslangic)} – ${formatGun(f.bitis)}`,
      kaldir: { ...f, baslangic: v.baslangic, bitis: v.bitis },
    });
  }
  for (const t of ETKINLIK_TURLERI) {
    if (!f.turler.includes(t.kod)) continue;
    cipler.push({
      anahtar: `tur-${t.kod}`,
      metin: `Tür: ${t.ad}`,
      kaldir: { ...f, turler: f.turler.filter((k) => k !== t.kod) },
    });
  }
  for (const d of ETKINLIK_DURUMLARI) {
    if (!f.durumlar.includes(d.kod)) continue;
    cipler.push({
      anahtar: `durum-${d.kod}`,
      metin: `Durum: ${d.ad}`,
      kaldir: { ...f, durumlar: f.durumlar.filter((k) => k !== d.kod) },
    });
  }
  return cipler;
}

/* ----------------------------------------------------------- Plan özeti */

export interface PlanOzeti {
  planlanan: number;
  gerceklesen: number;
  /** Gerçekleşen ÷ planlanan, tam yüzde; planlanan 0 ise null (gösterilmez). */
  uyumYuzdesi: number | null;
}

/** Süzülmüş listeden sayılır: listede ne varsa özette o vardır. */
export function planOzeti(
  suzulmus: readonly EkranEtkinligi[],
  simdi: Date,
): PlanOzeti {
  const planlanan = suzulmus.length;
  const gerceklesen = suzulmus.filter(
    (e) => etkinlikDurumu(e, simdi) === "gerceklesti",
  ).length;
  return {
    planlanan,
    gerceklesen,
    uyumYuzdesi:
      planlanan === 0 ? null : Math.round((gerceklesen / planlanan) * 100),
  };
}

/* ------------------------------------------------- Katılım özeti (E10-T05) */

/**
 * Ekran etkinliğini katılım özetinin girdisine çevirir (E10-T05). Kurallar
 * lib/etkinlik-katilim-ozeti.ts'te; sayılar T10.3'ün değerleriyle aynı:
 * sprint etkinliği Teknik Atölye, kayıt 0 ise "Kayıt yok" sayılır.
 */
export function ozetEtkinligi(e: EkranEtkinligi, simdi: Date): OzetEtkinligi {
  const gerceklesti = etkinlikDurumu(e, simdi) === "gerceklesti";
  return {
    id: e.id,
    gerceklesti,
    kesinlesti: gerceklesti && katilimKesinlesti(e.gun, simdi),
    // Günlük kind gönderiyor (program_gunu…); PO'nun "Teknik Atölye" adı da sayılır.
    sprint: e.turKodu === "teknik_atolye" || e.turGrubu === "sprint",
    katilan: gerceklesti ? (e.katilim?.katilan ?? null) : null,
    kayit: e.kayit.durum === "var" && e.kayit.sayi > 0 ? e.kayit.sayi : null,
    katilanEkipleri: e.katilim?.katilanEkipleri ?? [],
  };
}

/* ---------------------------------------------------------------- Liste */

export interface HaftaGrubu {
  /** Haftanın Pazartesi'si; liste bu anahtarla bulunulan haftaya konumlanır. */
  baslangic: Gun;
  bitis: Gun;
  /** "07.12.2026 – 13.12.2026" */
  baslik: string;
  etkinlikler: EkranEtkinligi[];
}

/** Pazartesi–Pazar haftalarına gruplar; boş hafta çıkmaz. */
export function haftalaraGrupla(
  suzulmus: readonly EkranEtkinligi[],
): HaftaGrubu[] {
  const gruplar = new Map<Gun, HaftaGrubu>();
  for (const e of [...suzulmus].sort(etkinlikSirasi)) {
    const { baslangic, bitis } = haftaAraligi(e.gun);
    let g = gruplar.get(baslangic);
    if (!g) {
      g = {
        baslangic,
        bitis,
        baslik: `${formatGun(baslangic)} – ${formatGun(bitis)}`,
        etkinlikler: [],
      };
      gruplar.set(baslangic, g);
    }
    g.etkinlikler.push(e);
  }
  return [...gruplar.values()].sort((a, b) =>
    a.baslangic.localeCompare(b.baslangic),
  );
}

/**
 * Açılışta konumlanılacak hafta: bulunulan hafta; listede yoksa ondan sonraki
 * ilk hafta, o da yoksa son hafta. Liste boşsa null.
 */
export function konumlanilacakHafta(
  gruplar: readonly HaftaGrubu[],
  bugun: Gun,
): Gun | null {
  if (gruplar.length === 0) return null;
  const buHafta = haftaAraligi(bugun).baslangic;
  return (
    gruplar.find((g) => g.baslangic >= buHafta)?.baslangic ??
    gruplar[gruplar.length - 1].baslangic
  );
}

/* --------------------------------------------------------------- Takvim */

/** Gün hücresinde gösterilen en çok etkinlik; fazlası "+N etkinlik daha". */
export const HUCREDE_EN_COK = 3;

export interface TakvimHucresi {
  gun: Gun;
  /** Gösterilen ayın günü mü (önceki / sonraki aydan dolgu günleri false). */
  buAy: boolean;
  /** Saat sırasıyla bütün etkinlikler. */
  etkinlikler: EkranEtkinligi[];
}

export const HAFTA_GUNLERI = [
  "Pazartesi",
  "Salı",
  "Çarşamba",
  "Perşembe",
  "Cuma",
  "Cumartesi",
  "Pazar",
] as const;

/** Dar başlıklar için (Haftalık katılım). */
export const HAFTA_GUNLERI_KISA = [
  "Pzt",
  "Sal",
  "Çar",
  "Per",
  "Cum",
  "Cmt",
  "Paz",
] as const;

const AY_ADLARI = [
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

/** "Aralık 2026" */
export function ayBasligi(gun: Gun): string {
  const [y, a] = gun.split("-").map(Number);
  return `${AY_ADLARI[a - 1]} ${y}`;
}

/**
 * Ay takvimi: Pazartesi'den başlayan tam haftalar (satır başına 7 hücre).
 * Yalnızca gösterilen ayın günlerine etkinlik konur; dolgu günleri boş kalır.
 */
export function ayIzgarasi(
  ayinBirGunu: Gun,
  suzulmus: readonly EkranEtkinligi[],
): TakvimHucresi[][] {
  const { baslangic, bitis } = ayAraligi(ayinBirGunu);
  const ilk = haftaAraligi(baslangic).baslangic;
  const son = haftaAraligi(bitis).bitis;

  const gunlere = new Map<Gun, EkranEtkinligi[]>();
  for (const e of [...suzulmus].sort(etkinlikSirasi)) {
    if (e.gun < baslangic || e.gun > bitis) continue;
    const liste = gunlere.get(e.gun) ?? [];
    liste.push(e);
    gunlere.set(e.gun, liste);
  }

  const satirlar: TakvimHucresi[][] = [];
  for (let gun = ilk; gun <= son; gun = gunEkle(gun, 7)) {
    satirlar.push(
      Array.from({ length: 7 }, (_, i) => {
        const g = gunEkle(gun, i);
        const buAy = g >= baslangic && g <= bitis;
        return {
          gun: g,
          buAy,
          etkinlikler: buAy ? (gunlere.get(g) ?? []) : [],
        };
      }),
    );
  }
  return satirlar;
}

/* ---------------------------------------- Haftalık katılım grafiği (182) */

export interface HaftalikKatilim {
  /** Haftanın Pazartesi'si. */
  baslangic: Gun;
  /** "07.12" (grafik etiketi) */
  etiket: string;
  /** "07.12.2026 – 13.12.2026" */
  baslik: string;
  /**
   * Haftada gerçekleşen etkinliklerin katılan toplamı (T10.3 değerleri);
   * gerçekleşmiş ve katılımı okunmuş etkinlik yoksa null (0 değil).
   */
  katilan: number | null;
}

/** Süzülmüş etkinliklerin hafta hafta katılan toplamı; liste ile aynı haftalar. */
export function haftalikKatilim(
  suzulmus: readonly EkranEtkinligi[],
  simdi: Date,
): HaftalikKatilim[] {
  return haftalaraGrupla(suzulmus).map((g) => {
    const sayilar = g.etkinlikler
      .map((e) => ozetEtkinligi(e, simdi).katilan)
      .filter((k): k is number => typeof k === "number");
    return {
      baslangic: g.baslangic,
      etiket: formatGun(g.baslangic).slice(0, 5),
      baslik: g.baslik,
      katilan: sayilar.length === 0 ? null : sayilar.reduce((a, b) => a + b, 0),
    };
  });
}

/* ------------------------------------------- Etkinlikler V1 (z8r3fedvdj) */

/** Gösterilen ayın etkinlikleri, gün ve saat sırasıyla. */
export function ayinEtkinlikleri(
  etkinlikler: readonly EkranEtkinligi[],
  ayinBirGunu: Gun,
): EkranEtkinligi[] {
  const { baslangic, bitis } = ayAraligi(ayinBirGunu);
  return etkinlikler
    .filter((e) => e.gun >= baslangic && e.gun <= bitis)
    .sort(etkinlikSirasi);
}

export interface HaftaninEtkinligi {
  id: string;
  ad: string;
  /** 0 = Pazartesi … 6 = Pazar */
  gunSirasi: number;
  /** Gerçekleşmişse katılan sayısı (T10.3), değilse null. */
  katilan: number | null;
  durum: EtkinlikDurumu;
}

/**
 * Bugünün haftasından bir önceki haftanın (Pazartesi–Pazar) etkinlikleri,
 * sırasıyla: biten haftanın katılımı tamdır.
 */
export function oncekiHaftaninEtkinlikleri(
  etkinlikler: readonly EkranEtkinligi[],
  bugun: Gun,
  simdi: Date,
): { baslangic: Gun; bitis: Gun; satirlar: HaftaninEtkinligi[] } {
  const { baslangic, bitis } = haftaAraligi(gunEkle(bugun, -7));
  const satirlar = etkinlikler
    .filter((e) => e.gun >= baslangic && e.gun <= bitis)
    .sort(etkinlikSirasi)
    .map((e) => {
      const durum = etkinlikDurumu(e, simdi);
      return {
        id: e.id,
        ad: e.ad,
        gunSirasi: Math.round(
          (Date.parse(e.gun) - Date.parse(baslangic)) / 86_400_000,
        ),
        katilan: ozetEtkinligi(e, simdi).katilan,
        durum,
      };
    });
  return { baslangic, bitis, satirlar };
}

export interface TurKatilimi {
  grup: EtkinlikTuruGrubu;
  /** Gerçekleşen etkinliklerin adları (ipucu). */
  gerceklesenler: string[];
  /** katilimToplamlari'nın genel oranı (bir ondalık); hesaplanamıyorsa null. */
  oran: number | null;
  /** Sprint türünde katılan toplamı (T10.3: sprintte kayıt ve oran yok); diğerlerinde null. */
  sprintKatilan: number | null;
}

/**
 * Tür başına katılım: sprint dışı türlerde oran (kayıt → katılan), sprintte
 * yalnız katılan sayısı (T10.3). Sayılar T10.3/E10-T05'in hesabıdır
 * (katilimToplamlari), burada yeniden yazılmaz.
 */
export function turKatilimlari(
  etkinlikler: readonly EkranEtkinligi[],
  simdi: Date,
): TurKatilimi[] {
  return ETKINLIK_TURU_GRUPLARI.map((grup) => {
    const alt = etkinlikler.filter((e) => e.turGrubu === grup.kod);
    const t = katilimToplamlari(alt.map((e) => ozetEtkinligi(e, simdi)));
    const sprint = grup.kod === "sprint";
    return {
      grup,
      gerceklesenler: alt
        .filter((e) => etkinlikDurumu(e, simdi) === "gerceklesti")
        .map((e) => e.ad),
      oran: sprint ? null : t.genelOran,
      sprintKatilan: sprint ? t.sprintKatilan : null,
    };
  });
}
