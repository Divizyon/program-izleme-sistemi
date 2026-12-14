import { describe, expect, it } from "vitest";

import {
  yanitDurumu,
  yanitSuresiMetni,
  yanitSuresiMs,
} from "@/lib/yanit-suresi";

describe("yanitDurumu", () => {
  it("ilk yanıt varsa yanıtlandı, yoksa bekliyor", () => {
    expect(yanitDurumu("2026-11-20T12:30:00Z")).toBe("yanitlandi");
    expect(yanitDurumu(null)).toBe("bekliyor");
  });
});

describe("yanitSuresiMs", () => {
  it("açılış → ilk yanıt farkını verir; elle hesapla aynı", () => {
    // 10:00 → 12:30 = 2 sa 30 dk = 9 000 000 ms
    expect(yanitSuresiMs("2026-11-20T10:00:00Z", "2026-11-20T12:30:00Z")).toBe(
      2.5 * 60 * 60 * 1000,
    );
  });

  it("farklı zaman dilimi yazımında da aynı süreyi verir", () => {
    // 13:00 Türkiye = 10:00 UTC
    expect(
      yanitSuresiMs("2026-11-20T13:00:00+03:00", "2026-11-20T12:30:00Z"),
    ).toBe(2.5 * 60 * 60 * 1000);
  });

  it("gece yarısını geçen süre doğru", () => {
    // 23:30 → ertesi gün 01:15 (Türkiye) = 1 sa 45 dk
    expect(
      yanitSuresiMs("2026-11-20T23:30:00+03:00", "2026-11-21T01:15:00+03:00"),
    ).toBe(105 * 60 * 1000);
  });

  it("yanıt yoksa ya da yanıt açılıştan önceyse süre yok", () => {
    expect(yanitSuresiMs("2026-11-20T10:00:00Z", null)).toBeNull();
    expect(
      yanitSuresiMs("2026-11-20T10:00:00Z", "2026-11-20T09:00:00Z"),
    ).toBeNull();
  });
});

describe("yanitSuresiMetni", () => {
  it.each([
    [null, "—"],
    [30 * 1000, "1 dk'dan az"],
    [45 * 60 * 1000, "45 dk"],
    [2 * 60 * 60 * 1000, "2 sa"],
    [2.5 * 60 * 60 * 1000, "2 sa 30 dk"],
    [3 * 24 * 60 * 60 * 1000, "3 gün"],
    [(3 * 24 + 4) * 60 * 60 * 1000 + 59 * 60 * 1000, "3 gün 4 sa"],
  ])("%s → %s", (ms, metin) => {
    expect(yanitSuresiMetni(ms)).toBe(metin);
  });
});
