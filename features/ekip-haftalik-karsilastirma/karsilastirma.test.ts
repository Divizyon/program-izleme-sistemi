import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type {
  EkipHaftalikGirdisi,
  EkipSerisi,
} from "@/lib/ekip-haftalik-devam";
import type { HaftaNoktasi } from "@/lib/haftalik-devam";
import { aktifOge, panelMenusu } from "@/lib/panel-menusu";

import { karsilastirmaGirdisiniKur, type HamVeri } from "./donusum";
import { ekipKarsilastirmaErisimi } from "./erisim";
import {
  bosHaftalar,
  cakismalar,
  ekipIpucuMetni,
  ETIKET_ARALIGI,
  gorunurluguDegistir,
  HAFTA_YAKINLIGI,
  haftaDokumu,
  konumdakiHafta,
  secimiDegistir,
  SERI_RENKLERI,
  serileriCiz,
  seriRengi,
  seriStili,
  ucEtiketleri,
} from "./grafik";
import { KarsilastirmaIcerigi } from "./KarsilastirmaIcerigi";

const hafta = (no: number, oran: number | null): HaftaNoktasi => ({
  no,
  baslangic: "2026-12-07",
  bitis: "2026-12-13",
  oran,
  payda: oran === null ? 0 : 10,
  devamEdiyor: false,
});
const seri = (
  id: string,
  ad: string,
  ...oranlar: (number | null)[]
): EkipSerisi => ({
  id,
  ad,
  noktalar: oranlar.map((o, i) => hafta(i + 1, o)),
});

describe("erişim", () => {
  it("Direktörlük açar; rolü olmayan 403; oturum yoksa 401", () => {
    expect(
      ekipKarsilastirmaErisimi({ kullaniciId: "k", rol: "direktor" }),
    ).toBe(200);
    expect(ekipKarsilastirmaErisimi({ kullaniciId: "k", rol: null })).toBe(403);
    expect(ekipKarsilastirmaErisimi(null)).toBe(401);
  });

  it("menüde ayrı satırı yok; Katılım'ın içinden açılır ve orada Katılım seçili (195)", () => {
    const gruplar = panelMenusu("direktor");
    expect(gruplar.flatMap((g) => g.ogeler).map((o) => o.ekran)).not.toContain(
      "ekip_haftalik_karsilastirma",
    );
    expect(aktifOge(gruplar, "/katilim/haftalik/ekipler")).toBe("ekip_ozeti");
  });
});

describe("renk ve desen", () => {
  it("ilk sekiz ekip ayrı renk alır; desen de komşu ekipler arasında değişir", () => {
    const stiller = Array.from({ length: 8 }, (_, i) => seriStili(i));
    expect(new Set(stiller.map((s) => s.renk.deger)).size).toBe(
      SERI_RENKLERI.length,
    );
    for (let i = 1; i < stiller.length; i++) {
      expect(stiller[i].desen).not.toBe(stiller[i - 1].desen);
    }
  });

  it("bir ekibin rengi başka ekip gizlenince değişmez (renk sıradan, gizlemeden bağımsız)", () => {
    const cizimler = serileriCiz([
      seri("1", "A", 50),
      seri("2", "B", 60),
      seri("3", "C", 70),
    ]);
    const gizli = gorunurluguDegistir(new Set(), "2");
    const gorunenler = cizimler.filter((c) => !gizli.has(c.ekip.id));
    expect(gorunenler.map((c) => c.stil.renk.deger)).toEqual([
      "var(--color-chart-1)",
      "var(--color-chart-3)",
    ]);
  });
});

describe("sekizden fazla ekip", () => {
  it("dokuzuncu ekipten sonra da her ekip ayrı renk alır, renk sıradan gelir", () => {
    const renkler = Array.from(
      { length: 30 },
      (_, i) => seriStili(i).renk.deger,
    );
    expect(new Set(renkler).size).toBe(30);
    expect(seriRengi(12)).toEqual(seriRengi(12));
    expect(seriStili(12).renk.cizgi).toContain("seri-ton");
  });
});

