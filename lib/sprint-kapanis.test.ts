import { describe, expect, it } from "vitest";

import {
  KAPANIS_DURUM_METINLERI,
  KAPANIS_VERISI_YOK_METNI,
  ekipSayilari,
  kapanisDurumu,
  kapanisGorunumu,
  kapanisKaydiAl,
  kapanisSatirlarindanKayit,
  kapanisKaydiEkle,
  type KapanisGoreviGirdisi,
  type KapanisSprinti,
} from "./sprint-kapanis";

// Sprint 3, 11 Aralık 2026 Cuma 18:00'de (İstanbul) kapanıyor.
const KAPANIS = "2026-12-11T15:00:00Z";

const SPRINT_3: KapanisSprinti = {
  id: "sprint-3",
  baslangic: "2026-11-30",
  bitis: "2026-12-11",
};

function gorev(
  id: string,
  durum: string,
  ekstra: Partial<KapanisGoreviGirdisi> = {},
): KapanisGoreviGirdisi {
  return {
    id,
    ad: `Görev ${id}`,
    listeId: "liste-1",
    ekip: "Ekip A",
    tur: "us",
    durum,
    baslangicTarihi: "2026-11-30T06:00:00.000Z",
    bitisTarihi: "2026-12-11T15:00:00.000Z",
    ...ekstra,
  };
}

describe("kapanisKaydiAl", () => {
  // Task'taki tamamlanma koşulu 1
  it("açık görev sonraki sprinte devredilince kapanış kaydında eski sprintte ve Bekleyen görünür", () => {
    // ClickUp'ta sprintin o anki hali: biri Tamamlanan, biri Bekleyen
    const sprintGorevleri = [
      gorev("t-1", "Closed"),
      gorev("t-2", "in progress"),
    ];

    const kayit = kapanisKaydiAl({
      sprint: SPRINT_3,
      gorevler: sprintGorevleri,
      kapanisZamani: KAPANIS,
    });

    // Kapanıştan sonra açık görev ClickUp'ta sprint 4'e devrediliyor,
    // bitiş tarihi ileri alınıyor ve durumu değişiyor.
    const devredilen = sprintGorevleri.splice(1, 1)[0];
    devredilen.durum = "Closed";
    devredilen.bitisTarihi = "2026-12-18T15:00:00.000Z";
    devredilen.listeId = "liste-sprint-4";

    const gorunum = kapanisGorunumu(kayit);
    expect(gorunum.durum).toBe("var");
    if (gorunum.durum !== "var") return;

    expect(gorunum.kayit.sprint).toEqual(SPRINT_3);
    expect(gorunum.kayit.gorevler).toEqual([
      {
        id: "t-1",
        ad: "Görev t-1",
        listeId: "liste-1",
        ekip: "Ekip A",
        durum: "tamamlanan",
        baslangicTarihi: "2026-11-30T06:00:00.000Z",
        bitisTarihi: "2026-12-11T15:00:00.000Z",
      },
      {
        id: "t-2",
        ad: "Görev t-2",
        listeId: "liste-1",
        ekip: "Ekip A",
        durum: "bekleyen",
        baslangicTarihi: "2026-11-30T06:00:00.000Z",
        bitisTarihi: "2026-12-11T15:00:00.000Z",
      },
    ]);
    expect(gorunum.tamamlananSayisi).toBe(1);
    expect(gorunum.bekleyenSayisi).toBe(1);
  });

  it("kapanış zamanını UTC ISO olarak saklar", () => {
    const kayit = kapanisKaydiAl({
      sprint: SPRINT_3,
      gorevler: [],
      kapanisZamani: "2026-12-11T18:00:00+03:00",
    });
    expect(kayit.kapanisZamani).toBe("2026-12-11T15:00:00.000Z");
  });

  it("aynı kimlikli görev bir kez, son gelen haliyle alınır", () => {
    const kayit = kapanisKaydiAl({
      sprint: SPRINT_3,
      gorevler: [gorev("t-1", "in progress"), gorev("t-1", "CLOSED")],
      kapanisZamani: KAPANIS,
    });
    expect(kayit.gorevler).toHaveLength(1);
    expect(kayit.gorevler[0].durum).toBe("tamamlanan");
  });

  it("alt görevler ve silinen görevler alınmaz", () => {
    const kayit = kapanisKaydiAl({
      sprint: SPRINT_3,
      gorevler: [
        gorev("t-1", "Open"),
        gorev("t-2", "Open", { tur: "alt_gorev" }),
        gorev("t-3", "Open", { silindi: true }),
      ],
      kapanisZamani: KAPANIS,
    });
    expect(kayit.gorevler.map((g) => g.id)).toEqual(["t-1"]);
  });

  it("başlangıç / bitiş tarihi ve ekip yoksa boş saklanır", () => {
    const kayit = kapanisKaydiAl({
      sprint: SPRINT_3,
      gorevler: [
        gorev("t-1", "Open", {
          ekip: null,
          baslangicTarihi: null,
          bitisTarihi: null,
        }),
      ],
      kapanisZamani: KAPANIS,
    });
    expect(kayit.gorevler[0]).toMatchObject({
      ekip: null,
      baslangicTarihi: null,
      bitisTarihi: null,
    });
  });

  it("kayıt dondurulur; değiştirilemez", () => {
    const kayit = kapanisKaydiAl({
      sprint: SPRINT_3,
      gorevler: [gorev("t-1", "Open")],
      kapanisZamani: KAPANIS,
    });
    expect(Object.isFrozen(kayit)).toBe(true);
    expect(Object.isFrozen(kayit.sprint)).toBe(true);
    expect(Object.isFrozen(kayit.gorevler)).toBe(true);
    expect(Object.isFrozen(kayit.gorevler[0])).toBe(true);
  });

  it("girdideki sprint nesnesi sonradan değişse de kayıt etkilenmez", () => {
    const sprint = { ...SPRINT_3 };
    const kayit = kapanisKaydiAl({
      sprint,
      gorevler: [],
      kapanisZamani: KAPANIS,
    });
    sprint.bitis = "2026-12-18";
    expect(kayit.sprint.bitis).toBe("2026-12-11");
  });

  it("geçersiz kapanış zamanını reddeder", () => {
    expect(() =>
      kapanisKaydiAl({ sprint: SPRINT_3, gorevler: [], kapanisZamani: "dün" }),
    ).toThrow(RangeError);
  });

  it("sprint kimliği boşsa ya da tarihler geçersizse reddeder", () => {
    expect(() =>
      kapanisKaydiAl({
        sprint: { ...SPRINT_3, id: "  " },
        gorevler: [],
        kapanisZamani: KAPANIS,
      }),
    ).toThrow();
    expect(() =>
      kapanisKaydiAl({
        sprint: { ...SPRINT_3, baslangic: "2026-12-12" },
        gorevler: [],
        kapanisZamani: KAPANIS,
      }),
    ).toThrow();
  });
});

