import { describe, expect, it } from "vitest";

import {
  eslesmeyenListesi,
  kayitOlustur,
  suzmeCoz,
  type EslesmeyenKayit,
  type GorunumSatiri,
} from "./liste";

const satir = (ek: Partial<GorunumSatiri> = {}): GorunumSatiri => ({
  id: 1,
  source: "gunluk",
  source_record_id: "u-7:2026-12-01",
  field: "participant",
  reason: "no_match",
  status: "unmatched",
  first_seen_at: "2026-12-01T07:30:00Z",
  ...ek,
});

const kayit = (ek: Partial<EslesmeyenKayit>): EslesmeyenKayit => ({
  id: 1,
  kaynak: "gunluk",
  kaynakKaydi: "r-1",
  alan: "participant",
  neden: "no_match",
  ilkGorulme: "2026-12-01T07:30:00Z",
  ...ek,
});

describe("kayitOlustur", () => {
  it("görünümde özet gelse bile kayda alınmıyor (kişisel veri)", () => {
    const k = kayitOlustur({
      ...satir(),
      summary: "Ayşe Kaya",
    } as GorunumSatiri);
    expect(k).not.toHaveProperty("ozet");
    expect(JSON.stringify(k)).not.toContain("Ayşe");
  });

  it("görünüm satırını kayda çeviriyor", () => {
    expect(kayitOlustur(satir())).toEqual({
      id: 1,
      kaynak: "gunluk",
      kaynakKaydi: "u-7:2026-12-01",
      alan: "participant",
      neden: "no_match",
      ilkGorulme: "2026-12-01T07:30:00Z",
    });
  });

  it("sonradan eşleşen kayıt (matched) gösterilmiyor", () => {
    expect(kayitOlustur(satir({ status: "matched" }))).toBeNull();
  });

  it("tanınmayan kaynak, alan ya da neden gösterilmiyor", () => {
    expect(kayitOlustur(satir({ source: "baska" }))).toBeNull();
    expect(kayitOlustur(satir({ field: "baska" }))).toBeNull();
    expect(kayitOlustur(satir({ reason: "baska" }))).toBeNull();
    expect(kayitOlustur(satir({ source: "toString" }))).toBeNull();
  });

  it("eksik kolonlu satır gösterilmiyor", () => {
    expect(kayitOlustur(satir({ id: null }))).toBeNull();
    expect(kayitOlustur(satir({ first_seen_at: null }))).toBeNull();
  });
});

describe("suzmeCoz", () => {
  it("tanınan kaynak ve alanı alıyor", () => {
    expect(suzmeCoz({ kaynak: "clickup", alan: "sprint" })).toEqual({
      kaynak: "clickup",
      alan: "sprint",
    });
  });

  it("boş, birden çok ya da tanınmayan değer hepsi sayılıyor", () => {
    expect(suzmeCoz({})).toEqual({ kaynak: null, alan: null });
    expect(suzmeCoz({ kaynak: ["gunluk", "clickup"], alan: "" })).toEqual({
      kaynak: null,
      alan: null,
    });
    expect(suzmeCoz({ kaynak: "baska", alan: "constructor" })).toEqual({
      kaynak: null,
      alan: null,
    });
  });
});

describe("eslesmeyenListesi (T-17.2)", () => {
  const kayitlar = [
    kayit({ id: 1, kaynak: "gunluk", alan: "participant" }),
    kayit({
      id: 2,
      kaynak: "clickup",
      alan: "sprint",
      neden: "multiple_candidates",
      ilkGorulme: "2026-12-03T09:00:00Z",
    }),
    kayit({ id: 3, kaynak: "gunluk", alan: "team", kaynakKaydi: "r-3" }),
  ];

  it("her satırda kaynak, kaynak kaydı, alan, neden ve Türkiye saatiyle ilk görülme var", () => {
    expect(
      eslesmeyenListesi(kayitlar, { kaynak: "clickup", alan: null }),
    ).toEqual([
      {
        id: 2,
        kaynak: "ClickUp",
        kaynakKaydi: "r-1",
        alan: "Sprint",
        neden: "Birden fazla aday",
        ilkGorulme: "03.12.2026 12:00",
      },
    ]);
  });

  it("kaynağa göre süzülüyor", () => {
    const satirlar = eslesmeyenListesi(kayitlar, {
      kaynak: "gunluk",
      alan: null,
    });
    expect(satirlar.map((s) => s.id)).toEqual([1, 3]);
  });

  it("alana göre süzülüyor", () => {
    const satirlar = eslesmeyenListesi(kayitlar, {
      kaynak: "gunluk",
      alan: "team",
    });
    expect(satirlar.map((s) => s.id)).toEqual([3]);
  });

  it("süzme yoksa hepsi, en son görülen üstte", () => {
    const satirlar = eslesmeyenListesi(kayitlar, { kaynak: null, alan: null });
    expect(satirlar.map((s) => s.id)).toEqual([2, 1, 3]);
  });

  it("satırda kayıt özeti yok, kaynak kaydının kimliği var", () => {
    const [s] = eslesmeyenListesi([kayit({ kaynakKaydi: "u-7:2026-12-01" })], {
      kaynak: null,
      alan: null,
    });
    expect(s).not.toHaveProperty("ozet");
    expect(s?.kaynakKaydi).toBe("u-7:2026-12-01");
  });
});
