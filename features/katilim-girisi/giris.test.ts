import { describe, expect, it } from "vitest";

import type { ErisimKaydi } from "@/lib/erisim-kaydi";

import {
  formuCoz,
  girisSatirlari,
  katilimGirisiEkrani,
  katilimiKaydet,
  seciliEtkinlik,
  seciliGun,
  type Etkinlik,
  type KatilimGirisiDeposu,
  type KatilimKaydi,
  type Katilimci,
  type MevcutKayit,
} from "./giris";

const DIREKTOR = { kullaniciId: "u-direktor", rol: "direktor" as const };
const ROLSUZ = { kullaniciId: "u-rolsuz", rol: null };

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";
const YABANCI = "44444444-4444-4444-8444-444444444444";

// 1 Aralık 2026, 09:00 ve 14:00 Türkiye saati; 2 Aralık 01:30 Türkiye saati
// (UTC'de hâlâ 1 Aralık).
const SABAH: Etkinlik = {
  id: 12,
  baslik: "Sabah dersi",
  tur: "ders",
  baslangic: "2026-12-01T06:00:00Z",
};
const OGLEDEN_SONRA: Etkinlik = {
  id: 13,
  baslik: "Demo",
  tur: "demo",
  baslangic: "2026-12-01T11:00:00Z",
};
const GECE: Etkinlik = {
  id: 14,
  baslik: "Gece",
  tur: "diger",
  baslangic: "2026-12-01T22:30:00Z",
};

const KATILIMCILAR: Katilimci[] = [
  { id: B, ad: "Şule Yılmaz" },
  { id: A, ad: "Can Demir" },
];

function sahteDepo(
  secenekler: {
    kayitlar?: MevcutKayit[];
    hata?: boolean;
    yazmaHatasi?: boolean;
  } = {},
) {
  const yazilan: KatilimKaydi[][] = [];
  const etkinlikler = [SABAH, OGLEDEN_SONRA, GECE];
  const depo: KatilimGirisiDeposu = {
    async gununEtkinlikleri(gun) {
      if (secenekler.hata) throw new Error("okunamadı");
      return gun === "2026-12-01" ? [SABAH, OGLEDEN_SONRA] : [];
    },
    async etkinlik(id) {
      return etkinlikler.find((e) => e.id === id) ?? null;
    },
    async etkinliginKatilimcilari() {
      return KATILIMCILAR;
    },
    async etkinliginKayitlari() {
      return secenekler.kayitlar ?? [];
    },
    async kaydet(kayitlar) {
      if (secenekler.yazmaHatasi) throw new Error("yazılamadı");
      yazilan.push([...kayitlar]);
    },
  };
  return { depo, yazilan };
}

function sahteErisimDeposu(hata = false) {
  const kayitlar: ErisimKaydi[] = [];
  return {
    kayitlar,
    depo: {
      async ekleHepsi(yeni: readonly ErisimKaydi[]) {
        if (hata) throw new Error("yazılamadı");
        kayitlar.push(...yeni);
      },
    },
  };
}

function form(alanlar: Record<string, string>): FormData {
  const f = new FormData();
  for (const [ad, deger] of Object.entries(alanlar)) f.append(ad, deger);
  return f;
}

const SIMDI = () => new Date("2026-12-06T09:00:00Z");

describe("seciliGun", () => {
  it("geçerli günü alır", () => {
    expect(seciliGun("2026-12-01", SIMDI())).toBe("2026-12-01");
  });

  it.each([undefined, "", "2026-02-30", "01.12.2026", "abc"])(
    "%s → bugün (Türkiye saati)",
    (deger) => {
      expect(seciliGun(deger, new Date("2026-12-05T22:30:00Z"))).toBe(
        "2026-12-06",
      );
    },
  );
});

