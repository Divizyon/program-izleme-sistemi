import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { HaftaNoktasi } from "@/lib/haftalik-devam";

import { haftalikGrafikErisimi } from "./erisim";
import { grafikGirdisiniKur, type HamVeri } from "./donusum";
import { aralikMetni, cizimHesapla, GRAFIK, ipucuMetni } from "./grafik";
import { gorunumuOku } from "./gorunum";
import { SprintGrafigi, sprintIpucuMetni } from "./SprintGrafigi";

const nokta = (no: number, oran: number | null): HaftaNoktasi => ({
  no,
  baslangic: "2026-12-07",
  bitis: "2026-12-13",
  oran,
  payda: oran === null ? 0 : 10,
  devamEdiyor: false,
});

describe("grafik çizimi (T-30.1)", () => {
  it("Y ekseni %0–100: %0 altta, %100 üstte", () => {
    const { yKonumu } = cizimHesapla([nokta(1, 50)]);
    expect(yKonumu(100)).toBe(GRAFIK.ust);
    expect(yKonumu(0)).toBe(GRAFIK.yukseklik - GRAFIK.alt);
  });

  it("her hafta bir x konumu; verisiz hafta nokta almıyor ve çizgi orada kesiliyor", () => {
    const { noktalar, parcalar } = cizimHesapla([
      nokta(1, 80),
      nokta(2, 70),
      nokta(3, null),
      nokta(4, 60),
      nokta(5, 65),
    ]);
    expect(noktalar).toHaveLength(5);
    expect(noktalar[2].y).toBeNull();
    expect(parcalar).toHaveLength(2);
  });

  it("verisiz hafta %0 gibi çizilmiyor", () => {
    const { noktalar, yKonumu } = cizimHesapla([nokta(1, null), nokta(2, 0)]);
    expect(noktalar[0].y).toBeNull();
    expect(noktalar[1].y).toBe(yKonumu(0));
  });

  it("üzerine gelince hafta, tarih aralığı ve kesin oran", () => {
    expect(ipucuMetni({ ...nokta(2, (7 / 9) * 100) })).toBe(
      "2. hafta · 7–13 Aralık 2026 · %77,8",
    );
    expect(ipucuMetni({ ...nokta(3, 50), devamEdiyor: true })).toBe(
      "3. hafta · 7–13 Aralık 2026 · %50,0 (hafta devam ediyor)",
    );
    expect(aralikMetni("2026-11-30", "2026-12-06")).toBe(
      "30 Kasım–6 Aralık 2026",
    );
    expect(aralikMetni("2026-12-28", "2027-01-03")).toBe(
      "28 Aralık 2026–3 Ocak 2027",
    );
  });
});

describe("erişim", () => {
  it("Direktörlük açıyor; rolü olmayan 403; oturum yoksa 401", () => {
    expect(haftalikGrafikErisimi({ kullaniciId: "k", rol: "direktor" })).toBe(
      200,
    );
    expect(haftalikGrafikErisimi({ kullaniciId: "k", rol: null })).toBe(403);
    expect(haftalikGrafikErisimi(null)).toBe(401);
  });
});

