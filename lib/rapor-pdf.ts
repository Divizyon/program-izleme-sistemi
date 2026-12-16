import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";

import type { RaporDosyasi, RaporTablosu } from "@/lib/rapor-dosyasi";

// Raporlar · PDF dosyası · E9-T05 (US-9.1.3, US-9.2.3)
//
// RaporDosyasi modelinden sunucuda kodla üretilen PDF (pdf-lib; Selçuk,
// 17 Aralık): E9-T06 dosyayı arşive kaydedeceği için tarayıcının yazdırma
// penceresi yetmez. Excel (lib/rapor-excel.ts) aynı modelden yazılır.
//
// Türkçe karakterler için yazı tipi gömülür: Geist (SIL OFL 1.1, `geist`
// paketi). Yalnız kullanılan harfler gömülür (subset). Yazı tipi dosyaları
// sunucu paketine next.config.ts · outputFileTracingIncludes ile girer.
//
// Sayfa A4 dikey. Uzun metin satıra sarılır; tablo sayfaya sığmazsa yeni
// sayfada sütun başlıklarıyla sürer.

export const PDF_MIME_TURU = "application/pdf";

// Tam yollar: dosya izleyicisi (nft) yalnız bu iki dosyayı pakete alır.
const NORMAL_YAZI_TIPI = path.join(
  process.cwd(),
  "node_modules/geist/dist/fonts/geist-sans/Geist-Regular.ttf",
);
const KALIN_YAZI_TIPI = path.join(
  process.cwd(),
  "node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.ttf",
);

export interface RaporYaziTipleri {
  normal: Uint8Array;
  kalin: Uint8Array;
}

let yaziTipiOnbellegi: Promise<RaporYaziTipleri> | null = null;

/** Geist Regular ve SemiBold; süreç boyunca bir kez okunur. */
export function raporYaziTipleriniOku(): Promise<RaporYaziTipleri> {
  yaziTipiOnbellegi ??= Promise.all([
    readFile(NORMAL_YAZI_TIPI),
    readFile(KALIN_YAZI_TIPI),
  ])
    .then(([normal, kalin]) => ({
      normal: new Uint8Array(normal),
      kalin: new Uint8Array(kalin),
    }))
    .catch((hata: unknown) => {
      // Okunamadıysa bir sonraki istek yeniden dener.
      yaziTipiOnbellegi = null;
      throw hata;
    });
  return yaziTipiOnbellegi;
}

const A4 = { en: 595.28, boy: 841.89 } as const;
const KENAR = 40;
const ICERIK_ENI = A4.en - 2 * KENAR;
const HUCRE_BOSLUGU = 4;

const BOYUT = { baslik: 15, altBaslik: 11.5, metin: 9.5 } as const;
const SATIR_ARALIGI = 1.35;

const RENK = {
  metin: rgb(0.1, 0.1, 0.12),
  soluk: rgb(0.38, 0.38, 0.42),
  cizgi: rgb(0.82, 0.82, 0.85),
  baslikZemini: rgb(0.94, 0.94, 0.96),
} as const;

/** Metni verilen genişliğe sığacak satırlara böler; çok uzun sözcük bölünür. */
export function satiraSar(
  metin: string,
  genislik: number,
  olc: (parca: string) => number,
): string[] {
  const satirlar: string[] = [];
  for (const paragraf of metin.split("\n")) {
    let satir = "";
    for (const sozcuk of paragraf.split(/\s+/).filter(Boolean)) {
      const aday = satir ? `${satir} ${sozcuk}` : sozcuk;
      if (olc(aday) <= genislik) {
        satir = aday;
        continue;
      }
      if (satir) satirlar.push(satir);
      // Sözcük tek başına sığmıyorsa harf harf bölünür.
      let kalan = sozcuk;
      while (olc(kalan) > genislik && kalan.length > 1) {
        let kes = kalan.length - 1;
        while (kes > 1 && olc(kalan.slice(0, kes)) > genislik) kes--;
        satirlar.push(kalan.slice(0, kes));
        kalan = kalan.slice(kes);
      }
      satir = kalan;
    }
    satirlar.push(satir);
  }
  return satirlar;
}

/**
 * Sütun genişlikleri. Sığıyorsa her sütun doğal eni (en uzun hücresi) kadar
 * olur, artan en orantılı dağıtılır. Sığmıyorsa kısa sütunlar doğal enini
 * korur (bölünmez); kalan en, uzun sütunlar arasında eşit paylaşılır.
 */
