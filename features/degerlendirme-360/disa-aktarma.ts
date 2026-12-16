import {
  aradakiDonemler,
  DEGERLENDIRICILER,
  donemSirasi,
  ekipDegisimleri360,
  KARSILASTIRMA_METINLERI,
  programDegisimi,
  YON_GORUNUMU,
  type Degerlendirici,
  type DegisimHucresi,
  type KarsilastirmaSecimi,
} from "@/lib/donem-karsilastirma";
import { formatTarihSaat } from "@/lib/tarih";

import type { KarsilastirmaVerisi } from "./karsilastirma-girdisi";

import {
  genelSatirAdi,
  puanMetni,
  SONUC_TURLERI,
  SONUC_TURU_ADLARI,
  SONUC_YOK,
  type DonemSonuclari,
  type Ortalama,
} from "./donem-sonuclari";
import {
  PROGRAM_BASI_VERI_YOK,
  seciliIterasyonlar,
  YON_METINLERI,
  type EnvanterIterasyonu,
  type EnvanterVerisi,
} from "@/lib/envanter-ilerlemesi";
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
// Dosyaya giren bölümler, ekrandaki sırayla: program ve ekip dönem sonuçları
// (E5-T02), envanter ilerlemesi (E5-T05), "İlerleme yok" / "Geriledi"
// işaretleri (E5-T06, E5-T07) ve dönemler arası değişim (E5-T04, takip PR'ı:
// program ve ekip düzeyi; ekranda seçili iki dönem ve değerlendirici türü).
// Katılımcı düzeyindeki değişim kişi düzeyi sonuçtur, girmez. Aynı bölümler
// CSV'ye ve yazdırma raporuna (PDF) girer.

/** Bütün puan ve farkların ölçeği (pizle_360_agirlik_v1: 1–5, sabit). */
export const OLCEK = { min: 1, max: 5 } as const;

