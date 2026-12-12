import { describe, expect, it } from "vitest";

import {
  donemSecenekleri,
  secilenDonemler,
  seciliSecenek,
  sonYayimlanan,
  sonYayimlananMetni,
  tarihAraligiMetni,
} from "./donem-secimi";
import type { DonemGorunumu } from "./okuma";

function donem(ek: Partial<DonemGorunumu>): DonemGorunumu {
  return {
    donemId: "d1",
    baslik: "Sprint 3 · Kuzey",
    kaynak: "system",
    sprintId: "3",
    sprintAdi: "Sprint 3",
    sprintBaslangic: "2026-11-24",
    sprintBitis: "2026-12-07",
    yayimTarihi: "2026-12-08T10:00:00Z",
    guncellenme: "2026-12-08T09:00:00Z",
    ekipSeviyeleri: [],
    kisiSeviyeleri: [],
    kisiPuanlari: [],
    rolSeviyeleri: [],
    ozFarklari: [],
    metinler: [],
    sonucBloklari: { ekipler: [], yetkinlikAdlari: {} },
    ...ek,
  };
}

// Sprint 3'te iki ekip dönemi, Sprint 4'te bir ekip dönemi ve aynı sprintte
// aktarılan akran değerlendirmesi; sprinti olmayan eski bir dönem.
const DONEMLER = [
  donem({ donemId: "d1" }),
  donem({
    donemId: "d2",
    baslik: "Sprint 3 · Güney",
    yayimTarihi: "2026-12-09T10:00:00Z",
  }),
  donem({
    donemId: "d3",
    sprintId: "4",
    sprintAdi: "Sprint 4",
    sprintBaslangic: "2026-12-08",
    sprintBitis: "2026-12-21",
    yayimTarihi: null,
  }),
  donem({
    donemId: "d4",
    kaynak: "peer_import",
    sprintId: "4",
    sprintAdi: "Sprint 4",
    sprintBaslangic: "2026-12-08",
    sprintBitis: "2026-12-21",
    yayimTarihi: "2026-12-11T08:00:00Z",
  }),
  donem({
    donemId: "d5",
    baslik: "2025 akran değerlendirmesi",
    kaynak: "peer_import",
    sprintId: null,
    sprintAdi: null,
    sprintBaslangic: null,
    sprintBitis: null,
    yayimTarihi: "2025-06-01T10:00:00Z",
  }),
];

describe("dönem seçenekleri (US-5.1.1)", () => {
  const secenekler = donemSecenekleri(DONEMLER);

  it("sprint başına bir seçenek; sprintin ekip dönemleri birlikte", () => {
    const s3 = secenekler.find((s) => s.ad === "Sprint 3")!;
    expect(s3.donemIdleri).toEqual(["d1", "d2"]);
    expect(s3.anahtar).toBe("sprint:3:system");
  });

  it("aynı sprintte farklı kaynaktan dönem ayrı seçenek", () => {
    expect(secenekler.map((s) => s.ad)).toEqual([
      "Sprint 4",
      "Sprint 4 · Aktarılan akran değerlendirmesi",
      "Sprint 3",
      "2025 akran değerlendirmesi · Aktarılan akran değerlendirmesi",
    ]);
  });

  it("en yeni üstte: sprint başlangıcı yeniden eskiye; sprintsiz dönem yayım tarihiyle", () => {
    expect(secenekler[0].baslangic).toBe("2026-12-08");
    expect(secenekler.at(-1)!.donemIdleri).toEqual(["d5"]);
  });

  it("sprint adı yoksa dönem başlığı", () => {
    const [s] = donemSecenekleri([donem({ sprintAdi: null })]);
    expect(s.ad).toBe("Sprint 3 · Kuzey");
  });

  it("seçeneğin yayım tarihi dönemlerinin en sonu", () => {
    const s3 = secenekler.find((s) => s.ad === "Sprint 3")!;
    expect(s3.yayimTarihi).toBe("2026-12-09T10:00:00Z");
  });

  it("tarih aralığı GG.AA.YYYY; bilinmiyorsa null", () => {
    expect(tarihAraligiMetni(secenekler[0])).toBe("08.12.2026 – 21.12.2026");
    expect(tarihAraligiMetni(secenekler.at(-1)!)).toBeNull();
  });

  it("hiç dönem yoksa seçenek yok", () => {
    expect(donemSecenekleri([])).toEqual([]);
    expect(seciliSecenek([], null)).toBeNull();
  });
});

describe("seçim (US-5.1.1)", () => {
  const secenekler = donemSecenekleri(DONEMLER);

  it("açılışta en son dönem seçili", () => {
    expect(seciliSecenek(secenekler, null)!.ad).toBe("Sprint 4");
  });

  it("önceki seçim listede kaldıysa korunur", () => {
    expect(seciliSecenek(secenekler, "sprint:3:system")!.ad).toBe("Sprint 3");
  });

  it("seçili dönem listeden kalkınca (yayından kaldırma) en son döneme dönülür", () => {
    const kalan = donemSecenekleri(DONEMLER.filter((d) => d.sprintId !== "3"));
    expect(seciliSecenek(kalan, "sprint:3:system")!.ad).toBe("Sprint 4");
  });

  it("dönem değişince yalnızca o seçeneğin dönemleri gösterilir", () => {
    const s3 = seciliSecenek(secenekler, "sprint:3:system");
    expect(secilenDonemler(DONEMLER, s3).map((d) => d.donemId)).toEqual([
      "d1",
      "d2",
    ]);
    expect(secilenDonemler(DONEMLER, null)).toEqual([]);
  });
});

describe("güncellik (US-5.1.5)", () => {
  it("son yayımlanan dönem ve yayım tarihi", () => {
    expect(sonYayimlanan(DONEMLER)).toEqual({
      ad: "Sprint 4 · Aktarılan akran değerlendirmesi",
      tarih: "2026-12-11T08:00:00Z",
    });
    expect(sonYayimlananMetni(sonYayimlanan(DONEMLER))).toBe(
      "Son yayımlanan dönem: Sprint 4 · Aktarılan akran değerlendirmesi · 11 Aralık 2026",
    );
  });

  it("yayım tarihi olan dönem yoksa 'henüz yok'", () => {
    expect(sonYayimlanan([donem({ yayimTarihi: null })])).toBeNull();
    expect(sonYayimlananMetni(null)).toBe("Son yayımlanan dönem: henüz yok");
  });
});