export function sutunGenislikleri(
  dogalGenislikler: readonly number[],
  toplamEn: number,
): number[] {
  const taban = dogalGenislikler.map((g) => Math.max(g, 36));
  const toplam = taban.reduce((a, b) => a + b, 0);
  if (toplam <= toplamEn) {
    return taban.map((g) => (g / toplam) * toplamEn);
  }
  const enler: number[] = new Array<number>(taban.length).fill(0);
  let kalanEn = toplamEn;
  let kalanlar = taban.map((g, i) => ({ g, i })).sort((x, y) => x.g - y.g);
  // Kısadan uzuna: eşit paya sığan sütun doğal enini alır.
  while (kalanlar.length > 0) {
    const pay = kalanEn / kalanlar.length;
    const [enKisa] = kalanlar;
    if (!enKisa || enKisa.g > pay) break;
    enler[enKisa.i] = enKisa.g;
    kalanEn -= enKisa.g;
    kalanlar = kalanlar.slice(1);
  }
  const pay = kalanlar.length > 0 ? kalanEn / kalanlar.length : 0;
  for (const { i } of kalanlar) enler[i] = pay;
  return enler;
}

class Yazici {
  private sayfa: PDFPage;
  private y: number;

  constructor(
    private readonly belge: PDFDocument,
    private readonly normal: PDFFont,
    private readonly kalin: PDFFont,
  ) {
    this.sayfa = belge.addPage([A4.en, A4.boy]);
    this.y = A4.boy - KENAR;
  }

  private satirYuksekligi(boyut: number): number {
    return boyut * SATIR_ARALIGI;
  }

  yeniSayfa(): void {
    this.sayfa = this.belge.addPage([A4.en, A4.boy]);
    this.y = A4.boy - KENAR;
  }

  /** Yükseklik kadar yer yoksa yeni sayfa açar; açtıysa true. */
  yerAyir(yukseklik: number): boolean {
    if (this.y - yukseklik >= KENAR) return false;
    this.yeniSayfa();
    return true;
  }

  bosluk(miktar: number): void {
    this.y -= miktar;
  }

  paragraf(
    metin: string,
    secenek: { boyut?: number; kalin?: boolean; renk?: typeof RENK.metin } = {},
  ): void {
    const boyut = secenek.boyut ?? BOYUT.metin;
    const font = secenek.kalin ? this.kalin : this.normal;
    const satirY = this.satirYuksekligi(boyut);
    for (const satir of satiraSar(metin, ICERIK_ENI, (p) =>
      font.widthOfTextAtSize(p, boyut),
    )) {
      this.yerAyir(satirY);
      this.y -= satirY;
      this.sayfa.drawText(satir, {
        x: KENAR,
        y: this.y + (satirY - boyut) / 2 + boyut * 0.2,
        size: boyut,
        font,
        color: secenek.renk ?? RENK.metin,
      });
    }
  }

  /** Etiket–değer çiftleri: etiket kalın, sol sütunda. */
  ciftler(ciftler: ReadonlyArray<readonly [string, string]>): void {
    const boyut = BOYUT.metin;
    const etiketEni =
      Math.max(
        ...ciftler.map(([e]) => this.kalin.widthOfTextAtSize(e, boyut)),
      ) + 12;
    const degerEni = ICERIK_ENI - etiketEni;
    const satirY = this.satirYuksekligi(boyut);
    for (const [etiket, deger] of ciftler) {
      const satirlar = satiraSar(deger, degerEni, (p) =>
        this.normal.widthOfTextAtSize(p, boyut),
      );
      this.yerAyir(satirY * satirlar.length);
      const ust = this.y;
      this.sayfa.drawText(etiket, {
        x: KENAR,
        y: ust - satirY + boyut * 0.3,
        size: boyut,
        font: this.kalin,
        color: RENK.soluk,
      });
      satirlar.forEach((satir, i) => {
        this.sayfa.drawText(satir, {
          x: KENAR + etiketEni,
          y: ust - satirY * (i + 1) + boyut * 0.3,
          size: boyut,
          font: this.normal,
          color: RENK.metin,
        });
      });
      this.y = ust - satirY * satirlar.length;
    }
  }

