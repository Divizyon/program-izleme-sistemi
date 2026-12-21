import { describe, expect, it } from "vitest";

import type { ProgramKapsami } from "./program-secimi";
import {
  digerleriDerle,
  ekipToplamlari,
  haftalikTalepler,
  turaGoreSuz,
  type DestekTalebi,
} from "./talep-destek";

const t = (
  acilisGunu: string,
  grup: "oneri" | "destek" | "diger",
  yanit: boolean,
  durum = "open",
  ekip: string | null = null,
): DestekTalebi => ({
  acilisGunu,
  grup,
  ekip,
  durum,
  yanitDurumu: yanit ? "yanitlandi" : "bekliyor",
  yanitSuresiMs: yanit ? 1000 : null,
});

describe("talep ve destek", () => {
  const liste = [
    t("2026-12-14", "destek", true, "open", "squad-01"),
    t("2026-12-20", "oneri", false),
    t("2026-12-15", "destek", false, "cancelled"),
    t("2026-12-07", "destek", false),
    t("2026-10-01", "oneri", true, "open", "Demo ekibi"),
    t("2026-12-16", "diger", false),
  ];

  it("program dönemi verilince ondan önce biten haftalar çizilmez", () => {
    const h = haftalikTalepler(liste, "2026-12-20", "2026-11-19");
    expect(h.map((x) => x.baslangic)).toEqual([
      "2026-11-16",
      "2026-11-23",
      "2026-11-30",
      "2026-12-07",
      "2026-12-14",
    ]);
  });

  it("son 8 hafta, bugünün haftası sonda; açıldığı haftada sayılır", () => {
    const h = haftalikTalepler(liste, "2026-12-20");
    expect(h).toHaveLength(8);
    expect(h[7]).toMatchObject({
      baslangic: "2026-12-14",
      gelen: 3,
      yanitlanan: 1,
      bekleyen: 2,
    });
    expect(h[6]).toMatchObject({ baslangic: "2026-12-07", gelen: 1 });
    expect(h[0].baslangic).toBe("2026-10-26");
    expect(h.reduce((a, x) => a + x.gelen, 0)).toBe(4);
  });

  it("ekip toplamları genel toplamı tutar; program dışı ekip Ekipsiz", () => {
    const e = ekipToplamlari(liste, ["squad-01", "squad-02"]);
    expect(e.map((x) => [x.ekip, x.gelen])).toEqual([
      ["squad-01", 1],
      ["squad-02", 0],
      ["Ekipsiz", 4],
    ]);
    expect(e.reduce((a, x) => a + x.gelen, 0)).toBe(5);
  });

  it("tür seçimi süzer", () => {
    expect(turaGoreSuz(liste, "oneri")).toHaveLength(2);
    expect(turaGoreSuz(liste, "destek")).toHaveLength(3);
    expect(turaGoreSuz(liste, "tumu")).toHaveLength(6);
  });
});

describe("digerleriDerle", () => {
  const kapsam = {
    donemler: [{ id: 5, baslangic: "2026-12-01", bitis: "2026-12-18" }],
  } as unknown as ProgramKapsami;
  it("geri alınan, program dışı ve geçersiz satır atlanır", () => {
    const s = (
      created_at: string,
      status = "open",
      first_reply_at: string | null = null,
    ) => ({
      request_id: "r",
      created_at,
      status,
      first_reply_at,
      user_id: "u1",
    });
    const d = digerleriDerle(
      [
        s("2026-12-10T09:00:00Z", "open", "2026-12-10T10:00:00Z"),
        s("2026-12-11T09:00:00Z", "cancelled"),
        s("2026-11-10T09:00:00Z"),
        { created_at: "yok" },
      ],
      kapsam,
      () => "squad-01",
    );
    expect(d).toEqual([
      expect.objectContaining({
        grup: "diger",
        acilisGunu: "2026-12-10",
        yanitDurumu: "yanitlandi",
        ekip: "squad-01",
      }),
    ]);
  });
});
