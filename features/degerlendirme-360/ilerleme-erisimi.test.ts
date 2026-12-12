import { describe, expect, it } from "vitest";

import type { ErisimKaydi } from "@/lib/erisim-kaydi";

import { gosterilenKatilimcilar, ilerlemeyiHazirla } from "./ilerleme-erisimi";
import type {
  IlerlemeVerisi,
  YetkinlikIsareti,
} from "./ilerlemeyen-yetkinlikler";

const isaret = (ek: Partial<YetkinlikIsareti>): YetkinlikIsareti => ({
  donem: "d1",
  yetkinlikId: "iletisim",
  yetkinlikAdi: "İletişim",
  duzey: "program",
  ekipId: null,
  ekipAdi: null,
  katilimciId: null,
  katilimciAdi: null,
  tur: "ilerleme_yok",
  kaynak: "iki_donem",
  esik: 0.2,
  varsayilanEsik: false,
  degisim: 0.1,
  ...ek,
});

const VERI: IlerlemeVerisi = {
  isaretler: [
    isaret({}),
    isaret({ duzey: "katilimci", katilimciId: "k2", katilimciAdi: "Ece" }),
    isaret({ duzey: "katilimci", katilimciId: "k1", katilimciAdi: "Ali" }),
    isaret({
      duzey: "katilimci",
      katilimciId: "k1",
      katilimciAdi: "Ali",
      yetkinlikId: "takim",
    }),
  ],
  kirilim: [
    {
      donem: "d1",
      yetkinlikId: "iletisim",
      duzey: "katilimci",
      ekipId: null,
      katilimciId: "k3",
      degerlendirici: "self",
      degisim: 0.1,
      esik: 0.2,
    },
  ],
};

const SABIT = new Date("2026-12-13T10:00:00Z");

function depo(hata = false) {
  const yazilan: ErisimKaydi[][] = [];
  return {
    yazilan,
    deposu: {
      async ekleHepsi(k: readonly ErisimKaydi[]) {
        if (hata) throw new Error("yazılamadı");
        yazilan.push([...k]);
      },
    },
  };
}

describe("gosterilenKatilimcilar", () => {
  it("işaret ve kırılımdaki katılımcılar, tekil", () => {
    expect(gosterilenKatilimcilar(VERI)).toEqual(["k1", "k2", "k3"]);
  });
});

describe("ilerlemeyiHazirla", () => {
  it("Direktörlük: her katılımcı için bir erişim kaydı (degerlendirme_360) yazılır, veri olduğu gibi döner", async () => {
    const d = depo();
    const sonuc = await ilerlemeyiHazirla(VERI, {
      oturum: { kullaniciId: "u1", rol: "direktor" },
      erisimDeposu: d.deposu,
      simdi: () => SABIT,
    });
    expect(sonuc).toBe(VERI);
    expect(d.yazilan).toEqual([
      ["k1", "k2", "k3"].map((katilimciId) => ({
        kullaniciId: "u1",
        katilimciId,
        ekran: "degerlendirme_360",
        zaman: SABIT,
      })),
    ]);
  });

  it("kayıt yazılamazsa katılımcı düzeyi gösterilmez", async () => {
    const sonuc = await ilerlemeyiHazirla(VERI, {
      oturum: { kullaniciId: "u1", rol: "direktor" },
      erisimDeposu: depo(true).deposu,
    });
    expect(sonuc?.isaretler.every((i) => i.duzey !== "katilimci")).toBe(true);
    expect(sonuc?.kirilim).toEqual([]);
  });

  it("kişisel veriyi göremeyen role katılımcı düzeyi gönderilmez, kayıt yazılmaz", async () => {
    const d = depo();
    const sonuc = await ilerlemeyiHazirla(VERI, {
      oturum: { kullaniciId: "u2", rol: null },
      erisimDeposu: d.deposu,
    });
    expect(sonuc?.isaretler).toHaveLength(1);
    expect(d.yazilan).toEqual([]);
  });

  it("veri yoksa (E5-T06 gelmedi) null, kayıt yazılmaz", async () => {
    const d = depo();
    expect(
      await ilerlemeyiHazirla(null, {
        oturum: { kullaniciId: "u1", rol: "direktor" },
        erisimDeposu: d.deposu,
      }),
    ).toBeNull();
    expect(d.yazilan).toEqual([]);
  });
});
