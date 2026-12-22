import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  VARSAYILAN_YAZI,
  YAZI_ANAHTARI,
  YAZI_BETIGI,
  YAZI_TIPLERI,
  yaziTipiMi,
} from "./yazi-tipi";

describe("yazı tipi", () => {
  it("her seçenek globals.css'te tanımlı, yazı tipi layout'ta yüklenir", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const layout = readFileSync("app/layout.tsx", "utf8");
    for (const { anahtar } of YAZI_TIPLERI) {
      const blok = css.match(
        new RegExp(`\\[data-yazi="${anahtar}"\\] \\{([^}]*)\\}`),
      )?.[1];
      expect(blok, anahtar).toBeDefined();
      for (const rol of ["govde", "baslik", "sayi"]) {
        const degisken = blok?.match(
          new RegExp(`--yazi-${rol}: var\\((--font-[a-z-]+)\\)`),
        )?.[1];
        expect(layout, `${anahtar} ${rol}`).toContain(`"${degisken}"`);
      }
    }
  });

  it("yalnızca listedeki yazı tipleri geçerli", () => {
    expect(yaziTipiMi("jakarta")).toBe(true);
    expect(yaziTipiMi(VARSAYILAN_YAZI)).toBe(true);
    expect(yaziTipiMi("comic")).toBe(false);
    expect(yaziTipiMi(null)).toBe(false);
  });

  it("betik kayıtlı seçimi <html>'e yazar, geçersiz değeri yok sayar", () => {
    const calistir = (deger: string | null, hata = false) => {
      const nitelikler: Record<string, string> = {};
      new Function("localStorage", "document", YAZI_BETIGI)(
        {
          getItem: (anahtar: string) => {
            if (hata) throw new Error("kapalı");
            return anahtar === YAZI_ANAHTARI ? deger : null;
          },
        },
        {
          documentElement: {
            setAttribute: (ad: string, d: string) => {
              nitelikler[ad] = d;
            },
          },
        },
      );
      return nitelikler;
    };
    expect(calistir("inter")).toEqual({ "data-yazi": "inter" });
    expect(calistir("comic")).toEqual({});
    expect(calistir(null)).toEqual({});
    expect(calistir("inter", true)).toEqual({});
  });
});
