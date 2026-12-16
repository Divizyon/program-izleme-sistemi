import { describe, expect, it } from "vitest";

import { ayinGunleri, aylikProgramDevami } from "./aylik-devam";
import {
  ekipEtkinlikDevami,
  type Etkinlik,
  type EtkinlikDevamGirdisi,
  type EtkinlikKaydi,
} from "./devam";
import { ekipKatilimcilari, type EkipUyeligi } from "./ekip-devam-girdisi";

const uye = (
  squad_id: number,
  user_id: string,
  ek: Partial<EkipUyeligi> = {},
): EkipUyeligi => ({
  squad_id,
  user_id,
  member_role: "participant",
  joined_on: "2026-10-01",
  left_on: null,
  ...ek,
});

const etkinlik = (id: string, gun: string): Etkinlik => ({
  id,
  gun,
  senkronBasarili: true,
});

const kayit = (
  etkinlikId: string,
  katilimciId: string,
  durum: EtkinlikKaydi["durum"],
): EtkinlikKaydi => ({ etkinlikId, katilimciId, durum });

describe("ayinGunleri", () => {
  it("ayın 1'i ve son günü", () => {
    expect(ayinGunleri("2026-12")).toEqual({
      baslangic: "2026-12-01",
      bitis: "2026-12-31",
    });
    expect(ayinGunleri("2026-11").bitis).toBe("2026-11-30");
    expect(ayinGunleri("2026-02").bitis).toBe("2026-02-28");
    expect(ayinGunleri("2028-02").bitis).toBe("2028-02-29");
  });

  it("geçersiz ay hata veriyor", () => {
    expect(() => ayinGunleri("2026-13")).toThrow();
    expect(() => ayinGunleri("2026-1")).toThrow();
  });
});

describe("aylikProgramDevami · E9-T02", () => {
  // Ekip 1: a, b · Ekip 2: c · m mentor (sayılmaz).
  const uyelikler = [
    uye(1, "a"),
    uye(1, "b"),
    uye(2, "c"),
    uye(2, "m", { member_role: "mentor" }),
  ];
  const etkinlikler = [
    etkinlik("k1", "2026-11-30"), // Kasım'ın son günü
    etkinlik("a1", "2026-12-01"), // Aralık'ın ilk günü
    etkinlik("a2", "2026-12-10"),
    etkinlik("a3", "2026-12-20"), // bugünden sonra
  ];
  const kayitlar = [
    kayit("k1", "a", "attended"),
    kayit("k1", "b", "attended"),
    kayit("k1", "c", "attended"),
    kayit("a1", "a", "attended"),
    kayit("a1", "b", "online"),
    kayit("a1", "c", "excused"),
    kayit("a2", "a", "absent"),
    kayit("a2", "b", "attended"),
    kayit("a2", "c", "attended"),
    kayit("a3", "a", "attended"),
  ];
  const girdi: EtkinlikDevamGirdisi = {
    etkinlikler,
    kayitlar,
    bugun: "2026-12-16",
  };

  it("yalnızca ayın etkinlikleri sayılıyor; ay sınırı 1'i ve son günü dahil", () => {
    // Aralık: a1, a2 (a3 gelecek). Katıldı: a1(a,b) + a2(b,c) = 4 / 6.
    expect(aylikProgramDevami(uyelikler, girdi, "2026-12")).toEqual({
      katildi: 4,
      payda: 6,
      oran: (4 / 6) * 100,
    });
    // Kasım: yalnız k1, herkes katıldı.
    expect(aylikProgramDevami(uyelikler, girdi, "2026-11").oran).toBe(100);
  });

  it("değer Katılım ekranının ekip hesabının aynı aydaki toplamı", () => {
    const aydaki = {
      ...girdi,
      etkinlikler: etkinlikler.filter((e) => e.gun.startsWith("2026-12")),
    };
    let katildi = 0;
    let payda = 0;
    for (const uyeler of ekipKatilimcilari(uyelikler, girdi.bugun).values()) {
      const s = ekipEtkinlikDevami(
        uyeler.map((u) => ({ ...u, aktif: true })),
        aydaki,
      );
      katildi += s.katildi;
      payda += s.payda;
    }
    expect(aylikProgramDevami(uyelikler, girdi, "2026-12")).toMatchObject({
      katildi,
      payda,
    });
  });

  it("program geneli ekip oranlarının ortalaması değil", () => {
    // Ekip 1: 3/4 = %75, Ekip 2: 1/2 = %50 → ortalama %62,5; program 4/6.
    expect(aylikProgramDevami(uyelikler, girdi, "2026-12").oran).not.toBe(62.5);
  });

  it("Online katıldı, Mazeretli katılmadı sayılıyor", () => {
    const tek = aylikProgramDevami(
      uyelikler,
      { ...girdi, etkinlikler: [etkinlik("a1", "2026-12-01")] },
      "2026-12",
    );
    // a attended, b online, c excused → 2 / 3.
    expect(tek).toMatchObject({ katildi: 2, payda: 3 });
  });

  it("ayda etkinlik yoksa oran yok (0 değil)", () => {
    expect(aylikProgramDevami(uyelikler, girdi, "2026-10")).toEqual({
      katildi: 0,
      payda: 0,
      oran: null,
    });
  });
});
