import { describe, expect, it } from "vitest";

import { aramaOzeti, aramayiOku, bosAramaMetni, kartAra } from "./kart-arama";

const kartlar = [
  { id: "86c1abc", baslik: "US-54 · Tamamlanan işler listesi" },
  { id: "86c2def", baslik: "US-55 · Bekleyen işler" },
  { id: "86c3ghi", baslik: "İzin akışını düzelt" },
];

describe("kartAra", () => {
  it("arama boşsa bütün kartlar, sıra korunur", () => {
    expect(kartAra(kartlar, "").eslesen).toEqual(kartlar);
    expect(kartAra(kartlar, "   ").eslesen).toEqual(kartlar);
  });

  it("başlığın bir parçasıyla aranınca yalnızca eşleşenler kalır", () => {
    expect(kartAra(kartlar, "işler").eslesen.map((k) => k.id)).toEqual([
      "86c1abc",
      "86c2def",
    ]);
  });

  it("US kimliğinin bir parçasıyla aranabilir", () => {
    expect(kartAra(kartlar, "us-55").eslesen.map((k) => k.id)).toEqual([
      "86c2def",
    ]);
  });

  it("kart kimliğinin bir parçasıyla aranabilir", () => {
    expect(kartAra(kartlar, "3gh").eslesen.map((k) => k.id)).toEqual([
      "86c3ghi",
    ]);
  });

  it("Türkçe büyük/küçük harf farkı gözetilmez", () => {
    expect(kartAra(kartlar, "izin").eslesen).toHaveLength(1);
    expect(kartAra(kartlar, "İŞLER").eslesen).toHaveLength(2);
  });

  it("toplam aramadan etkilenmez", () => {
    const sonuc = kartAra(kartlar, "yok-boyle-bir-kart");
    expect(sonuc).toEqual({
      arama: "yok-boyle-bir-kart",
      eslesen: [],
      toplam: 3,
    });
    expect(aramaOzeti(sonuc)).toBe("0 / 3 kart");
  });
});

describe("aramayiOku", () => {
  it("adresteki değeri kırpar; yoksa boş", () => {
    expect(aramayiOku("  US-5 ")).toBe("US-5");
    expect(aramayiOku(undefined)).toBe("");
    expect(aramayiOku(["a", "b"])).toBe("a");
  });
});

describe("bosAramaMetni", () => {
  it("aranan metni gösterir", () => {
    expect(bosAramaMetni("xyz")).toBe("“xyz” ile eşleşen kart yok.");
  });
});
