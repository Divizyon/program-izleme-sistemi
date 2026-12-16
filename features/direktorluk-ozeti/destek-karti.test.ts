import { describe, expect, it } from "vitest";

import type { GunlukTalepVerisi } from "@/lib/gunluk-talep-okuma";

import {
  DESTEK_ETIKETI,
  DESTEK_METINLERI,
  destekKarti,
  destekKartOkumasi,
  type DestekOkumasi,
} from "./destek-karti";

const ACILIS = "2026-12-10T09:00:00Z";
function talep(saat: number | null, durum = "answered"): GunlukTalepVerisi {
  const ilk =
    saat === null
      ? null
      : new Date(Date.parse(ACILIS) + saat * 3_600_000).toISOString();
  return {
    talepId: "gizli-kimlik",
    tur: "tech_support",
    turGrubu: "destek",
    acilisZamani: ACILIS,
    acilisGunu: "2026-12-10",
    donemId: 1,
    ilkYanitZamani: ilk,
    yanitDurumu: ilk ? "yanitlandi" : "bekliyor",
    yanitSuresiMs: saat === null ? null : saat * 3_600_000,
    durum,
    durumGecmisi: [],
    yenidenAcildi: false,
  } as GunlukTalepVerisi;
}

const tamam = (talepler: GunlukTalepVerisi[]): DestekOkumasi => ({
  durum: "tamam",
  talepler,
  hatalar: [],
  programBaslangici: null,
  bugun: "2026-12-16",
});

describe("destekKarti (E8-T04)", () => {
  it("değer süre metni, etiket 'ortalama ilk yanıt süresi'", () => {
    expect(destekKarti(tamam([talep(2), talep(3)]))).toEqual({
      durum: "deger",
      deger: "2 sa 30 dk",
      etiket: "ortalama ilk yanıt süresi",
      not: null,
    });
    expect(DESTEK_ETIKETI).toBe("ortalama ilk yanıt süresi");
  });

  it("yanıtlanan yok → '—' ve açıklama", () => {
    expect(destekKarti(tamam([talep(null, "claimed")]))).toMatchObject({
      durum: "deger",
      deger: "—",
      not: DESTEK_METINLERI.yanitYok,
    });
  });

  it("yalnız cancelled ya da boş → talep yok metni", () => {
    expect(destekKarti(tamam([talep(1, "cancelled")]))).toEqual({
      durum: "mesaj",
      mesaj: DESTEK_METINLERI.talepYok,
    });
    expect(destekKarti(tamam([]))).toEqual({
      durum: "mesaj",
      mesaj: DESTEK_METINLERI.talepYok,
    });
  });

  it("yetkisiz, görünüm yok ve hata kısa metinle gösterilir", () => {
    expect(destekKarti({ durum: "yetkisiz" })).toEqual({
      durum: "mesaj",
      mesaj: DESTEK_METINLERI.yetkisiz,
    });
    expect(destekKarti({ durum: "gorunum_yok" })).toMatchObject({
      mesaj: DESTEK_METINLERI.veriYok,
    });
    expect(destekKarti({ durum: "hata" })).toMatchObject({
      mesaj: DESTEK_METINLERI.hata,
    });
    expect(
      destekKarti({ durum: "hata", mesaj: "ayrıntı" } as never),
    ).toMatchObject({
      mesaj: DESTEK_METINLERI.hata,
    });
  });

  it("koşul 4: ekran modelinde talep kimliği, tür, başlık, mesaj, sahip yok", () => {
    const m = JSON.stringify(
      destekKarti(tamam([talep(2), talep(null, "open")])),
    );
    expect(m).not.toMatch(
      /gizli-kimlik|tech_support|talepId|baslik|aciklama|sahip|owner/i,
    );
    expect(Object.keys(destekKarti(tamam([talep(2)]))).sort()).toEqual([
      "deger",
      "durum",
      "etiket",
      "not",
    ]);
  });
});

describe("destekKartOkumasi · E8-T06 kart durumu", () => {
  it("okuma hata verirse kart ortak hata görünümüne geçiyor", () => {
    expect(destekKartOkumasi({ durum: "hata" })).toEqual({
      destek: { durum: "hata" },
    });
    expect(destekKartOkumasi({ durum: "hata", mesaj: "x" })).toEqual({
      destek: { durum: "hata" },
    });
  });

  it("okuma başarılıysa içerik gösteriliyor; talep yoksa da E8-T04'ün metni kalıyor", () => {
    expect(destekKartOkumasi(tamam([]))).toEqual({ destek: { durum: "var" } });
    expect(destekKartOkumasi(tamam([talep(2)]))).toEqual({
      destek: { durum: "var" },
    });
  });

  it("yetki ya da görünüm yoksa katkı yok; durum import_log'dan çıkıyor", () => {
    expect(destekKartOkumasi({ durum: "yetkisiz" })).toEqual({});
    expect(destekKartOkumasi({ durum: "gorunum_yok" })).toEqual({});
  });
});
