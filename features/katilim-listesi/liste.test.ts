import { describe, expect, it } from "vitest";

import type { DevamKaydi } from "@/lib/devam";

import {
  ekipSecenekleri,
  katilimciListesi,
  seciliEkip,
  type ListeGirdisi,
  type ListeKatilimcisi,
} from "./liste";

// Sentetik veri: 5 program günü (1–5 Aralık), bugün 4 Aralık. 5 Aralık henüz
// gelmedi, sayılmaz. 3 Aralık'ta kaynağın başarılı senkronu yok.
const GUNLER = [
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
  "2026-12-05",
];
const SENKRON = new Set(["2026-12-01", "2026-12-02", "2026-12-04"]);

const kisi = (
  id: string,
  ad: string,
  ekip: string | null,
  aktif = true,
): ListeKatilimcisi => ({ id, ad, rol: "Üye", ekip, aktif });

const kayit = (
  katilimciId: string | null,
  gun: string,
  durum: DevamKaydi["durum"] = "katildi",
): DevamKaydi => ({ katilimciId, gun, durum });

function girdi(
  katilimcilar: ListeKatilimcisi[],
  kayitlar: DevamKaydi[],
): ListeGirdisi {
  return {
    katilimcilar,
    programGunleri: GUNLER,
    basariliSenkronGunleri: SENKRON,
    kayitlar,
    bugun: "2026-12-04",
  };
}

describe("katılımcı devam listesi (T-21.1)", () => {
  it("üç sütun dolu; Katıldığı + Devamsız = sayılan program günü", () => {
    // a: 1 ve 2 Aralık katıldı, 3 Aralık kaydı yok ve senkron yok (Kayıt eksik),
    // 4 Aralık kaydı yok ama senkron var (Devamsız).
    const [satir] = katilimciListesi(
      girdi(
        [kisi("a", "Ayşe Kaya", "Ekip 1")],
        [kayit("a", "2026-12-01"), kayit("a", "2026-12-02")],
      ),
      null,
    );
    expect(satir).toMatchObject({
      ad: "Ayşe Kaya",
      rol: "Üye",
      ekip: "Ekip 1",
      katildigiGun: 2,
      devamsizGun: 1,
      kayitEksikGun: 1,
      sayilanGun: 3,
      oranMetni: "%66,7",
    });
    expect(satir.katildigiGun + satir.devamsizGun).toBe(satir.sayilanGun);
  });

  it("açıkça Katılmadı girilen gün devamsız sayılıyor; gelecek gün sayılmıyor", () => {
    const [satir] = katilimciListesi(
      girdi(
        [kisi("a", "Ayşe Kaya", "Ekip 1")],
        [
          kayit("a", "2026-12-01", "katilmadi"),
          kayit("a", "2026-12-03"),
          kayit("a", "2026-12-05"), // bugünden sonra
        ],
      ),
      null,
    );
    expect(satir).toMatchObject({
      katildigiGun: 1,
      devamsizGun: 3,
      kayitEksikGun: 0,
      sayilanGun: 4,
    });
  });

  it("sayılan gün yoksa oran '—' gösteriliyor", () => {
    const veri = girdi([kisi("a", "Ayşe Kaya", "Ekip 1")], []);
    const [satir] = katilimciListesi(
      { ...veri, basariliSenkronGunleri: new Set() },
      null,
    );
    expect(satir.sayilanGun).toBe(0);
    expect(satir.oran).toBeNull();
    expect(satir.oranMetni).toBe("—");
  });

  it("ekip seçilince liste o ekibe daralıyor; seçim yoksa tüm program", () => {
    const veri = girdi(
      [
        kisi("a", "Ayşe Kaya", "Ekip 1"),
        kisi("b", "Burak Demir", "Ekip 2"),
        kisi("c", "Cem Yılmaz", "Ekip 1"),
      ],
      [],
    );
    expect(katilimciListesi(veri, "Ekip 1").map((s) => s.id)).toEqual([
      "a",
      "c",
    ]);
    expect(katilimciListesi(veri, "Ekip 2").map((s) => s.id)).toEqual(["b"]);
    expect(katilimciListesi(veri, null)).toHaveLength(3);
  });

  it("pasif katılımcı ve eşleşmemiş kayıt listede yok", () => {
    const satirlar = katilimciListesi(
      girdi(
        [
          kisi("a", "Ayşe Kaya", "Ekip 1"),
          kisi("p", "Pasif Kişi", "Ekip 1", false),
        ],
        [kayit(null, "2026-12-01"), kayit("a", "2026-12-01")],
      ),
      null,
    );
    expect(satirlar.map((s) => s.id)).toEqual(["a"]);
    expect(satirlar[0].katildigiGun).toBe(1);
  });

  it("ekibe, sonra Türkçe alfabeye göre sıralanıyor; ekibi olmayan sonda", () => {
    const satirlar = katilimciListesi(
      girdi(
        [
          kisi("1", "Çağla Er", "Ekip 1"),
          kisi("2", "Cem Ak", "Ekip 1"),
          kisi("3", "Zeynep Su", null),
          kisi("4", "İpek Ay", "Ekip 1"),
          kisi("5", "Deniz Tan", "Ekip 0"),
        ],
        [],
      ),
      null,
    );
    expect(satirlar.map((s) => s.ad)).toEqual([
      "Deniz Tan",
      "Cem Ak",
      "Çağla Er",
      "İpek Ay",
      "Zeynep Su",
    ]);
  });
});

describe("ekip seçici", () => {
  const katilimcilar = [
    kisi("a", "Ayşe Kaya", "Ekip 2"),
    kisi("b", "Burak Demir", "Ekip 1"),
    kisi("c", "Cem Yılmaz", "Ekip 2"),
    kisi("d", "Deniz Tan", null),
    kisi("p", "Pasif Kişi", "Ekip 9", false),
  ];

  it("aktif katılımcıların ekipleri tekrarsız ve sıralı", () => {
    expect(ekipSecenekleri(katilimcilar)).toEqual(["Ekip 1", "Ekip 2"]);
  });

  it("adresteki değer listede yoksa ya da boşsa tüm program", () => {
    const secenekler = ekipSecenekleri(katilimcilar);
    expect(seciliEkip("Ekip 1", secenekler)).toBe("Ekip 1");
    expect(seciliEkip("Ekip 9", secenekler)).toBeNull();
    expect(seciliEkip("", secenekler)).toBeNull();
    expect(seciliEkip(undefined, secenekler)).toBeNull();
    expect(seciliEkip(["Ekip 1", "Ekip 2"], secenekler)).toBeNull();
  });
});
