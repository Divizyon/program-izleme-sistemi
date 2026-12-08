import { describe, expect, it } from "vitest";

import type { DevamKaydi } from "@/lib/devam";
import { ortakFiltreyiOku } from "@/lib/ortak-filtre";

import {
  ekipSecenekleri,
  katilimciListesi,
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
  durum: DevamKaydi["durum"] = "attended",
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
    sprintler: [],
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
      [],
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
          kayit("a", "2026-12-01", "absent"),
          kayit("a", "2026-12-03"),
          kayit("a", "2026-12-05"), // bugünden sonra
        ],
      ),
      [],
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
      [],
    );
    expect(satir.sayilanGun).toBe(0);
    expect(satir.oran).toBeNull();
    expect(satir.oranMetni).toBe("—");
  });

  it("seçili ekiplere daralıyor; seçim yoksa tüm program", () => {
    const veri = girdi(
      [
        kisi("a", "Ayşe Kaya", "Ekip 1"),
        kisi("b", "Burak Demir", "Ekip 2"),
        kisi("c", "Cem Yılmaz", "Ekip 1"),
        kisi("d", "Deniz Tan", "Ekip 3"),
        kisi("e", "Ece Su", null),
      ],
      [],
    );
    const idler = (ekipler: string[]) =>
      katilimciListesi(veri, ekipler).map((s) => s.id);
    expect(idler(["Ekip 1"])).toEqual(["a", "c"]);
    expect(idler(["Ekip 1", "Ekip 3"])).toEqual(["a", "c", "d"]);
    expect(idler([])).toEqual(["a", "c", "b", "d", "e"]);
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
      [],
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
      [],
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

  it("pasif katılımcısı olan ekip seçilemiyor; adresteki çoklu ekip okunuyor", () => {
    const ekipler = ekipSecenekleri(katilimcilar);
    expect(ortakFiltreyiOku({ ekip: "Ekip 9" }, { ekipler }).ekipler).toEqual(
      [],
    );
    expect(
      ortakFiltreyiOku({ ekip: ["Ekip 2", "Ekip 9"] }, { ekipler }).ekipler,
    ).toEqual(["Ekip 2"]);
  });
});
