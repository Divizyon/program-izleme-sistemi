import { describe, expect, it } from "vitest";

import type { OkunanUyari } from "@/lib/uyari-kayit";

import { ekipUyarilari } from "./ekip-uyarilari";

function uyari(
  id: string,
  konu: OkunanUyari["konu"],
  ekipRef: string | null,
): OkunanUyari {
  return {
    id,
    tur: "talep_yanit_bekliyor",
    konu,
    ekipRef,
    aciklama: "Açıklama",
    deger: 1,
    esik: 10,
    baglanti: "/program/ilerleme",
    ilkGorulme: "2026-12-15T08:00:00Z",
    sonGorulme: "2026-12-15T08:00:00Z",
    durum: "acik",
    kapanma: null,
    kapanmaNedeni: null,
    kararDurumu: "pending",
    kararNotu: null,
  };
}

describe("ekipUyarilari", () => {
  const acik = [
    uyari("1", { tur: "ekip", id: "7" }, "7"),
    uyari("2", { tur: "katilimci", id: "kisi-a" }, "7"),
    uyari("3", { tur: "katilimci", id: "kisi-b" }, "7"),
    uyari("4", { tur: "ekip", id: "8" }, "8"),
    uyari("5", { tur: "katilimci", id: "kisi-c" }, "8"),
  ];

  it("ekibin kendi uyarılarını listeler, üyelerinkini yalnızca sayar", () => {
    const s = ekipUyarilari(acik, 7);
    expect(s.ekibin.map((u) => u.id)).toEqual(["1"]);
    expect(s.katilimciSayisi).toBe(2);
  });

  it("Uyarılar ekranını bu ekibin katılımcı uyarılarıyla açar", () => {
    expect(ekipUyarilari(acik, 7).uyarilarAdresi).toBe(
      "/uyarilar?ekip=7&konu=katilimci",
    );
  });

  it("uyarı yoksa boş döner", () => {
    expect(ekipUyarilari([], 7)).toMatchObject({
      ekibin: [],
      katilimciSayisi: 0,
    });
  });
});
