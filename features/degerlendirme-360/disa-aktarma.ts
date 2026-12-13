import { formatTarihSaat } from "@/lib/tarih";

import {
  PROGRAM_BASI_VERI_YOK,
  seciliIterasyonlar,
  YON_METINLERI,
  type EnvanterIterasyonu,
  type EnvanterVerisi,
} from "./envanter-ilerlemesi";
import {
  guncelIsaretler,
  ISARET_ADLARI,
  KAYNAK_ADLARI,
  type Isaret,
  type YetkinlikIsareti,
} from "./ilerlemeyen-yetkinlikler";

// Ekip ve program sonuçlarını dışa aktarma · E5-T08 (US-5.1.6: AC-1–6)
//
// Saf kurallar: 360° ekranında o an seçili dönemin ekip ve program düzeyindeki
// sonuçlarından CSV üretir. Dosya ekranla aynı hesapları kullanır
// (seciliIterasyonlar, guncelIsaretler); yeniden hesaplamaz.
//
// Dosyaya girmeyenler (AC-5, AC-6, US-5.1.7 AC-4): kişi adı ve kişi düzeyi
// sonuç (katılımcı tabloları ve katılımcı düzeyindeki işaretler), öz algı
// etiketi, seviye, değerlendirici kimliği ve açık uçlu cevaplar.
//
// Bu ilk parçada dosyaya giren bölümler: envanter ilerlemesi (E5-T05) ve
// "İlerleme yok" / "Geriledi" işaretleri (E5-T06, E5-T07). Dönem sonuçları
// (E5-T02) ve dönemler arası değişim (E5-T04) ekrana gelince eklenecek.

/** Bütün puan ve farkların ölçeği (pizle_360_agirlik_v1: 1–5, sabit). */
export const OLCEK = { min: 1, max: 5 } as const;

export const DISA_AKTARMA_METINLERI = {
  dugme: "CSV indir",
  baslik: "360° değerlendirme sonuçları · ekip ve program düzeyi",
  olcek: `Ölçek: bütün puanlar ve farklar ${OLCEK.min}–${OLCEK.max} ölçeğinde.`,
  kisiYok:
    "Kişi adı, kişi düzeyi sonuç, öz algı etiketi, seviye, değerlendirici kimliği ve açık uçlu cevaplar bu dosyada yer almaz.",
  veriYok: "Veri yok",
  envanterYok: "Envanter verisi yok.",
  envanterHata: "Envanter verisi okunamadı.",
  iterasyonYok:
    "Seçili dönemin iterasyonu bilinmiyor; envanter ilerlemesi yok.",
  isaretYok: "İlerleme işaretleri henüz alınmadı.",
  isaretHicYok:
    "İşaretlenen yetkinlik yok. Seçili karşılaştırmada her yetkinlik eşiğin üstünde.",
} as const;

export interface DisaAktarmaGirdisi {
  /** Dönem seçicide seçili dönemin adı. */
  donemAdi: string;
  /** "08.12.2026 – 21.12.2026"; bilinmiyorsa null. */
  tarihAraligi: string | null;
  disaAktarmaAni: Date;
  /** Envanter ilerlemesi (E5-T05); bölüm ekranda yoksa null, okunamadıysa "hata". */
  envanter: EnvanterVerisi | "hata" | null;
  /** Seçili dönemin sprinti; envanter iterasyonunu bulmak için. */
  sprintId: string | null;
  /** İşaretler (E5-T06) ve karşılaştırma dönemleri (eskiden yeniye); yoksa null. */
  ilerleme: {
    donemler: readonly string[];
    isaretler: readonly YetkinlikIsareti[];
  } | null;
}

type Hucre = string | number | null;

/** Dosyadaki bir bölüm: başlık, isteğe bağlı açıklama ve tablo (ya da yalnız not). */
export interface DisaAktarmaBolumu {
  baslik: string;
  notlar: string[];
  sutunlar: string[];
  satirlar: Hucre[][];
}

const ortalamaBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
  useGrouping: false,
});
const sayiBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 20,
  useGrouping: false,
});
const farkBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 20,
  signDisplay: "exceptZero",
  useGrouping: false,
});

const ortalamaYaz = (o: number | null) =>
  o === null ? "—" : ortalamaBicimi.format(o);

