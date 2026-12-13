import { describe, expect, it } from "vitest";

import type { GunlukTalep } from "@/lib/gunluk-talep";
import type { TalepYanitBilgisi } from "@/lib/gunluk-talep-yanit";

import {
  gundekiEkip,
  gundekiSprint,
  sahipleriDerle,
  talepEslesmesiniOku,
  talepleriEsle,
  type TalepSprinti,
  type TalepUyeligi,
} from "./talep-ekip-sprint";

// Örnek veri: iki ekip (10 Kuzey, 20 Güney), iki sprint, bir mentor.
const UYELIKLER: TalepUyeligi[] = [
  // Ali Kuzey'de; 10 Aralık'ta Güney'e geçiyor (çıkış günü Kuzey sayılmaz).
  { ekipId: 10, kisiId: "ali", giris: "2026-11-24", cikis: "2026-12-10" },
  { ekipId: 20, kisiId: "ali", giris: "2026-12-10", cikis: null },
  // Ece Güney'de; 3 Aralık'ta katıldı.
  { ekipId: 20, kisiId: "ece", giris: "2026-12-03", cikis: null },
];

const SPRINTLER: TalepSprinti[] = [
  { id: 3, baslangic: "2026-11-24", bitis: "2026-12-07" },
  { id: 4, baslangic: "2026-12-08", bitis: "2026-12-21" },
];

function talep(id: string, gun: string, saat = "10:00"): GunlukTalep {
  return {
    talepId: id,
    tur: "destek",
    turGrubu: "destek",
    acilisZamani: `${gun}T${saat}:00+03:00`,
    acilisGunu: gun,
    donemId: 1,
  };
}

function yanit(
  id: string,
  ilkYanit: string | null,
  durum = "answered",
): TalepYanitBilgisi {
  return {
    talepId: id,
    acilisZamani: "",
    ilkYanitZamani: ilkYanit,
    yanitDurumu: ilkYanit === null ? "bekliyor" : "yanitlandi",
    yanitSuresiMs: null,
    durum,
    durumGecmisi: [],
    yenidenAcildi: false,
  } as TalepYanitBilgisi;
}

describe("gündeki ekip", () => {
  it("giriş günü dahil, çıkış günü hariç", () => {
    expect(gundekiEkip("ali", "2026-11-24", UYELIKLER)).toBe(10);
    expect(gundekiEkip("ali", "2026-12-09", UYELIKLER)).toBe(10);
    expect(gundekiEkip("ali", "2026-12-10", UYELIKLER)).toBe(20);
  });

  it("ekibe katılmadan önce ve hiç üyeliği olmayan (mentor) kişide null", () => {
    expect(gundekiEkip("ece", "2026-12-02", UYELIKLER)).toBeNull();
    expect(gundekiEkip("mentor", "2026-12-09", UYELIKLER)).toBeNull();
  });
});

describe("gündeki sprint", () => {
  it("açılma gününün sprinti; sınır günleri dahil", () => {
    expect(gundekiSprint("2026-11-24", SPRINTLER)).toBe(3);
    expect(gundekiSprint("2026-12-07", SPRINTLER)).toBe(3);
    expect(gundekiSprint("2026-12-08", SPRINTLER)).toBe(4);
  });

  it("sprint dışındaki gün null", () => {
    expect(gundekiSprint("2026-12-22", SPRINTLER)).toBeNull();
  });
});

