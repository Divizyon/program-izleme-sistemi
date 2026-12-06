import { describe, expect, it } from "vitest";

import { csvDogrula } from "@/lib/csv";

import {
  KAYIT_HATASI_MESAJI,
  kayitaCevir,
  katilimlariKaydet,
  tekrarlariBirlestir,
  yuklemeyiKaydet,
  type Etkinlik,
  type GecerliSatir,
  type KatilimDeposu,
  type KatilimKaydi,
} from "./kaydetme";
import { katilimCsvSemasi } from "./sema";

const ID = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const KULLANICI = ID(999);
const ZAMAN = new Date("2026-12-06T09:30:00.000Z");
const simdi = () => ZAMAN;

/** ortak.events gibi: 1 sabah, 2 öğleden sonra, 3 gece yarısından sonra (TR). */
const ETKINLIKLER = new Map<number, Etkinlik>([
  [1, { tur: "program_gunu", baslangic: "2026-12-05T06:00:00+00:00" }],
  [2, { tur: "ders", baslangic: "2026-12-05T11:00:00+00:00" }],
  [3, { tur: "demo", baslangic: "2026-12-05T21:30:00+00:00" }],
  [9, { tur: "bilinmeyen_tur", baslangic: "2026-12-05T06:00:00+00:00" }],
]);

/**
 * izleme.attendance gibi davranan sahte depo: participant_id + event_id
 * tekil. Verilen kimlikler dışındaki herkes ortak.users'ta var sayılır.
 */
function sahteDepo(bilinmeyenKatilimcilar: string[] = []): KatilimDeposu & {
  satirlar: Map<string, KatilimKaydi>;
  cagriSayisi: number;
} {
  return {
    satirlar: new Map(),
    cagriSayisi: 0,
    async bulunanKatilimcilar(kimlikler) {
      return new Set(
        kimlikler.filter((k) => !bilinmeyenKatilimcilar.includes(k)),
      );
    },
    async bulunanEtkinlikler(kimlikler) {
      return new Map(
        kimlikler.flatMap((k) => {
          const e = ETKINLIKLER.get(k);
          return e ? [[k, e] as const] : [];
        }),
      );
    },
    async kaydet(kayitlar) {
      this.cagriSayisi++;
      for (const k of kayitlar) {
        this.satirlar.set(`${k.participant_id}|${k.event_id}`, k);
      }
    },
  };
}

const BASLIK = "katilimci_id,etkinlik_id,durum";
const SATIR_SONU = String.fromCharCode(10);
const csv = (...satirlar: string[]) => [BASLIK, ...satirlar].join(SATIR_SONU);

function gecerliSatirlar(metin: string): GecerliSatir[] {
  const sonuc = csvDogrula(katilimCsvSemasi, metin);
  if (!sonuc.basarili) throw new Error("CSV okunamadı");
  return sonuc.gecerliSatirlar;
}

function kaydet(metin: string, depo = sahteDepo()) {
  return katilimlariKaydet({
    gecerliSatirlar: gecerliSatirlar(metin),
    kullaniciId: KULLANICI,
    depo,
    simdi,
  });
}

describe("katilimCsvSemasi · etkinlik_id", () => {
  it.each([
    ["12", true],
    [" 7 ", true],
    ["0", false],
    ["-3", false],
    ["1.5", false],
    ["abc", false],
  ])("'%s' geçerli mi: %s", (deger, gecerli) => {
    const sonuc = katilimCsvSemasi.safeParse({
      katilimci_id: ID(1),
      etkinlik_id: deger,
      durum: "Katıldı",
    });
    expect(sonuc.success).toBe(gecerli);
  });

  it("etkinlik sayıya çevrilir", () => {
    const sonuc = katilimCsvSemasi.safeParse({
      katilimci_id: ID(1),
      etkinlik_id: "12",
      durum: "Katıldı",
    });
    expect(sonuc.success && sonuc.data.etkinlik_id).toBe(12);
  });
});

