import { describe, expect, it } from "vitest";

import {
  ESIK_UYARISI,
  esikDogrula,
  esikleriDuzenleyebilir,
  esikListesi,
  esikMetni,
  gecerliEsikler,
  VARSAYILAN_ILERLEME_ESIGI,
} from "./yetkinlik-esigi";

const Y1 = "11111111-1111-4111-8111-111111111111";
const Y2 = "22222222-2222-4222-8222-222222222222";

describe("esikDogrula", () => {
  it.each([
    ["0", 0],
    ["1", 1],
    [" 0,25 ", 0.25],
    ["0.5", 0.5],
    ["12,3", 12.3],
    ["999,99", 999.99],
  ])("%s kabul edilir", (g, d) => {
    expect(esikDogrula(g)).toEqual({ basarili: true, deger: d });
  });

  it.each(["-1", "", "abc", "0,255", "1e2", "1.000,5", "1000", "1000,5", null])(
    "%s reddedilir",
    (g) => {
      expect(esikDogrula(g)).toEqual({ basarili: false, uyari: ESIK_UYARISI });
    },
  );
});

describe("gecerliEsikler", () => {
  it("yetkinlik başına en son satır; set_at eşitse id büyük olan", () => {
    expect(
      gecerliEsikler([
        {
          id: 1,
          competency_id: Y1,
          value: 0.5,
          set_at: "2026-12-10T09:00:00Z",
        },
        {
          id: 2,
          competency_id: Y1,
          value: "0.3",
          set_at: "2026-12-11T09:00:00Z",
        },
        { id: 4, competency_id: Y2, value: 1, set_at: "2026-12-11T09:00:00Z" },
        { id: 5, competency_id: Y2, value: 2, set_at: "2026-12-11T09:00:00Z" },
        { id: 6, competency_id: Y2, value: -1, set_at: "2026-12-12T09:00:00Z" },
        { id: 7, competency_id: Y2, value: 3, set_at: "bozuk" },
      ]),
    ).toEqual([
      { yetkinlikId: Y1, esik: 0.3, degisti: "2026-12-11T09:00:00Z" },
      { yetkinlikId: Y2, esik: 2, degisti: "2026-12-11T09:00:00Z" },
    ]);
  });
});

describe("esikListesi", () => {
  it("bütün yetkinlikler ada göre; eşiği olmayan varsayılanla ve belirtilerek", () => {
    const liste = esikListesi(
      [
        { id: Y2, ad: "Takım çalışması" },
        { id: Y1, ad: "İletişim" },
      ],
      [{ yetkinlikId: Y1, esik: 0.3, degisti: "2026-12-11T09:00:00Z" }],
    );
    expect(liste).toEqual([
      {
        yetkinlikId: Y1,
        yetkinlikAdi: "İletişim",
        esik: 0.3,
        varsayilan: false,
        degisti: "2026-12-11T09:00:00Z",
      },
      {
        yetkinlikId: Y2,
        yetkinlikAdi: "Takım çalışması",
        esik: VARSAYILAN_ILERLEME_ESIGI,
        varsayilan: true,
        degisti: null,
      },
    ]);
  });

  it("360 adı ekrandaki adıyla ve ona göre sıralı; eşik kimlikle eşleşir", () => {
    const liste = esikListesi(
      [
        { id: Y1, ad: "İş ve ekip" },
        { id: Y2, ad: "Teknik kararlar" },
      ],
      [{ yetkinlikId: Y1, esik: 0.3, degisti: "2026-12-11T09:00:00Z" }],
    );
    expect(liste.map((s) => [s.yetkinlikId, s.yetkinlikAdi, s.esik])).toEqual([
      [Y2, "Geri bildirim", VARSAYILAN_ILERLEME_ESIGI],
      [Y1, "Takım çalışması", 0.3],
    ]);
  });
});

describe("diğer", () => {
  it("yalnızca Direktörlük düzenler", () => {
    expect(esikleriDuzenleyebilir("direktor")).toBe(true);
    expect(esikleriDuzenleyebilir(null)).toBe(false);
  });

  it("eşik tr-TR biçiminde", () => {
    expect(esikMetni(0.25)).toBe("0,25");
    expect(esikMetni(1)).toBe("1");
  });
});