describe("gizle ve tekrar göster", () => {
  it("kutu ekibi gizler, ikinci kez tıklanınca tekrar gösterir", () => {
    const bos: ReadonlySet<string> = new Set();
    const gizlendi = gorunurluguDegistir(bos, "2");
    expect(gizlendi.has("2")).toBe(true);
    expect(gorunurluguDegistir(gizlendi, "2").has("2")).toBe(false);
    expect(bos.size).toBe(0); // önceki durum değişmez
  });

  it("gizlenen ekibin uç etiketi çizilmez", () => {
    const cizimler = serileriCiz([seri("1", "A", 50), seri("2", "B", 60)]);
    const gizli = gorunurluguDegistir(new Set(), "1");
    const etiketler = ucEtiketleri(
      cizimler.filter((c) => !gizli.has(c.ekip.id)),
    );
    expect(etiketler.map((e) => e.ad)).toEqual(["B"]);
  });
});

describe("uç etiketleri ve ipucu", () => {
  it("her ekibin adı çizgisinin son veri noktasının yanında; verisi olmayan ekip etiket almaz", () => {
    const cizimler = serileriCiz([
      seri("1", "Ekip A", 40, 50, null),
      seri("2", "Ekip B", null, null, null),
    ]);
    const etiketler = ucEtiketleri(cizimler);
    expect(etiketler).toHaveLength(1);
    expect(etiketler[0]).toMatchObject({
      ad: "Ekip A",
      x: cizimler[0].cizim.noktalar[1].x,
    });
  });

  it("yakın düşen etiketler üst üste binmez", () => {
    const etiketler = ucEtiketleri(
      serileriCiz([
        seri("1", "A", 50),
        seri("2", "B", 51),
        seri("3", "C", 50.5),
      ]),
    );
    const yler = etiketler.map((e) => e.etiketY).sort((a, b) => a - b);
    for (let i = 1; i < yler.length; i++) {
      expect(yler[i] - yler[i - 1]).toBeGreaterThanOrEqual(ETIKET_ARALIGI);
    }
  });

  it("ipucunda ekip, hafta, tarih aralığı ve kesin oran", () => {
    expect(ekipIpucuMetni("Ekip A", hafta(2, (7 / 9) * 100))).toBe(
      "Ekip A · 2. hafta · 7–13 Aralık 2026 · %77,8",
    );
  });
});

describe("ekip seçme ve hafta kutusu", () => {
  it("ada basınca ekip seçilir, ikinci kez basınca seçim kalkar", () => {
    expect(secimiDegistir(null, "2")).toBe("2");
    expect(secimiDegistir("2", "2")).toBeNull();
    expect(secimiDegistir("1", "2")).toBe("2");
  });

  it("hafta kutusunda görünen ekiplerin oranı yüksekten düşüğe; verisi olmayan yok", () => {
    const cizimler = serileriCiz([
      seri("1", "A", 40, 80),
      seri("2", "B", 70, null),
      seri("3", "C", 55, 60),
    ]);
    const dokum = haftaDokumu(cizimler, 0);
    expect(dokum?.nokta.no).toBe(1);
    expect(dokum?.satirlar.map((s) => [s.ad, s.oran])).toEqual([
      ["B", 70],
      ["C", 55],
      ["A", 40],
    ]);
    expect(haftaDokumu(cizimler, 1)?.satirlar.map((s) => s.ad)).toEqual([
      "A",
      "C",
    ]);
    expect(haftaDokumu(cizimler, 5)).toBeNull();
  });

  it("hafta yalnızca fare noktasına yakınken etkin; aradaki boşlukta ve çizim alanının dışında değil", () => {
    const cizimler = serileriCiz([seri("1", "A", 10, 20, 30, 40)]);
    const xler = cizimler[0].cizim.noktalar.map((n) => n.x);
    xler.forEach((x, i) => {
      expect(konumdakiHafta(x, 4)).toBe(i);
      expect(konumdakiHafta(x + HAFTA_YAKINLIGI, 4)).toBe(i);
    });
    expect(konumdakiHafta((xler[0] + xler[1]) / 2, 4)).toBeNull();
    expect(konumdakiHafta(0, 4)).toBeNull();
    expect(konumdakiHafta(10_000, 4)).toBeNull();
  });

  it("hiçbir görünen ekibin verisi olmayan hafta boş sayılır", () => {
    const cizimler = serileriCiz([
      seri("1", "A", 40, null, 50),
      seri("2", "B", 60, null, null),
    ]);
    expect(bosHaftalar(cizimler)).toEqual([1]);
  });

  it("üç ya da daha fazla ekip aynı noktadaysa sayı; iki ekip için yok", () => {
    const cizimler = serileriCiz([
      seri("1", "A", 75, 50),
      seri("2", "B", 75, 50),
      seri("3", "C", 75, 60),
      seri("4", "D", 75, 70),
    ]);
    expect(cakismalar(cizimler).map((c) => [c.hafta, c.sayi])).toEqual([
      [0, 4],
    ]);
  });
});

