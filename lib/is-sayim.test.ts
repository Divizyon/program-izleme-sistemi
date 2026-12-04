import { describe, expect, it } from "vitest";

import { isSay, tamamlandiMi, type IsKarti } from "./is-sayim";

function usKarti(id: string, durum: string): IsKarti {
  return { id, tur: "us", durum };
}

describe("isSay", () => {
  it("10 US kartı ve 2 alt görevli sprintte 3 kart CLOSED ise 3 / 7 / 10 verir", () => {
    const kartlar: IsKarti[] = [
      usKarti("us-1", "CLOSED"),
      usKarti("us-2", "CLOSED"),
      usKarti("us-3", "CLOSED"),
      usKarti("us-4", "OPEN"),
      usKarti("us-5", "OPEN"),
      usKarti("us-6", "in progress"),
      usKarti("us-7", "in progress"),
      usKarti("us-8", "in review"),
      usKarti("us-9", "BLOCKED"),
      usKarti("us-10", "Backlog List"),
      { id: "alt-1", tur: "alt_gorev", durum: "CLOSED" },
      { id: "alt-2", tur: "alt_gorev", durum: "OPEN" },
    ];

    expect(isSay(kartlar)).toEqual({ tamamlanan: 3, bekleyen: 7, toplam: 10 });
  });

  it("alt görevleri sayıya katmaz", () => {
    const kartlar: IsKarti[] = [
      usKarti("us-1", "OPEN"),
      { id: "alt-1", tur: "alt_gorev", durum: "CLOSED" },
      { id: "alt-2", tur: "alt_gorev", durum: "CLOSED" },
    ];

    expect(isSay(kartlar)).toEqual({ tamamlanan: 0, bekleyen: 1, toplam: 1 });
  });

  it("aynı kartı bir kez sayar", () => {
    const kartlar = [usKarti("us-1", "OPEN"), usKarti("us-1", "OPEN")];

    expect(isSay(kartlar).toplam).toBe(1);
  });

  it("tekrar gelen kartta son durumu kullanır", () => {
    const kartlar = [usKarti("us-1", "CLOSED"), usKarti("us-1", "in progress")];

    expect(isSay(kartlar)).toEqual({ tamamlanan: 0, bekleyen: 1, toplam: 1 });
  });

  it("silinen kartı saymaz", () => {
    const kartlar: IsKarti[] = [
      usKarti("us-1", "CLOSED"),
      { ...usKarti("us-2", "OPEN"), silindi: true },
    ];

    expect(isSay(kartlar)).toEqual({ tamamlanan: 1, bekleyen: 0, toplam: 1 });
  });

  it("kart yoksa 0 / 0 / 0 verir", () => {
    expect(isSay([])).toEqual({ tamamlanan: 0, bekleyen: 0, toplam: 0 });
  });
});

describe("tamamlandiMi", () => {
  it("yalnızca CLOSED durumunu tamamlanan sayar", () => {
    expect(tamamlandiMi("CLOSED")).toBe(true);
    expect(tamamlandiMi("OPEN")).toBe(false);
    expect(tamamlandiMi("in review")).toBe(false);
    expect(tamamlandiMi("COMPLETED")).toBe(false);
  });

  it("büyük/küçük harf ve boşluk farkını önemsemez", () => {
    expect(tamamlandiMi("closed")).toBe(true);
    expect(tamamlandiMi(" Closed ")).toBe(true);
  });
});