export const DISA_AKTARMA_METINLERI = {
  dugme: "CSV indir",
  pdfDugmesi: "PDF indir",
  pdfIpucu:
    "Yazdırma penceresinde hedef olarak “PDF olarak kaydet”i seçin. PDF'e kişi düzeyindeki tablolar girmez.",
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
  /** Program ve ekip dönem sonuçları (E5-T02, sunucuda hesaplanmış); yoksa null. */
  donemSonuclari: DonemSonuclari | null;
  /** Envanter ilerlemesi (E5-T05); bölüm ekranda yoksa null, okunamadıysa "hata". */
  envanter: EnvanterVerisi | "hata" | null;
  /** Seçili dönemin sprinti; envanter iterasyonunu bulmak için. */
  sprintId: string | null;
  /** İşaretler (E5-T06) ve karşılaştırma dönemleri (eskiden yeniye); yoksa null. */
  ilerleme: {
    donemler: readonly string[];
    isaretler: readonly YetkinlikIsareti[];
  } | null;
  /**
   * İki dönem karşılaştırması (E5-T04): ekranda seçili iki dönem ve
   * değerlendirici türü. Bölüm ekranda yoksa (kişi düzeyi yetkisi yok) null
   * ya da verilmez; dosyada da yer almaz.
   */
  degisim?: {
    veri: KarsilastirmaVerisi;
    secim: KarsilastirmaSecimi;
    tur: Degerlendirici;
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

/* ------------------------------------------------------ Dönem sonuçları */

const katilimci = (o: Ortalama) => (o.sayi > 0 ? o.sayi : null);

function donemSonucBolumleri(s: DonemSonuclari | null): DisaAktarmaBolumu[] {
  if (s === null)
    return [
      {
        baslik: "Program ve ekip dönem sonuçları",
        notlar: [DISA_AKTARMA_METINLERI.veriYok],
        sutunlar: [],
        satirlar: [],
      },
    ];

  // Program: her yetkinlik ve genel dönem puanı, toplam ve her tür ayrı satır.
  const program: DisaAktarmaBolumu = {
    baslik: "Program dönem sonuçları",
    notlar: [
      "Program sonucu, geçerli katılımcıların ortalamasıdır. Genel dönem puanı yetkinlik sonuçlarından türetilmez.",
    ],
    sutunlar: ["Yetkinlik", "Değerlendirici türü", "Puan", "Katılımcı sayısı"],
    satirlar: [
      ...s.program.yetkinlikler.flatMap((y) =>
        SONUC_TURLERI.map((t) => [
          y.ad,
          SONUC_TURU_ADLARI[t],
          puanMetni(y.turler[t].deger),
          katilimci(y.turler[t]),
        ]),
      ),
      ...SONUC_TURLERI.map((t) => [
        genelSatirAdi("toplam"),
        SONUC_TURU_ADLARI[t],
        puanMetni(s.program.genel[t].deger),
        katilimci(s.program.genel[t]),
      ]),
    ],
  };

  // Ekip: 360'ın hazır değerleri yalnız toplamda var; türe göre ekip sonucu
  // 360'tan gelmiyor (E5-T02 kararı), bu yüzden dosyada yalnız toplam.
  const programToplami = new Map(
    s.program.yetkinlikler.map((y) => [y.id, y.turler.toplam.deger]),
  );
  const ekip: DisaAktarmaBolumu = {
    baslik: "Ekip dönem sonuçları",
    notlar: [
      "Ekip değerleri 360°'tan hazır gelir. Değerlendirici türüne göre ekip sonucu 360°'tan gelmediği için yalnız toplam yazar.",
    ],
    sutunlar: [
      "Ekip",
      "Yetkinlik",
      "Ekip puanı",
      "Katılımcı sayısı",
      "Program puanı",
    ],
    satirlar: s.ekipler.flatMap((e) =>
      !e.sonucVar
        ? [[e.ekip, SONUC_YOK, null, null, null]]
        : [
            ...e.yetkinlikler.map((y) => [
              e.ekip,
              y.ad,
              puanMetni(y.turler.toplam.deger),
              katilimci(y.turler.toplam),
              puanMetni(programToplami.get(y.id) ?? null),
            ]),
            [
              e.ekip,
              genelSatirAdi("toplam"),
              puanMetni(e.genel.toplam.deger),
              katilimci(e.genel.toplam),
              puanMetni(s.program.genel.toplam.deger),
            ],
          ],
    ),
  };
  return [program, ekip];
}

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

/* ------------------------------------------------- Dönemler arası değişim */

const DEGISIM_BASLIGI = "Dönemler arası değişim";

/**
 * Değişim hücresi: [başlangıç, karşılaştırma, değişim, yön]; yoksa neden.
 * Değişim Program İzleme'nin ortalamalarından çıkar: ekrandaki gibi iki
 * ondalık ve işaretli (ortalamaBicimi; Selçuk, #249 incelemesi).
 */
function degisimHucreleri(h: DegisimHucresi | undefined): Hucre[] {
  if (h === undefined)
    return [null, null, DISA_AKTARMA_METINLERI.veriYok, null];
  if (h.durum === "yok") return [null, null, h.neden, null];
  return [
    puanMetni(h.degisim.baslangic),
    puanMetni(h.degisim.karsilastirma),
    ortalamaBicimi.format(h.degisim.fark),
    YON_GORUNUMU[h.degisim.yon].metin,
  ];
}

function degisimBolumleri(
  d: DisaAktarmaGirdisi["degisim"],
): DisaAktarmaBolumu[] {
  if (!d) return [];
  const { veri, secim, tur } = d;
  if (secim.durum !== "secili") {
    return [
      {
        baslik: DEGISIM_BASLIGI,
        notlar: [
          secim.durum === "tek_donem"
            ? KARSILASTIRMA_METINLERI.tekDonem
            : KARSILASTIRMA_METINLERI.donemYok,
        ],
        sutunlar: [],
        satirlar: [],
      },
    ];
  }
  const b = secim.baslangic.ad;
  const k = secim.karsilastirma.ad;
  const turAdi = DEGERLENDIRICILER.find((x) => x.kod === tur)?.ad ?? tur;
  const program = programDegisimi(veri.kayitlar, secim, tur);
  const programHucresi = new Map(program.map((p) => [p.yetkinlik, p.hucre]));

  const programBolumu: DisaAktarmaBolumu = {
    baslik: `${DEGISIM_BASLIGI} · program · ${b} → ${k}`,
    notlar: [
      `Başlangıç dönemi: ${b}. Karşılaştırma dönemi: ${k}. Değerlendirici türü: ${turAdi}.`,
      "Değişim, 360°'ın iki dönem için verdiği değerlerin farkıdır (karşılaştırma − başlangıç); yeniden hesaplanmaz. Program değeri, o dönemde puanı gösterilebilen katılımcıların ortalamasıdır.",
      ...(program.length === 0 ? ["Bu türde iki dönemde de puan yok."] : []),
    ],
    sutunlar:
      program.length === 0
        ? []
        : [
            "Yetkinlik",
            `Başlangıç (${b})`,
            `Karşılaştırma (${k})`,
            "Değişim",
            "Yön",
          ],
    satirlar: program.map((p) => [p.yetkinlik, ...degisimHucreleri(p.hucre)]),
  };

  // Ardışık olmayan seçimde aradaki dönemler sırayla (ekrandaki tablo).
  const aradakiler = aradakiDonemler(veri.secenekler, secim);
  const donemler = [secim.baslangic, ...aradakiler, secim.karsilastirma];
  const siraBolumu: DisaAktarmaBolumu[] =
    aradakiler.length === 0
      ? []
      : [
          {
            baslik: `${DEGISIM_BASLIGI} · program · dönemler sırayla`,
            notlar: ["Değişim yine seçilen iki dönem arasındadır."],
            sutunlar: ["Yetkinlik", ...donemler.map((x) => x.ad)],
            satirlar: donemSirasi(veri.kayitlar, donemler, tur).map((s) => [
              s.yetkinlik,
              ...s.degerler.map((v) => puanMetni(v)),
            ]),
          },
        ];

  const ekipler = ekipDegisimleri360(
    veri.kayitlar,
    veri.ekipPuanlari,
    secim,
    tur,
  );
  const ekipBolumu: DisaAktarmaBolumu = {
    baslik: `${DEGISIM_BASLIGI} · ekip · ${b} → ${k}`,
    notlar: [
      "Ekip değerleri 360°'tan hazır gelir. Yalnızca iki dönemde de sonucu olan ekiplerin değişimi yazar.",
    ],
    sutunlar: [
      "Ekip",
      "Yetkinlik",
      `Başlangıç (${b})`,
      `Karşılaştırma (${k})`,
      "Değişim",
      "Yön",
      "Program değişimi",
    ],
    satirlar: ekipler.flatMap((e) =>
      e.durum !== "iki_donem"
        ? [[e.ekip, "—", null, null, e.neden, null, null]]
        : e.yetkinlikler.map((y) => {
            const ph = programHucresi.get(y.yetkinlik);
            return [
              e.ekip,
              y.yetkinlik,
              ...degisimHucreleri(y.hucre),
              ph?.durum === "var"
                ? ortalamaBicimi.format(ph.degisim.fark)
                : null,
            ];
          }),
    ),
  };

  return [programBolumu, ...siraBolumu, ekipBolumu];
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
    ...donemSonucBolumleri(g.donemSonuclari),
    ...envanterBolumleri(g.envanter, g.sprintId),
    ...degisimBolumleri(g.degisim),
    isaretBolumu(g.ilerleme),
  ];
}

/** Dosyanın başındaki bilgiler (AC-4); CSV ve yazdırma raporu aynısını yazar. */
export function ustBilgi(g: DisaAktarmaGirdisi): [string, string][] {
  return [
    ["Dönem", g.donemAdi],
    ["Tarih aralığı", g.tarihAraligi ?? "Bilinmiyor"],
    ["Dışa aktarma tarihi", formatTarihSaat(g.disaAktarmaAni)],
  ];
}

/** Excel'in tr-TR ayarı ondalık ayırıcı olarak virgül kullandığı için ";". */
export const AYIRICI = ";";

/** Excel'in formül sandığı ilk karakterler (=, +, -, @, sekme, CR). */
const FORMUL_BASI = /^[=+\-@\t\r]/;
/** İşaretli sayı metni ("+0,04", "-0,4"): formül değil, olduğu gibi kalır. */
const SAYI_METNI = /^[+-]?\d+(,\d+)?$/;

/**
 * Yetkinlik ve ekip adları 360'ta serbest metin: formül karakteriyle başlayan
 * metin hücresinin başına `'` eklenir, Excel onu formül olarak çalıştırmaz.
 * Sayılar ve işaretli sayı metinleri hariç. Ayırıcı, tırnak ya da satır sonu
 * içeren hücre tırnağa alınır.
 */
export function csvHucresi(h: Hucre): string {
  let s = h === null ? "" : typeof h === "number" ? sayiBicimi.format(h) : h;
  if (typeof h === "string" && FORMUL_BASI.test(s) && !SAYI_METNI.test(s)) {
    s = `'${s}`;
  }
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
    ...ustBilgi(g).map(([etiket, deger]) => satir([etiket, deger])),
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