describe("seciliEtkinlik", () => {
  it("o günün etkinliğini seçer", () => {
    expect(seciliEtkinlik("13", [SABAH, OGLEDEN_SONRA])).toBe(OGLEDEN_SONRA);
  });

  it.each([undefined, "", "0", "-1", "12a", "99"])(
    "%s → seçim yok",
    (deger) => {
      expect(seciliEtkinlik(deger, [SABAH, OGLEDEN_SONRA])).toBeNull();
    },
  );
});

describe("girisSatirlari", () => {
  it("katılımcıları önceki kayıtlarıyla ada göre (Türkçe) dizer", () => {
    expect(
      girisSatirlari(KATILIMCILAR, [
        { katilimciId: B, ad: "Şule Yılmaz", durum: "excused", aktif: true },
      ]),
    ).toEqual([
      { id: A, ad: "Can Demir", durum: null },
      { id: B, ad: "Şule Yılmaz", durum: "excused" },
    ]);
  });

  it("listede olmayan ama kaydı olan kişiyi de gösterir", () => {
    const satirlar = girisSatirlari(KATILIMCILAR, [
      { katilimciId: C, ad: "Ece Kaya", durum: "online", aktif: true },
    ]);
    expect(satirlar.map((s) => s.ad)).toEqual([
      "Can Demir",
      "Ece Kaya",
      "Şule Yılmaz",
    ]);
  });

  it("pasif kaydı girilmemiş sayar", () => {
    expect(
      girisSatirlari(KATILIMCILAR, [
        { katilimciId: A, ad: "Can Demir", durum: "attended", aktif: false },
      ])[0],
    ).toEqual({ id: A, ad: "Can Demir", durum: null });
  });
});

describe("katilimGirisiEkrani", () => {
  it("oturum yoksa 401, rol yoksa 403 döner ve veri okumaz", async () => {
    const { depo } = sahteDepo({ hata: true });
    const erisim = sahteErisimDeposu();
    for (const [oturum, durum] of [
      [null, 401],
      [ROLSUZ, 403],
    ] as const) {
      const sonuc = await katilimGirisiEkrani({
        oturum,
        gun: "2026-12-01",
        etkinlik: "12",
        depo,
        erisimDeposu: erisim.depo,
      });
      expect(sonuc).toEqual({ durum });
    }
    expect(erisim.kayitlar).toEqual([]);
  });

  it("etkinlik seçilmeden yalnız günün etkinliklerini döner, erişim kaydı yazmaz", async () => {
    const erisim = sahteErisimDeposu();
    const sonuc = await katilimGirisiEkrani({
      oturum: DIREKTOR,
      gun: "2026-12-01",
      etkinlik: undefined,
      depo: sahteDepo().depo,
      erisimDeposu: erisim.depo,
      simdi: SIMDI,
    });
    expect(sonuc).toEqual({
      durum: 200,
      gun: "2026-12-01",
      etkinlikler: [SABAH, OGLEDEN_SONRA],
      secili: null,
      satirlar: [],
    });
    expect(erisim.kayitlar).toEqual([]);
  });

  it("başka güne ait etkinlik seçilmiş sayılmaz", async () => {
    const sonuc = await katilimGirisiEkrani({
      oturum: DIREKTOR,
      gun: "2026-12-02",
      etkinlik: "12",
      depo: sahteDepo().depo,
      erisimDeposu: sahteErisimDeposu().depo,
    });
    expect(sonuc).toMatchObject({ durum: 200, secili: null, etkinlikler: [] });
  });

  it("seçili etkinliğin katılımcılarını önceki kayıtlarla gösterir ve her biri için erişim kaydı yazar", async () => {
    const erisim = sahteErisimDeposu();
    const sonuc = await katilimGirisiEkrani({
      oturum: DIREKTOR,
      gun: "2026-12-01",
      etkinlik: "12",
      depo: sahteDepo({
        kayitlar: [
          { katilimciId: A, ad: "Can Demir", durum: "attended", aktif: true },
        ],
      }).depo,
      erisimDeposu: erisim.depo,
      simdi: SIMDI,
    });
    expect(sonuc).toMatchObject({
      durum: 200,
      secili: SABAH,
      satirlar: [
        { id: A, durum: "attended" },
        { id: B, durum: null },
      ],
    });
    expect(erisim.kayitlar).toEqual([
      {
        kullaniciId: "u-direktor",
        katilimciId: A,
        ekran: "manuel_katilim",
        zaman: SIMDI(),
      },
      {
        kullaniciId: "u-direktor",
        katilimciId: B,
        ekran: "manuel_katilim",
        zaman: SIMDI(),
      },
    ]);
  });

  it("erişim kaydı yazılamazsa katılımcıları göstermez (503)", async () => {
    const sonuc = await katilimGirisiEkrani({
      oturum: DIREKTOR,
      gun: "2026-12-01",
      etkinlik: "12",
      depo: sahteDepo().depo,
      erisimDeposu: sahteErisimDeposu(true).depo,
    });
    expect(sonuc).toEqual({ durum: 503 });
  });

  it("veri okunamazsa 500 döner", async () => {
    const sonuc = await katilimGirisiEkrani({
      oturum: DIREKTOR,
      gun: "2026-12-01",
      etkinlik: undefined,
      depo: sahteDepo({ hata: true }).depo,
      erisimDeposu: sahteErisimDeposu().depo,
    });
    expect(sonuc).toEqual({ durum: 500 });
  });
});

