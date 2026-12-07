import { describe, expect, it } from "vitest";

import {
  AKTIF_SPRINT_YOK,
  AKTIF_SPRINTLER,
  aktifSprint,
  ekipListesi,
  kapsamMetni,
  SPRINT_SECIMI_VARSAYILAN,
  sprintSecenekleri,
  sprintSecimiOku,
  TUM_EKIPLER,
  programinEkipleri,
  programSecenekleri,
  seciliProgram,
  type EkipListesiGirdisi,
} from "./liste";

const girdi: EkipListesiGirdisi = {
  programlar: [
    { id: 1, ad: "2026 Güz", baslangic: "2026-09-01", bitis: "2026-12-31" },
    { id: 2, ad: "2026 Bahar", baslangic: "2026-02-01", bitis: "2026-06-30" },
  ],
  ekipler: [
    { anahtar: "izleme", ad: "Program İzleme" },
    { anahtar: "gunluk", ad: "Günlük" },
    { anahtar: "marketplace", ad: "Marketplace" },
    { anahtar: "degerlendirme", ad: "Değerlendirme" },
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
    {
      id: 20,
      programId: 2,
      ad: "Sprint 1",
      baslangic: "2026-02-01",
      bitis: "2026-02-14",
    },
  ],
  ekipSprintleri: [
    // Program İzleme'nin aynı sprintte birden çok görevi var: tek satır kalmalı.
    { ekip: "izleme", sprintId: 10 },
    { ekip: "izleme", sprintId: 10 },
    { ekip: "izleme", sprintId: 11 },
    // Günlük'ün yalnızca geçmiş sprintte işi var: aktif sprinti yok.
    { ekip: "gunluk", sprintId: 10 },
    // Marketplace yalnızca diğer programda.
    { ekip: "marketplace", sprintId: 20 },
  ],
  kartlar: [],
  bugun: "2026-12-06",
  simdi: "2026-12-06T09:00:00Z",
};

/** Program İzleme'nin aktif sprintteki (Sprint 5) kartları. */
function kart(
  id: string,
  durum: string,
  hedefTarih: string | null,
  digerleri: Partial<EkipListesiGirdisi["kartlar"][number]> = {},
): EkipListesiGirdisi["kartlar"][number] {
  return {
    id,
    tur: "us",
    durum,
    hedefTarih,
    ekip: "izleme",
    sprintId: 10,
    ...digerleri,
  };
}

function izlemeIlerlemesi(kartlar: EkipListesiGirdisi["kartlar"]) {
  return ekipListesi({ ...girdi, kartlar }, 1).find(
    (s) => s.anahtar === "izleme",
  );
}

describe("programinEkipleri (program = dönem)", () => {
  it("programın sprintlerinde işi olan ekipler", () => {
    expect(programinEkipleri(girdi, 1).map((e) => e.anahtar)).toEqual([
      "izleme",
      "gunluk",
    ]);
  });

  it("başka programdaki ekip ve hiç işi olmayan ekip yok", () => {
    const anahtarlar = programinEkipleri(girdi, 1).map((e) => e.anahtar);
    expect(anahtarlar).not.toContain("marketplace");
    expect(anahtarlar).not.toContain("degerlendirme");
  });
});

describe("aktifSprint", () => {
  it("bugünü kapsayan sprint; bitiş günü dahil", () => {
    expect(aktifSprint(girdi, 1, "izleme")?.ad).toBe("Sprint 5");
  });

  it("başlangıç günü dahil", () => {
    expect(
      aktifSprint({ ...girdi, bugun: "2026-12-07" }, 1, "izleme")?.ad,
    ).toBe("Sprint 6");
  });

  it("ekibin bugünkü sprintte işi yoksa null", () => {
    expect(
      aktifSprint({ ...girdi, bugun: "2026-12-07" }, 1, "gunluk"),
    ).toBeNull();
  });

  it("çakışan iki sprintte en son başlayan", () => {
    const cakisan: EkipListesiGirdisi = {
      ...girdi,
      sprintler: [
        ...girdi.sprintler,
        {
          id: 12,
          programId: 1,
          ad: "Ara sprint",
          baslangic: "2026-12-01",
          bitis: "2026-12-10",
        },
      ],
      ekipSprintleri: [
        ...girdi.ekipSprintleri,
        { ekip: "izleme", sprintId: 12 },
      ],
    };
    expect(aktifSprint(cakisan, 1, "izleme")?.ad).toBe("Ara sprint");
  });
});

