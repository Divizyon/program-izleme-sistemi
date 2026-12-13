import { describe, expect, it, vi } from "vitest";

import {
  aktifligiHesapla,
  girdiSayilariniHesapla,
  gunlukAktifliginiOku,
  kisiVerisiniSuz,
  OKUMA_HATASI_MESAJI,
  programGunleriniSec,
  programTakvimiKontrolu,
  satirlariDogrula,
  type AktiflikOkumaBagimliliklari,
} from "./gunluk-aktiflik";

const ALI = "11111111-1111-4111-8111-111111111111";
const AYSE = "22222222-2222-4222-8222-222222222222";
const YABANCI = "33333333-3333-4333-8333-333333333333";

// 2026-12-09 12:00 Türkiye saati
const SIMDI = new Date("2026-12-09T09:00:00.000Z");
const BUGUN = "2026-12-09";
const TAKVIM = new Set([
  "2026-12-07",
  "2026-12-08",
  "2026-12-09",
  "2026-12-10",
]);

function satir(ek: Record<string, unknown> = {}) {
  return {
    user_id: ALI,
    entry_day: "2026-12-08",
    created_at: "2026-12-08T10:00:00+00:00",
    ...ek,
  };
}

describe("satirlariDogrula", () => {
  it("takvimdeki güne ait kaydı program gününe bağlar", () => {
    const { kayitlar, hatalar } = satirlariDogrula([satir()], TAKVIM, BUGUN);
    expect(hatalar).toEqual([]);
    expect(kayitlar).toEqual([{ kullaniciId: ALI, gun: "2026-12-08" }]);
  });

  it("takvim dışındaki gün E12 ile hata raporuna girer ve hesaba girmez", () => {
    const { kayitlar, hatalar } = satirlariDogrula(
      [satir({ entry_day: "2026-12-06" })],
      TAKVIM,
      BUGUN,
    );
    expect(kayitlar).toEqual([]);
    expect(hatalar).toEqual([
      expect.objectContaining({ alan: "entry_day", kod: "E12", sira: 1 }),
    ]);
  });

  it("gelecek tarihli kayıt E13 ile hata raporuna girer ve hesaba girmez", () => {
    const { kayitlar, hatalar } = satirlariDogrula(
      [satir({ entry_day: "2026-12-10" })],
      TAKVIM,
      BUGUN,
    );
    expect(kayitlar).toEqual([]);
    expect(hatalar).toEqual([
      expect.objectContaining({ alan: "entry_day", kod: "E13", sira: 1 }),
    ]);
  });

  it("bugünün kaydı gelecek sayılmaz", () => {
    const { kayitlar, hatalar } = satirlariDogrula(
      [satir({ entry_day: BUGUN })],
      TAKVIM,
      BUGUN,
    );
    expect(hatalar).toEqual([]);
    expect(kayitlar).toHaveLength(1);
  });

  it("zorunlu alanı eksik kayıt E01 alır, diğer kayıtlar hesaplanır", () => {
    const { kayitlar, hatalar } = satirlariDogrula(
      [
        satir({ user_id: null }),
        satir({ user_id: "  " }),
        satir({ entry_day: undefined }),
        satir({ created_at: null }),
        satir({ user_id: AYSE }),
      ],
      TAKVIM,
      BUGUN,
    );
    expect(kayitlar).toEqual([{ kullaniciId: AYSE, gun: "2026-12-08" }]);
    expect(hatalar.map((h) => [h.sira, h.alan, h.kod])).toEqual([
      [1, "user_id", "E01"],
      [2, "user_id", "E01"],
      [3, "entry_day", "E01"],
      [4, "created_at", "E01"],
    ]);
  });

  it("biçimi hatalı kimlik E02, takvimde olmayan tarih E03 alır", () => {
    const { hatalar } = satirlariDogrula(
      [satir({ user_id: "123" }), satir({ entry_day: "2026-02-30" })],
      TAKVIM,
      BUGUN,
    );
    expect(hatalar.map((h) => [h.sira, h.kod])).toEqual([
      [1, "E02"],
      [2, "E03"],
    ]);
  });

  it("satırdaki başka alanları (kayıt içeriği) taşımaz", () => {
    const { kayitlar } = satirlariDogrula(
      [satir({ body: "gizli metin", tckn: "11111111110" })],
      TAKVIM,
      BUGUN,
    );
    expect(kayitlar).toEqual([{ kullaniciId: ALI, gun: "2026-12-08" }]);
    expect(JSON.stringify(kayitlar)).not.toContain("gizli");
  });
});

