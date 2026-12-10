import { describe, expect, it } from "vitest";

import {
  donusBilgisiniOku,
  ACIKLAMA_YOK,
  KOSUL_YOK,
  kartDetayi,
  kartDetayiAdresi,
  listeyeDonusAdresi,
  listeyiOku,
  type DonusBilgisi,
} from "./kart-detayi";
import type { EkipKarti, EkipListesiGirdisi } from "./liste";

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
    ekipler: [
      { anahtar: "izleme", ad: "Program İzleme" },
      { anahtar: "gunluk", ad: "Günlük" },
    ],
    sprintler: [
      {
        id: 10,
        programId: 1,
        ad: "Sprint 5",
        baslangic: "2026-12-01",
        bitis: "2026-12-14",
      },
      {
        id: 9,
        programId: 1,
        ad: "Sprint 4",
        baslangic: "2026-11-17",
        bitis: "2026-11-30",
      },
    ],
    ekipSprintleri: [
      { ekip: "izleme", sprintId: 10 },
      { ekip: "gunluk", sprintId: 10 },
    ],
    kartlar,
    bugun: "2026-12-07",
    simdi: "2026-12-07T09:00:00Z",
  };
}

const veri = girdi([
  kart("US-54", "CLOSED", "2026-12-05", {
    baslik: "Tamamlanan işler listesi",
    kapanisZamani: "2026-12-08T15:00:00Z",
  }),
  kart("US-55", "in progress", "2026-12-06", { baslik: "Bekleyen işler" }),
  kart("US-56", "open", null, { baslik: "Arama" }),
  kart("US-60", "closed", null, { kapanisZamani: null }),
  kart("US-70", "open", null, { ekip: "gunluk" }),
  kart("US-80", "open", null, { silindi: true }),
]);

describe("kartDetayi", () => {
  it("tamamlanan kart: başlık, ekip, sprint, durum ve kapanış tarihi", () => {
    expect(kartDetayi(veri, 1, "izleme", "US-54")).toEqual({
      id: "US-54",
      baslik: "Tamamlanan işler listesi",
      ekipAdi: "Program İzleme",
      sprintAdi: "Sprint 5",
      durum: "tamamlandi",
      durumMetni: "Tamamlandı",
      tarihEtiketi: "Kapanış tarihi",
      tarihMetni: "8 Aralık 2026",
      gecikmis: false,
    });
  });

  it("bekleyen kart: hedef tarih ve gecikme", () => {
    const detay = kartDetayi(veri, 1, "izleme", "US-55");
    expect(detay?.durumMetni).toBe("Bekliyor");
    expect(detay?.tarihEtiketi).toBe("Hedef tarih");
    expect(detay?.gecikmis).toBe(true);
  });

  it("tarihi olmayan kartlarda listelerdeki metin", () => {
    expect(kartDetayi(veri, 1, "izleme", "US-56")?.tarihMetni).toBe(
      "Tarih belirlenmedi",
    );
    expect(kartDetayi(veri, 1, "izleme", "US-60")?.tarihMetni).toBe(
      "Kapanış tarihi yok",
    );
  });

  it("başka ekibin kartı, silinmiş kart ve olmayan kart açılmaz", () => {
    expect(kartDetayi(veri, 1, "izleme", "US-70")).toBeNull();
    expect(kartDetayi(veri, 1, "izleme", "US-80")).toBeNull();
    expect(kartDetayi(veri, 1, "izleme", "US-99")).toBeNull();
    expect(kartDetayi(veri, 1, "yok", "US-54")).toBeNull();
  });

  it("kart iki sprintte varsa dönüşteki sprintin satırı kullanılır", () => {
    const iki = girdi([
      kart("US-1", "open", "2026-11-20", { sprintId: 9 }),
      kart("US-1", "CLOSED", null, { sprintId: 10 }),
    ]);
    expect(kartDetayi(iki, 1, "izleme", "US-1", 9)?.sprintAdi).toBe("Sprint 4");
    expect(kartDetayi(iki, 1, "izleme", "US-1")?.sprintAdi).toBe("Sprint 5");
  });

  it("açıklama ve koşul yokken boş durum metinleri", () => {
    expect(ACIKLAMA_YOK).toContain("ClickUp açıklaması yok");
    expect(KOSUL_YOK).toContain("tamamlanma koşulu yok");
  });
});

describe("detay ve dönüş adresleri (aramanın korunması)", () => {
  const donus: DonusBilgisi = {
    liste: "bekleyen",
    programId: 1,
    ekip: "izleme",
    sprintId: 10,
    ara: "US-5",
  };

  it("detay adresi listenin filtrelerini ve aramayı taşır", () => {
    expect(kartDetayiAdresi("US-55", donus)).toBe(
      "/program/kart/US-55?liste=bekleyen&program=1&ekip=izleme&sprint=10&ara=US-5",
    );
  });

  it("detaydan listeye dönünce arama korunur", () => {
    const adres = new URL(
      kartDetayiAdresi("US-55", donus),
      "http://yerel.test",
    );
    const okunan = donusBilgisiniOku(Object.fromEntries(adres.searchParams));
    expect(okunan).toEqual(donus);
    expect(listeyeDonusAdresi(okunan)).toBe(
      "/program/bekleyen?program=1&ekip=izleme&sprint=10&ara=US-5",
    );
  });

  it("tamamlanan listesinden açılan kart tamamlanan listesine döner", () => {
    expect(
      listeyeDonusAdresi({ ...donus, liste: "tamamlanan", sprintId: null }),
    ).toBe("/program/tamamlanan?program=1&ekip=izleme&ara=US-5");
  });

  it("arama yoksa adreste ara yok; kimlikteki özel karakterler kodlanır", () => {
    const aramasiz = { ...donus, ara: "" };
    expect(listeyeDonusAdresi(aramasiz)).not.toContain("ara=");
    expect(kartDetayiAdresi("a/b c", aramasiz)).toContain(
      "/program/kart/a%2Fb%20c?",
    );
  });

  it("bilinmeyen liste tamamlanan sayılır; bozuk program ve sprint yok sayılır", () => {
    expect(listeyiOku(undefined)).toBe("tamamlanan");
    expect(listeyiOku("baska")).toBe("tamamlanan");
    expect(
      donusBilgisiniOku({ program: "abc", sprint: ["7", "8"], ara: "  x  " }),
    ).toEqual({
      liste: "tamamlanan",
      programId: null,
      ekip: undefined,
      sprintId: 7,
      ara: "x",
    });
  });
});
