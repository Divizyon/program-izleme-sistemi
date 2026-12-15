import { describe, expect, it } from "vitest";

import {
  csvHucresi,
  csvMetni,
  disaAktarmaBolumleri,
  dosyaAdi,
  type DisaAktarmaGirdisi,
} from "./disa-aktarma";
import type { DonemSonuclari, Ortalama, SonucTuru } from "./donem-sonuclari";
import type { EnvanterVerisi } from "@/lib/envanter-ilerlemesi";
import type { YetkinlikIsareti } from "./ilerlemeyen-yetkinlikler";

const AN = new Date("2026-12-13T10:30:00Z"); // 13.12.2026 13:30 Türkiye

const ENVANTER: EnvanterVerisi = {
  gorunumVar: true,
  sprintIterasyonlari: [
    { sprintId: "s1", iterasyonId: 1 },
    { sprintId: "s2", iterasyonId: 2 },
  ],
  iterasyonlar: [
    {
      iterasyonId: 1,
      ad: "İterasyon 1",
      katilimcilar: [],
      ekipler: [
        {
          ekip: "Arı",
          yetkinlik: "İletişim",
          ortalama: 0.5,
          katilimciSayisi: 2,
        },
      ],
      program: [
        {
          yetkinlik: "İletişim",
          ortalama: 0.5,
          katilimciSayisi: 2,
          yon: "artis",
        },
      ],
    },
    {
      iterasyonId: 2,
      ad: "İterasyon 2",
      katilimcilar: [
        {
          kisiId: "k1",
          ad: "Ali Demir",
          ekip: "Zeytin",
          yetkinlik: "İletişim",
          baslangic: 3,
          bitis: 3.25,
          fark: 0.25,
          beklenen: null,
        },
      ],
      ekipler: [
        {
          ekip: "Zeytin",
          yetkinlik: "İletişim",
          ortalama: 0.25,
          katilimciSayisi: 1,
        },
        {
          ekip: "Arı",
          yetkinlik: "İletişim",
          ortalama: -0.125,
          katilimciSayisi: 3,
        },
      ],
      program: [
        {
          yetkinlik: "İletişim",
          ortalama: 0.04,
          katilimciSayisi: 4,
          yon: "artis",
        },
        {
          yetkinlik: "Takım çalışması",
          ortalama: null,
          katilimciSayisi: 0,
          yon: null,
        },
      ],
    },
  ],
};

const bos: Ortalama = { deger: null, sayi: 0 };
const turler = (
  ek: Partial<Record<SonucTuru, Ortalama>>,
): Record<SonucTuru, Ortalama> => ({
  toplam: bos,
  self: bos,
  teammate: bos,
  mentor: bos,
  program_team: bos,
  ...ek,
});

const SONUCLAR: DonemSonuclari = {
  program: {
    yetkinlikler: [
      {
        id: "y1",
        ad: "İletişim",
        turler: turler({
          toplam: { deger: 3.75, sayi: 4 },
          self: { deger: 4, sayi: 4 },
        }),
      },
    ],
    genel: turler({ toplam: { deger: 3.5, sayi: 3 } }),
  },
  ekipler: [
    {
      ekip: "Arı",
      sonucVar: true,
      yetkinlikler: [
        {
          id: "y1",
          ad: "İletişim",
          turler: turler({ toplam: { deger: 4, sayi: 2 } }),
        },
      ],
      genel: turler({ toplam: { deger: 3.8, sayi: 2 } }),
    },
    { ekip: "Zeytin", sonucVar: false, yetkinlikler: [], genel: turler({}) },
  ],
};

const isaret = (ek: Partial<YetkinlikIsareti>): YetkinlikIsareti => ({
  donem: "d2",
  yetkinlikId: "y1",
  yetkinlikAdi: "İletişim",
  duzey: "program",
  ekipId: null,
  ekipAdi: null,
  katilimciId: null,
  katilimciAdi: null,
  tur: "ilerleme_yok",
  kaynak: "iki_donem",
  esik: 0.2,
  varsayilanEsik: true,
  degisim: 0.1,
  ...ek,
});