describe("programGunleriniSec", () => {
  // Gerçek takvim: 19 Kasım–3 Aralık ve 4–18 Aralık (bitişik zincir).
  // Seed iterasyonu gerçek iterasyonla aynı gün başlar, erken biter (#145);
  // zincire bitişik değil.
  const ITERASYONLAR = [
    {
      id: 1,
      name: "İterasyon 1",
      starts_on: "2026-11-19",
      ends_on: "2026-12-03",
    },
    {
      id: 2,
      name: "İterasyon 2",
      starts_on: "2026-12-04",
      ends_on: "2026-12-18",
    },
    { id: 9, name: "Seed", starts_on: "2026-12-04", ends_on: "2026-12-10" },
  ];
  const BUGUN = "2026-12-09";

  it("seed iterasyonundaki gün program günü değil", () => {
    const gunler = programGunleriniSec(
      ITERASYONLAR,
      [
        { id: 1, iteration_id: 1, starts_at: "2026-11-26T15:00:00+00:00" },
        { id: 2, iteration_id: 2, starts_at: "2026-12-08T15:00:00+00:00" },
        { id: 3, iteration_id: 9, starts_at: "2026-12-07T15:00:00+00:00" },
      ],
      BUGUN,
    );
    expect([...gunler].sort()).toEqual(["2026-11-26", "2026-12-08"]);
  });

  it("iterasyonsuz etkinliğin günü program günü değil", () => {
    const gunler = programGunleriniSec(
      ITERASYONLAR,
      [
        { id: 1, iteration_id: 2, starts_at: "2026-12-08T15:00:00+00:00" },
        { id: 2, iteration_id: null, starts_at: "2026-12-05T15:00:00+00:00" },
      ],
      BUGUN,
    );
    expect([...gunler]).toEqual(["2026-12-08"]);
  });

  it("etkinliğin günü Türkiye saatine göre alınır", () => {
    // 4 Aralık 22:30 UTC = 5 Aralık 01:30 Türkiye saati
    const gunler = programGunleriniSec(
      ITERASYONLAR,
      [{ id: 1, iteration_id: 2, starts_at: "2026-12-04T22:30:00+00:00" }],
      BUGUN,
    );
    expect([...gunler]).toEqual(["2026-12-05"]);
  });

  it("program yoksa program günü de yok", () => {
    expect(
      programGunleriniSec(
        [],
        [{ id: 1, iteration_id: null, starts_at: "2026-12-08T15:00:00+00:00" }],
        BUGUN,
      ).size,
    ).toBe(0);
  });
});

describe("programTakvimiKontrolu", () => {
  it("takvimde olmayan gelecek gün iki kodu birlikte alır", () => {
    expect(
      programTakvimiKontrolu("2026-12-20", TAKVIM, BUGUN).map((h) => h.kod),
    ).toEqual(["E12", "E13"]);
  });
});

