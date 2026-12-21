import { formatOran, gunEkle, type Gun } from "@/lib/devam";
import {
  aralikDevami,
  ekipHaftalikDevam,
  type EkipHaftalikGirdisi,
} from "@/lib/ekip-haftalik-devam";
import {
  ETKINLIK_TURU_GRUPLARI,
  type EtkinlikTuruGrupKodu,
} from "@/lib/etkinlik-turu";
import type { OranGunu } from "@/lib/gunluk-aktiflik-orani";
import { formatGun, formatKisaGun } from "@/lib/tarih";

import {
  etkinlikDurumu,
  etkinlikSirasi,
  type EkranEtkinligi,
} from "@/features/etkinlikler/etkinlikler";

// Raporlar · Aylık rapor V1 (tasarım: "Program İzleme navigasyonu" tuvali,
// PO-S, 20 Aralık). Yeni hesap yok: sayılar Direktörlük Özeti'nin (Programın
// özeti, Ekiplerin toplam etkinlik katılımı) ve Etkinlikler ekranının
// kurallarıyla, seçilen takvim ayına göre süzülür. Ekrana yalnız sayılar,
// ekip adları ve etkinlik adları gider; kişi düzeyi veri yok.

/** Grafikte gösterilen en çok hafta ve program günü. */
export const SON_NOKTA_SAYISI = 5;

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

const AY_METNI = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** "2026-12" → ayın ilk ve son günü. */
export function ayGunleri(ay: string): { ilk: Gun; son: Gun } {
  const [y, a] = ay.split("-").map(Number);
  const ilk = `${ay}-01`;
  const sonraki = new Date(Date.UTC(y, a, 1)).toISOString().slice(0, 10);
  return { ilk, son: gunEkle(sonraki, -1) };
}

/** Ayı kaydırır: ayKaydir("2026-12", 1) → "2027-01". */
export function ayKaydir(ay: string, adet: number): string {
  const [y, a] = ay.split("-").map(Number);
  return new Date(Date.UTC(y, a - 1 + adet, 1)).toISOString().slice(0, 7);
}

/** "2026-12" → "Aralık 2026". */
export function ayAdi(ay: string): string {
  const [y, a] = ay.split("-").map(Number);
  return `${AY_ADLARI[a - 1]} ${y}`;
}

/** Arşivdeki aylar: seçilebilir aralık, en yenisi üstte. */
export function arsivAylari(aralik: { ilk: string; son: string }): string[] {
  const aylar: string[] = [];
  for (let ay = aralik.son; ay >= aralik.ilk; ay = ayKaydir(ay, -1))
    aylar.push(ay);
  return aylar;
}

/**
 * Adresteki ay (?ay=YYYY-AA). Geçersizse ya da seçilebilir aralığın
 * dışındaysa bulunulan ay. Seçilebilir aralık: programın başladığı aydan
 * bulunulan aya kadar.
 */
export function ayiOku(
  parametre: string | string[] | undefined,
  aralik: { ilk: string; son: string },
): string {
  const deger = Array.isArray(parametre) ? parametre[0] : parametre;
  if (!deger || !AY_METNI.test(deger)) return aralik.son;
  if (deger < aralik.ilk || deger > aralik.son) return aralik.son;
  return deger;
}

export type EtkinlikDokumDurumu = "gerceklesti" | "planlandi" | "kayit_yok";

export const DOKUM_DURUMLARI: readonly {
  kod: EtkinlikDokumDurumu;
  ad: string;
}[] = [
  { kod: "gerceklesti", ad: "Gerçekleşti" },
  { kod: "planlandi", ad: "Planlandı" },
  { kod: "kayit_yok", ad: "Kayıt yok" },
];

export interface DokumSatiri {
  id: string;
  /** "18 Ara" */
  gun: string;
  saat: string;
  ad: string;
  turGrubu: EtkinlikTuruGrupKodu;
  durum: EtkinlikDokumDurumu;
}

export interface SayiKarti {
  etiket: string;
  /** Veri yoksa null: kart "Veri yok" der. */
  deger: string | null;
  ek: string;
  alt: string;
}

export interface SeyirEkibi {
  id: string;
  ad: string;
  oranlar: (number | null)[];
}

