import { describe, expect, it } from "vitest";

import {
  MOD_ANAHTARI,
  MOD_BETIGI,
  VARSAYILAN_MOD,
  digerMod,
  modMu,
} from "./tema";

describe("tema (T-0.11)", () => {
  it("varsayılan mod Gündüz", () => {
    expect(VARSAYILAN_MOD).toBe("gunduz");
  });

  it("geçiş iki mod arasında döner", () => {
    expect(digerMod("gunduz")).toBe("gece");
    expect(digerMod("gece")).toBe("gunduz");
  });

  it("yalnızca iki mod geçerli", () => {
    expect(modMu("gece")).toBe(true);
    expect(modMu("gunduz")).toBe(true);
    expect(modMu("dark")).toBe(false);
    expect(modMu(null)).toBe(false);
  });

  it("betik kayıtlı modu <html>'e yazar, geçersiz değeri yok sayar", () => {
    const calistir = (kayitli: string | null, hata = false) => {
      const nitelikler: Record<string, string> = { "data-mode": "gunduz" };
      const localStorage = {
        getItem: (anahtar: string) => {
          if (hata) throw new Error("kapalı");
          return anahtar === MOD_ANAHTARI ? kayitli : null;
        },
      };
      const document = {
        documentElement: {
          setAttribute: (ad: string, deger: string) => {
            nitelikler[ad] = deger;
          },
        },
      };
      new Function("localStorage", "document", MOD_BETIGI)(
        localStorage,
        document,
      );
      return nitelikler["data-mode"];
    };
    expect(calistir("gece")).toBe("gece");
    expect(calistir("gunduz")).toBe("gunduz");
    expect(calistir("kirmizi")).toBe("gunduz");
    expect(calistir(null)).toBe("gunduz");
    expect(calistir(null, true)).toBe("gunduz");
  });
});
