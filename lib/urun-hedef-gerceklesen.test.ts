import { describe, expect, it } from "vitest";

import type { EkipUyeligi } from "@/lib/ekip-devam-girdisi";
import {
  ekipDagilimi,
  gerceklesenUrunSayimi,
  type SayimUrunu,
} from "@/lib/gerceklesen-urun-sayimi";

import {
  dagilimToplami,
  hedefGerceklesen,
  HEDEF_GERCEKLESEN_METINLERI as M,
  tamamlanmaYuzdesi,
} from "./urun-hedef-gerceklesen";

// Program dönemi 24 Kasım – 18 Aralık; bugün 15 Aralık.
const DONEM = { baslangic: "2026-11-24", bitis: "2026-12-18" };
const BUGUN = "2026-12-15";

function urun(id: string, ek: Partial<SayimUrunu> = {}): SayimUrunu {
  return {
    id,
    durum: "published",
    ilkYayinTarihi: "2026-12-01T10:00:00+03:00",
    gecmisDonem: false,
    olgunluk: "beta",
    sprintEslesme: "eslesti",
    sprintId: 3,
    kaynak: "sprint_case",
    uyeKimlikleri: ["ali"],
    ...ek,
  };
}

const URUNLER: SayimUrunu[] = [
  urun("u1"), // Kuzey, Sprint 3, Beta
  urun("u2", { sprintId: 4, olgunluk: "live", uyeKimlikleri: ["ali", "ece"] }), // Kuzey
  urun("u3", { uyeKimlikleri: ["ali", "can"] }), // Kuzey + Güney → Birden fazla ekip
  urun("u4", { kaynak: "team_project", sprintEslesme: "yok", sprintId: null }), // Bireysel, Sprint yok
  urun("u5", { sprintEslesme: "eslesmedi", sprintId: null, olgunluk: null }), // Eşleşmedi, Belirtilmemiş
  urun("u6", { uyeKimlikleri: [] }), // Ekibi belirlenemeyen
  urun("u7", { ilkYayinTarihi: "2026-11-01T10:00:00+03:00" }), // dönem öncesi: sayılmaz
  urun("u8", { ilkYayinTarihi: null }), // tarihsiz: sayılmaz, belirtilir
];

const UYELIKLER: EkipUyeligi[] = [
  {
    squad_id: 1,
    user_id: "ali",
    member_role: "uye",
    joined_on: "2026-11-24",
    left_on: null,
  },
  {
    squad_id: 1,
    user_id: "ece",
    member_role: "uye",
    joined_on: "2026-11-24",
    left_on: null,
  },
  {
    squad_id: 2,
    user_id: "can",
    member_role: "uye",
    joined_on: "2026-11-24",
    left_on: null,
  },
];

const SPRINTLER = new Map([
  ["3", { ad: "Sprint 3", baslangic: "2026-11-24" }],
  ["4", { ad: "Sprint 4", baslangic: "2026-12-08" }],
]);
const EKIP_ADLARI = new Map([
  [1, "Kuzey"],
  [2, "Güney"],
]);

function bolum(hedef: number | null | "okunamadi") {
  const sayim = gerceklesenUrunSayimi(URUNLER, DONEM);
  return hedefGerceklesen({
    kaynak: "tamam",
    hedef,
    sayim: { ...sayim, tarihsizUrunSayisi: sayim.tarihsizUrunler.length },
    ekip: ekipDagilimi(sayim.urunler, UYELIKLER, BUGUN),
    sprintler: SPRINTLER,
    ekipAdlari: EKIP_ADLARI,
  });
}

describe("tamamlanma yüzdesi (AC-02)", () => {
  it("gerçekleşen ÷ hedef, tam yüzde; 100'ü aşabilir", () => {
    expect(tamamlanmaYuzdesi(6, 12)).toBe(50);
    expect(tamamlanmaYuzdesi(1, 3)).toBe(33);
    expect(tamamlanmaYuzdesi(15, 12)).toBe(125);
  });

  it("hedef yoksa ya da 0 ise yüzde yok", () => {
    expect(tamamlanmaYuzdesi(6, null)).toBeNull();
    expect(tamamlanmaYuzdesi(6, 0)).toBeNull();
  });
});

