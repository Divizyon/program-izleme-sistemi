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
  summary: "Ayşe Kaya · 1 Aralık",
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
  ozet: "Özet",
  alan: "participant",
  neden: "no_match",
  ilkGorulme: "2026-12-01T07:30:00Z",
  ...ek,
});

describe("kayitOlustur", () => {
  it("görünüm satırını kayda çeviriyor", () => {
    expect(kayitOlustur(satir())).toEqual({
      id: 1,
      kaynak: "gunluk",
      kaynakKaydi: "u-7:2026-12-01",
      ozet: "Ayşe Kaya · 1 Aralık",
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
    kayit({ id: 3, kaynak: "gunluk", alan: "team", ozet: null }),
  ];

  it("her satırda kaynak, özet, alan, neden ve Türkiye saatiyle ilk görülme var", () => {
    expect(
      eslesmeyenListesi(kayitlar, { kaynak: "clickup", alan: null }),
    ).toEqual([
      {
        id: 2,
        kaynak: "ClickUp",
        ozet: "Özet",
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

  it("özeti olmayan kayıtta kaynak kaydının kimliği gösteriliyor", () => {
    const [s] = eslesmeyenListesi([kayit({ id: 3, ozet: null })], {
      kaynak: null,
      alan: null,
    });
    expect(s?.ozet).toBe("Kayıt r-1");
  });
});
