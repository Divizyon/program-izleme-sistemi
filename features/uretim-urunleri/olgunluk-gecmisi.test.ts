import { describe, expect, it } from "vitest";

import {
  gecmisleriDonustur,
  satirlariDogrula,
} from "@/lib/marketplace-olgunluk-gecmisi";

import {
  OLGUNLUK_GECMISI_METINLERI as M,
  olgunlukGecmisiSatirlari,
  urunDetayiAdresi,
} from "./olgunluk-gecmisi";

const URUN = "11111111-1111-4111-8111-111111111111";

function olay(ek: Record<string, unknown>) {
  return {
    event_id: 1,
    product_id: URUN,
    previous_maturity: null,
    new_maturity: "demo",
    changed_at: "2026-12-01T09:00:00Z",
    is_baseline: false,
    changed_by: "22222222-2222-4222-8222-222222222222",
    ...ek,
  };
}

/** T-4.5 okumasının çıktısı: ham satırlar → ürünün geçişleri. */
function gecisler(ham: unknown[]) {
  const { satirlar } = satirlariDogrula(ham);
  return gecmisleriDonustur(satirlar)[0].gecisler;
}

describe("olgunlukGecmisiSatirlari", () => {
  it("geçmiş tarih sırasıyla, ilk seçim dahil; gün sayısı önceki seviyede kalınan süre", () => {
    const satirlar = olgunlukGecmisiSatirlari(
      gecisler([
        olay({
          event_id: 3,
          previous_maturity: "beta",
          new_maturity: "live",
          changed_at: "2026-12-11T08:00:00Z",
        }),
        olay({ event_id: 1 }),
        olay({
          event_id: 2,
          previous_maturity: "demo",
          new_maturity: "beta",
          changed_at: "2026-12-08T15:00:00Z",
        }),
      ]),
    );
    expect(satirlar).toEqual([
      {
        id: 1,
        gecisMetni: "İlk seçim: Demo",
        gunMetni: null,
        tarihMetni: "01.12.2026",
        tahmini: false,
      },
      {
        id: 2,
        gecisMetni: "Demo → Beta",
        gunMetni: "7 gün",
        tarihMetni: "08.12.2026",
        tahmini: false,
      },
      {
        id: 3,
        gecisMetni: "Beta → Yayında",
        gunMetni: "3 gün",
        tarihMetni: "11.12.2026",
        tahmini: false,
      },
    ]);
  });

  it("gün Türkiye takvimine göre: gece yarısından sonraki geçiş ertesi gün sayılır", () => {
    const satirlar = olgunlukGecmisiSatirlari(
      gecisler([
        olay({ changed_at: "2026-12-01T20:00:00Z" }),
        olay({
          event_id: 2,
          previous_maturity: "demo",
          new_maturity: "beta",
          changed_at: "2026-12-01T21:30:00Z",
        }),
      ]),
    );
    expect(satirlar.map((s) => [s.tarihMetni, s.gunMetni])).toEqual([
      ["01.12.2026", null],
      ["02.12.2026", "1 gün"],
    ]);
  });

  it("tahmini başlangıç etiketlenir; ne kendisi ne sonraki geçiş gün hesabına girer", () => {
    const satirlar = olgunlukGecmisiSatirlari(
      gecisler([
        olay({ is_baseline: true }),
        olay({
          event_id: 2,
          previous_maturity: "demo",
          new_maturity: "beta",
          changed_at: "2026-12-08T09:00:00Z",
        }),
        olay({
          event_id: 3,
          previous_maturity: "beta",
          new_maturity: "live",
          changed_at: "2026-12-10T09:00:00Z",
        }),
      ]),
    );
    expect(satirlar.map((s) => [s.gecisMetni, s.gunMetni, s.tahmini])).toEqual([
      ["İlk seçim: Demo", null, true],
      ["Demo → Beta", null, false],
      ["Beta → Yayında", "2 gün", false],
    ]);
  });

  it("değişikliği yapan kişi satırda yok; boş seviye 'Belirtilmemiş'", () => {
    const [satir] = olgunlukGecmisiSatirlari(
      gecisler([olay({ previous_maturity: "beta", new_maturity: null })]),
    );
    expect(satir.gecisMetni).toBe("Beta → Belirtilmemiş");
    expect(JSON.stringify(satir)).not.toContain("2222");
    expect(Object.keys(satir).sort()).toEqual(
      ["gecisMetni", "gunMetni", "id", "tahmini", "tarihMetni"].sort(),
    );
  });

  it("geçiş yoksa boş liste; ekran boş metnini gösterir", () => {
    expect(olgunlukGecmisiSatirlari([])).toEqual([]);
    expect(M.bos).toBe("Henüz olgunluk değişikliği yok.");
  });
});

describe("urunDetayiAdresi", () => {
  it("ürün kimliğini adrese koyar", () => {
    expect(urunDetayiAdresi(URUN)).toBe(`/uretim/${URUN}`);
  });
});