const girdi = (ek: Partial<DisaAktarmaGirdisi> = {}): DisaAktarmaGirdisi => ({
  donemAdi: "Sprint 2",
  tarihAraligi: "08.12.2026 – 21.12.2026",
  disaAktarmaAni: AN,
  donemSonuclari: SONUCLAR,
  envanter: ENVANTER,
  sprintId: "s2",
  ilerleme: {
    donemler: ["d1", "d2"],
    isaretler: [
      isaret({ donem: "d1" }),
      isaret({}),
      isaret({
        duzey: "ekip",
        ekipId: "e1",
        ekipAdi: "Arı",
        tur: "geriledi",
        degisim: -0.3,
        varsayilanEsik: false,
      }),
      isaret({
        duzey: "katilimci",
        ekipId: "e1",
        ekipAdi: "Arı",
        katilimciId: "k1",
        katilimciAdi: "Ali Demir",
      }),
    ],
  },
  ...ek,
});

describe("csvMetni (E5-T08 · US-5.1.6)", () => {
  const csv = csvMetni(girdi());
  const satirlar = csv.replace(/^﻿/, "").split("\r\n");

  it("BOM ile başlar, satırlar CRLF ile ayrılır", () => {
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv.endsWith("\r\n")).toBe(true);
  });

  it("dönem, tarih aralığı, dışa aktarma tarihi ve ölçek yazar (AC-4, AC-5)", () => {
    expect(satirlar).toContain("Dönem;Sprint 2");
    expect(satirlar).toContain("Tarih aralığı;08.12.2026 – 21.12.2026");
    expect(satirlar).toContain("Dışa aktarma tarihi;13.12.2026 13:30");
    expect(csv).toContain("1–5 ölçeğinde");
  });

  it("kişi adı ve katılımcı düzeyi sonuç yok (AC-6)", () => {
    expect(csv).not.toContain("Ali Demir");
    expect(csv).not.toContain("Katılımcı;");
    expect(csv).not.toMatch(/Düzey;.*\r\nKatılımcı/);
  });

  it("program dönem sonuçları: her yetkinlik ve tür, ölçekle; puanı yoksa 'veri yok' (E5-T02)", () => {
    expect(satirlar).toContain("İletişim;Toplam;3,8 / 5;4");
    expect(satirlar).toContain("İletişim;Kendini;4 / 5;4");
    expect(satirlar).toContain("İletişim;Mentor;veri yok;");
    expect(satirlar).toContain("Genel dönem puanı;Toplam;3,5 / 5;3");
  });

  it("ekip dönem sonuçları: yalnız toplam, yanında program puanı; sonucu olmayan ekip 'sonuç yok'", () => {
    expect(satirlar).toContain("Arı;İletişim;4 / 5;2;3,8 / 5");
    expect(satirlar).toContain("Arı;Genel dönem puanı;3,8 / 5;2;3,5 / 5");
    expect(satirlar).toContain("Zeytin;sonuç yok;;;");
  });

  it("bölümler ekrandaki sırayla: dönem sonuçları, envanter, işaretler", () => {
    const b = disaAktarmaBolumleri(girdi()).map((x) => x.baslik);
    expect(b[0]).toBe("Program dönem sonuçları");
    expect(b[1]).toBe("Ekip dönem sonuçları");
    expect(b[2]).toContain("Envanter ilerlemesi");
    expect(b.at(-1)).toContain("İlerlemeyen yetkinlikler");
  });

  it("envanter: seçili iterasyonun program ve ekip ortalamaları", () => {
    expect(satirlar).toContain("Envanter ilerlemesi · program · İterasyon 2");
    expect(satirlar).toContain("İletişim;+0,04;4;Artış");
    expect(satirlar).toContain("Takım çalışması;—;0;—");
    // Ekipler ada göre; yanında program ortalaması.
    const ari = satirlar.indexOf("Arı;İletişim;-0,13;3;+0,04");
    const zeytin = satirlar.indexOf("Zeytin;İletişim;+0,25;1;+0,04");
    expect(ari).toBeGreaterThan(-1);
    expect(zeytin).toBeGreaterThan(ari);
  });

  it("envanter sırayla: seçili iterasyona kadar, program ve ekip düzeyinde", () => {
    expect(satirlar).toContain("İterasyon 1;Program;İletişim;+0,5;2");
    expect(satirlar).toContain("İterasyon 1;Ekip · Arı;İletişim;+0,5;2");
    expect(satirlar).toContain("İterasyon 2;Program;İletişim;+0,04;4");
  });

  it("işaretler: yalnız seçili dönem, program önce, katılımcı düzeyi yok", () => {
    const baslik = satirlar.indexOf(
      "Düzey;Ekip;Yetkinlik;İşaret;Karşılaştırma;Değişim;Eşik;Ardışık dönem",
    );
    expect(baslik).toBeGreaterThan(-1);
    expect(satirlar.slice(baslik + 1, baslik + 3)).toEqual([
      "Program;—;İletişim;İlerleme yok;İki dönem arası;+0,1;0,2 (varsayılan);2",
      "Ekip;Arı;İletişim;Geriledi;İki dönem arası;-0,3;0,2;1",
    ]);
    expect(satirlar[baslik + 3]).toBe("");
  });
});