describe("talepleri eşle (F6.3 AC-01, AC-03)", () => {
  const sonuc = talepleriEsle({
    talepler: [
      talep("t1", "2026-12-05"), // Ali, Kuzey, Sprint 3
      talep("t2", "2026-12-10"), // Ali, ekip değiştirdiği gün: Güney, Sprint 4
      talep("t3", "2026-12-09"), // Mentor: ekip yok
      talep("t4", "2026-12-12"), // Ece, Güney, yanıtsız
      talep("t5", "2026-12-12"), // Yanıt bilgisi henüz yok
      talep("t6", "2026-12-23"), // Ece, sprint dışı
    ],
    yanitlar: [
      yanit("t1", "2026-12-05T11:00:00+03:00"),
      yanit("t2", "2026-12-10T12:00:00+03:00", "closed"),
      yanit("t3", null, "open"),
      yanit("t4", null, "claimed"),
      yanit("t6", null, "open"),
    ],
    sahipler: new Map([
      ["t1", "ali"],
      ["t2", "ali"],
      ["t3", "mentor"],
      ["t4", "ece"],
      ["t5", "ece"],
      ["t6", "ece"],
    ]),
    uyelikler: UYELIKLER,
    sprintler: SPRINTLER,
  });
  const bul = (id: string) => sonuc.talepler.find((t) => t.talepId === id)!;

  it("ekip ve sprint talebin açıldığı güne göre", () => {
    expect(bul("t1")).toMatchObject({ ekipId: 10, sprintId: 3 });
    expect(bul("t2")).toMatchObject({ ekipId: 20, sprintId: 4 });
  });

  it("mentor talebinde ekip boş (ekip tablosuna girmez)", () => {
    expect(bul("t3")).toMatchObject({ ekipId: null, sprintId: 4 });
  });

  it("ilk yanıt ve durum T-18.7'den gelir", () => {
    expect(bul("t1")).toMatchObject({
      ilkYanitZamani: "2026-12-05T11:00:00+03:00",
      durum: "answered",
    });
    expect(bul("t4")).toMatchObject({ ilkYanitZamani: null, durum: "claimed" });
  });

  it("sprint dışındaki talepte sprint boş", () => {
    expect(bul("t6")).toMatchObject({ ekipId: 20, sprintId: null });
  });

  it("yanıt bilgisi olmayan talep listeye girmez, sayılır", () => {
    expect(sonuc.talepler.map((t) => t.talepId)).not.toContain("t5");
    expect(sonuc.yanitiOlmayan).toBe(1);
  });

  it("çıktıda kişi kimliği yok", () => {
    expect(JSON.stringify(sonuc)).not.toMatch(/ali|ece|mentor/);
  });

  it("sahibi bilinmeyen talepte ekip boş", () => {
    const s = talepleriEsle({
      talepler: [talep("t9", "2026-12-05")],
      yanitlar: [yanit("t9", null, "open")],
      sahipler: new Map(),
      uyelikler: UYELIKLER,
      sprintler: SPRINTLER,
    });
    expect(s.talepler[0].ekipId).toBeNull();
  });
});

describe("sahipleri derle", () => {
  const A = "11111111-1111-4111-8111-111111111111";
  const K = "22222222-2222-4222-8222-222222222222";
  it("geçerli satırları alır, geçersizi atlar", () => {
    const m = sahipleriDerle([
      { request_id: A, user_id: K },
      { request_id: "bozuk", user_id: K },
      { request_id: K, user_id: null },
    ]);
    expect([...m]).toEqual([[A, K]]);
  });
});

describe("talep eşleşmesini oku", () => {
  const tamam =
    <T>(talepler: T[]) =>
    async () => ({
      durum: "tamam" as const,
      talepler,
    });
  const temel = {
    talepler: tamam([talep("t1", "2026-12-05")]),
    yanitlar: tamam([yanit("t1", null, "open")]),
    sahipler: async () => [],
    uyelikler: async () => UYELIKLER,
    sprintler: async () => SPRINTLER,
  };

  it("iki okuma tamamsa eşler", async () => {
    const s = await talepEslesmesiniOku(temel);
    expect(s).toMatchObject({ durum: "tamam", yanitiOlmayan: 0 });
  });

  it("izin yok ya da görünüm yoksa veri yok; sahip okunmaz", async () => {
    let sahipOkundu = false;
    const s = await talepEslesmesiniOku({
      ...temel,
      yanitlar: async () => ({ durum: "gorunum_yok" }),
      sahipler: async () => {
        sahipOkundu = true;
        return [];
      },
    });
    expect(s).toEqual({ durum: "veri_yok" });
    expect(sahipOkundu).toBe(false);
  });

  it("sahip görünümü yoksa ya da üyelik okunamazsa veri yok", async () => {
    expect(
      await talepEslesmesiniOku({ ...temel, sahipler: async () => null }),
    ).toEqual({ durum: "veri_yok" });
    const err = console.error;
    console.error = () => {};
    expect(
      await talepEslesmesiniOku({
        ...temel,
        uyelikler: async () => {
          throw new Error("RLS");
        },
      }),
    ).toEqual({ durum: "veri_yok" });
    console.error = err;
  });
});