const tr = new Intl.Collator("tr", { sensitivity: "base" });

/* ------------------------------------------------------------ Envanter */

function envanterBolumleri(
  envanter: EnvanterVerisi | "hata" | null,
  sprintId: string | null,
): DisaAktarmaBolumu[] {
  const bolum = (baslik: string, not: string): DisaAktarmaBolumu => ({
    baslik,
    notlar: [not],
    sutunlar: [],
    satirlar: [],
  });
  if (envanter === "hata")
    return [bolum("Envanter ilerlemesi", DISA_AKTARMA_METINLERI.envanterHata)];
  if (envanter === null || !envanter.gorunumVar)
    return [bolum("Envanter ilerlemesi", DISA_AKTARMA_METINLERI.envanterYok)];
  const { secili, sirayla } = seciliIterasyonlar(envanter, sprintId);
  if (secili === null)
    return [bolum("Envanter ilerlemesi", DISA_AKTARMA_METINLERI.iterasyonYok)];

  const program: DisaAktarmaBolumu = {
    baslik: `Envanter ilerlemesi · program · ${secili.ad}`,
    notlar: [
      "Dönem içi fark: bitiş envanteri − başlangıç envanteri (360°). Ortalama, farkı olan katılımcıların ortalamasıdır.",
    ],
    sutunlar: ["Yetkinlik", "Ortalama fark", "Katılımcı sayısı", "Yön"],
    satirlar: secili.program.map((p) => [
      p.yetkinlik,
      ortalamaYaz(p.ortalama),
      p.katilimciSayisi,
      p.yon === null ? "—" : YON_METINLERI[p.yon],
    ]),
  };

  const programOrtalamasi = new Map(
    secili.program.map((p) => [p.yetkinlik, p.ortalama]),
  );
  const ekip: DisaAktarmaBolumu = {
    baslik: `Envanter ilerlemesi · ekip · ${secili.ad}`,
    notlar: [],
    sutunlar: [
      "Ekip",
      "Yetkinlik",
      "Ortalama fark",
      "Katılımcı sayısı",
      "Program ortalaması",
    ],
    satirlar: [...secili.ekipler]
      .sort(
        (a, b) =>
          tr.compare(a.ekip, b.ekip) || tr.compare(a.yetkinlik, b.yetkinlik),
      )
      .map((e) => [
        e.ekip,
        e.yetkinlik,
        ortalamaYaz(e.ortalama),
        e.katilimciSayisi,
        ortalamaYaz(programOrtalamasi.get(e.yetkinlik) ?? null),
      ]),
  };

  const sirali: DisaAktarmaBolumu = {
    baslik: "Envanter ilerlemesi · sırayla (seçili iterasyona kadar)",
    notlar: [],
    sutunlar: [
      "İterasyon",
      "Düzey",
      "Yetkinlik",
      "Ortalama fark",
      "Katılımcı sayısı",
    ],
    satirlar: sirayla.flatMap((i: EnvanterIterasyonu) => [
      ...i.program.map((p) => [
        i.ad,
        "Program",
        p.yetkinlik,
        ortalamaYaz(p.ortalama),
        p.katilimciSayisi,
      ]),
      ...[...i.ekipler]
        .sort(
          (a, b) =>
            tr.compare(a.ekip, b.ekip) || tr.compare(a.yetkinlik, b.yetkinlik),
        )
        .map((e) => [
          i.ad,
          `Ekip · ${e.ekip}`,
          e.yetkinlik,
          ortalamaYaz(e.ortalama),
          e.katilimciSayisi,
        ]),
    ]),
  };

  return [
    program,
    ekip,
    sirali,
    bolum("Programın başından bu yana", PROGRAM_BASI_VERI_YOK),
  ];
}

/* ----------------------------------------------------------- İşaretler */

function isaretSirasi(a: Isaret, b: Isaret): number {
  const duzey = (i: Isaret) => (i.duzey === "program" ? 0 : 1);
  return (
    duzey(a) - duzey(b) ||
    tr.compare(a.ekipAdi ?? "", b.ekipAdi ?? "") ||
    (a.tur === b.tur ? 0 : a.tur === "geriledi" ? -1 : 1) ||
    tr.compare(a.yetkinlikAdi, b.yetkinlikAdi)
  );
}

