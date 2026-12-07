import { describe, expect, it } from "vitest";

import { formatOran, type KayitDurumu } from "@/lib/devam";

import {
  bireyselEtkinlikDevami,
  type Etkinlik,
  type EtkinlikKaydi,
} from "./etkinlik-devami";

// T-20.0 kartındaki örnekler: 10 etkinlik (1–10 Aralık, günde bir), bugün
// 10 Aralık. 10. etkinlikte kaynağın başarılı senkronu yok.
const ETKINLIKLER: Etkinlik[] = Array.from({ length: 10 }, (_, i) => ({
  id: `e${i + 1}`,
  gun: `2026-12-${String(i + 1).padStart(2, "0")}`,
  senkronBasarili: i !== 9,
}));

const kayit = (
  katilimciId: string | null,
  no: number,
  durum: KayitDurumu,
): EtkinlikKaydi => ({ katilimciId, etkinlikId: `e${no}`, durum });

const girdi = (kayitlar: EtkinlikKaydi[], etkinlikler = ETKINLIKLER) => ({
  etkinlikler,
  kayitlar,
  bugun: "2026-12-10",
});

describe("etkinlik bazında bireysel devam (T-20.0)", () => {
  it("5 Katıldı, 2 Online, 1 Katılmadı, 1 Mazeretli, 1 Kayıt eksik → %77,8 (7/9)", () => {
    const durumlar: KayitDurumu[] = [
      "attended",
      "attended",
      "attended",
      "attended",
      "attended",
      "online",
      "online",
      "absent",
      "excused",
    ];
    const sonuc = bireyselEtkinlikDevami(
      "a",
      "2026-12-01",
      girdi(durumlar.map((d, i) => kayit("a", i + 1, d))),
    );
    expect(sonuc).toEqual({
      katildi: 7,
      katilmadi: 2,
      online: 2,
      mazeretli: 1,
      kayitEksik: 1,
      payda: 9,
      oran: (7 / 9) * 100,
    });
    expect(formatOran(sonuc.oran)).toBe("%77,8");
  });

  it("6. etkinlikten sonra başlayan, kalan 4'ün 3'üne katılan → %75 (3/4)", () => {
    // 10. etkinliğin senkronu bu örnekte var.
    const etkinlikler = ETKINLIKLER.map((e) => ({
      ...e,
      senkronBasarili: true,
    }));
    const sonuc = bireyselEtkinlikDevami(
      "b",
      "2026-12-07",
      girdi(
        [
          kayit("b", 7, "attended"),
          kayit("b", 8, "online"),
          kayit("b", 9, "attended"),
        ],
        etkinlikler,
      ),
    );
    expect(sonuc).toMatchObject({ katildi: 3, katilmadi: 1, payda: 4 });
    expect(formatOran(sonuc.oran)).toBe("%75,0");
  });

  it("başladığı günkü etkinlik sayılıyor, önceki etkinlikler sayılmıyor", () => {
    const sonuc = bireyselEtkinlikDevami(
      "b",
      "2026-12-09",
      girdi([kayit("b", 1, "absent"), kayit("b", 9, "attended")]),
    );
    // e9 Katıldı, e10 Kayıt eksik; e1–e8 başlangıçtan önce.
    expect(sonuc).toMatchObject({
      katildi: 1,
      katilmadi: 0,
      kayitEksik: 1,
      payda: 1,
    });
  });

  it("gerçekleşmemiş etkinlik sayılmıyor", () => {
    const sonuc = bireyselEtkinlikDevami("a", "2026-12-01", {
      ...girdi([kayit("a", 1, "attended")]),
      bugun: "2026-12-02",
    });
    expect(sonuc).toMatchObject({ katildi: 1, katilmadi: 1, payda: 2 });
  });

  it("kaydı olmayan etkinlik senkron varsa Katılmadı, yoksa Kayıt eksik", () => {
    const sonuc = bireyselEtkinlikDevami("a", "2026-12-01", girdi([]));
    expect(sonuc).toMatchObject({
      katildi: 0,
      katilmadi: 9,
      kayitEksik: 1,
      payda: 9,
    });
  });

  it("aynı etkinlikte iki kayıt tek etkinlik sayılıyor; biri katıldıysa katıldı", () => {
    const sonuc = bireyselEtkinlikDevami(
      "a",
      "2026-12-10",
      girdi([kayit("a", 10, "absent"), kayit("a", 10, "online")]),
    );
    expect(sonuc).toMatchObject({
      katildi: 1,
      katilmadi: 0,
      online: 1,
      payda: 1,
    });
  });

  it("aynı gündeki iki etkinlik ayrı sayılıyor", () => {
    const etkinlikler: Etkinlik[] = [
      { id: "sabah", gun: "2026-12-01", senkronBasarili: true },
      { id: "oglen", gun: "2026-12-01", senkronBasarili: true },
    ];
    const sonuc = bireyselEtkinlikDevami(
      "a",
      "2026-12-01",
      girdi(
        [
          { katilimciId: "a", etkinlikId: "sabah", durum: "attended" },
          { katilimciId: "a", etkinlikId: "oglen", durum: "excused" },
        ],
        etkinlikler,
      ),
    );
    expect(sonuc).toMatchObject({
      katildi: 1,
      katilmadi: 1,
      mazeretli: 1,
      payda: 2,
    });
  });

  it("dört değer dışındaki durum ve eşleşmemiş kayıt sayılmıyor", () => {
    const sonuc = bireyselEtkinlikDevami(
      "a",
      "2026-12-10",
      girdi([
        { katilimciId: "a", etkinlikId: "e10", durum: "late" as KayitDurumu },
        kayit(null, 10, "attended"),
      ]),
    );
    // e10'un geçerli kaydı yok ve senkronu yok: Kayıt eksik.
    expect(sonuc).toMatchObject({
      katildi: 0,
      payda: 0,
      kayitEksik: 1,
      oran: null,
    });
  });

  it("etkinlik yoksa oran '—'", () => {
    const sonuc = bireyselEtkinlikDevami("a", "2026-12-01", girdi([], []));
    expect(sonuc.oran).toBeNull();
    expect(formatOran(sonuc.oran)).toBe("—");
  });
});
