import { describe, expect, it } from "vitest";

import { ekipDurumu } from "@/lib/ekip-durumu";

import {
  clickupAdresi,
  gecikmisKartlar,
  gecikmisKartlarAdresi,
  ekipListesiAdresi,
  listeSorgusu,
} from "./gecikmis";
import type { EkipKarti, EkipListesiGirdisi } from "./liste";

function kart(id: string, digerleri: Partial<EkipKarti> = {}): EkipKarti {
  return {
    id,
    tur: "us",
    durum: "in progress",
    hedefTarih: "2026-12-05",
    ekip: "izleme",
    sprintId: 11,
    baslik: `${id} başlığı`,
    ...digerleri,
  };
}

// Bugün 10 Aralık 2026; aktif sprint 11 (7–20 Aralık).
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
        baslangic: "2026-11-23",
        bitis: "2026-12-06",
      },
      {
        id: 11,
        programId: 1,
        ad: "Sprint 6",
        baslangic: "2026-12-07",
        bitis: "2026-12-20",
      },
    ],
    ekipSprintleri: [
      { ekip: "izleme", sprintId: 11 },
      { ekip: "gunluk", sprintId: 11 },
    ],
    kartlar,
    bugun: "2026-12-10",
    simdi: "2026-12-10T09:00:00Z",
  };
}

describe("gecikmisKartlar", () => {
  const kartlar = [
    kart("K-1", { hedefTarih: "2026-12-08" }), // 2 gün
    kart("K-2", { hedefTarih: "2026-12-01" }), // 9 gün
    kart("K-3", { hedefTarih: "2026-12-10" }), // bugün: gecikmemiş
    kart("K-4", { hedefTarih: "2026-12-01", durum: "Closed" }), // kapalı
    kart("K-5", { hedefTarih: null }), // tarihsiz
    kart("K-6", { hedefTarih: "2026-12-01", tur: "alt_gorev" }), // alt görev
    kart("K-7", { hedefTarih: "2026-12-01", silindi: true }), // silinmiş
    kart("K-8", { hedefTarih: "2026-12-01", sprintId: 10 }), // eski sprint
    kart("K-9", { hedefTarih: "2026-12-01", ekip: "gunluk" }), // başka ekip
    kart("K-10", { hedefTarih: "2026-12-09", durum: "blocked" }), // 1 gün, engelli
  ];

  it("yalnızca ekibin aktif sprintteki gecikmiş US kartları; en uzun gecikme üstte", () => {
    const sonuc = gecikmisKartlar(girdi(kartlar), 1, "izleme");
    expect(sonuc.durum).toBe("liste");
    if (sonuc.durum !== "liste") return;
    expect(sonuc.kartlar.map((k) => [k.id, k.gun])).toEqual([
      ["K-2", 9],
      ["K-1", 2],
      ["K-10", 1],
    ]);
    expect(sonuc.sprint.ad).toBe("Sprint 6");
  });

  it("liste uzunluğu ekip satırındaki gecikmiş kart sayısıyla aynı", () => {
    const g = girdi(kartlar);
    const sonuc = gecikmisKartlar(g, 1, "izleme");
    const durum = ekipDurumu(
      {
        aktifSprintVar: true,
        kartlar: g.kartlar.filter(
          (k) => k.ekip === "izleme" && k.sprintId === 11,
        ),
      },
      g.simdi,
    );
    expect(durum.durum).toBe("geride");
    if (sonuc.durum !== "liste" || durum.durum !== "geride") return;
    expect(sonuc.kartlar.map((k) => k.id).sort()).toEqual(
      [...durum.gecikmisKartlar].sort(),
    );
  });

  it("her satırda kimlik, başlık, hedef tarih, gecikme metni ve ClickUp adresi var", () => {
    const sonuc = gecikmisKartlar(girdi(kartlar), 1, "izleme");
    if (sonuc.durum !== "liste") throw new Error("liste bekleniyordu");
    expect(sonuc.kartlar[0]).toEqual({
      id: "K-2",
      baslik: "K-2 başlığı",
      hedefTarih: "2026-12-01",
      hedefTarihMetni: "1 Aralık 2026",
      gun: 9,
      gecikmeMetni: "9 gün gecikmiş",
      adres: "https://app.clickup.com/t/K-2",
    });
  });

  it("aynı kart iki kez gelirse son hali bir kez sayılıyor", () => {
    const sonuc = gecikmisKartlar(
      girdi([
        kart("K-1", { hedefTarih: "2026-12-01", baslik: "eski" }),
        kart("K-1", { hedefTarih: "2026-12-08", baslik: "yeni" }),
      ]),
      1,
      "izleme",
    );
    if (sonuc.durum !== "liste") throw new Error("liste bekleniyordu");
    expect(sonuc.kartlar).toHaveLength(1);
    expect(sonuc.kartlar[0]).toMatchObject({ gun: 2, baslik: "yeni" });
  });

  it("eşit gecikmede kimliğe göre sıralanıyor", () => {
    const sonuc = gecikmisKartlar(
      girdi([kart("K-10"), kart("K-2"), kart("K-1")]),
      1,
      "izleme",
    );
    if (sonuc.durum !== "liste") throw new Error("liste bekleniyordu");
    expect(sonuc.kartlar.map((k) => k.id)).toEqual(["K-1", "K-2", "K-10"]);
  });

  it("gecikmiş kart yoksa boş liste", () => {
    const sonuc = gecikmisKartlar(
      girdi([kart("K-1", { hedefTarih: "2026-12-15" })]),
      1,
      "izleme",
    );
    expect(sonuc).toMatchObject({ durum: "liste", kartlar: [] });
  });

  it("ekip programda yoksa ekip_yok", () => {
    expect(gecikmisKartlar(girdi(kartlar), 1, "yok")).toEqual({
      durum: "ekip_yok",
    });
  });

  it("aktif sprint yoksa aktif_sprint_yok", () => {
    const g = { ...girdi(kartlar), bugun: "2026-12-25" };
    expect(gecikmisKartlar(g, 1, "izleme")).toEqual({
      durum: "aktif_sprint_yok",
      ekip: { anahtar: "izleme", ad: "Program İzleme" },
    });
  });
});