describe("hedef–gerçekleşen bölümü (E6-T10 sayımıyla)", () => {
  const b = bolum(12);
  if (b.durum !== "tamam") throw new Error("beklenmeyen");

  it("gerçekleşen program dönemindeki ürünler; yüzde buna göre", () => {
    expect(b).toMatchObject({
      hedef: 12,
      hedefMetni: "12 ürün",
      gerceklesen: 6,
      tamamlanmaYuzdesi: 50,
      tarihsizUrunSayisi: 1,
    });
  });

  it("her dağılımın toplamı gerçekleşene eşit (AC-03)", () => {
    expect(dagilimToplami(b.dagilimlar.sprint)).toBe(6);
    expect(dagilimToplami(b.dagilimlar.ekip)).toBe(6);
    expect(dagilimToplami(b.dagilimlar.olgunluk)).toBe(6);
  });

  it("sprint: başlangıç sırasıyla, ardından Eşleşmedi ve Sprint yok", () => {
    expect(b.dagilimlar.sprint.map((s) => [s.ad, s.sayi])).toEqual([
      ["Sprint 3", 3],
      ["Sprint 4", 1],
      [M.sprintEslesmedi, 1],
      [M.sprintYok, 1],
    ]);
  });

  it("ekip: E6-T10 kuralı; Bireysel ve Birden fazla ekip ayrı satırda", () => {
    expect(b.dagilimlar.ekip.map((s) => [s.ad, s.sayi])).toEqual([
      ["Kuzey", 3], // u1, u2, u5
      [M.bireysel, 1], // u4
      [M.birdenFazlaEkip, 1], // u3
      [M.ekibiBelirlenemeyen, 1], // u6
    ]);
  });

  it("olgunluk: dört seviye her zaman; boş seviye Belirtilmemiş", () => {
    expect(b.dagilimlar.olgunluk.map((s) => [s.ad, s.sayi])).toEqual([
      ["Demo", 0],
      ["Beta", 4],
      ["Yayında", 1],
      ["Durduruldu", 0],
      [M.seviyeYok, 1],
    ]);
  });

  it("çıktıda kişi kimliği yok", () => {
    expect(JSON.stringify(b)).not.toMatch(/ali|ece|can/);
  });
});

describe("durumlar (AC-05)", () => {
  it("hedef girilmemişse 'Hedef girilmedi', yüzde yok, gerçekleşen yine görünür", () => {
    expect(bolum(null)).toMatchObject({
      hedef: null,
      hedefMetni: M.hedefGirilmedi,
      gerceklesen: 6,
      tamamlanmaYuzdesi: null,
    });
  });

  it("hedef okunamadıysa 'Hedef girilmedi' denmez", () => {
    expect(bolum("okunamadi")).toMatchObject({
      hedef: null,
      hedefMetni: M.hedefOkunamadi,
    });
  });

  it("Marketplace okunamadıysa yalnızca 'Veri yok'", () => {
    expect(hedefGerceklesen({ kaynak: "okunamadi" })).toEqual({
      durum: "veri_yok",
    });
  });

  it("adı bilinmeyen sprint ve ekip kimliğiyle görünür, kaybolmaz", () => {
    const sayim = gerceklesenUrunSayimi([urun("x", { sprintId: 9 })], DONEM);
    const s = hedefGerceklesen({
      kaynak: "tamam",
      hedef: 1,
      sayim: { ...sayim, tarihsizUrunSayisi: 0 },
      ekip: ekipDagilimi(sayim.urunler, UYELIKLER, BUGUN),
      sprintler: new Map(),
      ekipAdlari: new Map(),
    });
    if (s.durum !== "tamam") throw new Error("beklenmeyen");
    expect(s.dagilimlar.sprint[0].ad).toBe("Sprint 9");
    expect(s.dagilimlar.ekip[0].ad).toBe("Ekip 1");
  });
});