export interface AylikRaporModeli {
  ay: string;
  baslik: string;
  /** "1 – 31 Aralık 2026 · 20.12.2026 itibarıyla" */
  aralik: string;
  /** Ayda gösterilecek hiçbir veri yoksa false. */
  veriVar: boolean;
  kartlar: SayiKarti[];
  seyir: {
    etiketler: string[];
    sonDevamEdiyor: boolean;
    ekipler: SeyirEkibi[];
    program: (number | null)[];
  } | null;
  karsilastirma: {
    onceki: string;
    son: string;
    satirlar: {
      id: string;
      ad: string;
      onceki: number | null;
      son: number | null;
      fark: number | null;
    }[];
    program: { onceki: number | null; son: number | null; fark: number | null };
  } | null;
  aktif: {
    gunler: { gun: string; kisi: number; payda: number }[];
    son: { gun: string; kisi: number; payda: number; oran: number | null };
  } | null;
  plan: {
    planlanan: number;
    gerceklesen: number;
    yuzde: number | null;
    /** "20.12.2026 itibarıyla" ya da "Ay tamamlandı" */
    not: string;
    turler: {
      kod: EtkinlikTuruGrupKodu;
      ad: string;
      planlanan: number;
      gerceklesen: number;
    }[];
  };
  dokum: DokumSatiri[];
}

export interface AylikRaporGirdisi {
  ay: string;
  simdi: Date;
  bugun: Gun;
  /** Günlük aktiflik oranları (E4-T01); okunamadıysa null. */
  aktiflik: OranGunu[] | null;
  /** Program İlerlemesi'nin hedef–gerçekleşen bölümü (E6-T11); yoksa null. */
  urun: {
    gerceklesen: number;
    hedef: number | null;
    hedefMetni: string;
    tamamlanmaYuzdesi: number | null;
  } | null;
  /** Etkinlikler (T10.1); okunamadıysa null. */
  etkinlikler: readonly EkranEtkinligi[] | null;
  /** Ekiplerin haftalık devamının girdisi (T-32.1); okunamadıysa null. */
  ekip: EkipHaftalikGirdisi | null;
}

/** Gerçekleşmiş etkinlikte Günlük'te katılım kaydı yoksa "Kayıt yok". */
export function dokumDurumu(
  e: EkranEtkinligi,
  simdi: Date,
): EtkinlikDokumDurumu {
  if (etkinlikDurumu(e, simdi) === "planlandi") return "planlandi";
  return e.katilim === null ? "kayit_yok" : "gerceklesti";
}

function fark(a: number | null, b: number | null): number | null {
  return a === null || b === null ? null : Math.round(b - a);
}

function yuzde(pay: number, payda: number): number | null {
  return payda === 0 ? null : Math.round((pay / payda) * 1000) / 10;
}