describe("ekipListesi (AC-46.1–46.3)", () => {
  it("her ekip bir kez; satırda aktif sprint adı ve tarih aralığı (bitiş dahil)", () => {
    const satirlar = ekipListesi(girdi, 1);
    expect(satirlar.map((s) => s.anahtar)).toEqual(["gunluk", "izleme"]);
    expect(satirlar[1]).toMatchObject({
      ad: "Program İzleme",
      sprintMetni: "Sprint 5",
      sprintAraligiMetni: "23 Kasım 2026 – 6 Aralık 2026",
      aktifSprint: {
        ad: "Sprint 5",
        baslangic: "2026-11-23",
        bitis: "2026-12-06",
      },
    });
  });

  it("aktif sprinti olmayan ekip 'Aktif sprint yok' ile görünüyor", () => {
    const gunluk = ekipListesi({ ...girdi, bugun: "2026-12-07" }, 1).find(
      (s) => s.anahtar === "gunluk",
    );
    expect(gunluk).toMatchObject({
      aktifSprint: null,
      sprintMetni: AKTIF_SPRINT_YOK,
      sprintAraligiMetni: "—",
    });
  });

  it("ilerleme: aktif sprintte gecikmiş kart varsa Geride", () => {
    expect(
      izlemeIlerlemesi([
        kart("U-1", "in progress", "2026-12-05"),
        kart("U-2", "Closed", "2026-12-01"),
      ]),
    ).toMatchObject({ ilerleme: "geride", ilerlemeMetni: "Geride" });
  });

  it("ilerleme: gecikmiş kart yok ve açık kartların tarihi varsa Planında", () => {
    expect(
      izlemeIlerlemesi([
        kart("U-1", "in progress", "2026-12-06"),
        kart("U-2", "Open", "2026-12-10"),
      ]),
    ).toMatchObject({ ilerleme: "planinda", ilerlemeMetni: "Planında" });
  });

  it("ilerleme: karar verilemiyorsa '—' (tarihi olmayan açık kart, kart yok)", () => {
    expect(izlemeIlerlemesi([kart("U-1", "Open", null)])?.ilerlemeMetni).toBe(
      "—",
    );
    expect(izlemeIlerlemesi([])).toMatchObject({
      ilerleme: null,
      ilerlemeMetni: "—",
    });
  });

  it("ilerleme yalnızca ekibin aktif sprintindeki US kartlarına bakar", () => {
    expect(
      izlemeIlerlemesi([
        kart("U-1", "Open", "2026-12-10"),
        // Geçmiş sprint, başka ekip ve alt görev: hesaba girmez.
        kart("U-9", "Open", "2026-11-01", { sprintId: 11 }),
        kart("G-1", "Open", "2026-11-01", { ekip: "gunluk" }),
        kart("A-1", "Open", "2026-11-01", { tur: "alt_gorev" }),
      ])?.ilerlemeMetni,
    ).toBe("Planında");
  });

  it("aktif sprinti olmayan ekipte ilerleme '—'", () => {
    const gunluk = ekipListesi(
      {
        ...girdi,
        bugun: "2026-12-07",
        kartlar: [kart("G-1", "Open", "2026-11-01", { ekip: "gunluk" })],
      },
      1,
    ).find((s) => s.anahtar === "gunluk");
    expect(gunluk).toMatchObject({ ilerleme: null, ilerlemeMetni: "—" });
  });

  it("program değişince liste değişiyor", () => {
    expect(ekipListesi(girdi, 2).map((s) => s.anahtar)).toEqual([
      "marketplace",
    ]);
  });

  it("ekibi olmayan programda liste boş", () => {
    expect(ekipListesi({ ...girdi, ekipSprintleri: [] }, 1)).toEqual([]);
    expect(ekipListesi(girdi, 99)).toEqual([]);
  });

  it("ekipler Türkçe alfabeye göre sıralı", () => {
    const hepsi: EkipListesiGirdisi = {
      ...girdi,
      ekipSprintleri: girdi.ekipler.map((e) => ({
        ekip: e.anahtar,
        sprintId: 10,
      })),
    };
    expect(ekipListesi(hepsi, 1).map((s) => s.ad)).toEqual([
      "Değerlendirme",
      "Günlük",
      "Marketplace",
      "Program İzleme",
    ]);
  });
});

