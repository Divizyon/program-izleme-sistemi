import { describe, expect, it } from "vitest";

import type { Etkinlik, EtkinlikKaydi, EtkinlikKatilimcisi } from "./devam";
import { haftalikDevam, type HaftalikDevamGirdisi } from "./haftalik-devam";

// Program Çarşamba 2 Aralık 2026'da başlıyor; bugün Salı 22 Aralık.
// Haftalar: 30 Kas–6 Ara, 7–13 Ara, 14–20 Ara, 21–27 Ara.
const etkinlik = (
  id: string,
  gun: string,
  senkronBasarili = true,
): Etkinlik => ({
  id,
  gun,
  senkronBasarili,
});
const kayit = (
  katilimciId: string | null,
  etkinlikId: string,
  durum: EtkinlikKaydi["durum"] = "attended",
): EtkinlikKaydi => ({ katilimciId, etkinlikId, durum });
const kisi = (id: string, baslangic = "2026-12-02"): EtkinlikKatilimcisi => ({
  id,
  aktif: true,
  baslangic,
});

function girdi(ek: Partial<HaftalikDevamGirdisi> = {}): HaftalikDevamGirdisi {
  return {
    programBaslangic: "2026-12-02",
    bugun: "2026-12-22",
    katilimcilar: [kisi("a"), kisi("b")],
    etkinlikler: [
      etkinlik("e1", "2026-12-02"),
      etkinlik("e2", "2026-12-04"),
      // 7–13 Aralık haftasında etkinlik yok.
      etkinlik("e3", "2026-12-15"),
      etkinlik("e4", "2026-12-24"), // gerçekleşmedi
    ],
    kayitlar: [
      kayit("a", "e1"),
      kayit("b", "e1", "online"),
      kayit("a", "e2"),
      kayit("b", "e2", "excused"),
      kayit("a", "e3", "absent"),
      kayit("b", "e3"),
    ],
    ...ek,
  };
}

describe("haftalık ortalama devam (T-30.1)", () => {
  it("program başından bugünün haftasına kadar her hafta için bir nokta", () => {
    const noktalar = haftalikDevam(girdi());
    expect(noktalar.map((n) => [n.no, n.baslangic, n.bitis])).toEqual([
      [1, "2026-11-30", "2026-12-06"],
      [2, "2026-12-07", "2026-12-13"],
      [3, "2026-12-14", "2026-12-20"],
      [4, "2026-12-21", "2026-12-27"],
    ]);
  });

  it("haftanın oranı o haftanın etkinlikleriyle; Online katıldı, Mazeretli katılmadı", () => {
    const [h1, , h3] = haftalikDevam(girdi());
    // 1. hafta: a 2/2, b 1/2 (online katıldı, mazeretli katılmadı) → 3/4.
    expect(h1).toMatchObject({ oran: 75, payda: 4 });
    // 3. hafta: a 0/1, b 1/1 → 1/2.
    expect(h3).toMatchObject({ oran: 50, payda: 2 });
  });

  it("verisiz hafta %0 değil, oran yok (boşluk)", () => {
    const [, h2, , h4] = haftalikDevam(girdi());
    expect(h2).toMatchObject({ oran: null, payda: 0 });
    // 4. haftadaki etkinlik henüz gerçekleşmedi.
    expect(h4).toMatchObject({ oran: null, payda: 0 });
  });

  it("sonradan başlayan katılımcı önceki haftaları düşürmüyor", () => {
    const [h1, , h3] = haftalikDevam(
      girdi({ katilimcilar: [kisi("a"), kisi("b"), kisi("c", "2026-12-14")] }),
    );
    expect(h1).toMatchObject({ oran: 75, payda: 4 });
    // c 3. haftada kaydı yok (senkron var) → katılmadı: 1/3.
    expect(h3?.payda).toBe(3);
    expect(h3?.oran).toBeCloseTo(100 / 3);
  });

  it("Kayıt eksik etkinlik paydaya girmiyor; eşleşmemiş kayıt sayılmıyor", () => {
    const [h1] = haftalikDevam(
      girdi({
        etkinlikler: [etkinlik("e1", "2026-12-02", false)],
        kayitlar: [kayit("a", "e1"), kayit(null, "e1")],
      }),
    );
    // a katıldı; b'nin kaydı yok ve senkron yok → Kayıt eksik.
    expect(h1).toMatchObject({ oran: 100, payda: 1 });
  });

  it("yalnızca bugünün haftası devam ediyor olarak işaretli", () => {
    expect(haftalikDevam(girdi()).map((n) => n.devamEdiyor)).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });

  it("program henüz başlamadıysa nokta yok; bugün program günü ise tek hafta", () => {
    expect(haftalikDevam(girdi({ bugun: "2026-12-01" }))).toEqual([]);
    expect(haftalikDevam(girdi({ bugun: "2026-12-02" }))).toHaveLength(1);
  });

  it("dönen noktalarda kişi bilgisi yok", () => {
    for (const n of haftalikDevam(girdi())) {
      expect(Object.keys(n).sort()).toEqual(
        ["baslangic", "bitis", "devamEdiyor", "no", "oran", "payda"].sort(),
      );
    }
  });
});