describe("kapanisDurumu", () => {
  it("yalnızca CLOSED Tamamlanan, diğer bütün durumlar Bekleyen", () => {
    expect(kapanisDurumu("Closed")).toBe("tamamlanan");
    expect(kapanisDurumu(" CLOSED ")).toBe("tamamlanan");
    for (const durum of [
      "Open",
      "in progress",
      "completed",
      "accepted",
      "BLOCKED",
    ]) {
      expect(kapanisDurumu(durum)).toBe("bekleyen");
    }
  });

  it("ekranda gösterilen metinler", () => {
    expect(KAPANIS_DURUM_METINLERI).toEqual({
      tamamlanan: "Tamamlanan",
      bekleyen: "Bekleyen",
    });
  });
});

describe("kapanisKaydiEkle", () => {
  it("aynı sprint için ikinci kaydı reddeder", () => {
    const ilk = kapanisKaydiAl({
      sprint: SPRINT_3,
      gorevler: [],
      kapanisZamani: KAPANIS,
    });
    const ikinci = kapanisKaydiAl({
      sprint: SPRINT_3,
      gorevler: [gorev("t-1", "Closed")],
      kapanisZamani: "2026-12-11T16:00:00Z",
    });
    const kayitlar = kapanisKaydiEkle([], ilk);
    expect(() => kapanisKaydiEkle(kayitlar, ikinci)).toThrow(/zaten var/);
  });

  it("farklı sprintin kaydını ekler", () => {
    const ilk = kapanisKaydiAl({
      sprint: SPRINT_3,
      gorevler: [],
      kapanisZamani: KAPANIS,
    });
    const sonraki = kapanisKaydiAl({
      sprint: { id: "sprint-4", baslangic: "2026-12-14", bitis: "2026-12-25" },
      gorevler: [],
      kapanisZamani: "2026-12-25T15:00:00Z",
    });
    expect(kapanisKaydiEkle([ilk], sonraki)).toHaveLength(2);
  });
});

describe("ekipSayilari", () => {
  it("sprint × ekip bazında Bekleyen / Tamamlanan sayar; ekipsizler en sonda", () => {
    const kayit = kapanisKaydiAl({
      sprint: SPRINT_3,
      gorevler: [
        gorev("t-1", "Closed", { ekip: "Çınar" }),
        gorev("t-2", "Open", { ekip: "Çınar" }),
        gorev("t-3", "Open", { ekip: null }),
        gorev("t-4", "Closed", { ekip: "Atlas" }),
        gorev("t-5", "Closed", { ekip: "Atlas" }),
        gorev("t-6", "in progress", { ekip: "Bora" }),
      ],
      kapanisZamani: KAPANIS,
    });

    expect(ekipSayilari(kayit.gorevler)).toEqual([
      { ekip: "Atlas", tamamlanan: 2, bekleyen: 0, toplam: 2 },
      { ekip: "Bora", tamamlanan: 0, bekleyen: 1, toplam: 1 },
      { ekip: "Çınar", tamamlanan: 1, bekleyen: 1, toplam: 2 },
      { ekip: null, tamamlanan: 0, bekleyen: 1, toplam: 1 },
    ]);
  });

  it("görev yoksa boş liste döner", () => {
    expect(ekipSayilari([])).toEqual([]);
  });
});