describe("program seçimi", () => {
  it("seçenekler en yeni program başta", () => {
    expect(programSecenekleri(girdi.programlar).map((p) => p.id)).toEqual([
      1, 2,
    ]);
  });

  it("adresteki geçerli program seçiliyor", () => {
    expect(seciliProgram("2", girdi.programlar, girdi.bugun)?.id).toBe(2);
  });

  it("geçersiz, boş ya da çoklu değerde bugünü kapsayan program", () => {
    for (const deger of ["99", "", "abc", ["1", "2"], undefined]) {
      expect(seciliProgram(deger, girdi.programlar, "2026-03-01")?.id).toBe(2);
    }
  });

  it("bugünü kapsayan program yoksa en yeni program", () => {
    expect(seciliProgram(undefined, girdi.programlar, "2027-03-01")?.id).toBe(
      1,
    );
  });

  it("program yoksa null", () => {
    expect(seciliProgram("1", [], girdi.bugun)).toBeNull();
  });
});

describe("ekip satırındaki iş sayıları (T-53.1)", () => {
  it("T-53.0 örneği: 10 US kartı, 3'ü CLOSED, 2 alt görev → 3 / 7 / 10", () => {
    const kartlar = [
      ...["1", "2", "3"].map((id) => kart(id, "CLOSED", null)),
      ...["4", "5", "6", "7", "8", "9", "10"].map((id) =>
        kart(id, "in progress", null),
      ),
      kart("a1", "CLOSED", null, { tur: "alt_gorev" }),
      kart("a2", "Open", null, { tur: "alt_gorev" }),
    ];
    const satir = izlemeIlerlemesi(kartlar);
    expect(satir?.isSayisi).toEqual({ tamamlanan: 3, bekleyen: 7, toplam: 10 });
  });

  it("Tamamlanan + Bekleyen = Toplam; yalnızca aktif sprintin kartları sayılır", () => {
    const satir = izlemeIlerlemesi([
      kart("1", "closed", null),
      kart("2", "Open", null),
      // Aynı ekibin diğer sprintteki kartı ve başka ekibin kartı sayılmaz.
      kart("3", "CLOSED", null, { sprintId: 11 }),
      kart("4", "Open", null, { ekip: "gunluk" }),
    ]);
    const sayi = satir?.isSayisi;
    expect(sayi).toEqual({ tamamlanan: 1, bekleyen: 1, toplam: 2 });
    expect(sayi && sayi.tamamlanan + sayi.bekleyen).toBe(sayi?.toplam);
  });

  it("aktif sprintte kart yoksa 0 / 0 / 0", () => {
    expect(izlemeIlerlemesi([])?.isSayisi).toEqual({
      tamamlanan: 0,
      bekleyen: 0,
      toplam: 0,
    });
  });

  it("aktif sprint yoksa sayı ve tarih aralığı gösterilmiyor", () => {
    const gunluk = ekipListesi(
      {
        ...girdi,
        bugun: "2026-12-07",
        kartlar: [kart("1", "Open", null, { ekip: "gunluk" })],
      },
      1,
    ).find((s) => s.anahtar === "gunluk");
    expect(gunluk).toMatchObject({ isSayisi: null, sprintAraligiMetni: "—" });
  });

  it("satırda sprint adı ve tarih aralığı var", () => {
    expect(izlemeIlerlemesi([])).toMatchObject({
      sprintMetni: "Sprint 5",
      sprintAraligiMetni: "23 Kasım 2026 – 6 Aralık 2026",
      aktifSprint: {
        ad: "Sprint 5",
        baslangic: "2026-11-23",
        bitis: "2026-12-06",
      },
    });
  });

  it("program değişince sayılar da değişiyor", () => {
    const veri: EkipListesiGirdisi = {
      ...girdi,
      bugun: "2026-02-05",
      ekipSprintleri: [
        ...girdi.ekipSprintleri,
        { ekip: "izleme", sprintId: 20 },
      ],
      kartlar: [
        kart("1", "CLOSED", null, { sprintId: 20 }),
        kart("2", "CLOSED", null, { sprintId: 20 }),
        kart("3", "Open", null, { sprintId: 10 }),
      ],
    };
    const izleme = (programId: number) =>
      ekipListesi(veri, programId).find((s) => s.anahtar === "izleme");

    expect(izleme(2)?.isSayisi).toEqual({
      tamamlanan: 2,
      bekleyen: 0,
      toplam: 2,
    });
    // Program 1'de bugün (5 Şubat) aktif sprint yok.
    expect(izleme(1)?.isSayisi).toBeNull();
  });
});

