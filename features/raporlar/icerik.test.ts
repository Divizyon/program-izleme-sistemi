import { describe, expect, it } from "vitest";

import type { RaporSecimi } from "./dosya";
import { raporIcerigi, seciliGostergeler } from "./icerik";
import type { SprintOzetiVerisi } from "./sprint-verisi";

// E9-T06 ön şartı: rapor içeriği sunucuda, ekranın saf fonksiyonlarıyla kurulur.

const SIMDI = { simdi: new Date("2026-12-17T07:00:00Z"), veriTarihi: null };

const SPRINT = {
  id: 3,
  programId: 1,
  ad: "Sprint 3",
  baslangic: "2026-12-03",
  bitis: "2026-12-16",
};

function sprintVerisi(
  degisen: Partial<SprintOzetiVerisi> = {},
): SprintOzetiVerisi {
  return {
    sprintler: [SPRINT],
    sprint: SPRINT,
    uretim: null,
    planDegisikligi: { eklenen: 2, cikarilan: 1 },
    uyarilar: null,
    devamOrani: null,
    ...degisen,
  };
}

const sprintSecimi: RaporSecimi = { tur: "sprint", bicim: "xlsx", sprint: "3" };

describe("seciliGostergeler", () => {
  it("bilinen kodlar listedeki sırayla; bilinmeyen kod varsa null", () => {
    expect(seciliGostergeler(["devam_orani"])?.map((t) => t.kod)).toEqual([
      "devam_orani",
    ]);
    expect(seciliGostergeler(["devam_orani", "uydurma"])).toBeNull();
  });
});

describe("raporIcerigi · aylık", () => {
  const secim: RaporSecimi = {
    tur: "aylik",
    bicim: "pdf",
    ay: "2026-11",
    gostergeler: ["devam_orani"],
  };

  it("değer sunucunun okumasından; okunamayan gösterge null (Veri yok)", () => {
    const var_ = raporIcerigi(
      secim,
      {
        tur: "aylik",
        okumalar: { devam_orani: { durum: "var", deger: "%80" } },
      },
      SIMDI,
    );
    expect(var_).toMatchObject({
      tur: "aylik",
      bicim: "pdf",
      ay: "2026-11",
      gostergeler: [{ ad: "Devam oranı", deger: "%80" }],
    });
    const yok = raporIcerigi(secim, { tur: "aylik", okumalar: {} }, SIMDI);
    expect(yok).toMatchObject({ gostergeler: [{ deger: null }] });
  });
});

describe("raporIcerigi · sprint", () => {
  it("ekranın bölümleriyle aynı içerik; sprint bilgisi okumadan", () => {
    const icerik = raporIcerigi(
      sprintSecimi,
      { tur: "sprint", veri: sprintVerisi() },
      SIMDI,
    );
    expect(icerik).toMatchObject({
      tur: "sprint",
      bicim: "xlsx",
      sprint: { ad: "Sprint 3", baslangic: "2026-12-03", bitis: "2026-12-16" },
    });
    expect(icerik?.tur === "sprint" && icerik.bolumler).toContainEqual({
      baslik: "Plan değişikliği",
      satirlar: [
        ["Plana eklenen iş", "2"],
        ["Plandan çıkarılan iş", "1"],
      ],
    });
  });

  it("seçilmemiş, başlamamış ya da seçimle eşleşmeyen sprint null", () => {
    const veri = (sprint: SprintOzetiVerisi["sprint"]) => ({
      tur: "sprint" as const,
      veri: sprintVerisi({ sprint }),
    });
    expect(raporIcerigi(sprintSecimi, veri(null), SIMDI)).toBeNull();
    expect(
      raporIcerigi(
        sprintSecimi,
        veri({ ...SPRINT, baslangic: "2026-12-20", bitis: "2026-12-30" }),
        SIMDI,
      ),
    ).toBeNull();
    expect(
      raporIcerigi(sprintSecimi, veri({ ...SPRINT, id: 4 }), SIMDI),
    ).toBeNull();
  });

  it("tür uyuşmazsa null", () => {
    expect(
      raporIcerigi(sprintSecimi, { tur: "aylik", okumalar: {} }, SIMDI),
    ).toBeNull();
  });
});
