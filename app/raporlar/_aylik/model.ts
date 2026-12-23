import { formatOran, gunEkle, haftaAraligi, type Gun } from "@/lib/devam";
import {
  aktifEkipKimlikleri,
  aralikDevami,
  type EkipHaftalikGirdisi,
} from "@/lib/ekip-haftalik-devam";
import {
  ETKINLIK_TURU_GRUPLARI,
  type EtkinlikTuruGrupKodu,
} from "@/lib/etkinlik-turu";
import {
  GELISIM_PROGRAMLARI,
  type GelisimProgrami,
} from "@/lib/gelisim-programi";
import type { OranGunu } from "@/lib/gunluk-aktiflik-orani";
import { iyelikli } from "@/lib/iyelik-eki";
import {
  ornekAktifKatilimci,
  TOPLAM_KATILIMCI,
} from "@/lib/ornek-program-verisi";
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
// program adları ve etkinlik adları gider; kişi düzeyi veri yok.
//
// Sıla Aktaş, 23 Aralık: Katılım seyri ekiplere değil programlara göre; Etkinlik
// dökümünde ve Aktif katılımcı'da Animasyon ile Yeni Medya da var. İki
// programın gerçek verisi gelene kadar örnek veri (lib/ornek-program-verisi).

/** Katılım seyrinde gösterilen en çok hafta. */
export const SEYIR_HAFTA_SAYISI = 5;
/** Aktif katılımcı grafiğindeki hafta (Sıla Aktaş, 23 Aralık). */
export const AKTIF_HAFTA_SAYISI = 4;
/** Katılım seyrindeki sıra. */
const SEYIR_PROGRAMLARI = ["animasyon", "yazilim", "yeni_medya"] as const;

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