describe("aktifligiHesapla", () => {
  const ortak = new Set([ALI, AYSE]);

  it("aynı kişinin aynı gündeki iki kaydı bir kez sayılır", () => {
    const hesap = aktifligiHesapla(
      [
        { kullaniciId: ALI, gun: "2026-12-08" },
        { kullaniciId: ALI, gun: "2026-12-08" },
      ],
      ortak,
    );
    expect(hesap.gunler).toEqual([{ gun: "2026-12-08", aktifKisiSayisi: 1 }]);
    expect(hesap.kisiler[0]!.gunler).toEqual(["2026-12-08"]);
  });

  it("o gün kaydı olmayan kişi o gün aktif sayılmaz", () => {
    const hesap = aktifligiHesapla(
      [
        { kullaniciId: ALI, gun: "2026-12-07" },
        { kullaniciId: ALI, gun: "2026-12-08" },
        { kullaniciId: AYSE, gun: "2026-12-08" },
      ],
      ortak,
    );
    expect(hesap.gunler).toEqual([
      { gun: "2026-12-07", aktifKisiSayisi: 1 },
      { gun: "2026-12-08", aktifKisiSayisi: 2 },
    ]);
    expect(hesap.kisiler.find((k) => k.kullaniciId === AYSE)!.gunler).toEqual([
      "2026-12-08",
    ]);
  });

  it("günün aktif kişi sayısı, o gün aktif sayılan kişi sayısına eşittir", () => {
    const hesap = aktifligiHesapla(
      [
        { kullaniciId: ALI, gun: "2026-12-08" },
        { kullaniciId: AYSE, gun: "2026-12-08" },
        { kullaniciId: YABANCI, gun: "2026-12-08" },
      ],
      ortak,
    );
    const gun = hesap.gunler[0]!;
    const buGunAktifOlanlar = hesap.kisiler.filter((k) =>
      k.gunler.includes(gun.gun),
    );
    expect(gun.aktifKisiSayisi).toBe(buGunAktifOlanlar.length);
  });

  it("ortak listede olmayan kimlik atılmaz: hesaba girer ve eşleşmeyen döner", () => {
    const hesap = aktifligiHesapla(
      [
        { kullaniciId: YABANCI, gun: "2026-12-08" },
        { kullaniciId: YABANCI, gun: "2026-12-09" },
        { kullaniciId: ALI, gun: "2026-12-08" },
      ],
      ortak,
    );
    expect(hesap.gunler).toEqual([
      { gun: "2026-12-08", aktifKisiSayisi: 2 },
      { gun: "2026-12-09", aktifKisiSayisi: 1 },
    ]);
    expect(hesap.kisiler.find((k) => k.kullaniciId === YABANCI)!.eslesti).toBe(
      false,
    );
    // Kişi başına bir kez, iki günü olsa da.
    expect(hesap.eslesmeyenler).toEqual([
      {
        kaynak: "gunluk",
        kaynakKayitKimligi: YABANCI,
        alan: "participant",
        neden: "no_match",
      },
    ]);
  });

  it("kayıt yoksa boş sonuç döner", () => {
    expect(aktifligiHesapla([], ortak)).toEqual({
      gunler: [],
      kisiler: [],
      eslesmeyenler: [],
    });
  });
});

describe("kisiVerisiniSuz", () => {
  const hesap = aktifligiHesapla(
    [{ kullaniciId: ALI, gun: "2026-12-08" }],
    new Set([ALI]),
  );

  it("yetkisiz role yalnızca günlük sayılar gider, kimlik gitmez", () => {
    const sonuc = kisiVerisiniSuz(hesap, false);
    expect(sonuc.gunler).toEqual([{ gun: "2026-12-08", aktifKisiSayisi: 1 }]);
    expect(sonuc.kisiler).toEqual([]);
    expect(JSON.stringify(sonuc)).not.toContain(ALI);
  });

  it("yetkili rol kişi düzeyi veriyi de alır", () => {
    expect(kisiVerisiniSuz(hesap, true).kisiler).toHaveLength(1);
  });
});

