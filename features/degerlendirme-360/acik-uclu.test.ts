import { describe, expect, it, vi } from "vitest";

import { acikUcluCevaplar } from "@/lib/envanter-ilerlemesi";

import {
  acikUcluCevaplariGetir,
  type AcikUcluBagimliliklari,
} from "./acik-uclu";

const KISI = "5eed0000-0000-4000-8000-000000000003";
const DIREKTOR = {
  kullaniciId: "5eed0000-0000-4000-8000-000000000032",
  rol: "direktor" as const,
};
const SATIR = {
  participant_id: KISI,
  iteration_id: 2,
  section: "Tercihler",
  position: 5,
  question_text: "Beklentin nedir?",
  baseline_answers: ["Ürün çıkarmak"],
  end_answers: ["Sorumluluk almak"],
  baseline_result_status: "published",
  end_result_status: "published",
};

function bagimlilik(degis: Partial<AcikUcluBagimliliklari> = {}) {
  const sira: string[] = [];
  const b: AcikUcluBagimliliklari = {
    oturum: DIREKTOR,
    kisiId: KISI,
    iterasyonId: 2,
    izinler: async () => ({
      sonucOkur: true,
      kisiOkur: true,
      iliskiOkur: true,
    }),
    erisimKaydiEkle: vi.fn(async () => void sira.push("kayit")),
    oku: vi.fn(async () => (sira.push("oku"), [SATIR])),
    ...degis,
  };
  return { b, sira };
}

describe("acikUcluCevaplariGetir (E5-T11)", () => {
  it("önce erişim kaydı yazılır, sonra cevaplar okunur", async () => {
    const { b, sira } = bagimlilik();
    const sonuc = await acikUcluCevaplariGetir(b);
    expect(sira).toEqual(["kayit", "oku"]);
    expect(b.erisimKaydiEkle).toHaveBeenCalledWith(
      expect.objectContaining({
        katilimciId: KISI,
        ekran: "degerlendirme_360",
        kullaniciId: DIREKTOR.kullaniciId,
      }),
    );
    expect(sonuc).toEqual({
      durum: 200,
      cevaplar: [
        {
          bolum: "Tercihler",
          soru: "Beklentin nedir?",
          baslangic: ["Ürün çıkarmak"],
          bitis: ["Sorumluluk almak"],
        },
      ],
    });
  });

  it("erişim kaydı yazılamazsa cevap okunmaz (503)", async () => {
    const { b } = bagimlilik({
      erisimKaydiEkle: async () => {
        throw new Error("x");
      },
    });
    expect(await acikUcluCevaplariGetir(b)).toEqual({ durum: 503 });
    expect(b.oku).not.toHaveBeenCalled();
  });

  it("oturum yoksa 401, rolsüz ya da kişi düzeyi izni yoksa 403; hiçbir şey yazılmaz", async () => {
    for (const [degis, durum] of [
      [{ oturum: null }, 401],
      [{ oturum: { kullaniciId: KISI, rol: null } }, 403],
      [
        {
          izinler: async () => ({
            sonucOkur: true,
            kisiOkur: false,
            iliskiOkur: false,
          }),
        },
        403,
      ],
    ] as const) {
      const { b } = bagimlilik(degis as Partial<AcikUcluBagimliliklari>);
      expect(await acikUcluCevaplariGetir(b)).toEqual({ durum });
      expect(b.erisimKaydiEkle).not.toHaveBeenCalled();
      expect(b.oku).not.toHaveBeenCalled();
    }
  });

  it("geçersiz kişi ya da iterasyon 400", async () => {
    expect(await acikUcluCevaplariGetir(bagimlilik({ kisiId: "x" }).b)).toEqual(
      { durum: 400 },
    );
    expect(
      await acikUcluCevaplariGetir(bagimlilik({ iterasyonId: "-1" }).b),
    ).toEqual({ durum: 400 });
  });
});

describe("acikUcluCevaplar", () => {
  it("yalnız yayımlanmış envanterin cevabı; başka kişi ve iterasyon alınmaz; soru sırasıyla", () => {
    const cevaplar = acikUcluCevaplar(
      [
        {
          ...SATIR,
          position: 9,
          question_text: "İkinci",
          end_result_status: "approved",
        },
        SATIR,
        { ...SATIR, participant_id: "5eed0000-0000-4000-8000-000000000004" },
        { ...SATIR, iteration_id: 3 },
        {
          ...SATIR,
          question_text: "Hiç",
          baseline_result_status: "approved",
          end_result_status: "approved",
        },
        { bozuk: true },
      ],
      KISI,
      2,
    );
    expect(cevaplar.map((c) => [c.soru, c.baslangic, c.bitis])).toEqual([
      ["Beklentin nedir?", ["Ürün çıkarmak"], ["Sorumluluk almak"]],
      ["İkinci", ["Ürün çıkarmak"], null],
    ]);
  });
});
