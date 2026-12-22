import { describe, expect, it } from "vitest";

import { MENU_TANIMI } from "@/lib/panel-menusu";

import { ADIMLAR, balonYeri } from "./tur";

const EKRAN = { en: 1440, boy: 900 };
const BALON = { en: 320, boy: 180 };

describe("balonYeri", () => {
  it("yan menüdeki hedefin sağında durur, ok hedefin ortasını gösterir", () => {
    const y = balonYeri({ sol: 2, ust: 300, en: 266, boy: 64 }, BALON, EKRAN);
    expect(y).toMatchObject({ taraf: "sag", sol: 282, ust: 242 });
    expect(y.ust + y.ok.ust + 6).toBe(332);
  });

  it("üst bardaki sağ hedefin altında durur, ekranın dışına taşmaz", () => {
    const y = balonYeri({ sol: 1240, ust: 2, en: 190, boy: 64 }, BALON, EKRAN);
    expect(y).toMatchObject({ taraf: "alt", sol: 1108, ust: 80 });
    expect(y.sol + y.ok.sol + 6).toBe(1335);
  });

  it("altta yer yoksa üstüne geçer", () => {
    const y = balonYeri({ sol: 20, ust: 700, en: 350, boy: 60 }, BALON, {
      en: 390,
      boy: 844,
    });
    expect(y).toMatchObject({ taraf: "ust", ust: 506 });
    expect(y.sol + BALON.en).toBeLessThanOrEqual(378);
  });

  it("ekranın üst kenarındaki hedefte balon içeride kalır, ok köşeye binmez", () => {
    const y = balonYeri({ sol: 2, ust: 0, en: 60, boy: 40 }, BALON, EKRAN);
    expect(y.ust).toBe(12);
    expect(y.ok.ust).toBe(14);
  });
});

it("menü grubunu anlatan adımların grubu menüde var", () => {
  const gruplar = MENU_TANIMI.map((g) => g.baslik);
  expect(gruplar).toEqual(
    expect.arrayContaining(
      ADIMLAR.map((a) => a.hedef).filter((h) => /^[A-ZÇĞİÖŞÜ]/.test(h)),
    ),
  );
});