describe("kayitaCevir", () => {
  it("satırı izleme.attendance alanlarına çevirir; gün etkinlikten alınır", () => {
    expect(
      kayitaCevir(
        { katilimci_id: ID(1), etkinlik_id: 1, durum: "excused" },
        {
          etkinlik: ETKINLIKLER.get(1)!,
          kullaniciId: KULLANICI,
          zaman: ZAMAN,
        },
      ),
    ).toEqual({
      participant_id: ID(1),
      event_id: 1,
      program_day: "2026-12-05",
      status: "excused",
      entry_method: "csv",
      schema_version: "2",
      entered_by: KULLANICI,
      source_updated_at: "2026-12-06T09:30:00.000Z",
      is_active: true,
    });
  });

  it("program günü Türkiye saatine göre hesaplanır", () => {
    const kayit = kayitaCevir(
      { katilimci_id: ID(1), etkinlik_id: 3, durum: "attended" },
      { etkinlik: ETKINLIKLER.get(3)!, kullaniciId: KULLANICI, zaman: ZAMAN },
    );
    // 2026-12-05 21:30 UTC = 6 Aralık 00:30 TR
    expect(kayit.program_day).toBe("2026-12-06");
  });
});

describe("tekrarlariBirlestir", () => {
  it("aynı katılımcı ve etkinlik farklı durumla tekrar ederse son satır kalır, uyarı verilir", () => {
    const { tekil, uyarilar } = tekrarlariBirlestir(
      gecerliSatirlar(
        csv(`${ID(1)},1,Katıldı`, `${ID(2)},1,Katıldı`, `${ID(1)},1,Katılmadı`),
      ),
    );
    expect(tekil.map((s) => [s.satir, s.veri.durum])).toEqual([
      [3, "attended"],
      [4, "absent"],
    ]);
    expect(uyarilar).toEqual([
      {
        satir: 4,
        satirlar: [2, 4],
        mesaj:
          "2. ve 4. satırda aynı katılımcı ve etkinlik var; 4. satır kaydedildi.",
      },
    ]);
  });

  it("durumlar aynıysa kayıt bir kez kalır, uyarı verilmez", () => {
    const { tekil, uyarilar } = tekrarlariBirlestir(
      gecerliSatirlar(csv(`${ID(1)},1,Online`, `${ID(1)},1,Online`)),
    );
    expect(tekil.map((s) => s.satir)).toEqual([3]);
    expect(uyarilar).toEqual([]);
  });

  it("üç satır tekrar ederse hepsi uyarıda sayılır", () => {
    const { uyarilar } = tekrarlariBirlestir(
      gecerliSatirlar(
        csv(`${ID(1)},1,Katıldı`, `${ID(1)},1,Katıldı`, `${ID(1)},1,Mazeretli`),
      ),
    );
    expect(uyarilar[0].mesaj).toBe(
      "2., 3. ve 4. satırda aynı katılımcı ve etkinlik var; 4. satır kaydedildi.",
    );
  });

  it("aynı kişinin farklı etkinlikleri ayrı kayıttır", () => {
    const { tekil, uyarilar } = tekrarlariBirlestir(
      gecerliSatirlar(csv(`${ID(1)},1,Katıldı`, `${ID(1)},2,Katılmadı`)),
    );
    expect(tekil).toHaveLength(2);
    expect(uyarilar).toEqual([]);
  });
});