describe("kapanisGorunumu", () => {
  // Task'taki tamamlanma koşulu 2
  it("kayıt yoksa 'Kapanış verisi bulunmuyor' yazar", () => {
    expect(kapanisGorunumu(null)).toEqual({
      durum: "veri_yok",
      metin: "Kapanış verisi bulunmuyor",
    });
    expect(kapanisGorunumu(undefined)).toEqual({
      durum: "veri_yok",
      metin: KAPANIS_VERISI_YOK_METNI,
    });
  });

  it("veritabanından gelen kaydı doğrular ve ekip sayılarını verir", () => {
    const kayit = {
      sprint: SPRINT_3,
      kapanisZamani: KAPANIS,
      gorevler: [
        {
          id: "t-1",
          ad: "Görev t-1",
          listeId: "liste-1",
          ekip: "Ekip A",
          durum: "tamamlanan",
          baslangicTarihi: null,
          bitisTarihi: null,
        },
      ],
    };
    const gorunum = kapanisGorunumu(kayit);
    expect(gorunum).toMatchObject({
      durum: "var",
      tamamlananSayisi: 1,
      bekleyenSayisi: 0,
      ekipSayilari: [{ ekip: "Ekip A", tamamlanan: 1, bekleyen: 0, toplam: 1 }],
    });
  });

  it("bozuk kaydı sessizce göstermez", () => {
    expect(() => kapanisGorunumu({ sprint: SPRINT_3 })).toThrow();
    expect(() =>
      kapanisGorunumu({
        sprint: SPRINT_3,
        kapanisZamani: KAPANIS,
        gorevler: [
          {
            id: "t-1",
            ad: "Görev t-1",
            listeId: "liste-1",
            ekip: null,
            durum: "in progress",
            baslangicTarihi: null,
            bitisTarihi: null,
          },
        ],
      }),
    ).toThrow();
  });

  it("şemada olmayan alanı (eski hedefTarih gibi) reddeder", () => {
    expect(() =>
      kapanisGorunumu({
        sprint: SPRINT_3,
        kapanisZamani: KAPANIS,
        gorevler: [
          {
            id: "t-1",
            ad: "Görev t-1",
            listeId: "liste-1",
            ekip: null,
            durum: "bekleyen",
            baslangicTarihi: null,
            bitisTarihi: null,
            hedefTarih: "2026-12-11",
          },
        ],
      }),
    ).toThrow();
  });
});

describe("kapanisSatirlarindanKayit (izleme.sprint_closures + _tasks)", () => {
  const kapanis = {
    sprint_id: 6,
    sprint_starts_on: "2026-11-30",
    sprint_ends_on: "2026-12-13",
    closed_at: "2026-12-13T21:05:00+00:00",
  };
  const gorev = (id: string, ek: Record<string, unknown> = {}) => ({
    sprint_id: 6,
    clickup_task_id: id,
    name: `Kart ${id}`,
    list_id: "L1",
    team: "program-izleme",
    status: "bekleyen",
    start_at: null,
    due_at: "2026-12-12T15:00:00+00:00",
    ...ek,
  });

  it("satırları kayda çevirir; kapanisGorunumu ile geçerli", () => {
    const gorunum = kapanisGorunumu(
      kapanisSatirlarindanKayit(kapanis, [
        gorev("b"),
        gorev("a", { status: "tamamlanan", team: null }),
      ]),
    );
    expect(gorunum.durum).toBe("var");
    if (gorunum.durum !== "var") return;
    expect(gorunum.kayit.sprint).toEqual({
      id: "6",
      baslangic: "2026-11-30",
      bitis: "2026-12-13",
    });
    expect(gorunum.kayit.kapanisZamani).toBe("2026-12-13T21:05:00.000Z");
    expect(gorunum.kayit.gorevler.map((g) => [g.id, g.durum])).toEqual([
      ["a", "tamamlanan"],
      ["b", "bekleyen"],
    ]);
    expect(gorunum).toMatchObject({ tamamlananSayisi: 1, bekleyenSayisi: 1 });
  });

  it("kayıt satırı yoksa null; 'Kapanış verisi bulunmuyor'", () => {
    expect(kapanisGorunumu(kapanisSatirlarindanKayit(null, []))).toEqual({
      durum: "veri_yok",
      metin: "Kapanış verisi bulunmuyor",
    });
  });

  it("başka sprintin görev satırı alınmaz; bozuk durum gösterilmez", () => {
    expect(
      kapanisSatirlarindanKayit(kapanis, [gorev("x", { sprint_id: 7 })]),
    ).toMatchObject({ gorevler: [] });
    expect(() =>
      kapanisGorunumu(
        kapanisSatirlarindanKayit(kapanis, [gorev("a", { status: "closed" })]),
      ),
    ).toThrow();
  });
});
