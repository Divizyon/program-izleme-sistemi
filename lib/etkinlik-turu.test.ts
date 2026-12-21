import { describe, expect, it } from "vitest";

import { etkinlikTuruGrubu, turGrubuBilgisi } from "./etkinlik-turu";

describe("etkinlikTuruGrubu", () => {
  it("beş kind dört gruba eşlenir", () => {
    expect(
      ["program_gunu", "demo", "toplanti", "ders", "diger"].map(
        (k) => etkinlikTuruGrubu(k).kod,
      ),
    ).toEqual(["sprint", "sprint", "toplanti", "ders", "diger"]);
  });

  it("bilinmeyen ya da boş kind Diğer'e girer", () => {
    expect(etkinlikTuruGrubu(null).kod).toBe("diger");
    expect(etkinlikTuruGrubu("Belirtilmemiş").kod).toBe("diger");
    expect(etkinlikTuruGrubu(" Toplanti ").kod).toBe("toplanti");
  });

  it("grup kodundan bilgi", () => {
    expect(turGrubuBilgisi("ders").ad).toBe("Ders ve atölye");
  });
});