describe("katilimlariKaydet", () => {
  it("10 satırın 2'si hatalıysa 8 kayıt yazılır", async () => {
    const satirlar: string[] = [];
    for (let i = 1; i <= 8; i++) satirlar.push(`${ID(i)},1,Katıldı`);
    satirlar.push(`kimlik-degil,1,Katıldı`);
    satirlar.push(`${ID(10)},bir,Katıldı`);

    const dogrulama = csvDogrula(katilimCsvSemasi, csv(...satirlar));
    if (!dogrulama.basarili) throw new Error("CSV okunamadı");
    expect(dogrulama.reddedilenSatirSayisi).toBe(2);

    const depo = sahteDepo();
    const sonuc = await katilimlariKaydet({
      gecerliSatirlar: dogrulama.gecerliSatirlar,
      kullaniciId: KULLANICI,
      depo,
      simdi,
    });

    expect(sonuc).toEqual({
      durum: "kaydedildi",
      kaydedilenSayisi: 8,
      reddedilenSatirSayisi: 0,
      hatalar: [],
      uyarilar: [],
    });
    expect(depo.satirlar.size).toBe(8);
  });

  it("aynı kişinin sabah Katıldı, öğleden sonra Katılmadı kaydı ikisi de yazılır", async () => {
    const depo = sahteDepo();
    await kaydet(csv(`${ID(1)},1,Katıldı`, `${ID(1)},2,Katılmadı`), depo);

    expect(depo.satirlar.get(`${ID(1)}|1`)?.status).toBe("attended");
    expect(depo.satirlar.get(`${ID(1)}|2`)?.status).toBe("absent");
  });

  it("aynı katılımcı ve etkinlik yeniden yüklenince yeni satır eklenmez, kayıt güncellenir", async () => {
    const depo = sahteDepo();
    await kaydet(csv(`${ID(1)},1,Katılmadı`), depo);
    await kaydet(csv(`${ID(1)},1,Mazeretli`), depo);

    expect(depo.satirlar.size).toBe(1);
    expect(depo.satirlar.get(`${ID(1)}|1`)?.status).toBe("excused");
  });

  it("dosyada tekrar eden satırda son durum kaydedilir ve uyarı döner", async () => {
    const depo = sahteDepo();
    const sonuc = await kaydet(
      csv(`${ID(1)},1,Katıldı`, `${ID(1)},1,Katılmadı`),
      depo,
    );

    expect(sonuc).toMatchObject({
      durum: "kaydedildi",
      kaydedilenSayisi: 1,
      reddedilenSatirSayisi: 0,
      uyarilar: [{ satir: 3, satirlar: [2, 3] }],
    });
    expect(depo.satirlar.get(`${ID(1)}|1`)?.status).toBe("absent");
  });

  it("ortak.users'ta olmayan katılımcı E12 alır, diğerleri kaydedilir", async () => {
    const depo = sahteDepo([ID(2)]);
    const sonuc = await kaydet(
      csv(`${ID(1)},1,Katıldı`, `${ID(2)},1,Katıldı`, `${ID(3)},1,Online`),
      depo,
    );

    expect(sonuc).toMatchObject({
      durum: "kaydedildi",
      kaydedilenSayisi: 2,
      reddedilenSatirSayisi: 1,
      hatalar: [
        {
          satir: 3,
          alan: "katilimci_id",
          kod: "E12",
          mesaj: "Katılımcı bulunamadı",
        },
      ],
    });
    expect([...depo.satirlar.keys()]).toEqual([`${ID(1)}|1`, `${ID(3)}|1`]);
  });

  it("ortak.events'te olmayan etkinlik E13 alır", async () => {
    const sonuc = await kaydet(
      csv(`${ID(1)},404,Katıldı`, `${ID(2)},1,Katıldı`),
    );

    expect(sonuc).toMatchObject({
      kaydedilenSayisi: 1,
      hatalar: [
        {
          satir: 2,
          alan: "etkinlik_id",
          kod: "E13",
          mesaj: "Etkinlik bulunamadı",
        },
      ],
    });
  });

  it("türü katılıma uygun olmayan etkinlik E14 alır", async () => {
    const sonuc = await kaydet(csv(`${ID(1)},9,Katıldı`));

    expect(sonuc).toMatchObject({
      kaydedilenSayisi: 0,
      hatalar: [{ satir: 2, alan: "etkinlik_id", kod: "E14" }],
    });
  });

  it("satır hem katılımcı hem etkinlik hatalıysa yalnız E12 alır", async () => {
    const sonuc = await kaydet(csv(`${ID(1)},404,Katıldı`), sahteDepo([ID(1)]));

    expect(sonuc).toMatchObject({ hatalar: [{ satir: 2, kod: "E12" }] });
  });

  it("pasif kayıt yeniden yüklenince aktif olarak yazılır", async () => {
    const depo = sahteDepo();
    depo.satirlar.set(`${ID(1)}|1`, {
      ...kayitaCevir(
        { katilimci_id: ID(1), etkinlik_id: 1, durum: "absent" },
        {
          etkinlik: ETKINLIKLER.get(1)!,
          kullaniciId: KULLANICI,
          zaman: ZAMAN,
        },
      ),
      is_active: false as unknown as true,
    });
    await kaydet(csv(`${ID(1)},1,Katıldı`), depo);

    expect(depo.satirlar.get(`${ID(1)}|1`)).toMatchObject({
      status: "attended",
      is_active: true,
    });
  });

  it("kaydedilecek satır yoksa depoya yazılmaz", async () => {
    const depo = sahteDepo([ID(1)]);
    const sonuc = await kaydet(csv(`${ID(1)},1,Katıldı`), depo);

    expect(sonuc).toMatchObject({ durum: "kaydedildi", kaydedilenSayisi: 0 });
    expect(depo.cagriSayisi).toBe(0);
  });

  it("boş listede depo hiç çağrılmaz", async () => {
    const depo = sahteDepo();
    depo.bulunanKatilimcilar = async () => {
      throw new Error("çağrılmamalı");
    };
    const sonuc = await katilimlariKaydet({
      gecerliSatirlar: [],
      kullaniciId: KULLANICI,
      depo,
      simdi,
    });

    expect(sonuc).toMatchObject({ durum: "kaydedildi", kaydedilenSayisi: 0 });
  });

  it("katılımcılar ya da etkinlikler okunamazsa hiçbir satır kaydedilmez", async () => {
    for (const bozuk of [
      "bulunanKatilimcilar",
      "bulunanEtkinlikler",
    ] as const) {
      const depo = sahteDepo();
      depo[bozuk] = async () => {
        throw new Error("okunamadı");
      };
      expect(await kaydet(csv(`${ID(1)},1,Katıldı`), depo)).toEqual({
        durum: "kayit_hatasi",
        mesaj: KAYIT_HATASI_MESAJI,
      });
      expect(depo.cagriSayisi).toBe(0);
    }
  });

  it("depo yazamazsa anlaşılır bir mesaj döner", async () => {
    const depo = sahteDepo();
    depo.kaydet = async () => {
      throw new Error("bağlantı koptu");
    };
    expect(await kaydet(csv(`${ID(1)},1,Katıldı`), depo)).toEqual({
      durum: "kayit_hatasi",
      mesaj: KAYIT_HATASI_MESAJI,
    });
  });
});

