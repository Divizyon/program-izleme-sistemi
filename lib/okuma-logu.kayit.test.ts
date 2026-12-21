import { describe, expect, it, vi } from "vitest";

// İstek içindeki React cache taklit edilir: aynı istekte tek Map.
vi.mock("react", async (gercek) => {
  const react = await gercek<typeof import("react")>();
  return {
    ...react,
    cache: <T>(fn: () => T) => {
      let deger: T | undefined;
      return () => (deger ??= fn());
    },
  };
});

const { okumaSonucunuKaydet, buIstektekiOkuma } = await import("./okuma-logu");

describe("okumaSonucunuKaydet · istek içinde (Performans 2)", () => {
  it("kaynağın okuma sonucu ve bitişi tutulur; ekran zamanı buradan alır", () => {
    const bitis = new Date("2026-12-14T07:30:00Z");
    okumaSonucunuKaydet("marketplace", "success", bitis);
    expect(buIstektekiOkuma("marketplace")).toEqual({
      sonuc: "success",
      bitis,
      reddedilen: 0,
    });
    expect(buIstektekiOkuma("degerlendirme")).toBeNull();
  });

  it("aynı istekte aynı kaynaktan iki okuma: en kötü sonuç, en geç bitiş", () => {
    const erken = new Date("2026-12-14T07:30:00Z");
    const gec = new Date("2026-12-14T07:30:02Z");
    okumaSonucunuKaydet("gunluk", "partial", erken);
    okumaSonucunuKaydet("gunluk", "success", gec);
    expect(buIstektekiOkuma("gunluk")).toEqual({
      sonuc: "partial",
      bitis: gec,
      reddedilen: 0,
    });
    okumaSonucunuKaydet("gunluk", "failed", erken);
    expect(buIstektekiOkuma("gunluk")).toEqual({
      sonuc: "failed",
      bitis: gec,
      reddedilen: 0,
    });
  });

  it("alınamayan kayıtlar kaynak başına toplanır; öteki kaynağa geçmez (E4-T07)", () => {
    const bitis = new Date("2026-12-14T07:31:00Z");
    okumaSonucunuKaydet("degerlendirme", "partial", bitis, 2);
    okumaSonucunuKaydet("degerlendirme", "partial", bitis, 3);
    expect(buIstektekiOkuma("degerlendirme")?.reddedilen).toBe(5);
    expect(buIstektekiOkuma("marketplace")?.reddedilen).toBe(0);
  });
});
