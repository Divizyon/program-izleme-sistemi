import { describe, expect, it } from "vitest";

import { bekleyenIsler } from "./bekleyen";
import { ekipListesi, type EkipKarti, type EkipListesiGirdisi } from "./liste";

function kart(
  id: string,
  durum: string,
  hedefTarih: string | null,
  digerleri: Partial<EkipKarti> = {},
): EkipKarti {
  return {
    id,
    baslik: `Kart ${id}`,
    tur: "us",
    durum,
    hedefTarih,
    ekip: "izleme",
    sprintId: 10,
    ...digerleri,
  };
}

function girdi(kartlar: EkipKarti[]): EkipListesiGirdisi {
  return {
    programlar: [
      { id: 1, ad: "2026 Güz", baslangic: "2026-09-01", bitis: "2026-12-31" },
    ],
    ekipler: [{ anahtar: "izleme", ad: "Program İzleme" }],
    sprintler: [
      {
        id: 10,
        programId: 1,
        ad: "Sprint 5",
        baslangic: "2026-12-01",
        bitis: "2026-12-14",
      },
    ],
    ekipSprintleri: [{ ekip: "izleme", sprintId: 10 }],
    kartlar,
    bugun: "2026-12-07",
    simdi: "2026-12-07T09:00:00Z",
  };
}

describe("bekleyenIsler", () => {
  const veri = girdi([
    kart("a", "open", null),
    kart("b", "in progress", "2026-12-06"),
    kart("c", "CLOSED", "2026-12-01"),
    kart("d", "in review", "2026-12-07"),
    kart("e", "open", "2026-12-06", { tur: "alt_gorev" }),
    kart("b", "in progress", "2026-12-06"),
    kart("f", "open", "2026-12-06", { sprintId: 99 }),
  ]);
  const liste = bekleyenIsler(veri, 1, "izleme");

  it("CLOSED, alt görev ve başka sprint hariç; her kart bir kez", () => {
    expect(liste?.isler.map((i) => i.id)).toEqual(["b", "d", "a"]);
  });

  it("kart sayısı ekip satırındaki Bekleyen sayısıyla aynı", () => {
    expect(liste?.isler.length).toBe(
      ekipListesi(veri, 1)[0].isSayisi?.bekleyen,
    );
  });

  it("tarihi geçen kart gecikmiş; bugün biten değil", () => {
    expect(liste?.isler.map((i) => i.gecikmis)).toEqual([true, false, false]);
  });

  it("tarihi olmayan kartta 'Tarih belirlenmedi'", () => {
    expect(liste?.isler[2].hedefTarihMetni).toBe("Tarih belirlenmedi");
    expect(liste?.isler[0].hedefTarihMetni).toBe("06.12.2026");
  });

  it("bütün kartlar kapalıysa tamamlandı mesajı", () => {
    const sonuc = bekleyenIsler(
      girdi([kart("a", "closed", null)]),
      1,
      "izleme",
    );
    expect(sonuc?.bosMetni).toBe("Bu sprintteki tüm işler tamamlandı");
  });

  it("sprintte kart yoksa tamamlandı denmez", () => {
    expect(bekleyenIsler(girdi([]), 1, "izleme")?.bosMetni).toBe(
      "Sprintte kart yok",
    );
  });

  it("aktif sprint yoksa 'Aktif sprint yok'", () => {
    const sonuc = bekleyenIsler({ ...veri, bugun: "2027-01-10" }, 1, "izleme");
    expect(sonuc?.bosMetni).toBe("Aktif sprint yok");
  });

  it("programda olmayan ekip için null", () => {
    expect(bekleyenIsler(veri, 1, "yok")).toBeNull();
  });
});

describe("bekleyenIsler · seçili sprint (T-60.1, AC-60.3)", () => {
  const eski = {
    id: 9,
    programId: 1,
    ad: "Sprint 4",
    baslangic: "2026-11-17",
    bitis: "2026-11-30",
  };
  const temel = girdi([
    kart("aktif", "open", null),
    kart("eski", "open", null, { sprintId: 9 }),
  ]);
  const veri = { ...temel, sprintler: [...temel.sprintler, eski] };

  it("seçilen sprintin kartlarını gösterir", () => {
    const sonuc = bekleyenIsler(veri, 1, "izleme", {
      tur: "sprint",
      sprint: eski,
    });
    expect(sonuc?.sprintAdi).toBe("Sprint 4");
    expect(sonuc?.isler.map((i) => i.id)).toEqual(["eski"]);
  });

  it("seçim yoksa aktif sprint", () => {
    expect(bekleyenIsler(veri, 1, "izleme")?.isler.map((i) => i.id)).toEqual([
      "aktif",
    ]);
  });
});