export interface SeyirProgrami {
  kod: GelisimProgrami;
  /** "Yeni Medya" */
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
  /** PDF'in ilk sayfasındaki kartlar; ekranda yok (Sıla Aktaş, 23 Aralık). */
  kartlar: SayiKarti[];
  seyir: {
    etiketler: string[];
    programlar: SeyirProgrami[];
    /** Üç programın toplu katılımı; birinin verisi yoksa o hafta null. */
    ortalama: (number | null)[];
  } | null;
  /** Haftada ortalama aktif katılımcı; `hafta` pazartesi ("14 Ara"). */
  aktif: {
    haftalar: { hafta: string; kisi: number; payda: number }[];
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
  /** Animasyon ve Yeni Medya'nın örnek etkinlikleri; yalnız dökümde. */
  ornekEtkinlikler: readonly EkranEtkinligi[];
  /** Programların haftalık devam girdisi (T-32.1); okunamadıysa null. */
  programlar: Record<GelisimProgrami, EkipHaftalikGirdisi> | null;
}

/** Gerçekleşmiş etkinlikte Günlük'te katılım kaydı yoksa "Kayıt yok". */
export function dokumDurumu(
  e: EkranEtkinligi,
  simdi: Date,
): EtkinlikDokumDurumu {
  if (etkinlikDurumu(e, simdi) === "planlandi") return "planlandi";
  return e.katilim === null ? "kayit_yok" : "gerceklesti";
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
  const satirlar = (etkinlikler: readonly EkranEtkinligi[]): DokumSatiri[] =>
    etkinlikler
      .filter((e) => ilk <= e.gun && e.gun <= son)
      .sort(etkinlikSirasi)
      .map((e) => ({
        id: e.id,
        gun: formatKisaGun(e.gun),
        saat: e.baslangicSaati,
        ad: e.ad,
        turGrubu: e.turGrubu,
        durum: dokumDurumu(e, g.simdi),
      }));
  // Planlanan ve gerçekleşen yalnız gerçek etkinlikleri sayar.
  const gercek = satirlar(g.etkinlikler ?? []);
  const dokum = satirlar([...(g.etkinlikler ?? []), ...g.ornekEtkinlikler]);
  const gerceklesen = gercek.filter((d) => d.durum !== "planlandi").length;
  const plan = {
    planlanan: gercek.length,
    gerceklesen,
    yuzde: yuzde(gerceklesen, gercek.length),
    not: g.ay < g.bugun.slice(0, 7) ? "Ay tamamlandı" : itibariyla,
    turler: ETKINLIK_TURU_GRUPLARI.map((t) => {
      const turun = gercek.filter((d) => d.turGrubu === t.kod);
      return {
        kod: t.kod,
        ad: t.ad,
        planlanan: turun.length,
        gerceklesen: turun.filter((d) => d.durum !== "planlandi").length,
      };
    }),
  };

  const aktif = aktifHaftalar(g.aktiflik ?? [], ilk, kesim);
  const sonAktif = aktif?.haftalar.at(-1);
  const seyir = katilimSeyri(g.programlar, son);
  // Süren haftanın verisi eksik olabilir: verisi tam olan son hafta yazar.
  const sonOrtalama = seyir?.ortalama.findLast((o) => o !== null) ?? null;
  const kartlar: SayiKarti[] = [
    {
      etiket: "Aktif katılımcı",
      deger: sonAktif ? String(sonAktif.kisi) : null,
      ek: sonAktif ? `/ ${sonAktif.payda}` : "",
      // Alt yazı yok: "18 Ara program günü · %65,2" kaldırıldı (Sıla Aktaş,
      // 22 Aralık). Veri yoksa uyarı kalır.
      alt: sonAktif ? "" : "Bu ay program günü verisi yok",
    },
    {
      etiket: "Çıkan ürün",
      deger: g.urun ? String(g.urun.gerceklesen) : null,
      ek: g.urun
        ? `/ ${g.urun.hedef === null ? g.urun.hedefMetni : `Hedef ${g.urun.hedef}`}`
        : "",
      alt:
        g.urun?.tamamlanmaYuzdesi != null
          ? `Hedefin ${iyelikli(`%${g.urun.tamamlanmaYuzdesi}`)}`
          : "",
    },
    {
      etiket: "Gerçekleşen etkinlik",
      deger: g.etkinlikler ? String(plan.gerceklesen) : null,
      ek: g.etkinlikler ? `/ ${plan.planlanan}` : "",
      alt:
        plan.yuzde === null
          ? "Bu ay planlanan etkinlik yok"
          : `Planlananın ${iyelikli(formatOran(plan.yuzde))}`,
    },
    {
      etiket: "Etkinlik katılımı",
      deger: sonOrtalama === null ? null : formatOran(sonOrtalama),
      ek: "",
      alt: "",
    },
  ];

  return {
    ay: g.ay,
    baslik: ayAdi(g.ay),
    aralik: `1 – ${sonGun} ${ayAdi(g.ay)}${buAy ? ` · ${itibariyla}` : ""}`,
    veriVar: dokum.length > 0 || aktif !== null || seyir !== null,
    kartlar,
    seyir,
    aktif,
    plan,
    dokum,
  };
}

/**
 * Ayın sonuna kadarki son dört haftada, haftanın program günlerinde ortalama
 * aktif katılımcı. Toplam 150 kişidir (Sıla Aktaş, 23 Aralık): Günlük'teki
 * katılımcıların gerçek sayısına, 150'ye tamamlayan örnek kişiler eklenir.
 * Ayda gerçekleşmiş program günü yoksa null.
 */
function aktifHaftalar(
  aktiflik: readonly OranGunu[],
  ayBasi: Gun,
  kesim: Gun,
): AylikRaporModeli["aktif"] {
  const gunler = aktiflik.flatMap(({ gun, gelecek, kisiSayisi, payda }) =>
    !gelecek && payda !== null && payda > 0 && gun <= kesim
      ? [{ gun, kisi: kisiSayisi ?? 0, payda }]
      : [],
  );
  if (!gunler.some((o) => ayBasi <= o.gun)) return null;
  const haftalar = [
    ...new Set(gunler.map((o) => haftaAraligi(o.gun).baslangic)),
  ]
    .sort()
    .slice(-AKTIF_HAFTA_SAYISI);
  return {
    haftalar: haftalar.map((hafta) => {
      const o = gunler.filter((x) => haftaAraligi(x.gun).baslangic === hafta);
      const gercek = Math.round(o.reduce((t, x) => t + x.kisi, 0) / o.length);
      const gercekPayda = Math.max(...o.map((x) => x.payda));
      return {
        hafta: formatKisaGun(hafta),
        kisi:
          gercek + ornekAktifKatilimci(hafta, TOPLAM_KATILIMCI - gercekPayda),
        payda: Math.max(TOPLAM_KATILIMCI, gercekPayda),
      };
    }),
  };
}

/** Programların haftalık etkinlik katılımı; ayın sonuna kadar son beş hafta. */
function katilimSeyri(
  girdiler: AylikRaporGirdisi["programlar"],
  aySonu: Gun,
): AylikRaporModeli["seyir"] {
  if (girdiler === null) return null;
  const { programBaslangic, bugun } = girdiler.yazilim;
  const kesim = bugun < aySonu ? bugun : aySonu;
  const haftalar: { baslangic: Gun; bitis: Gun }[] = [];
  for (
    let baslangic = haftaAraligi(programBaslangic).baslangic;
    programBaslangic <= bugun && baslangic <= kesim;
    baslangic = gunEkle(baslangic, 7)
  ) {
    haftalar.push({ baslangic, bitis: gunEkle(baslangic, 6) });
  }
  const gosterilen = haftalar.slice(-SEYIR_HAFTA_SAYISI);
  if (gosterilen.length === 0) return null;

  const seriler = SEYIR_PROGRAMLARI.map((kod) => {
    const girdi = girdiler[kod];
    // Ana sayfa kartıyla aynı: aktif ekiplerdeki bütün katılımcıların toplu
    // devamı (ekip oranlarının ortalaması değil).
    const aktif = aktifEkipKimlikleri(girdi.uyelikler, girdi.bugun);
    const ekipler = new Set(
      girdi.ekipler.map((e) => e.id).filter((id) => aktif.has(id)),
    );
    return {
      kod,
      ad: GELISIM_PROGRAMLARI.find((p) => p.kod === kod)!.kisa,
      noktalar: aralikDevami(
        girdi,
        girdi.uyelikler.filter((u) => ekipler.has(u.ekipId)),
        gosterilen,
      ),
    };
  });

  return {
    etiketler: gosterilen.map((h) => formatKisaGun(h.baslangic)),
    programlar: seriler.map(({ kod, ad, noktalar }) => ({
      kod,
      ad,
      oranlar: noktalar.map((n) => n.oran),
    })),
    ortalama: gosterilen.map((_, i) => {
      let katilan = 0;
      let payda = 0;
      for (const { noktalar } of seriler) {
        const n = noktalar[i];
        if (n.oran === null) return null;
        katilan += n.oran * n.payda;
        payda += n.payda;
      }
      return katilan / payda;
    }),
  };
}