describe("ekran içeriği", () => {
  const girdi: EkipHaftalikGirdisi = {
    programBaslangic: "2026-11-30",
    bugun: "2026-12-09",
    ekipler: [
      { id: "1", ad: "Ekip A" },
      { id: "2", ad: "Ekip B" },
    ],
    uyelikler: [
      { ekipId: "1", katilimciId: "ayse", giris: "2026-11-30", cikis: null },
      { ekipId: "2", katilimciId: "can", giris: "2026-11-30", cikis: null },
    ],
    etkinlikler: [{ id: "e1", gun: "2026-12-01", senkronBasarili: true }],
    kayitlar: [
      { katilimciId: "ayse", etkinlikId: "e1", durum: "attended" },
      { katilimciId: "can", etkinlikId: "e1", durum: "absent" },
    ],
  };
  const render = (veri: EkipHaftalikGirdisi | null) =>
    renderToStaticMarkup(createElement(KarsilastirmaIcerigi, { veri }));

  it("her ekip ayrı renk ve adla çiziliyor; lejantta gizleme kutusu var", () => {
    const html = render(girdi);
    expect(html).toContain("--seri:var(--color-chart-1)");
    expect(html).toContain("--seri:var(--color-chart-2)");
    expect(html.match(/type="checkbox"/g)).toHaveLength(2);
    expect(html).toContain("Ekip A");
    expect(html).toContain("Ekip B");
    expect(html).toContain("1. hafta");
  });

  it("ekran okuyucu tablosunda her ekibin oranı var; kişi adı yok", () => {
    const html = render(girdi);
    expect(html).toContain("%100,0");
    expect(html).toContain("%0,0");
    expect(html).not.toContain("ayse");
    expect(html).not.toContain("can");
  });

  it("veri yoksa ya da bağlı değilse grafik yerine açıklama", () => {
    expect(render(null)).toContain("Katılım verisi henüz bağlı değil.");
    expect(render({ ...girdi, etkinlikler: [] })).toContain(
      "Henüz devam verisi yok.",
    );
    expect(render({ ...girdi, uyelikler: [] })).toContain(
      "Henüz aktif ekip yok.",
    );
  });
});

