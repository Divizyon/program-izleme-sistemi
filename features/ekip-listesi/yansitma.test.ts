import { describe, expect, it } from "vitest";

import { ekipListesi, type EkipKarti, type EkipListesiGirdisi } from "./liste";
import { listeSayilari } from "./sayilar";

// Kart değişikliklerinin listelere yansıması · T-58.1 (US-58, AC-58.1–58.3)
// Yenileme ekranı sunucudan yeniden okur (components/OrtakYenileme.tsx);
// burada aynı hesabın, değişen veriyle beklenen sayıları verdiği sınanır.

function kart(
  id: string,
  durum: string,
  ek: Partial<EkipKarti> = {},
): EkipKarti {
  return {
    id,
    baslik: `Kart ${id}`,
    tur: "us",
    durum,
    hedefTarih: "2026-12-10",
    kapanisZamani: durum === "closed" ? "2026-12-08T10:00:00Z" : null,
    ekip: "izleme",
    sprintId: 10,
    ...ek,
  };
}

function girdi(kartlar: EkipKarti[]): EkipListesiGirdisi {
  return {
    programlar: [
      { id: 1, ad: "Program 1", baslangic: "2026-12-01", bitis: "2026-12-31" },
    ],
    ekipler: [{ anahtar: "izleme", ad: "Program İzleme" }],
    sprintler: [
      {
        id: 10,
        programId: 1,
        ad: "Sprint 1",
        baslangic: "2026-12-01",
        bitis: "2026-12-14",
      },
      {
        id: 11,
        programId: 1,
        ad: "Sprint 2",
        baslangic: "2026-12-15",
        bitis: "2026-12-28",
      },
    ],
    ekipSprintleri: [{ ekip: "izleme", sprintId: 10 }],
    kartlar,
    bugun: "2026-12-09",
    simdi: "2026-12-09T10:00:00Z",
  };
}

const once = [
  kart("US-1", "closed"),
  kart("US-2", "in progress"),
  kart("US-3", "open"),
];

const toplam = (kartlar: EkipKarti[]) => {
  const s = listeSayilari(girdi(kartlar), 1, "izleme");
  return s ? s.tamamlanan + s.bekleyen : null;
};

describe("kart değişikliklerinin listelere yansıması (T-58.1)", () => {
  it("kart CLOSED olunca Bekleyen'den Tamamlanan'a geçer, toplam değişmez (AC-58.1)", () => {
    const sonra = once.map((k) =>
      k.id === "US-2"
        ? { ...k, durum: "closed", kapanisZamani: "2026-12-09T09:00:00Z" }
        : k,
    );
    expect(listeSayilari(girdi(once), 1, "izleme")).toEqual({
      tamamlanan: 1,
      bekleyen: 2,
    });
    expect(listeSayilari(girdi(sonra), 1, "izleme")).toEqual({
      tamamlanan: 2,
      bekleyen: 1,
    });
    expect(toplam(sonra)).toBe(toplam(once));
  });

  it("sprinte kart eklenince toplam 1 artar (AC-58.2)", () => {
    expect(toplam([...once, kart("US-4", "open")])).toBe(toplam(once)! + 1);
  });

  it("sprintten kart çıkarılınca toplam 1 azalır (AC-58.2)", () => {
    const tasindi = once.map((k) =>
      k.id === "US-3" ? { ...k, sprintId: 11 } : k,
    );
    expect(toplam(tasindi)).toBe(toplam(once)! - 1);
  });

  it("ekip listesindeki toplam da aynı değişikliği gösterir", () => {
    const satir = (kartlar: EkipKarti[]) =>
      ekipListesi(girdi(kartlar), 1).find((s) => s.anahtar === "izleme");
    expect(satir([...once, kart("US-4", "open")])?.isSayisi?.toplam).toBe(
      (satir(once)?.isSayisi?.toplam ?? 0) + 1,
    );
  });
});
