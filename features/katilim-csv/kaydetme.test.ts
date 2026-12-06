import { describe, expect, it } from "vitest";

import { csvDogrula } from "@/lib/csv";

import {
  KAYIT_HATASI_MESAJI,
  kayitaCevir,
  katilimlariKaydet,
  tekrarlariAyir,
  yuklemeyiKaydet,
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

/**
 * izleme.attendance gibi davranan sahte depo: participant_id + program_day
 * tekil. Verilen kimlikler dışındaki herkes ortak.users'ta var sayılır.
 */
function sahteDepo(bilinmeyenler: string[] = []): KatilimDeposu & {
  satirlar: Map<string, KatilimKaydi>;
  cagriSayisi: number;
} {
  return {
    satirlar: new Map(),
    cagriSayisi: 0,
    async bulunanKatilimcilar(kimlikler) {
      return new Set(kimlikler.filter((k) => !bilinmeyenler.includes(k)));
    },
    async kaydet(kayitlar) {
      this.cagriSayisi++;
      for (const k of kayitlar) {
        this.satirlar.set(`${k.participant_id}|${k.program_day}`, k);
      }
    },
  };
}

function gecerliSatirlar(csv: string): GecerliSatir[] {
  const sonuc = csvDogrula(katilimCsvSemasi, csv);
  if (!sonuc.basarili) throw new Error("CSV okunamadı");
  return sonuc.gecerliSatirlar;
}

const BASLIK = "katilimci_id,program_gunu,durum";

describe("kayitaCevir", () => {
  it("satırı izleme.attendance alanlarına çevirir", () => {
    expect(
      kayitaCevir(
        { katilimci_id: ID(1), program_gunu: "2026-12-05", durum: "excused" },
        { kullaniciId: KULLANICI, zaman: ZAMAN },
      ),
    ).toEqual({
      participant_id: ID(1),
      program_day: "2026-12-05",
      status: "excused",
      entry_method: "csv",
      schema_version: "1",
      entered_by: KULLANICI,
      source_updated_at: "2026-12-06T09:30:00.000Z",
      is_active: true,
    });
  });
});

describe("tekrarlariAyir", () => {
  it("aynı katılımcı ve gün iki satırdaysa ikisi de E11 ile reddedilir", () => {
    const satirlar = gecerliSatirlar(
      [
        BASLIK,
        `${ID(1)},2026-12-05,Katıldı`,
        `${ID(1)},2026-12-05,Katılmadı`,
        `${ID(1)},2026-12-06,Katıldı`,
        `${ID(2)},2026-12-05,Katıldı`,
      ].join("\n"),
    );
    const { tekil, hatalar } = tekrarlariAyir(satirlar);
    expect(tekil.map((s) => s.satir)).toEqual([4, 5]);
    expect(hatalar.map((h) => [h.satir, h.kod])).toEqual([
      [2, "E11"],
      [3, "E11"],
    ]);
  });
});

describe("katilimlariKaydet", () => {
  it("10 satırın 2'si hatalıysa 8 kayıt yazılır", async () => {
    const satirlar = [BASLIK];
    for (let i = 1; i <= 8; i++) satirlar.push(`${ID(i)},2026-12-05,Katıldı`);
    satirlar.push(`kimlik-degil,2026-12-05,Katıldı`);
    satirlar.push(`${ID(10)},2026-02-30,Katıldı`);

    const dogrulama = csvDogrula(katilimCsvSemasi, satirlar.join("\n"));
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
    });
    expect(depo.satirlar.size).toBe(8);
  });

  it("aynı katılımcı ve gün yeniden yüklenince yeni satır eklenmez, kayıt güncellenir", async () => {
    const depo = sahteDepo();
    await katilimlariKaydet({
      gecerliSatirlar: gecerliSatirlar(
        `${BASLIK}\n${ID(1)},2026-12-05,Katılmadı`,
      ),
      kullaniciId: KULLANICI,
      depo,
      simdi,
    });
    await katilimlariKaydet({
      gecerliSatirlar: gecerliSatirlar(
        `${BASLIK}\n${ID(1)},2026-12-05,Mazeretli`,
      ),
      kullaniciId: KULLANICI,
      depo,
      simdi,
    });

    expect(depo.satirlar.size).toBe(1);
    expect(depo.satirlar.get(`${ID(1)}|2026-12-05`)?.status).toBe("excused");
  });

  it("dosyada tekrar eden satırlar reddedilir, diğerleri kaydedilir", async () => {
    const depo = sahteDepo();
    const sonuc = await katilimlariKaydet({
      gecerliSatirlar: gecerliSatirlar(
        [
          BASLIK,
          `${ID(1)},2026-12-05,Katıldı`,
          `${ID(1)},2026-12-05,Katılmadı`,
          `${ID(2)},2026-12-05,Katıldı`,
        ].join("\n"),
      ),
      kullaniciId: KULLANICI,
      depo,
      simdi,
    });

    expect(sonuc).toMatchObject({
      durum: "kaydedildi",
      kaydedilenSayisi: 1,
      reddedilenSatirSayisi: 2,
    });
    expect([...depo.satirlar.keys()]).toEqual([`${ID(2)}|2026-12-05`]);
  });

  it("depo hata verirse anlaşılır bir mesaj döner", async () => {
    const depo: KatilimDeposu = {
      bulunanKatilimcilar: async (kimlikler) => new Set(kimlikler),
      async kaydet() {
        throw new Error("bağlantı koptu");
      },
    };
    const sonuc = await katilimlariKaydet({
      gecerliSatirlar: gecerliSatirlar(
        `${BASLIK}\n${ID(1)},2026-12-05,Katıldı`,
      ),
      kullaniciId: KULLANICI,
      depo,
      simdi,
    });

    expect(sonuc).toEqual({
      durum: "kayit_hatasi",
      mesaj: KAYIT_HATASI_MESAJI,
    });
  });

  it("kaydedilecek satır yoksa depo çağrılmaz", async () => {
    const depo = sahteDepo();
    const sonuc = await katilimlariKaydet({
      gecerliSatirlar: [],
      kullaniciId: KULLANICI,
      depo,
      simdi,
    });

    expect(sonuc).toMatchObject({ durum: "kaydedildi", kaydedilenSayisi: 0 });
    expect(depo.cagriSayisi).toBe(0);
  });
});

