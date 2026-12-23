import { describe, expect, it } from "vitest";

import type { GelisimProgrami } from "@/lib/gelisim-programi";

import type { EkranEtkinligi } from "./etkinlikler";
import type { OrnekEkranEtkinligi } from "./ornek-takvim";
import { etkinlikListeAdi, yaklasanEtkinlikler } from "./yaklasanlar";

const SIMDI = new Date("2026-12-23T12:00:00+03:00");

function etkinlik(id: string, gun: string, saat = "14:00"): EkranEtkinligi {
  return {
    id,
    gun,
    ad: id,
    turAdi: "Sprint",
    turKodu: null,
    turGrubu: "sprint",
    baslangicAni: `${gun}T${saat}:00+03:00`,
    bitisAni: `${gun}T23:00:00+03:00`,
    tarihMetni: gun,
    baslangicSaati: saat,
    bitisSaati: "23:00",
    kayit: { durum: "bilinmiyor" },
    katilim: null,
  } as EkranEtkinligi;
}
const ornek = (
  id: string,
  gun: string,
  ...programlar: GelisimProgrami[]
): OrnekEkranEtkinligi => ({ ...etkinlik(id, gun), programlar });

const kimlikler = (l: readonly EkranEtkinligi[]) => l.map((e) => e.id);

describe("yaklasanEtkinlikler", () => {
  it("her programdan en yakın etkinlik, tarih sırasında", () => {
    const liste = yaklasanEtkinlikler(
      [
        etkinlik("yazilim-1", "2026-12-23"),
        etkinlik("yazilim-2", "2026-12-24"),
        etkinlik("yazilim-3", "2026-12-25"),
      ],
      [
        ornek("medya", "2026-12-28", "yeni_medya"),
        ornek("animasyon", "2026-12-29", "animasyon"),
      ],
      SIMDI,
    );
    expect(kimlikler(liste)).toEqual(["yazilim-1", "medya", "animasyon"]);
  });

  it("geçmiş etkinlik girmez", () => {
    const liste = yaklasanEtkinlikler(
      [etkinlik("dun", "2026-12-22"), etkinlik("yarin", "2026-12-24")],
      [ornek("eski", "2026-12-21", "animasyon")],
      SIMDI,
    );
    expect(kimlikler(liste)).toEqual(["yarin"]);
  });

  it("ortak etkinlik bir kez yazar, kalan yer en yakınla dolar", () => {
    const liste = yaklasanEtkinlikler(
      [
        etkinlik("yazilim-1", "2026-12-24"),
        etkinlik("yazilim-2", "2026-12-25"),
        etkinlik("yazilim-3", "2026-12-28"),
      ],
      [ornek("ortak", "2026-12-26", "animasyon", "yeni_medya")],
      SIMDI,
    );
    expect(kimlikler(liste)).toEqual(["yazilim-1", "yazilim-2", "ortak"]);
  });

  it("etkinlik yoksa boş", () => {
    expect(yaklasanEtkinlikler([], [], SIMDI)).toEqual([]);
  });
});

describe("etkinlikListeAdi", () => {
  it("(weekly) ekini siler, ötekilere dokunmaz", () => {
    expect(etkinlikListeAdi("Program günü (weekly)")).toBe("Program günü");
    expect(etkinlikListeAdi("Demo (Weekly) ")).toBe("Demo");
    expect(etkinlikListeAdi("Atölye (React)")).toBe("Atölye (React)");
    expect(etkinlikListeAdi("(weekly)")).toBe("(weekly)");
  });
});
