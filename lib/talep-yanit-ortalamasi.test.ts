import { describe, expect, it } from "vitest";

import type { GunlukTalepVerisi } from "@/lib/gunluk-talep-okuma";
import {
  OZET_TALEP_KAPSAMI,
  talepSayilariniHesapla,
  talepYanitOzeti,
} from "@/lib/talep-yanit-ortalamasi";
import { yanitDurumu, yanitSuresiMs } from "@/lib/yanit-suresi";

const SAAT = 3_600_000;
const ACILIS = "2026-12-10T09:00:00Z";

let sayac = 0;
function talep(ek: {
  durum?: string;
  saat?: number | null;
  turGrubu?: "oneri" | "destek";
}): GunlukTalepVerisi {
  sayac += 1;
  const saat = ek.saat === undefined ? null : ek.saat;
  const ilk =
    saat === null
      ? null
      : new Date(Date.parse(ACILIS) + saat * SAAT).toISOString();
  return {
    talepId: `t-${sayac}`,
    tur: "tech_support",
    turGrubu: ek.turGrubu ?? "destek",
    acilisZamani: ACILIS,
    acilisGunu: "2026-12-10",
    donemId: 1,
    ilkYanitZamani: ilk,
    yanitDurumu: yanitDurumu(ilk),
    yanitSuresiMs: yanitSuresiMs(ACILIS, ilk),
    durum: ek.durum ?? "answered",
    durumGecmisi: [],
    yenidenAcildi: false,
  } as GunlukTalepVerisi;
}

describe("talepYanitOzeti (E8-T04)", () => {
  it("boş liste: sayılar 0, ortalama yok", () => {
    expect(talepYanitOzeti([])).toEqual({
      gelen: 0,
      yanitlanan: 0,
      bekleyen: 0,
      ortalamaYanitMs: null,
    });
  });

  it("ortalama, T-18.7 süre alanlarından elle hesaplananla aynı", () => {
    const l = [
      talep({ saat: 1 }),
      talep({ saat: 3, durum: "closed" }),
      talep({ saat: 5 }),
    ];
    const elle =
      l
        .map((t) => yanitSuresiMs(t.acilisZamani, t.ilkYanitZamani)!)
        .reduce((a, b) => a + b, 0) / 3;
    expect(talepYanitOzeti(l).ortalamaYanitMs).toBe(elle);
    expect(talepYanitOzeti(l).ortalamaYanitMs).toBe(3 * SAAT);
  });

  it("koşul 2: cancelled talep hiçbir sayıya girmez", () => {
    const l = [
      talep({ saat: 2 }),
      talep({ saat: 1, durum: "cancelled" }),
      talep({ saat: null, durum: "cancelled" }),
    ];
    expect(talepYanitOzeti(l)).toEqual({
      gelen: 1,
      yanitlanan: 1,
      bekleyen: 0,
      ortalamaYanitMs: 2 * SAAT,
    });
  });

  it("koşul 3: claimed + ilk yanıt yok → bekleyen, süreye girmez", () => {
    const l = [talep({ saat: 2 }), talep({ saat: null, durum: "claimed" })];
    expect(talepYanitOzeti(l)).toEqual({
      gelen: 2,
      yanitlanan: 1,
      bekleyen: 1,
      ortalamaYanitMs: 2 * SAAT,
    });
  });

  it("open + ilk yanıt yok → bekleyen", () => {
    const o = talepYanitOzeti([talep({ saat: null, durum: "open" })]);
    expect(o.bekleyen).toBe(1);
    expect(o.ortalamaYanitMs).toBeNull();
  });

  it("claimed ya da open + ilk yanıt VAR: T-18.7 gereği yanıtlandı (149 ile aynı yorum)", () => {
    const o = talepYanitOzeti([
      talep({ saat: 4, durum: "claimed" }),
      talep({ saat: 2, durum: "open" }),
    ]);
    expect(o.yanitlanan).toBe(2);
    expect(o.bekleyen).toBe(0);
    expect(o.ortalamaYanitMs).toBe(3 * SAAT);
  });

  it("answered ve closed: ilk yanıt varsa yanıtlanmış", () => {
    const o = talepYanitOzeti([
      talep({ saat: 1, durum: "answered" }),
      talep({ saat: 3, durum: "closed" }),
    ]);
    expect(o).toMatchObject({ gelen: 2, yanitlanan: 2, bekleyen: 0 });
  });

  it("yeniden açılan talepte ilk yanıt esas: süre değişmez", () => {
    const t = { ...talep({ saat: 2, durum: "open" }), yenidenAcildi: true };
    expect(talepYanitOzeti([t]).ortalamaYanitMs).toBe(2 * SAAT);
  });

  it("Öneri ve Destek birlikte sayılır", () => {
    const o = talepYanitOzeti([
      talep({ saat: 1, turGrubu: "oneri" }),
      talep({ saat: 3, turGrubu: "destek" }),
    ]);
    expect(o).toMatchObject({ gelen: 2, ortalamaYanitMs: 2 * SAAT });
    expect([...OZET_TALEP_KAPSAMI].sort()).toEqual(["destek", "oneri"]);
  });

  it("yanıtlanan yok → ortalama null", () => {
    const o = talepYanitOzeti([talep({ saat: null, durum: "open" })]);
    expect(o).toMatchObject({ gelen: 1, yanitlanan: 0, ortalamaYanitMs: null });
  });

  it("süresi geçersiz (null) yanıtlanan ortalamaya girmez", () => {
    const hatali = { ...talep({ saat: 1 }), yanitSuresiMs: null };
    const o = talepYanitOzeti([hatali, talep({ saat: 3 })]);
    expect(o.ortalamaYanitMs).toBe(3 * SAAT);
  });
});

describe("talepSayilariniHesapla: en küçük biçim (127, 149 ve özet için tek hesap)", () => {
  const k = (
    durum: string,
    yanitDurumu: "yanitlandi" | "bekliyor",
    yanitSuresiMs: number | null,
  ) => ({ durum, yanitDurumu, yanitSuresiMs });

  it("tür bilgisi olmayan talepte de çalışır; cancelled düşer, ortalama yanıtlananlardan", () => {
    expect(
      talepSayilariniHesapla([
        k("answered", "yanitlandi", 2 * SAAT),
        k("claimed", "yanitlandi", 4 * SAAT),
        k("claimed", "bekliyor", null),
        k("cancelled", "yanitlandi", SAAT),
      ]),
    ).toEqual({
      gelen: 3,
      yanitlanan: 2,
      bekleyen: 1,
      ortalamaYanitMs: 3 * SAAT,
    });
  });

  it("boş liste ve süresi null yanıtlanan", () => {
    expect(talepSayilariniHesapla([]).ortalamaYanitMs).toBeNull();
    expect(talepSayilariniHesapla([k("closed", "yanitlandi", null)])).toEqual({
      gelen: 1,
      yanitlanan: 1,
      bekleyen: 0,
      ortalamaYanitMs: null,
    });
  });

  it("talepYanitOzeti, kapsam dışı türü hesaba sokmaz", () => {
    const dis = talep({ saat: 1, turGrubu: "destek" });
    expect(talepYanitOzeti([dis], new Set<"oneri">(["oneri"])).gelen).toBe(0);
  });
});
