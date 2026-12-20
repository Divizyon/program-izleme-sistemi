import { describe, expect, it } from "vitest";

import {
  DONEMSIZ,
  VERI_YOK,
  donemler,
  oncekiDonem,
  sprintUrunleri,
  sutunlar,
  varsayilanDonem,
} from "./sprint-urunleri";

const ek = new Map([
  ["1", { dal: "yazilim", donem: "2025 Güz" }],
  ["2", { dal: "animasyon", donem: "2024 Güz" }],
  ["3", { dal: "yazilim", donem: "QA Dönem 2026" }],
  ["4", { dal: null, donem: null }],
]);

const urunler = sprintUrunleri(
  [
    { id: "1", kategori: "Web", olgunluk: "live" },
    { id: "2", kategori: "2D animasyon", olgunluk: null },
    { id: "3", kategori: "Web", olgunluk: "demo" },
    { id: "4", kategori: null, olgunluk: "demo" },
    { id: "5", kategori: "Yapay zekâ", olgunluk: "beta" },
  ],
  ek,
);

describe("sprintUrunleri", () => {
  it("QA dönemini düşürür, dönemsiz ve dalsız ürünü işaretler", () => {
    expect(urunler.map((u) => u.donem)).toEqual([
      "2025 Güz",
      "2024 Güz",
      DONEMSIZ,
      DONEMSIZ,
    ]);
    expect(urunler[0].dal).toBe("Yazılım");
    expect(urunler[2]).toMatchObject({ dal: VERI_YOK, tur: VERI_YOK });
    expect(urunler[3].tur).toBe("Yapay zekâ");
  });

  it("dönemler sıralı, Dönemsiz sonda; varsayılan son gerçek dönem", () => {
    const liste = donemler(urunler);
    expect(liste).toEqual(["2024 Güz", "2025 Güz", DONEMSIZ]);
    expect(varsayilanDonem(liste)).toBe("2025 Güz");
    expect(oncekiDonem(liste, "2025 Güz")).toBe("2024 Güz");
    expect(oncekiDonem(liste, "2024 Güz")).toBeNull();
    expect(oncekiDonem(liste, DONEMSIZ)).toBeNull();
  });

  it("sütunlar aşama sayılarını verir, Veri yok sonda", () => {
    const s = sutunlar(urunler, "dal");
    expect(s.map((x) => x.ad)).toEqual(["Animasyon", "Yazılım", VERI_YOK]);
    // ASAMALAR: Yayında, Beta, Demo, Durduruldu, Veri yok
    expect(s[1].asamalar).toEqual([1, 0, 0, 0, 0]);
    expect(s[0].asamalar).toEqual([0, 0, 0, 0, 1]);
  });
});
