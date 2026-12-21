import { describe, expect, it } from "vitest";

import type { KayitBilgisi } from "@/lib/etkinlik-verisi";

import {
  adListeleriniKur,
  type AdListeleri,
  sprintEtkinligiMi,
  type AdListesiGirdisi,
  type KatilimKaydi,
} from "./ad-listeleri";

const ADLAR = new Map([
  ["u1", "Zeynep Kaya"],
  ["u2", "Ali Demir"],
  ["u3", "Çağla Yılmaz"],
  ["u4", "Burak Şen"],
]);

const LUMA: KayitBilgisi = {
  durum: "var",
  sayi: 2,
  adlar: ["Veli Aydın", "Ayşe Can"],
  kullaniciIdleri: [],
  eslesmeyenAdlar: [],
};

function girdi(parca: Partial<AdListesiGirdisi> = {}): AdListesiGirdisi {
  return {
    tur: "Topluluk Buluşması",
    gerceklesti: false,
    kayit: LUMA,
    katilimlar: [],
    adlar: ADLAR,
    ...parca,
  };
}

const katilanlar = (l: AdListeleri) =>
  l.katilanlar.durum === "adlar" ? l.katilanlar.satirlar : [];

const kayit = (kullaniciId: string, durum: KatilimKaydi["durum"]) => ({
  kullaniciId,
  durum,
});

describe("sprintEtkinligiMi", () => {
  it("yalnızca Teknik Atölye sprint etkinliğidir", () => {
    expect(sprintEtkinligiMi("Teknik Atölye")).toBe(true);
    expect(sprintEtkinligiMi(" teknik atölye ")).toBe(true);
    expect(sprintEtkinligiMi("Topluluk Buluşması")).toBe(false);
    expect(sprintEtkinligiMi(null)).toBe(false);
  });
});

describe("adListeleriniKur", () => {
  it("kayıt olanları Luma'daki sırayla, katılanları ayrı listede verir", () => {
    const l = adListeleriniKur(
      girdi({ katilimlar: [kayit("u1", "attended")] }),
    );
    expect(l.kayitOlanlar).toEqual({
      durum: "adlar",
      adlar: ["Veli Aydın", "Ayşe Can"],
    });
    expect(katilanlar(l).map((s) => s.ad)).toEqual(["Zeynep Kaya"]);
  });

  it("iki liste birleştirilmez: yalnız kayıt olan ya da yalnız katılan kendi listesinde kalır", () => {
    const l = adListeleriniKur(
      girdi({
        kayit: {
          durum: "var",
          sayi: 1,
          adlar: ["Zeynep Kaya"],
          kullaniciIdleri: [],
          eslesmeyenAdlar: [],
        },
        katilimlar: [kayit("u2", "attended")],
      }),
    );
    expect(l.kayitOlanlar).toMatchObject({ adlar: ["Zeynep Kaya"] });
    expect(katilanlar(l)).toHaveLength(1);
    expect(katilanlar(l)[0]?.ad).toBe("Ali Demir");
  });

  it("katılan yalnızca Katıldı ve Online; Mazeretli ve Katılmadı girmez", () => {
    const l = adListeleriniKur(
      girdi({
        katilimlar: [
          kayit("u1", "attended"),
          kayit("u2", "online"),
          kayit("u3", "excused"),
          kayit("u4", "absent"),
        ],
      }),
    );
    expect(katilanlar(l).map((s) => s.kullaniciId)).toEqual(["u2", "u1"]);
  });

  it("Online katılan işaretlenir, Katıldı işaretlenmez", () => {
    const l = adListeleriniKur(
      girdi({
        katilimlar: [kayit("u1", "attended"), kayit("u2", "online")],
      }),
    );
    expect(katilanlar(l).find((s) => s.kullaniciId === "u1")?.online).toBe(
      false,
    );
    expect(katilanlar(l).find((s) => s.kullaniciId === "u2")?.online).toBe(
      true,
    );
  });

  it("bir kişi bir kez sayılır; Katıldı ve Online birlikteyse Online yazılmaz", () => {
    const l = adListeleriniKur(
      girdi({
        katilimlar: [
          kayit("u1", "online"),
          kayit("u1", "attended"),
          kayit("u1", "online"),
        ],
      }),
    );
    expect(katilanlar(l)).toHaveLength(1);
    expect(katilanlar(l)[0]?.online).toBe(false);
  });

  it("katılanlar tr-TR sırasıyla ada göre sıralanır", () => {
    const l = adListeleriniKur(
      girdi({
        katilimlar: [
          kayit("u1", "attended"),
          kayit("u3", "attended"),
          kayit("u2", "attended"),
          kayit("u4", "attended"),
        ],
      }),
    );
    expect(katilanlar(l).map((s) => s.ad)).toEqual([
      "Ali Demir",
      "Burak Şen",
      "Çağla Yılmaz",
      "Zeynep Kaya",
    ]);
  });

  it("ortak listede adı olmayan kişi (eşleşmeyen kayıt) listeye girmez", () => {
    const l = adListeleriniKur(
      girdi({
        katilimlar: [kayit("u1", "attended"), kayit("bilinmeyen", "attended")],
      }),
    );
    expect(katilanlar(l).map((s) => s.kullaniciId)).toEqual(["u1"]);
  });

  it("sprint etkinliğinde kayıt olanlar listesi yoktur, katılanlar vardır", () => {
    const l = adListeleriniKur(
      girdi({
        tur: "Teknik Atölye",
        katilimlar: [kayit("u1", "attended")],
      }),
    );
    expect(l.kayitOlanlar).toBeNull();
    expect(katilanlar(l)).toHaveLength(1);
  });

  it("Luma'da karşılığı olmayan etkinlikte 'Kayıt yok' yazar", () => {
    const l = adListeleriniKur(
      girdi({ kayit: { durum: "kayit_yok", metin: "Kayıt yok" } }),
    );
    expect(l.kayitOlanlar).toEqual({ durum: "kayit_yok", metin: "Kayıt yok" });
  });

  it("Luma okunmadıysa 'henüz alınmadı' yazar, boş liste göstermez", () => {
    const l = adListeleriniKur(girdi({ kayit: { durum: "bilinmiyor" } }));
    expect(l.kayitOlanlar).toEqual({
      durum: "henuz_alinmadi",
      metin: "Etkinlik verisi henüz alınmadı: Luma kayıtları",
    });
  });

  it("Günlük okunamadıysa 'henüz alınmadı' yazar, boş liste göstermez", () => {
    const l = adListeleriniKur(girdi({ katilimlar: null }));
    expect(l.katilanlar).toEqual({
      durum: "henuz_alinmadi",
      metin: "Etkinlik verisi henüz alınmadı: Dijital Günlük",
    });
  });

  it("türü eksik etkinlik sprint sayılmaz: iki liste de vardır", () => {
    const l = adListeleriniKur(girdi({ tur: null }));
    expect(l.kayitOlanlar).not.toBeNull();
  });
});