describe("formuCoz", () => {
  it("etkinliği ve seçimleri alır", () => {
    expect(
      formuCoz(
        form({
          etkinlik_id: "12",
          [`durum:${A}`]: "attended",
          [`durum:${B}`]: "online",
          baska: "x",
        }),
      ),
    ).toEqual({
      etkinlikId: 12,
      secimler: [
        { katilimciId: A, durum: "attended" },
        { katilimciId: B, durum: "online" },
      ],
    });
  });

  it.each([
    ["seçim yok", { etkinlik_id: "12" }],
    ["etkinlik yok", { [`durum:${A}`]: "attended" }],
    ["etkinlik sayı değil", { etkinlik_id: "x", [`durum:${A}`]: "attended" }],
    ["bilinmeyen durum", { etkinlik_id: "12", [`durum:${A}`]: "geldi" }],
    ["kimlik UUID değil", { etkinlik_id: "12", "durum:abc": "attended" }],
  ])("%s → geçersiz", (_, alanlar) => {
    expect(formuCoz(form(alanlar))).toBeNull();
  });

  it("aynı kişi iki kez gelirse geçersiz", () => {
    const f = form({ etkinlik_id: "12", [`durum:${A}`]: "attended" });
    f.append(`durum:${A}`, "absent");
    expect(formuCoz(f)).toBeNull();
  });
});

