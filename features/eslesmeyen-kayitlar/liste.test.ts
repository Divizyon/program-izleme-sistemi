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
  summary: null,
  ...ek,
});

const kayit = (ek: Partial<EslesmeyenKayit>): EslesmeyenKayit => ({
  id: 1,
  kaynak: "gunluk",
  kaynakKaydi: "r-1",
  alan: "participant",
  neden: "no_match",
  ilkGorulme: "2026-12-01T07:30:00Z",
  ozet: null,
  ...ek,
});

describe("kayitOlustur", () => {
  it("kayıt özeti kayda alınıyor; boş ya da yalnız boşluk null", () => {
    expect(
      kayitOlustur(satir({ summary: " Ayşe Kaya · ayse@ornek.dev " }))?.ozet,
    ).toBe("Ayşe Kaya · ayse@ornek.dev");
    expect(kayitOlustur(satir({ summary: "   " }))?.ozet).toBeNull();
    expect(kayitOlustur(satir({ summary: null }))?.ozet).toBeNull();
  });

  it("görünüm satırını kayda çeviriyor", () => {
    expect(kayitOlustur(satir())).toEqual({
      id: 1,
      kaynak: "gunluk",
      kaynakKaydi: "u-7:2026-12-01",
      alan: "participant",
      neden: "no_match",
      ilkGorulme: "2026-12-01T07:30:00Z",
      ozet: null,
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
        ozet: "—",
        kisiBilgisi: false,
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

  it("satırda kayıt özeti var; boşsa '—'", () => {
    const satirlar = eslesmeyenListesi(
      [
        kayit({ id: 1, ozet: "Ayşe Kaya · ayse@ornek.dev" }),
        kayit({ id: 2, ozet: null }),
      ],
      { kaynak: null, alan: null },
    );
    expect(satirlar.map((s) => s.ozet)).toEqual([
      "Ayşe Kaya · ayse@ornek.dev",
      "—",
    ]);
  });

  it("kişi bilgisi yalnızca alanı katılımcı ve özeti dolu satırda", () => {
    const satirlar = eslesmeyenListesi(
      [
        kayit({ id: 1, alan: "participant", ozet: "Ayşe Kaya" }),
        kayit({ id: 2, alan: "participant", ozet: null }),
        kayit({ id: 3, kaynak: "clickup", alan: "team", ozet: "Görev adı" }),
      ],
      { kaynak: null, alan: null },
    );
    expect(satirlar.map((s) => [s.id, s.kisiBilgisi])).toEqual([
      [1, true],
      [2, false],
      [3, false],
    ]);
  });
});
