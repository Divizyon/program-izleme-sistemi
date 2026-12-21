import { describe, expect, it } from "vitest";

import {
  DURUM_OKUNAMADI,
  HENUZ_GUNCELLENMEDI,
  KAYNAKLAR,
  SAYILAN_MODLAR,
  kaynakDurumlari,
  type Kaynak,
  type KaynakOkumasi,
} from "./kaynak-durumu";

const hicYok: KaynakOkumasi = { durum: "tamam", satir: null };

function okumalar(
  degisen: Partial<Record<Kaynak, KaynakOkumasi>> = {},
): Record<Kaynak, KaynakOkumasi> {
  return {
    gunluk: hicYok,
    degerlendirme: hicYok,
    marketplace: hicYok,
    clickup: hicYok,
    ...degisen,
  };
}

const satir = (finished_at: string, result: string | null) => ({
  started_at: finished_at,
  finished_at,
  result,
});

describe("kaynakDurumlari (T-12.3)", () => {
  it("dört kaynağı sırayla ve ayrı ayrı gösterir (AC-12.1)", () => {
    const durumlar = kaynakDurumlari(okumalar());
    expect(durumlar.map((d) => d.ad)).toEqual([
      "Dijital Günlük",
      "360° Değerlendirme",
      "Marketplace",
      "ClickUp",
    ]);
    expect(durumlar.map((d) => d.kaynak)).toEqual(
      KAYNAKLAR.map((k) => k.kaynak),
    );
  });

  it("log'u olmayan kaynakta 'Henüz güncellenmedi' yazar (AC-12.4)", () => {
    for (const d of kaynakDurumlari(okumalar())) {
      expect(d).toMatchObject({ durum: "yok", metin: HENUZ_GUNCELLENMEDI });
    }
  });

  it("son güncellemeyi Türkiye saatiyle gösterir; gece 00:30 doğru günde (AC-12.2)", () => {
    // 21:30 UTC, Türkiye'de ertesi günün 00:30'u.
    const [gunluk] = kaynakDurumlari(
      okumalar({
        gunluk: {
          durum: "tamam",
          satir: satir("2026-12-08T21:30:00Z", "success"),
        },
      }),
    );
    expect(gunluk).toMatchObject({
      durum: "var",
      zamanMetni: "09.12.2026 00:30",
    });
  });

  it("bitmemiş çalışmada başlangıç zamanını kullanır", () => {
    const [gunluk] = kaynakDurumlari(
      okumalar({
        gunluk: {
          durum: "tamam",
          satir: {
            started_at: "2026-12-09T07:00:00Z",
            finished_at: null,
            result: null,
          },
        },
      }),
    );
    expect(gunluk).toMatchObject({
      durum: "var",
      zamanMetni: "09.12.2026 10:00",
      sonuc: null,
      sonucMetni: null,
    });
  });

  it("başarılı, kısmi başarılı ve başarısız sonuçları gösterir (AC-12.3)", () => {
    const durumlar = kaynakDurumlari(
      okumalar({
        degerlendirme: {
          durum: "tamam",
          satir: satir("2026-12-08T06:00:00Z", "success"),
        },
        marketplace: {
          durum: "tamam",
          satir: satir("2026-12-08T06:00:00Z", "partial"),
        },
        clickup: {
          durum: "tamam",
          satir: satir("2026-12-08T06:00:00Z", "failed"),
        },
      }),
    );
    expect(
      durumlar.slice(1).map((d) => (d.durum === "var" ? d.sonucMetni : null)),
    ).toEqual(["Başarılı", "Kısmi başarılı", "Başarısız"]);
  });

  it("bir kaynağın başarısız olması ya da okunamaması diğerlerini değiştirmez (AC-12.5)", () => {
    const tekBasina = kaynakDurumlari(
      okumalar({
        marketplace: {
          durum: "tamam",
          satir: satir("2026-12-08T06:00:00Z", "success"),
        },
      }),
    );
    const digerleriBozuk = kaynakDurumlari(
      okumalar({
        gunluk: { durum: "hata" },
        degerlendirme: {
          durum: "tamam",
          satir: satir("2026-12-08T09:00:00Z", "failed"),
        },
        marketplace: {
          durum: "tamam",
          satir: satir("2026-12-08T06:00:00Z", "success"),
        },
        clickup: { durum: "hata" },
      }),
    );
    expect(digerleriBozuk[2]).toEqual(tekBasina[2]);
    expect(digerleriBozuk[0]).toMatchObject({
      durum: "okunamadi",
      metin: DURUM_OKUNAMADI,
    });
    expect(digerleriBozuk[3]).toMatchObject({ durum: "okunamadi" });
  });

  it("ClickUp'ta yalnızca senkron çalışmaları sayar; webhook hata satırları sayılmaz", () => {
    expect(SAYILAN_MODLAR.clickup).toEqual(["hourly", "full"]);
    expect(SAYILAN_MODLAR.clickup).not.toContain("webhook");
    expect(SAYILAN_MODLAR.gunluk).toBeNull();
    expect(SAYILAN_MODLAR.degerlendirme).toBeNull();
    expect(SAYILAN_MODLAR.marketplace).toBeNull();
  });
});