describe("katilimiKaydet", () => {
  it("rolü olmayan ya da oturumu olmayan hiçbir şey yazamaz", async () => {
    const { depo, yazilan } = sahteDepo();
    const f = form({ etkinlik_id: "12", [`durum:${A}`]: "attended" });
    expect(await katilimiKaydet({ oturum: null, form: f, depo })).toEqual({
      durum: "yetkisiz",
      kod: 401,
    });
    expect(await katilimiKaydet({ oturum: ROLSUZ, form: f, depo })).toEqual({
      durum: "yetkisiz",
      kod: 403,
    });
    expect(yazilan).toEqual([]);
  });

  it("seçimleri ekran giriş yoluyla, etkinliğin gününe ve girene bağlı yazar", async () => {
    const { depo, yazilan } = sahteDepo();
    const sonuc = await katilimiKaydet({
      oturum: DIREKTOR,
      form: form({
        etkinlik_id: "12",
        [`durum:${A}`]: "attended",
        [`durum:${B}`]: "excused",
      }),
      depo,
      simdi: SIMDI,
    });
    expect(sonuc).toEqual({
      durum: "kaydedildi",
      kaydedilenSayisi: 2,
      degismeyenSayisi: 0,
    });
    expect(yazilan).toEqual([
      [
        {
          participant_id: A,
          event_id: 12,
          program_day: "2026-12-01",
          status: "attended",
          entry_method: "screen",
          schema_version: "1",
          entered_by: "u-direktor",
          source_updated_at: "2026-12-06T09:00:00.000Z",
          is_active: true,
        },
        expect.objectContaining({ participant_id: B, status: "excused" }),
      ],
    ]);
  });

  it("program günü etkinliğin Türkiye saatine göre gününden alınır", async () => {
    const { depo, yazilan } = sahteDepo();
    await katilimiKaydet({
      oturum: DIREKTOR,
      form: form({ etkinlik_id: "14", [`durum:${A}`]: "online" }),
      depo,
    });
    expect(yazilan[0]?.[0]?.program_day).toBe("2026-12-02");
  });

  it("yeniden kaydetmede yalnız değişen ve pasif kayıtları yazar", async () => {
    const { depo, yazilan } = sahteDepo({
      kayitlar: [
        { katilimciId: A, ad: "Can Demir", durum: "attended", aktif: true },
        { katilimciId: B, ad: "Şule Yılmaz", durum: "absent", aktif: false },
        { katilimciId: C, ad: "Ece Kaya", durum: "online", aktif: true },
      ],
    });
    const sonuc = await katilimiKaydet({
      oturum: DIREKTOR,
      form: form({
        etkinlik_id: "12",
        [`durum:${A}`]: "attended",
        [`durum:${B}`]: "absent",
        [`durum:${C}`]: "absent",
      }),
      depo,
    });
    expect(sonuc).toEqual({
      durum: "kaydedildi",
      kaydedilenSayisi: 2,
      degismeyenSayisi: 1,
    });
    expect(yazilan[0]?.map((k) => [k.participant_id, k.status])).toEqual([
      [B, "absent"],
      [C, "absent"],
    ]);
  });

  it("hiçbiri değişmediyse yazmaz", async () => {
    const { depo, yazilan } = sahteDepo({
      kayitlar: [
        { katilimciId: A, ad: "Can Demir", durum: "attended", aktif: true },
      ],
    });
    const sonuc = await katilimiKaydet({
      oturum: DIREKTOR,
      form: form({ etkinlik_id: "12", [`durum:${A}`]: "attended" }),
      depo,
    });
    expect(sonuc).toEqual({
      durum: "kaydedildi",
      kaydedilenSayisi: 0,
      degismeyenSayisi: 1,
    });
    expect(yazilan).toEqual([]);
  });

  it("listede olmayan katılımcı gelirse hiçbir şey yazmaz", async () => {
    const { depo, yazilan } = sahteDepo();
    const sonuc = await katilimiKaydet({
      oturum: DIREKTOR,
      form: form({
        etkinlik_id: "12",
        [`durum:${A}`]: "attended",
        [`durum:${YABANCI}`]: "attended",
      }),
      depo,
    });
    expect(sonuc).toMatchObject({ durum: "hata" });
    expect(yazilan).toEqual([]);
  });

  it("etkinlik yoksa hata döner", async () => {
    const { depo, yazilan } = sahteDepo();
    expect(
      await katilimiKaydet({
        oturum: DIREKTOR,
        form: form({ etkinlik_id: "99", [`durum:${A}`]: "attended" }),
        depo,
      }),
    ).toEqual({ durum: "hata", mesaj: "Etkinlik bulunamadı." });
    expect(yazilan).toEqual([]);
  });

  it("geçersiz form ve yazma hatası kullanıcıya mesajla döner", async () => {
    expect(
      await katilimiKaydet({
        oturum: DIREKTOR,
        form: form({ etkinlik_id: "12" }),
        depo: sahteDepo().depo,
      }),
    ).toMatchObject({ durum: "hata" });
    expect(
      await katilimiKaydet({
        oturum: DIREKTOR,
        form: form({ etkinlik_id: "12", [`durum:${A}`]: "attended" }),
        depo: sahteDepo({ yazmaHatasi: true }).depo,
      }),
    ).toMatchObject({ durum: "hata" });
  });
});
