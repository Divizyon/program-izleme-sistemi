import { describe, expect, it } from "vitest";

import type { OkunanUyari } from "@/lib/uyari-kayit";

import { etkinlikUyarilari } from "./etkinlik-uyarilari";

function uyari(id: string, konu: OkunanUyari["konu"]): OkunanUyari {
  return {
    id,
    tur: "dusuk_katilimli_etkinlik",
    konu,
    ekipRef: null,
    aciklama: "Açıklama",
    deger: 20,
    esik: 50,
    baglanti: "/etkinlikler",
    ilkGorulme: "2026-12-15T08:00:00Z",
    sonGorulme: "2026-12-15T08:00:00Z",
    durum: "acik",
    kapanma: null,
    kapanmaNedeni: null,
    kararDurumu: "pending",
    kararNotu: null,
  };
}

describe("etkinlikUyarilari", () => {
  it("yalnızca etkinlik uyarılarını etkinliğe göre gruplar", () => {
    const sonuc = etkinlikUyarilari([
      uyari("1", { tur: "etkinlik", id: "e1" }),
      uyari("2", { tur: "etkinlik", id: "e1" }),
      uyari("3", { tur: "etkinlik", id: "e2" }),
      uyari("4", { tur: "ekip", id: "e1" }),
    ]);
    expect(Object.keys(sonuc).sort()).toEqual(["e1", "e2"]);
    expect(sonuc.e1.map((u) => u.id)).toEqual(["1", "2"]);
  });
});