function bagimliliklar(
  ek: Partial<AktiflikOkumaBagimliliklari> = {},
): AktiflikOkumaBagimliliklari {
  return {
    izinVar: vi.fn(async () => true),
    kisiGorebilir: vi.fn(async () => true),
    oku: vi.fn(async () => [
      satir(),
      satir({ user_id: AYSE }),
      satir({ user_id: YABANCI, entry_day: "2026-12-09" }),
    ]),
    programGunleri: vi.fn(async (_bugun: string) => TAKVIM),
    ortakKatilimcilar: vi.fn(async () => new Set([ALI, AYSE])),
    eslesmeyenleriYaz: vi.fn(async () => {}),
    acikEslesmeyenler: vi.fn(async (): Promise<readonly string[]> => []),
    eslesenleriIsaretle: vi.fn(async () => {}),
    logYaz: vi.fn(async () => {}),
    simdi: () => SIMDI,
    ...ek,
  };
}

describe("gunlukAktifliginiOku", () => {
  it("izni olmayan kullanıcı için görünüme gitmez", async () => {
    const b = bagimliliklar({ izinVar: vi.fn(async () => false) });
    expect(await gunlukAktifliginiOku(b)).toEqual({ durum: "yetkisiz" });
    expect(b.oku).not.toHaveBeenCalled();
    expect(b.logYaz).not.toHaveBeenCalled();
  });

  it("program günlerini okumanın Türkiye günüyle ister", async () => {
    const b = bagimliliklar();
    await gunlukAktifliginiOku(b);
    expect(b.programGunleri).toHaveBeenCalledWith("2026-12-09");
  });

  it("görünüm henüz yoksa ekranı kırmadan gorunum_yok döner", async () => {
    const b = bagimliliklar({ oku: vi.fn(async () => null) });
    expect(await gunlukAktifliginiOku(b)).toEqual({ durum: "gorunum_yok" });
    expect(b.logYaz).not.toHaveBeenCalled();
  });

  it("aktifliği hesaplar, eşleşmeyeni yazar ve log satırı bırakır", async () => {
    const b = bagimliliklar();
    const sonuc = await gunlukAktifliginiOku(b);
    expect(sonuc).toMatchObject({
      durum: "tamam",
      gunler: [
        { gun: "2026-12-08", aktifKisiSayisi: 2 },
        { gun: "2026-12-09", aktifKisiSayisi: 1 },
      ],
      eslesmeyenSayisi: 1,
      hatalar: [],
    });
    expect(b.eslesmeyenleriYaz).toHaveBeenCalledWith([
      expect.objectContaining({ kaynakKayitKimligi: YABANCI }),
    ]);
    expect(b.logYaz).toHaveBeenCalledTimes(1);
    expect(b.logYaz).toHaveBeenCalledWith(
      expect.objectContaining({
        sonuc: "success",
        islenen: 3,
        reddedilen: 0,
        baslangic: SIMDI,
      }),
    );
  });

  it("sonradan ortak listede bulunan kişinin açık eşleşmeyen kaydını kapatır", async () => {
    const b = bagimliliklar({
      // AYSE önceki okumada eşleşmemişti; YABANCI hâlâ listede yok.
      acikEslesmeyenler: vi.fn(async () => [AYSE, YABANCI]),
    });
    await gunlukAktifliginiOku(b);
    expect(b.eslesenleriIsaretle).toHaveBeenCalledWith([AYSE]);
  });

  it("kapanacak eşleşmeyen kayıt yoksa işaretleme çağrılmaz", async () => {
    const b = bagimliliklar({
      acikEslesmeyenler: vi.fn(async () => [YABANCI]),
    });
    await gunlukAktifliginiOku(b);
    expect(b.eslesenleriIsaretle).not.toHaveBeenCalled();
  });

  it("hatalı satırlar log'da reddedilen olarak sayılır; program dışı girdi işlenir", async () => {
    const b = bagimliliklar({
      oku: vi.fn(async () => [
        satir(),
        satir({ user_id: null }),
        satir({ entry_day: "2026-12-30" }),
        satir({ entry_day: "2026-12-06" }),
      ]),
    });
    const sonuc = await gunlukAktifliginiOku(b);
    expect(sonuc).toMatchObject({
      durum: "tamam",
      gunler: [{ gun: "2026-12-08", aktifKisiSayisi: 1 }],
    });
    expect(b.logYaz).toHaveBeenCalledWith(
      // Eksik alan ve gelecek tarih reddedilir; 6 Aralık (program dışı) E12
      // ile raporlanır ama girdi sayısına girdiği için işlenmiş sayılır (T-2.4).
      expect.objectContaining({ sonuc: "partial", islenen: 2, reddedilen: 2 }),
    );
  });

  it("tüm satırlar hatalıysa log sonucu failed olur", async () => {
    const b = bagimliliklar({
      oku: vi.fn(async () => [satir({ user_id: null })]),
    });
    await gunlukAktifliginiOku(b);
    expect(b.logYaz).toHaveBeenCalledWith(
      expect.objectContaining({ sonuc: "failed", islenen: 0, reddedilen: 1 }),
    );
  });

  it("Günlük'te silinen kayıt bir sonraki okumada hesaptan düşer", async () => {
    let satirlar = [satir(), satir({ user_id: AYSE })];
    const b = bagimliliklar({ oku: vi.fn(async () => satirlar) });
    const once = await gunlukAktifliginiOku(b);
    satirlar = [satir()]; // Ayşe'nin tek kaydı Günlük'te silindi
    const sonra = await gunlukAktifliginiOku(b);
    expect(once).toMatchObject({ gunler: [{ aktifKisiSayisi: 2 }] });
    expect(sonra).toMatchObject({ gunler: [{ aktifKisiSayisi: 1 }] });
  });

  it("yetkisiz role kişi düzeyi veri gönderilmez", async () => {
    const sonuc = await gunlukAktifliginiOku(
      bagimliliklar({ kisiGorebilir: vi.fn(async () => false) }),
    );
    expect(sonuc).toMatchObject({ durum: "tamam", kisiler: [] });
    expect(JSON.stringify(sonuc)).not.toContain(ALI);
  });

  it("okuma başarısız olursa hata mesajı döner, log'a başarısız ve nedeniyle yazılır (T-13.1)", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const b = bagimliliklar({
        oku: vi.fn(async () => {
          throw Object.assign(new Error("bağlantı koptu"), { code: "X1" });
        }),
      });
      expect(await gunlukAktifliginiOku(b)).toEqual({
        durum: "hata",
        mesaj: OKUMA_HATASI_MESAJI,
      });
      expect(b.logYaz).toHaveBeenCalledTimes(1);
      expect(b.logYaz).toHaveBeenCalledWith(
        expect.objectContaining({
          sonuc: "failed",
          islenen: 0,
          reddedilen: 0,
          hatalar: [
            {
              kod: "OKUMA",
              asama: "aktiflik-okuma",
              neden: "X1: bağlantı koptu",
            },
          ],
        }),
      );
      // Yalnızca aşama, kod ve mesaj; kişisel veri yok.
      expect(log).toHaveBeenCalledWith("[gunluk-katilim] okuma hatası", {
        asama: "aktiflik-okuma",
        kod: "X1",
        mesaj: "bağlantı koptu",
      });
    } finally {
      log.mockRestore();
    }
  });

  it("izin ve program takvimi hataları da hata döner", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const izin = bagimliliklar({
        izinVar: vi.fn(async () => {
          throw new Error("x");
        }),
      });
      expect((await gunlukAktifliginiOku(izin)).durum).toBe("hata");
      expect(izin.oku).not.toHaveBeenCalled();

      const takvim = bagimliliklar({
        programGunleri: vi.fn(async () => {
          throw new Error("takvim");
        }),
      });
      expect((await gunlukAktifliginiOku(takvim)).durum).toBe("hata");
    } finally {
      log.mockRestore();
    }
  });
});