describe("Sprint / Ekip filtresi (T-59.1, AC-59.1–59.3)", () => {
  // 7 Aralık: Program İzleme'nin aktif sprinti Sprint 6; Günlük'ün aktif sprinti yok.
  const yedisi = {
    ...girdi,
    bugun: "2026-12-07",
    kartlar: [
      kart("U-1", "Closed", "2026-12-10", { sprintId: 11 }),
      kart("U-2", "Open", "2026-12-15", { sprintId: 11 }),
      kart("G-1", "Closed", "2026-12-01", { ekip: "gunluk" }),
    ],
  };
  const sprint5 = girdi.sprintler.find((s) => s.id === 10)!;

  it("ilk açılışta 'Aktif sprintler' ve 'Tüm ekipler'", () => {
    expect(sprintSecimiOku(undefined, girdi, 1)).toEqual(
      SPRINT_SECIMI_VARSAYILAN,
    );
    expect(kapsamMetni(SPRINT_SECIMI_VARSAYILAN, [])).toBe(
      `${AKTIF_SPRINTLER} · ${TUM_EKIPLER}`,
    );
    expect(kapsamMetni(SPRINT_SECIMI_VARSAYILAN, [])).toBe(
      "Aktif sprintler · Tüm ekipler",
    );
  });

  it("varsayılan seçimle liste, seçimsiz listeyle aynı", () => {
    expect(ekipListesi(yedisi, 1, SPRINT_SECIMI_VARSAYILAN)).toEqual(
      ekipListesi(yedisi, 1),
    );
  });

  it("sprint seçenekleri yalnızca programın sprintleri, en yeni başta", () => {
    expect(sprintSecenekleri(girdi, 1).map((s) => s.ad)).toEqual([
      "Sprint 6",
      "Sprint 5",
    ]);
  });

  it("geçerli sprint kimliği seçilir; bozuk, başka programın ya da çoklu değer varsayılana döner", () => {
    expect(sprintSecimiOku("10", girdi, 1)).toEqual({
      tur: "sprint",
      sprint: sprint5,
    });
    for (const deger of ["", "abc", "20", "999", ["10", "11"]]) {
      expect(sprintSecimiOku(deger, girdi, 1)).toEqual(
        SPRINT_SECIMI_VARSAYILAN,
      );
    }
  });

  it("aktif sprintlerde her ekip satırında kendi sprintinin adı ve tarihi var", () => {
    const izleme = ekipListesi(yedisi, 1).find((s) => s.anahtar === "izleme");
    expect(izleme).toMatchObject({
      sprintMetni: "Sprint 6",
      aktifSprint: { baslangic: "2026-12-07", bitis: "2026-12-20" },
    });
    expect(izleme?.sprintAraligiMetni).toContain("2026");
  });

  it("aktif sprinti olmayan ekipte sayılar '—' (null)", () => {
    const gunluk = ekipListesi(yedisi, 1).find((s) => s.anahtar === "gunluk");
    expect(gunluk).toMatchObject({
      aktifSprint: null,
      isSayisi: null,
      ilerlemeMetni: "—",
    });
  });

  it("tek sprint seçilince her ekip o sprintle; kartı olmayan ekipte sayılar 0", () => {
    const satirlar = ekipListesi(yedisi, 1, { tur: "sprint", sprint: sprint5 });
    const izleme = satirlar.find((s) => s.anahtar === "izleme");
    const gunluk = satirlar.find((s) => s.anahtar === "gunluk");
    // Program İzleme'nin Sprint 5'te kartı yok (kartları Sprint 6'da).
    expect(izleme).toMatchObject({
      sprintMetni: "Sprint 5",
      isSayisi: { tamamlanan: 0, bekleyen: 0, toplam: 0 },
    });
    expect(gunluk).toMatchObject({
      sprintMetni: "Sprint 5",
      isSayisi: { tamamlanan: 1, bekleyen: 0, toplam: 1 },
    });
  });

  it("seçili ekipler kapsam metninde yazıyor", () => {
    expect(
      kapsamMetni({ tur: "sprint", sprint: sprint5 }, [
        "Günlük",
        "Program İzleme",
      ]),
    ).toBe("Sprint 5 · Günlük, Program İzleme");
  });
});