describe("karşılaştırma listeleri (E10-T06)", () => {
  const luma: KayitBilgisi = {
    durum: "var",
    sayi: 4,
    adlar: [],
    // u1 kayıtlı ve geldi, u3 kayıtlı gelmedi, u2 kayıtsız geldi.
    kullaniciIdleri: ["u1", "u3"],
    eslesmeyenAdlar: ["Kişisel E-postalı"],
  };
  const katilim = [
    kayit("u1", "attended"),
    kayit("u2", "online"),
    kayit("u3", "absent"),
    kayit("u4", "excused"),
  ];

  it("kayıt yaptırıp gelmeyen, kayıt yaptırmadan gelen ve eşleşmeyen ayrı gruplar", () => {
    const l = adListeleriniKur(
      girdi({ gerceklesti: true, kayit: luma, katilimlar: katilim }),
    );
    expect(l.karsilastirma).toEqual({
      kayitliGelmeyenler: ["Çağla Yılmaz"],
      kayitsizGelenler: ["Ali Demir"],
      eslesmeyenler: ["Kişisel E-postalı"],
    });
  });

  it("gerçekleşmemiş, sprint, Luma dosyası olmayan ya da Günlük'ü okunamayan etkinlikte yok", () => {
    const tam = { gerceklesti: true, kayit: luma, katilimlar: katilim };
    expect(
      adListeleriniKur(girdi({ ...tam, gerceklesti: false })).karsilastirma,
    ).toBeNull();
    expect(
      adListeleriniKur(girdi({ ...tam, tur: "Teknik Atölye" })).karsilastirma,
    ).toBeNull();
    expect(
      adListeleriniKur(
        girdi({ ...tam, kayit: { durum: "kayit_yok", metin: "Kayıt yok" } }),
      ).karsilastirma,
    ).toBeNull();
    expect(
      adListeleriniKur(girdi({ ...tam, katilimlar: null })).karsilastirma,
    ).toBeNull();
  });
});
