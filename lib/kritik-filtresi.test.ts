import { describe, expect, it } from "vitest";

import {
  type Durum,
  KRITIK_FILTRESI_VARSAYILAN,
  KRITIK_KAYIT_YOK,
  kritikFiltresiUygula,
} from "./kritik-filtresi";

interface Satir {
  ad: string;
  durum: Durum | null;
}

const ekipler: Satir[] = [
  { ad: "Ekip A", durum: "normal" },
  { ad: "Ekip B", durum: "kritik" },
  { ad: "Ekip C", durum: "sinirda" },
  { ad: "Ekip D", durum: "normal" },
  { ad: "Ekip E", durum: "kritik" },
];

describe("kritikFiltresiUygula", () => {
  // Tamamlanma koşulu: filtre açıkken Normal satır yok; Kritik ve Sınırda ayrı görünüyor.
  it("açıkken Normal satırlar çıkar, Kritik ve Sınırda kalır", () => {
    const { satirlar, bosMetni } = kritikFiltresiUygula(ekipler, true);
    expect(satirlar.map((s) => s.ad)).toEqual(["Ekip B", "Ekip C", "Ekip E"]);
    expect(satirlar.some((s) => s.durum === "normal")).toBe(false);
    expect(bosMetni).toBeNull();
  });

  it("Kritik ve Sınırda satırlar kendi etiketlerini korur", () => {
    const { satirlar } = kritikFiltresiUygula(ekipler, true);
    expect(satirlar.map((s) => s.durum)).toEqual([
      "kritik",
      "sinirda",
      "kritik",
    ]);
  });

  it("sırayı korur ve satırları değiştirmez", () => {
    const { satirlar } = kritikFiltresiUygula(ekipler, true);
    expect(satirlar[0]).toBe(ekipler[1]);
    expect(ekipler).toHaveLength(5);
  });

  // Tamamlanma koşulu: kapatınca satır sayısı ilk hâline dönüyor.
  it("kapatınca liste ilk hâline döner", () => {
    kritikFiltresiUygula(ekipler, true);
    const { satirlar, bosMetni } = kritikFiltresiUygula(ekipler, false);
    expect(satirlar).toHaveLength(ekipler.length);
    expect(satirlar).toEqual(ekipler);
    expect(bosMetni).toBeNull();
  });

  // Tamamlanma koşulu: kayıt yoksa uyarı metni.
  it("açıkken hiç Kritik ya da Sınırda yoksa boş metni döner", () => {
    const hepsiNormal: Satir[] = [
      { ad: "Ekip A", durum: "normal" },
      { ad: "Ekip D", durum: "normal" },
    ];
    const { satirlar, bosMetni } = kritikFiltresiUygula(hepsiNormal, true);
    expect(satirlar).toEqual([]);
    expect(bosMetni).toBe(
      "Kritik eşiğin altında ekip veya katılımcı bulunmuyor.",
    );
    expect(bosMetni).toBe(KRITIK_KAYIT_YOK);
  });

  it("liste tamamen boşsa açıkken boş metni, kapalıyken metin yok", () => {
    expect(kritikFiltresiUygula([], true).bosMetni).toBe(KRITIK_KAYIT_YOK);
    expect(kritikFiltresiUygula([], false).bosMetni).toBeNull();
  });

  it("durumu olmayan satır (oran '—') açıkken çıkar, kapalıyken kalır", () => {
    const liste: Satir[] = [
      { ad: "Yeni ekip", durum: null },
      { ad: "Ekip B", durum: "kritik" },
    ];
    expect(kritikFiltresiUygula(liste, true).satirlar).toEqual([liste[1]]);
    expect(kritikFiltresiUygula(liste, false).satirlar).toEqual(liste);
  });

  it("katılımcı satırlarında da aynı çalışır", () => {
    const katilimcilar = [
      { id: "k-1", oran: 62.5, durum: "kritik" as const },
      { id: "k-2", oran: 91, durum: "normal" as const },
    ];
    expect(
      kritikFiltresiUygula(katilimcilar, true).satirlar.map((s) => s.id),
    ).toEqual(["k-1"]);
  });
});

describe("KRITIK_FILTRESI_VARSAYILAN", () => {
  it("ilk açılışta filtre kapalı (T-35.0)", () => {
    expect(KRITIK_FILTRESI_VARSAYILAN).toBe(false);
  });
});
