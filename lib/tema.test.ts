import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  TEMA_ANAHTARI,
  TEMA_BETIGI,
  TEMALAR,
  VARSAYILAN_TEMA,
  temaMi,
  temaModu,
} from "./tema";

describe("tema", () => {
  it("her temanın renkleri globals.css'te tanımlı", () => {
    const css = readFileSync("app/globals.css", "utf8");
    for (const t of TEMALAR) {
      expect(css).toContain(`[data-tema="${t.anahtar}"] {`);
    }
  });

  it("yalnızca listedeki temalar geçerli; koyu tema gece modunda", () => {
    expect(temaMi("asagi")).toBe(true);
    expect(temaMi("gece")).toBe(false);
    expect(temaMi(null)).toBe(false);
    expect(temaModu("ember")).toBe("gece");
    expect(temaModu(VARSAYILAN_TEMA)).toBe("gunduz");
  });

  it("betik kayıtlı temayı <html>'e yazar, geçersiz değeri yok sayar", () => {
    const calistir = (kayit: Record<string, string>, hata = false) => {
      const nitelikler: Record<string, string> = {};
      new Function("localStorage", "document", TEMA_BETIGI)(
        {
          getItem: (anahtar: string) => {
            if (hata) throw new Error("kapalı");
            return kayit[anahtar] ?? null;
          },
        },
        {
          documentElement: {
            setAttribute: (ad: string, deger: string) => {
              nitelikler[ad] = deger;
            },
          },
        },
      );
      return nitelikler;
    };
    expect(calistir({ [TEMA_ANAHTARI]: "urushi" })).toEqual({
      "data-tema": "urushi",
      "data-mode": "gece",
    });
    expect(calistir({ [TEMA_ANAHTARI]: "kum" })).toEqual({
      "data-tema": "kum",
      "data-mode": "gunduz",
    });
    // Eski Gece seçimi koyu temada açılır; yeni seçim ondan önce gelir.
    expect(calistir({ "divizyon-mod": "gece" })["data-tema"]).toBe("ember");
    expect(
      calistir({ "divizyon-mod": "gece", [TEMA_ANAHTARI]: "buz" })["data-tema"],
    ).toBe("buz");
    expect(calistir({ [TEMA_ANAHTARI]: "kirmizi" })).toEqual({});
    expect(calistir({})).toEqual({});
    expect(calistir({}, true)).toEqual({});
  });
});