describe("boş durumlar", () => {
  it("envanter görünümü yoksa ve işaret verisi yoksa not yazar", () => {
    const b = disaAktarmaBolumleri(
      girdi({
        donemSonuclari: null,
        envanter: { ...ENVANTER, gorunumVar: false },
        ilerleme: null,
      }),
    );
    expect(b.map((x) => x.notlar[0])).toEqual([
      "Veri yok",
      "Envanter verisi yok.",
      "İlerleme işaretleri henüz alınmadı.",
    ]);
  });

  it("envanter okunamadıysa 'okunamadı' yazar", () => {
    const b = disaAktarmaBolumleri(
      girdi({ donemSonuclari: null, envanter: "hata" }),
    );
    expect(b[1].notlar[0]).toBe("Envanter verisi okunamadı.");
  });

  it("sprintin iterasyonu bilinmiyorsa envanter yok yazar", () => {
    const b = disaAktarmaBolumleri(girdi({ sprintId: "yok" }));
    expect(b[2].notlar[0]).toContain("iterasyonu bilinmiyor");
  });

  it("işaret yoksa 'İşaretlenen yetkinlik yok'", () => {
    const b = disaAktarmaBolumleri(
      girdi({ ilerleme: { donemler: ["d1", "d2"], isaretler: [] } }),
    );
    expect(b.at(-1)?.notlar[0]).toContain("İşaretlenen yetkinlik yok");
  });

  it("tarih aralığı bilinmiyorsa 'Bilinmiyor'", () => {
    expect(csvMetni(girdi({ tarihAraligi: null }))).toContain(
      "Tarih aralığı;Bilinmiyor",
    );
  });
});

describe("csvHucresi ve dosyaAdi", () => {
  it("ayırıcı, tırnak ya da satır sonu içeren hücre tırnağa alınır", () => {
    expect(csvHucresi("Arı; Bal")).toBe('"Arı; Bal"');
    expect(csvHucresi('Ekip "A"')).toBe('"Ekip ""A"""');
    expect(csvHucresi("a\nb")).toBe('"a\nb"');
    expect(csvHucresi(null)).toBe("");
    expect(csvHucresi(1.5)).toBe("1,5");
  });

  it("formül karakteriyle başlayan metnin başına ' eklenir; sayılar olduğu gibi", () => {
    expect(csvHucresi('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvHucresi("+Ekip")).toBe("'+Ekip");
    expect(csvHucresi("-İletişim")).toBe("'-İletişim");
    expect(csvHucresi("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvHucresi("\tAd")).toBe("'\tAd");
    expect(csvHucresi("\rAd")).toBe('"\'\rAd"');
    expect(csvHucresi("+0,04")).toBe("+0,04");
    expect(csvHucresi("-0,4")).toBe("-0,4");
    expect(csvHucresi(-0.4)).toBe("-0,4");
    expect(csvHucresi("İletişim - yazılı")).toBe("İletişim - yazılı");
  });

  it("csv metninde formül adı korunur", () => {
    const csv = csvMetni(girdi({ donemAdi: "=1+1" }));
    expect(csv).toContain("Dönem;'=1+1");
  });

  it("dosya adı ASCII, Türkiye günüyle", () => {
    expect(dosyaAdi("Sprint 3 · Iğdır Şubesi", AN)).toBe(
      "360-sonuclari-sprint-3-igdir-subesi-2026-12-13.csv",
    );
    expect(dosyaAdi("", new Date("2026-12-13T22:30:00Z"))).toBe(
      "360-sonuclari-donem-2026-12-14.csv",
    );
  });
});