  tablo(tablo: RaporTablosu): void {
    const boyut = BOYUT.metin;
    const satirY = this.satirYuksekligi(boyut);
    const olc = (font: PDFFont) => (p: string) =>
      font.widthOfTextAtSize(p, boyut);

    const dogal = tablo.sutunlar.map(
      (baslik, i) =>
        Math.max(
          olc(this.kalin)(baslik),
          ...tablo.satirlar.map((s) => olc(this.normal)(s[i] ?? "")),
        ) +
        2 * HUCRE_BOSLUGU,
    );
    const enler = sutunGenislikleri(dogal, ICERIK_ENI);

    const satiriHazirla = (hucreler: readonly string[], font: PDFFont) => {
      const sarili = enler.map((en, i) =>
        satiraSar(hucreler[i] ?? "", en - 2 * HUCRE_BOSLUGU, olc(font)),
      );
      const yukseklik =
        Math.max(...sarili.map((s) => s.length)) * satirY + 2 * HUCRE_BOSLUGU;
      return { sarili, yukseklik };
    };

    const ciz = (
      hazir: ReturnType<typeof satiriHazirla>,
      font: PDFFont,
      zemin: boolean,
    ) => {
      const ust = this.y;
      if (zemin) {
        this.sayfa.drawRectangle({
          x: KENAR,
          y: ust - hazir.yukseklik,
          width: ICERIK_ENI,
          height: hazir.yukseklik,
          color: RENK.baslikZemini,
        });
      }
      let x = KENAR;
      hazir.sarili.forEach((satirlar, i) => {
        satirlar.forEach((satir, j) => {
          this.sayfa.drawText(satir, {
            x: x + HUCRE_BOSLUGU,
            y: ust - HUCRE_BOSLUGU - satirY * (j + 1) + boyut * 0.3,
            size: boyut,
            font,
            color: RENK.metin,
          });
        });
        x += enler[i] ?? 0;
      });
      this.y = ust - hazir.yukseklik;
      this.sayfa.drawLine({
        start: { x: KENAR, y: this.y },
        end: { x: KENAR + ICERIK_ENI, y: this.y },
        thickness: 0.5,
        color: RENK.cizgi,
      });
    };

    const baslikSatiri = satiriHazirla(tablo.sutunlar, this.kalin);
    // Tablo başlığı, sütun başlıkları ve ilk satır aynı sayfada başlar.
    const ilk = tablo.satirlar[0]
      ? satiriHazirla(tablo.satirlar[0], this.normal).yukseklik
      : 0;
    this.yerAyir(
      this.satirYuksekligi(BOYUT.altBaslik) + 4 + baslikSatiri.yukseklik + ilk,
    );
    this.paragraf(tablo.baslik, { boyut: BOYUT.altBaslik, kalin: true });
    this.bosluk(4);
    ciz(baslikSatiri, this.kalin, true);

    for (const satir of tablo.satirlar) {
      const hazir = satiriHazirla(satir, this.normal);
      if (this.yerAyir(hazir.yukseklik)) {
        // Yeni sayfada sütun başlıkları yinelenir.
        ciz(baslikSatiri, this.kalin, true);
      }
      ciz(hazir, this.normal, false);
    }
  }
}

/** Dosyanın PDF baytları. Yazı tipleri verilmezse geist paketinden okunur. */
export async function pdfDosyasiUret(
  dosya: RaporDosyasi,
  yaziTipleri?: RaporYaziTipleri,
): Promise<Uint8Array> {
  const tipler = yaziTipleri ?? (await raporYaziTipleriniOku());
  const belge = await PDFDocument.create();
  belge.registerFontkit(fontkit);
  belge.setTitle(dosya.baslik);
  belge.setCreator("Program İzleme Sistemi");
  belge.setProducer("Program İzleme Sistemi");
  const [normal, kalin] = await Promise.all([
    belge.embedFont(tipler.normal, { subset: true }),
    belge.embedFont(tipler.kalin, { subset: true }),
  ]);

  const yazici = new Yazici(belge, normal, kalin);
  yazici.paragraf(dosya.baslik, { boyut: BOYUT.baslik, kalin: true });
  yazici.bosluk(8);
  yazici.ciftler(dosya.ustBilgi);

  if (dosya.notlar.length > 0) {
    yazici.bosluk(10);
    for (const not of dosya.notlar) yazici.paragraf(not, { kalin: true });
  }

  for (const tablo of dosya.tablolar) {
    yazici.bosluk(14);
    yazici.tablo(tablo);
  }

  return belge.save();
}
