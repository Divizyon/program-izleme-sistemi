import { describe, expect, it } from "vitest";

import { AY_SECIN, AY_TAMAMLANMADI } from "@/lib/rapor-kurallari";

import { BOLUMLER, raporlarModeli } from "./model";

const tr = (s: string) => new Date(`${s}+03:00`);

const temel = {
  veriBaslangici: "2026-12-02",
  veriTarihi: tr("2026-12-16T20:15:00"),
  simdi: tr("2026-12-16T21:00:00"),
};

describe("Raporlar ekranı modeli", () => {
  it("üç bölüm: aylık gösterge raporu, sprint özeti, rapor arşivi", () => {
    expect(BOLUMLER.map((b) => b.baslik)).toEqual([
      "Aylık gösterge raporu",
      "Sprint özeti",
      "Rapor arşivi",
    ]);
  });

  it("ay seçilmeden gösterge listesi yok, ay seçin der", () => {
    const m = raporlarModeli({ ...temel, ayParametresi: undefined });
    expect(m.seciliAy).toBeNull();
    expect(m.aylik).toEqual({ tur: "ay-secilmedi", metin: AY_SECIN });
  });

  it("ilk ay seçilince başlangıç notu, aralık ve 'Ay tamamlanmadı'", () => {
    const m = raporlarModeli({ ...temel, ayParametresi: "2026-12" });
    expect(m.aylik).toEqual({
      tur: "ay-secildi",
      ay: "2026-12",
      ad: "Aralık 2026",
      devam: {
        metin: AY_TAMAMLANMADI,
        veriTarihi: "Verinin tarihi: 16.12.2026 20:15",
      },
      baslangic: {
        not: "Veri 2 Aralık'tan itibaren",
        aralik: "2–16 Aralık 2026",
      },
    });
  });

  it("başlangıç bilinmiyorsa ay seçilemez, seçenek notu taşır", () => {
    const m = raporlarModeli({
      ...temel,
      veriBaslangici: null,
      ayParametresi: "2026-12",
    });
    expect(m.secilebilirAyVar).toBe(false);
    expect(m.seciliAy).toBeNull();
    expect(m.secenekler).toEqual([
      {
        deger: "2026-12",
        etiket: "Aralık 2026 · Bu ay için veri yok",
        devreDisi: true,
      },
    ]);
  });
});