describe("adresler", () => {
  it("gecikmiş kartlar sayfası program ve ekibi adreste taşıyor", () => {
    expect(gecikmisKartlarAdresi(1, "izleme")).toBe(
      "/program/gecikmis?program=1&ekip=izleme",
    );
    expect(gecikmisKartlarAdresi(2, "a b&c")).toBe(
      "/program/gecikmis?program=2&ekip=a+b%26c",
    );
  });

  it("listenin seçimleri 'geri' parametresinde taşınıyor", () => {
    const sorgu = listeSorgusu({
      program: "1",
      sprint: "11",
      ekip: ["gunluk", "izleme"],
      durum: "geride",
      ara: "gün",
      sirala: "gecikme",
      baska: "x",
    });
    expect(sorgu).toBe(
      "program=1&sprint=11&ekip=gunluk&ekip=izleme&durum=geride&ara=g%C3%BCn&sirala=gecikme",
    );
    const adres = gecikmisKartlarAdresi(1, "izleme", sorgu);
    const geri = new URL(adres, "http://x").searchParams.get("geri");
    expect(geri).toBe(sorgu);
    // Listenin seçimi yoksa parametre eklenmiyor.
    expect(gecikmisKartlarAdresi(1, "izleme", "")).toBe(
      "/program/gecikmis?program=1&ekip=izleme",
    );
  });

  it("← Ekipler listeyi aynı program, filtre, arama ve sıralamayla açıyor", () => {
    const sorgu =
      "program=1&sprint=11&ekip=gunluk&ekip=izleme&durum=geride&ara=g%C3%BCn&sirala=gecikme";
    expect(ekipListesiAdresi(sorgu, 1)).toBe(`/program?${sorgu}`);
  });

  it("← Ekipler yalnızca listenin parametrelerini alıyor; geri yoksa seçili program", () => {
    expect(ekipListesiAdresi("program=1&x=//kotu&ara=a", 1)).toBe(
      "/program?program=1&ara=a",
    );
    expect(ekipListesiAdresi("https://kotu.example/yol", 2)).toBe(
      "/program?program=2",
    );
    expect(ekipListesiAdresi(undefined, 3)).toBe("/program?program=3");
    expect(ekipListesiAdresi(undefined, null)).toBe("/program");
    expect(ekipListesiAdresi(["ara=a", "ara=b"], 1)).toBe(
      "/program?ara=a&program=1",
    );
  });

  it("ClickUp adresi kart kimliğiyle kuruluyor", () => {
    expect(clickupAdresi("86c1abcd")).toBe(
      "https://app.clickup.com/t/86c1abcd",
    );
  });
});
