import { describe, expect, it } from "vitest";

import type { ErisimKaydi } from "@/lib/erisim-kaydi";

import { goruntulemeyiKaydet } from "./kayit-yazimi";

const DIREKTOR = { kullaniciId: "d1", rol: "direktor" as const };
const AN = new Date("2026-12-15T09:00:00Z");

function depo(hata = false) {
  const yazilan: ErisimKaydi[][] = [];
  return {
    yazilan,
    erisimDeposu: {
      async ekleHepsi(k: readonly ErisimKaydi[]) {
        if (hata) throw new Error("yazılamadı");
        yazilan.push([...k]);
      },
    },
  };
}

describe("erişim kayıtları ekranının kendi erişim kaydı (Kural 5)", () => {
  it("adı görünen her katılımcı için bir kayıt, tek istekte; tekrar yok", async () => {
    const d = depo();
    const sonuc = await goruntulemeyiKaydet(["k1", "k2", "k1"], {
      oturum: DIREKTOR,
      erisimDeposu: d.erisimDeposu,
      simdi: () => AN,
    });
    expect(sonuc).toBe(true);
    expect(d.yazilan).toEqual([
      [
        {
          kullaniciId: "d1",
          katilimciId: "k1",
          ekran: "erisim_kayitlari",
          zaman: AN,
        },
        {
          kullaniciId: "d1",
          katilimciId: "k2",
          ekran: "erisim_kayitlari",
          zaman: AN,
        },
      ],
    ]);
  });

  it("listede katılımcı yoksa kayıt yazılmaz, liste gösterilir", async () => {
    const d = depo();
    expect(
      await goruntulemeyiKaydet([], {
        oturum: DIREKTOR,
        erisimDeposu: d.erisimDeposu,
      }),
    ).toBe(true);
    expect(d.yazilan).toEqual([]);
  });

  it("kayıt yazılamazsa liste gösterilmez", async () => {
    const d = depo(true);
    expect(
      await goruntulemeyiKaydet(["k1"], {
        oturum: DIREKTOR,
        erisimDeposu: d.erisimDeposu,
      }),
    ).toBe(false);
  });

  it("rolü olmayan ya da oturumu olmayan için liste gösterilmez, kayıt yazılmaz", async () => {
    const d = depo();
    for (const oturum of [{ kullaniciId: "x", rol: null }, null]) {
      expect(
        await goruntulemeyiKaydet(["k1"], {
          oturum,
          erisimDeposu: d.erisimDeposu,
        }),
      ).toBe(false);
    }
    expect(d.yazilan).toEqual([]);
  });
});