describe("T-2.4 · girdi sayısı ve silinen girdi", () => {
  const SILINDI = "2026-12-08T12:00:00+00:00";

  /** Okumayı çalıştırır; sonuç tamam değilse testi düşürür. */
  async function oku(satirlar: readonly unknown[], kisiGorebilir = true) {
    const b = bagimliliklar({
      oku: vi.fn(async () => satirlar),
      kisiGorebilir: vi.fn(async () => kisiGorebilir),
    });
    const sonuc = await gunlukAktifliginiOku(b);
    if (sonuc.durum !== "tamam") throw new Error(sonuc.durum);
    return { sonuc, b };
  }

  it("silinme zamanı boş ya da hiç yoksa okuma hata vermiyor", () => {
    const { kayitlar, hatalar } = satirlariDogrula(
      [satir({ deleted_at: null }), satir({ deleted_at: "" }), satir()],
      TAKVIM,
      BUGUN,
    );
    expect(hatalar).toEqual([]);
    expect(kayitlar).toHaveLength(3);
  });

  it("silinme zamanı metin değilse E02", () => {
    const { hatalar, reddedilen } = satirlariDogrula(
      [satir({ deleted_at: 42 })],
      TAKVIM,
      BUGUN,
    );
    expect(hatalar).toEqual([
      expect.objectContaining({ alan: "deleted_at", kod: "E02", sira: 1 }),
    ]);
    expect(reddedilen).toBe(1);
  });

  it("silinme zamanı dolu girdi aktifliğe ve girdi sayısına girmiyor, hata değil", () => {
    const sonuc = satirlariDogrula(
      [satir({ deleted_at: SILINDI })],
      TAKVIM,
      BUGUN,
    );
    expect(sonuc).toEqual({
      kayitlar: [],
      girdiler: [],
      hatalar: [],
      reddedilen: 0,
      silinen: 1,
    });
  });

  it("tek girdisi silinmiş katılımcı o gün aktif sayılmıyor", async () => {
    const { sonuc } = await oku([
      satir({ user_id: ALI, deleted_at: SILINDI }),
      satir({ user_id: AYSE }),
    ]);
    expect(sonuc.gunler).toEqual([{ gun: "2026-12-08", aktifKisiSayisi: 1 }]);
    expect(sonuc.kisiler.map((k) => k.kullaniciId)).toEqual([AYSE]);
  });

  it("bir girdisi silinmiş, bir girdisi duran katılımcı aktif sayılıyor", async () => {
    const { sonuc } = await oku([
      satir({ deleted_at: SILINDI }),
      satir({ created_at: "2026-12-08T15:00:00+00:00" }),
    ]);
    expect(sonuc.gunler).toEqual([{ gun: "2026-12-08", aktifKisiSayisi: 1 }]);
    expect(sonuc.girdiler).toEqual([
      {
        kullaniciId: ALI,
        gun: "2026-12-08",
        girdiSayisi: 1,
        programGunu: true,
      },
    ]);
  });

  it("üç girdisi olan katılımcının girdi sayısı 3, aktiflikte 1 kişi", async () => {
    const { sonuc } = await oku([satir(), satir(), satir()]);
    expect(sonuc.girdiler).toEqual([
      {
        kullaniciId: ALI,
        gun: "2026-12-08",
        girdiSayisi: 3,
        programGunu: true,
      },
    ]);
    expect(sonuc.gunler).toEqual([{ gun: "2026-12-08", aktifKisiSayisi: 1 }]);
  });

  it("üç girdisinden biri silinmiş katılımcının girdi sayısı 2", async () => {
    const { sonuc } = await oku([
      satir(),
      satir({ deleted_at: SILINDI }),
      satir(),
    ]);
    expect(sonuc.girdiler).toEqual([
      {
        kullaniciId: ALI,
        gun: "2026-12-08",
        girdiSayisi: 2,
        programGunu: true,
      },
    ]);
  });

  it("program dışı güne yazılan girdi sayılıyor, program dışı dönüyor, aktifliğe girmiyor", async () => {
    // 6 Aralık takvimde yok.
    const { sonuc } = await oku([
      satir({ entry_day: "2026-12-06" }),
      satir({ user_id: AYSE }),
    ]);
    expect(sonuc.girdiler).toEqual([
      {
        kullaniciId: ALI,
        gun: "2026-12-06",
        girdiSayisi: 1,
        programGunu: false,
      },
      {
        kullaniciId: AYSE,
        gun: "2026-12-08",
        girdiSayisi: 1,
        programGunu: true,
      },
    ]);
    expect(sonuc.gunler).toEqual([{ gun: "2026-12-08", aktifKisiSayisi: 1 }]);
    expect(sonuc.kisiler.map((k) => k.kullaniciId)).toEqual([AYSE]);
  });

  it("gece 23:30'da (Türkiye saatiyle) yazılan girdi o günün sayısına giriyor", async () => {
    // 8 Aralık 23:30 Türkiye = 20:30 UTC; Günlük kaydı o günün tarihiyle yazar.
    const { sonuc } = await oku([
      satir({
        entry_day: "2026-12-08",
        created_at: "2026-12-08T20:30:00+00:00",
      }),
    ]);
    expect(sonuc.girdiler).toEqual([
      {
        kullaniciId: ALI,
        gun: "2026-12-08",
        girdiSayisi: 1,
        programGunu: true,
      },
    ]);
  });

  it("gelecek tarihli girdi girdi sayısına da girmiyor", async () => {
    const { sonuc } = await oku([satir({ entry_day: "2026-12-10" })]);
    expect(sonuc.girdiler).toEqual([]);
  });

  it("girdi sayısı kişi düzeyidir; kişi verisini göremeyen role gitmez", async () => {
    const { sonuc } = await oku([satir(), satir()], false);
    expect(sonuc.girdiler).toEqual([]);
    expect(sonuc.gunler).toEqual([{ gun: "2026-12-08", aktifKisiSayisi: 1 }]);
  });

  it("yalnızca program dışı girdisi olan eşleşmeyen kişi de eşleşmeyen yazılır", async () => {
    const { b } = await oku([
      satir({ user_id: YABANCI, entry_day: "2026-12-06" }),
    ]);
    expect(b.eslesmeyenleriYaz).toHaveBeenCalledWith([
      expect.objectContaining({ kaynakKayitKimligi: YABANCI }),
    ]);
  });

  it("silinen girdiler log'da reddedilen sayılmaz", async () => {
    const { b } = await oku([satir(), satir({ deleted_at: SILINDI })]);
    expect(b.logYaz).toHaveBeenCalledWith(
      expect.objectContaining({ sonuc: "success", islenen: 1, reddedilen: 0 }),
    );
  });
});

describe("girdiSayilariniHesapla", () => {
  it("kişi ve gün başına sayar, kişi sonra gün sırasıyla döner", () => {
    expect(
      girdiSayilariniHesapla([
        { kullaniciId: AYSE, gun: "2026-12-08", programGunu: true },
        { kullaniciId: ALI, gun: "2026-12-09", programGunu: true },
        { kullaniciId: ALI, gun: "2026-12-06", programGunu: false },
        { kullaniciId: ALI, gun: "2026-12-09", programGunu: true },
      ]),
    ).toEqual([
      {
        kullaniciId: ALI,
        gun: "2026-12-06",
        girdiSayisi: 1,
        programGunu: false,
      },
      {
        kullaniciId: ALI,
        gun: "2026-12-09",
        girdiSayisi: 2,
        programGunu: true,
      },
      {
        kullaniciId: AYSE,
        gun: "2026-12-08",
        girdiSayisi: 1,
        programGunu: true,
      },
    ]);
  });
});