describe("Ortak Veri dönüşümü", () => {
  const ham: HamVeri = {
    programlar: [
      {
        id: 1,
        name: "Program 1",
        starts_on: "2026-11-02",
        ends_on: "2027-02-28",
      },
      { id: 2, name: "Eski", starts_on: "2026-01-05", ends_on: "2026-06-30" },
    ],
    olaylar: [
      { id: 10, iteration_id: 1, starts_at: "2026-11-03T07:00:00Z" },
      { id: 20, iteration_id: 2, starts_at: "2026-03-03T07:00:00Z" },
    ],
    ekipler: [{ id: 7, name: "Ekip A" }],
    uyelikler: [
      {
        squad_id: 7,
        user_id: "u1",
        member_role: "uye",
        joined_on: "2026-11-02",
        left_on: null,
      },
      {
        squad_id: 7,
        user_id: "m1",
        member_role: "mentor",
        joined_on: "2026-11-02",
        left_on: null,
      },
      {
        squad_id: 7,
        user_id: "u2",
        member_role: "uye",
        joined_on: "2026-11-02",
        left_on: "2026-11-30",
      },
    ],
  };
  const katilim = {
    etkinlikler: [
      { id: "10", gun: "2026-11-03", senkronBasarili: true },
      { id: "20", gun: "2026-03-03", senkronBasarili: true },
    ],
    kayitlar: [],
  };

  it("bugünün programı, onun etkinlikleri; mentorlar sayılmaz; üyelik giriş ve çıkışıyla gelir", () => {
    const g = karsilastirmaGirdisiniKur(ham, katilim, "2026-12-09");
    expect(g?.programBaslangic).toBe("2026-11-02");
    expect(g?.etkinlikler.map((e) => e.id)).toEqual(["10"]);
    expect(g?.ekipler).toEqual([{ id: "7", ad: "Ekip A" }]);
    expect(g?.uyelikler).toEqual([
      { ekipId: "7", katilimciId: "u1", giris: "2026-11-02", cikis: null },
      {
        ekipId: "7",
        katilimciId: "u2",
        giris: "2026-11-02",
        cikis: "2026-11-30",
      },
    ]);
  });

  it("sprintler yalnız programın iterasyonlarından (Demo sprinti girmez)", () => {
    const g = karsilastirmaGirdisiniKur(
      {
        ...ham,
        sprintler: [
          {
            name: "Sprint 1",
            iteration_id: 1,
            starts_on: "2026-11-02",
            ends_on: "2026-11-08",
          },
          {
            name: "Demo · Sprint 2",
            iteration_id: 99,
            starts_on: "2026-12-07",
            ends_on: "2026-12-25",
          },
        ],
      },
      katilim,
      "2026-12-09",
    );
    expect(g?.sprintler).toEqual([
      { ad: "Sprint 1", baslangic: "2026-11-02", bitis: "2026-11-08" },
    ]);
  });

  it("dönem programın tamamı: bitişik iterasyon zinciri; seed girmez (T-1.1)", () => {
    // Gerçek takvim 19 Kasım–18 Aralık üç bitişik iterasyon; seed 7–11 Aralık,
    // gerçek iterasyonla aynı gün başlar ama daha erken biter.
    const g = karsilastirmaGirdisiniKur(
      {
        ...ham,
        programlar: [
          { id: 3, name: "İ1", starts_on: "2026-11-19", ends_on: "2026-11-24" },
          { id: 4, name: "İ2", starts_on: "2026-11-25", ends_on: "2026-12-06" },
          { id: 6, name: "İ3", starts_on: "2026-12-07", ends_on: "2026-12-18" },
          {
            id: 2,
            name: "Seed",
            starts_on: "2026-12-07",
            ends_on: "2026-12-11",
          },
        ],
        olaylar: [
          { id: 30, iteration_id: 3, starts_at: "2026-11-20T07:00:00Z" },
          { id: 40, iteration_id: 4, starts_at: "2026-12-01T07:00:00Z" },
          { id: 60, iteration_id: 6, starts_at: "2026-12-08T07:00:00Z" },
          { id: 20, iteration_id: 2, starts_at: "2026-12-09T07:00:00Z" },
        ],
      },
      {
        etkinlikler: ["30", "40", "60", "20"].map((id) => ({
          id,
          gun: "2026-12-01",
          senkronBasarili: true,
        })),
        kayitlar: [],
      },
      "2026-12-10",
    );
    expect(g?.programBaslangic).toBe("2026-11-19");
    expect(g?.etkinlikler.map((e) => e.id)).toEqual(["30", "40", "60"]);
  });

  it("program yoksa null", () => {
    expect(
      karsilastirmaGirdisiniKur(
        { ...ham, programlar: [] },
        katilim,
        "2026-12-09",
      ),
    ).toBeNull();
  });
});