describe("yuklemeyiKaydet", () => {
  function dogrulamaSonucu(csv: string) {
    const sonuc = csvDogrula(katilimCsvSemasi, csv);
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

  it("doğrulama ve tekrar hataları satır sırasıyla birleşir, sayılar toplanır", async () => {
    const depo = sahteDepo();
    const sonuc = await yuklemeyiKaydet(
      dogrulamaSonucu(
        [
          BASLIK,
          `${ID(1)},2026-12-05,Katıldı`,
          `kimlik-degil,2026-12-05,Katıldı`,
          `${ID(1)},2026-12-05,Online`,
          `${ID(2)},2026-12-05,Katıldı`,
        ].join("\n"),
      ),
      { kullaniciId: KULLANICI, depo, simdi },
    );

    expect(sonuc.durum).toBe("kaydedildi");
    if (sonuc.durum !== "kaydedildi") return;
    expect(sonuc.kaydedilenSayisi).toBe(1);
    expect(sonuc.reddedilenSatirSayisi).toBe(3);
    expect(sonuc.hatalar.map((h) => [h.satir, h.kod])).toEqual([
      [2, "E11"],
      [3, "E02"],
      [4, "E11"],
    ]);
  });

  it("depo hata verirse mesaj ve doğrulama hataları birlikte döner", async () => {
    const depo: KatilimDeposu = {
      bulunanKatilimcilar: async (kimlikler) => new Set(kimlikler),
      async kaydet() {
        throw new Error("izin yok");
      },
    };
    const sonuc = await yuklemeyiKaydet(
      dogrulamaSonucu(
        [BASLIK, `${ID(1)},2026-12-05,Katıldı`, `x,2026-12-05,Katıldı`].join(
          "\n",
        ),
      ),
      { kullaniciId: KULLANICI, depo, simdi },
    );

    expect(sonuc).toMatchObject({
      durum: "kayit_hatasi",
      mesaj: KAYIT_HATASI_MESAJI,
    });
    expect(sonuc.durum === "kayit_hatasi" && sonuc.hatalar).toHaveLength(1);
  });
});

describe("katılımcı kontrolü (E12)", () => {
  it("ortak.users'ta olmayan katılımcının satırı E12 alır, diğerleri kaydedilir", async () => {
    const depo = sahteDepo([ID(2)]);
    const sonuc = await katilimlariKaydet({
      gecerliSatirlar: gecerliSatirlar(
        [
          BASLIK,
          `${ID(1)},2026-12-05,Katıldı`,
          `${ID(2)},2026-12-05,Katıldı`,
          `${ID(3)},2026-12-05,Online`,
        ].join("\n"),
      ),
      kullaniciId: KULLANICI,
      depo,
      simdi,
    });

    expect(sonuc).toEqual({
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
    expect([...depo.satirlar.keys()]).toEqual([
      `${ID(1)}|2026-12-05`,
      `${ID(3)}|2026-12-05`,
    ]);
  });

  it("hiçbir katılımcı bulunamazsa depoya yazılmaz", async () => {
    const depo = sahteDepo([ID(1)]);
    const sonuc = await katilimlariKaydet({
      gecerliSatirlar: gecerliSatirlar(
        `${BASLIK}\n${ID(1)},2026-12-05,Katıldı`,
      ),
      kullaniciId: KULLANICI,
      depo,
      simdi,
    });

    expect(sonuc).toMatchObject({ durum: "kaydedildi", kaydedilenSayisi: 0 });
    expect(depo.cagriSayisi).toBe(0);
  });

  it("katılımcılar okunamazsa hiçbir satır kaydedilmez", async () => {
    const depo = sahteDepo();
    depo.bulunanKatilimcilar = async () => {
      throw new Error("okunamadı");
    };
    const sonuc = await katilimlariKaydet({
      gecerliSatirlar: gecerliSatirlar(
        `${BASLIK}\n${ID(1)},2026-12-05,Katıldı`,
      ),
      kullaniciId: KULLANICI,
      depo,
      simdi,
    });

    expect(sonuc).toEqual({
      durum: "kayit_hatasi",
      mesaj: KAYIT_HATASI_MESAJI,
    });
    expect(depo.cagriSayisi).toBe(0);
  });

  it("pasif kayıt yeniden yüklenince aktif olarak yazılır", async () => {
    const depo = sahteDepo();
    depo.satirlar.set(`${ID(1)}|2026-12-05`, {
      ...kayitaCevir(
        { katilimci_id: ID(1), program_gunu: "2026-12-05", durum: "absent" },
        { kullaniciId: KULLANICI, zaman: ZAMAN },
      ),
      is_active: false as unknown as true,
    });
    await katilimlariKaydet({
      gecerliSatirlar: gecerliSatirlar(
        `${BASLIK}\n${ID(1)},2026-12-05,Katıldı`,
      ),
      kullaniciId: KULLANICI,
      depo,
      simdi,
    });

    expect(depo.satirlar.get(`${ID(1)}|2026-12-05`)).toMatchObject({
      status: "attended",
      is_active: true,
    });
  });
});