describe("yuklemeyiKaydet", () => {
  function dogrulamaSonucu(metin: string) {
    const sonuc = csvDogrula(katilimCsvSemasi, metin);
    if (!sonuc.basarili) throw new Error("CSV okunamadı");
    return {
      durum: "tamamlandi" as const,
      gecerliSatirlar: sonuc.gecerliSatirlar,
      reddedilenSatirSayisi: sonuc.reddedilenSatirSayisi,
      hatalar: sonuc.hatalar,
    };
  }

  it("dosya hatası ve yetkisizlik olduğu gibi döner, depo çağrılmaz", async () => {
    const depo = sahteDepo();
    for (const sonuc of [
      { durum: "dosya_hatasi" as const, mesaj: "Dosya boş." },
      { durum: "yetkisiz" as const, kod: 403 as const },
      { durum: "dosya_reddedildi" as const, hatalar: [] },
    ]) {
      expect(
        await yuklemeyiKaydet(sonuc, { kullaniciId: KULLANICI, depo, simdi }),
      ).toBe(sonuc);
    }
    expect(depo.cagriSayisi).toBe(0);
  });

  it("doğrulama ve kayıt öncesi hatalar satır sırasıyla birleşir, uyarılar ayrı döner", async () => {
    const sonuc = await yuklemeyiKaydet(
      dogrulamaSonucu(
        csv(
          `${ID(1)},1,Katıldı`,
          `kimlik-degil,1,Katıldı`,
          `${ID(2)},404,Katıldı`,
          `${ID(1)},1,Online`,
        ),
      ),
      { kullaniciId: KULLANICI, depo: sahteDepo(), simdi },
    );

    expect(sonuc.durum).toBe("kaydedildi");
    if (sonuc.durum !== "kaydedildi") return;
    expect(sonuc.kaydedilenSayisi).toBe(1);
    expect(sonuc.reddedilenSatirSayisi).toBe(2);
    expect(sonuc.hatalar.map((h) => [h.satir, h.kod])).toEqual([
      [3, "E02"],
      [4, "E13"],
    ]);
    expect(sonuc.uyarilar.map((u) => u.satirlar)).toEqual([[2, 5]]);
  });

  it("depo hata verirse mesaj ve doğrulama hataları birlikte döner", async () => {
    const depo = sahteDepo();
    depo.kaydet = async () => {
      throw new Error("izin yok");
    };
    const sonuc = await yuklemeyiKaydet(
      dogrulamaSonucu(csv(`${ID(1)},1,Katıldı`, `x,1,Katıldı`)),
      { kullaniciId: KULLANICI, depo, simdi },
    );

    expect(sonuc).toMatchObject({
      durum: "kayit_hatasi",
      mesaj: KAYIT_HATASI_MESAJI,
    });
    expect(sonuc.durum === "kayit_hatasi" && sonuc.hatalar).toHaveLength(1);
  });
});