export function aylikRaporModeli(g: AylikRaporGirdisi): AylikRaporModeli {
  const { ilk, son } = ayGunleri(g.ay);
  const buAy = g.bugun.slice(0, 7) === g.ay;
  const kesim = g.bugun < son ? g.bugun : son;
  const sonGun = Number(son.slice(8));
  const itibariyla = `${formatGun(g.bugun)} itibarıyla`;

  // Etkinlikler: ayın etkinlikleri, Etkinlikler ekranının durum kuralıyla.
  const ayinEtkinlikleri = (g.etkinlikler ?? [])
    .filter((e) => ilk <= e.gun && e.gun <= son)
    .sort(etkinlikSirasi);
  const dokum: DokumSatiri[] = ayinEtkinlikleri.map((e) => ({
    id: e.id,
    gun: formatKisaGun(e.gun),
    saat: e.baslangicSaati,
    ad: e.ad,
    turGrubu: e.turGrubu,
    durum: dokumDurumu(e, g.simdi),
  }));
  const gerceklesen = dokum.filter((d) => d.durum !== "planlandi").length;
  const plan = {
    planlanan: dokum.length,
    gerceklesen,
    yuzde: yuzde(gerceklesen, dokum.length),
    not: g.ay < g.bugun.slice(0, 7) ? "Ay tamamlandı" : itibariyla,
    turler: ETKINLIK_TURU_GRUPLARI.map((t) => {
      const turun = dokum.filter((d) => d.turGrubu === t.kod);
      return {
        kod: t.kod,
        ad: t.ad,
        planlanan: turun.length,
        gerceklesen: turun.filter((d) => d.durum !== "planlandi").length,
      };
    }),
  };

  // Aktif katılımcı: ayın gerçekleşmiş son program günleri.
  const gunler = (g.aktiflik ?? [])
    .filter(
      (o) =>
        !o.gelecek &&
        o.payda !== null &&
        o.payda > 0 &&
        ilk <= o.gun &&
        o.gun <= kesim,
    )
    .slice(-SON_NOKTA_SAYISI);
  const sonAktif = gunler.at(-1);
  const aktif = sonAktif
    ? {
        gunler: gunler.map((o) => ({
          gun: formatKisaGun(o.gun),
          kisi: o.kisiSayisi ?? 0,
          payda: o.payda ?? 0,
        })),
        son: {
          gun: formatKisaGun(sonAktif.gun),
          kisi: sonAktif.kisiSayisi ?? 0,
          payda: sonAktif.payda ?? 0,
          oran: sonAktif.oran,
        },
      }
    : null;

  // Ekiplerin etkinlik katılımı: ayın son haftasına kadar son beş hafta.
  const seyir = ekipSeyri(g.ekip, son);
  const karsilastirma =
    seyir && seyir.etiketler.length >= 2
      ? (() => {
          const i = seyir.etiketler.length - 1;
          return {
            onceki: seyir.etiketler[i - 1],
            son: seyir.etiketler[i],
            satirlar: seyir.ekipler.map((e) => ({
              id: e.id,
              ad: e.ad,
              onceki: e.oranlar[i - 1],
              son: e.oranlar[i],
              fark: fark(e.oranlar[i - 1], e.oranlar[i]),
            })),
            program: {
              onceki: seyir.program[i - 1],
              son: seyir.program[i],
              fark: fark(seyir.program[i - 1], seyir.program[i]),
            },
          };
        })()
      : null;

  const sonHaftaOrani = seyir?.program.at(-1) ?? null;
  const kartlar: SayiKarti[] = [
    {
      etiket: "Aktif katılımcı",
      deger: aktif ? String(aktif.son.kisi) : null,
      ek: aktif ? `/ ${aktif.son.payda}` : "",
      // Alt yazı yok: "18 Ara program günü · %65,2" kaldırıldı (Sıla Aktaş,
      // 22 Aralık). Veri yoksa uyarı kalır.
      alt: aktif ? "" : "Bu ay program günü verisi yok",
    },
    {
      etiket: "Çıkan ürün",
      deger: g.urun ? String(g.urun.gerceklesen) : null,
      ek: g.urun
        ? `/ ${g.urun.hedef === null ? g.urun.hedefMetni : `Hedef ${g.urun.hedef}`}`
        : "",
      alt:
        g.urun?.tamamlanmaYuzdesi != null
          ? `Program dönemi · hedefin %${g.urun.tamamlanmaYuzdesi}'i`
          : "Program dönemi",
    },
    {
      etiket: "Gerçekleşen etkinlik",
      deger: g.etkinlikler ? String(plan.gerceklesen) : null,
      ek: g.etkinlikler ? `/ ${plan.planlanan}` : "",
      alt:
        plan.yuzde === null
          ? "Bu ay planlanan etkinlik yok"
          : `Planlananın ${formatOran(plan.yuzde)}'ü`,
    },
    {
      etiket: "Etkinlik katılımı",
      deger: sonHaftaOrani === null ? null : formatOran(sonHaftaOrani),
      ek: "",
      alt: seyir?.etiketler.length
        ? `Program ortalaması · ${seyir.etiketler.at(-1)} haftası`
        : "Program ortalaması",
    },
  ];

  return {
    ay: g.ay,
    baslik: ayAdi(g.ay),
    aralik: `1 – ${sonGun} ${ayAdi(g.ay)}${buAy ? ` · ${itibariyla}` : ""}`,
    veriVar: dokum.length > 0 || aktif !== null || seyir !== null,
    kartlar,
    seyir,
    karsilastirma,
    aktif,
    plan,
    dokum,
  };
}

/** Ekiplerin ve programın haftalık etkinlik katılımı; ayın sonuna kadar. */
function ekipSeyri(
  girdi: EkipHaftalikGirdisi | null,
  aySonu: Gun,
): AylikRaporModeli["seyir"] {
  if (girdi === null) return null;
  const seriler = ekipHaftalikDevam(girdi);
  const haftalar = (seriler[0]?.noktalar ?? [])
    .map((n, i) => ({ ...n, i }))
    .filter((n) => n.baslangic <= aySonu)
    .slice(-SON_NOKTA_SAYISI);
  if (haftalar.length === 0) return null;
  const ekipKimlikleri = new Set(seriler.map((e) => e.id));
  // Program ortalaması: ekiplerdeki bütün katılımcıların toplu devamı
  // (ekip oranlarının ortalaması değil; ana sayfa kartıyla aynı).
  const uyeler = girdi.uyelikler.filter((u) => ekipKimlikleri.has(u.ekipId));
  return {
    etiketler: haftalar.map((h) => formatKisaGun(h.baslangic)),
    sonDevamEdiyor: haftalar.at(-1)?.devamEdiyor ?? false,
    ekipler: seriler.map((e) => ({
      id: e.id,
      ad: e.ad,
      oranlar: haftalar.map((h) => e.noktalar[h.i]?.oran ?? null),
    })),
    program: aralikDevami(girdi, uyeler, haftalar).map((n) => n.oran),
  };
}