function isaretBolumu(
  ilerleme: DisaAktarmaGirdisi["ilerleme"],
): DisaAktarmaBolumu {
  const baslik = "İlerlemeyen yetkinlikler · program ve ekip";
  if (ilerleme === null)
    return {
      baslik,
      notlar: [DISA_AKTARMA_METINLERI.isaretYok],
      sutunlar: [],
      satirlar: [],
    };
  // Katılımcı düzeyindeki işaretler kişi düzeyi sonuçtur; dosyaya girmez.
  const isaretler = guncelIsaretler({ ...ilerleme, kirilim: [] })
    .filter((i) => i.duzey !== "katilimci")
    .sort(isaretSirasi);
  if (isaretler.length === 0)
    return {
      baslik,
      notlar: [DISA_AKTARMA_METINLERI.isaretHicYok],
      sutunlar: [],
      satirlar: [],
    };
  return {
    baslik,
    notlar: [],
    sutunlar: [
      "Düzey",
      "Ekip",
      "Yetkinlik",
      "İşaret",
      "Karşılaştırma",
      "Değişim",
      "Eşik",
      "Ardışık dönem",
    ],
    satirlar: isaretler.map((i) => [
      i.duzey === "program" ? "Program" : "Ekip",
      i.duzey === "program" ? "—" : (i.ekipAdi ?? i.ekipId ?? "—"),
      i.yetkinlikAdi,
      ISARET_ADLARI[i.tur],
      KAYNAK_ADLARI[i.kaynak],
      farkBicimi.format(i.degisim),
      `${sayiBicimi.format(i.esik)}${i.varsayilanEsik ? " (varsayılan)" : ""}`,
      i.ardisikDonem,
    ]),
  };
}

/* ---------------------------------------------------------------- Dosya */

/** Dosyanın bölümleri, ekrandaki sırayla. */
export function disaAktarmaBolumleri(
  g: DisaAktarmaGirdisi,
): DisaAktarmaBolumu[] {
  return [
    ...envanterBolumleri(g.envanter, g.sprintId),
    isaretBolumu(g.ilerleme),
  ];
}

/** Excel'in tr-TR ayarı ondalık ayırıcı olarak virgül kullandığı için ";". */
export const AYIRICI = ";";

/** Ayırıcı, tırnak ya da satır sonu içeren hücre tırnağa alınır. */
export function csvHucresi(h: Hucre): string {
  const s = h === null ? "" : typeof h === "number" ? sayiBicimi.format(h) : h;
  return /[";\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

const satir = (hucreler: readonly Hucre[]) =>
  hucreler.map(csvHucresi).join(AYIRICI);

/**
 * CSV metni (AC-3, AC-4): başta dönem, tarih aralığı, dışa aktarma tarihi ve
 * ölçek; sonra bölümler arada boş satırla. Excel'in Türkçe karakterleri doğru
 * açması için başta BOM, satır sonu CRLF.
 */
export function csvMetni(g: DisaAktarmaGirdisi): string {
  const M = DISA_AKTARMA_METINLERI;
  const satirlar: string[] = [
    satir([M.baslik]),
    satir(["Dönem", g.donemAdi]),
    satir(["Tarih aralığı", g.tarihAraligi ?? "Bilinmiyor"]),
    satir(["Dışa aktarma tarihi", formatTarihSaat(g.disaAktarmaAni)]),
    satir([M.olcek]),
    satir([M.kisiYok]),
  ];
  for (const b of disaAktarmaBolumleri(g)) {
    satirlar.push("", satir([b.baslik]));
    for (const n of b.notlar) satirlar.push(satir([n]));
    if (b.sutunlar.length > 0) {
      satirlar.push(satir(b.sutunlar));
      if (b.satirlar.length === 0) satirlar.push(satir([M.veriYok]));
      for (const s of b.satirlar) satirlar.push(satir(s));
    }
  }
  return `﻿${satirlar.join("\r\n")}\r\n`;
}

/** "360-sonuclari-sprint-3-2026-12-13.csv": ASCII, boşluksuz. */
export function dosyaAdi(donemAdi: string, an: Date): string {
  const gun = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
  }).format(an);
  const ad = donemAdi
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `360-sonuclari-${ad || "donem"}-${gun}.csv`;
}
