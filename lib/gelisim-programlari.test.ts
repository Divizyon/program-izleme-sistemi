import { describe, expect, it } from "vitest";

import {
  ekibinProgrami,
  etkinliginProgrami,
  GELISIM_PROGRAMLARI,
  gelisimProgramiAdi,
  VARSAYILAN_GELISIM_PROGRAMI,
} from "./gelisim-programlari";

describe("gelisim-programlari", () => {
  it("üç program, açılışta Yazılım", () => {
    expect(GELISIM_PROGRAMLARI.map((p) => p.ad)).toEqual([
      "Yazılım programı",
      "Animasyon programı",
      "Yeni Medya programı",
    ]);
    expect(VARSAYILAN_GELISIM_PROGRAMI).toBe("yazilim");
    expect(gelisimProgramiAdi("yeni_medya")).toBe("Yeni Medya programı");
  });

  it("bugün bütün ekipler ve etkinlikler Yazılım programında (geçici)", () => {
    expect(ekibinProgrami("Marketplace")).toBe("yazilim");
    expect(ekibinProgrami(null)).toBe("yazilim");
    expect(etkinliginProgrami({ id: "1" })).toBe("yazilim");
  });
});