describe("grafiğin girdisi", () => {
  const ham: HamVeri = {
    programlar: [
      { id: 1, starts_on: "2026-10-01", ends_on: "2026-11-30" },
      { id: 2, starts_on: "2026-12-02", ends_on: "2027-02-28" },
    ],
    olaylar: [
      { id: 10, iteration_id: 2, starts_at: "2026-12-02T07:00:00Z" },
      { id: 5, iteration_id: 1, starts_at: "2026-11-20T07:00:00Z" },
    ],
    uyelikler: [
      {
        user_id: "a",
        member_role: "uye",
        joined_on: "2026-12-02",
        left_on: null,
      },
      {
        user_id: "a",
        member_role: "uye",
        joined_on: "2026-11-01",
        left_on: "2026-12-01",
      },
      {
        user_id: "b",
        member_role: "uye",
        joined_on: "2026-12-03",
        left_on: "2026-12-05",
      },
      {
        user_id: "m",
        member_role: "mentor",
        joined_on: "2026-12-02",
        left_on: null,
      },
    ],
  };

  it("program başlangıcı bitişik iterasyon zincirinin ilk günü; seed girmez (T-1.1)", () => {
    const girdi = grafikGirdisiniKur(
      {
        programlar: [
          { id: 3, starts_on: "2026-11-19", ends_on: "2026-11-24" },
          { id: 4, starts_on: "2026-11-25", ends_on: "2026-11-29" },
          { id: 2, starts_on: "2026-12-07", ends_on: "2026-12-11" },
          { id: 5, starts_on: "2026-11-30", ends_on: "2026-12-06" },
          { id: 6, starts_on: "2026-12-07", ends_on: "2026-12-13" },
        ],
        olaylar: [
          { id: 30, iteration_id: 3, starts_at: "2026-11-20T07:00:00Z" },
          { id: 31, iteration_id: 6, starts_at: "2026-12-08T07:00:00Z" },
          { id: 32, iteration_id: 2, starts_at: "2026-12-09T07:00:00Z" },
        ],
        uyelikler: [],
      },
      {
        etkinlikler: [
          { id: "30", gun: "2026-11-20", senkronBasarili: true },
          { id: "31", gun: "2026-12-08", senkronBasarili: true },
          { id: "32", gun: "2026-12-09", senkronBasarili: true },
        ],
        kayitlar: [],
      },
      "2026-12-10",
    )!;
    expect(girdi.programBaslangic).toBe("2026-11-19");
    expect(girdi.etkinlikler.map((e) => e.id)).toEqual(["30", "31"]);
  });

  it("bugünkü program, programın etkinlikleri ve geçerli üyeler", () => {
    const girdi = grafikGirdisiniKur(
      ham,
      {
        etkinlikler: [
          { id: "10", gun: "2026-12-02", senkronBasarili: true },
          { id: "5", gun: "2026-11-20", senkronBasarili: true },
        ],
        kayitlar: [],
      },
      "2026-12-08",
    );
    expect(girdi?.programBaslangic).toBe("2026-12-02");
    expect(girdi?.etkinlikler.map((e) => e.id)).toEqual(["10"]);
    // b ayrıldı, m mentor; a ekip değiştirdi, başlangıcı ilk üyeliğinden.
    expect(girdi?.katilimcilar).toEqual([
      { id: "a", aktif: true, baslangic: "2026-11-01" },
    ]);
  });

  it("sprintler programın iterasyonlarına bağlı olanlar; tarihler olduğu gibi (T-34.1)", () => {
    const girdi = grafikGirdisiniKur(
      {
        ...ham,
        sprintler: [
          {
            id: 1,
            name: "Seed Sprint",
            iteration_id: 1,
            starts_on: "2026-10-26",
            ends_on: "2026-11-13",
          },
          {
            id: 9,
            name: "Sprint 1",
            iteration_id: 2,
            starts_on: "2026-12-02",
            ends_on: "2026-12-09",
          },
        ],
      },
      { etkinlikler: [], kayitlar: [] },
      "2026-12-08",
    );
    expect(girdi?.sprintler).toEqual([
      { id: 9, ad: "Sprint 1", baslangic: "2026-12-02", bitis: "2026-12-09" },
    ]);
  });

  it("program yoksa null", () => {
    expect(
      grafikGirdisiniKur(
        { ...ham, programlar: [] },
        { etkinlikler: [], kayitlar: [] },
        "2026-12-08",
      ),
    ).toBeNull();
  });
});

describe("sprint görünümü (T-34.1)", () => {
  const noktalar = [
    {
      no: 1,
      id: 4,
      ad: "Sprint 1",
      baslangic: "2026-11-19",
      bitis: "2026-11-24",
      oran: 80,
      payda: 10,
      devamEdiyor: false,
      degisim: null,
    },
    {
      no: 2,
      id: 5,
      ad: "Sprint 2",
      baslangic: "2026-11-25",
      bitis: "2026-11-29",
      oran: 70,
      payda: 10,
      devamEdiyor: true,
      degisim: { puan: -10, yon: "dusus" as const },
    },
  ];

  it("adresteki ?gorunum=sprint sprint görünümünü açar; diğer her değer haftalık", () => {
    expect(gorunumuOku("sprint")).toBe("sprint");
    expect(gorunumuOku(undefined)).toBe("hafta");
    expect(gorunumuOku("baska")).toBe("hafta");
    expect(gorunumuOku(["sprint", "hafta"])).toBe("hafta");
  });

  it("grafik ve tablo sprint bazında: ad, tarih aralığı, ortalama, değişim (ilk sprintte —)", () => {
    const html = renderToStaticMarkup(
      createElement(SprintGrafigi, { noktalar }),
    );
    for (const metin of [
      "Sprint 1",
      "Sprint 2",
      "19–24 Kasım 2026",
      "%80,0",
      "%70,0",
      "−10 puan, düşüş",
      "(devam ediyor)",
    ]) {
      expect(html).toContain(metin);
    }
    expect(html).toMatch(/<td[^>]*>—<\/td>|>—</);
  });

  it("üzerine gelince sprint, tarih aralığı ve kesin oran", () => {
    expect(sprintIpucuMetni(noktalar[1])).toBe(
      "Sprint 2 · 25–29 Kasım 2026 · %70,0 (sprint devam ediyor)",
    );
  });
});
