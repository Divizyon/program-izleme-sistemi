import { describe, expect, it } from "vitest";

import { devamaGoreSirala, sonrakiYon } from "./devam-siralamasi";

type S = { ad: string; oran: number | null; devamsiz: number };
const satirlar: S[] = [
  { ad: "A", oran: 80, devamsiz: 2 },
  { ad: "B", oran: null, devamsiz: 0 },
  { ad: "C", oran: 50, devamsiz: 3 },
  { ad: "D", oran: 50, devamsiz: 5 },
  { ad: "E", oran: 90, devamsiz: 1 },
];
const sirala = (yon: "artan" | "azalan", s = satirlar) =>
  devamaGoreSirala(s, yon, (x) => x).map((x) => x.ad);

describe("devam oranına göre sıralama (T-29.1)", () => {
  it("artan: en düşük üstte, oranı olmayan sonda", () => {
    expect(sirala("artan")).toEqual(["D", "C", "A", "E", "B"]);
  });

  it("azalan: en yüksek üstte, oranı olmayan yine sonda", () => {
    expect(sirala("azalan")).toEqual(["E", "A", "D", "C", "B"]);
  });

  it("eşit oranda devamsız etkinliği fazla olan üstte (iki yönde de)", () => {
    const artan = sirala("artan");
    const azalan = sirala("azalan");
    expect(artan.indexOf("D")).toBeLessThan(artan.indexOf("C"));
    expect(azalan.indexOf("D")).toBeLessThan(azalan.indexOf("C"));
  });

  it("yalnızca verilen satırlar sıralanır; girdi değişmez", () => {
    const gorunen = satirlar.filter((s) => s.oran !== null && s.oran < 85);
    expect(sirala("artan", gorunen)).toEqual(["D", "C", "A"]);
    expect(satirlar.map((s) => s.ad)).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("başlık: ilk tıklama artan, sonra azalan, sonra yine artan", () => {
    expect(sonrakiYon(null)).toBe("artan");
    expect(sonrakiYon("artan")).toBe("azalan");
    expect(sonrakiYon("azalan")).toBe("artan");
  });
});
