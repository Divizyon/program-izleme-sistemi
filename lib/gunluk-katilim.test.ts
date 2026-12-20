import { describe, expect, it, vi } from "vitest";

import { bireyselEtkinlikDevami } from "./devam";
import {
  durumAdi,
  ESLESMEYEN_NEDENI,
  etkinlikleriCikar,
  eksikEtkinlikleriEkle,
  katilimcilarlaEslestir,
  katilimiOku,
  OKUMA_HATASI_MESAJI,
  satirlariDogrula,
  type KatilimOkumaBagimliliklari,
} from "./gunluk-katilim";

const ALI = "11111111-1111-4111-8111-111111111111";
const AYSE = "22222222-2222-4222-8222-222222222222";
const YABANCI = "33333333-3333-4333-8333-333333333333";

function satir(ek: Record<string, unknown> = {}) {
  return {
    event_id: 7,
    event_title: "Program günü",
    event_kind: "program_gunu",
    event_date: "2026-12-07",
    event_starts_at: "2026-12-07T06:00:00+00:00",
    event_ends_at: "2026-12-07T14:00:00+00:00",
    user_id: ALI,
    status: "attended",
    source: "qr",
    checked_in_at: "2026-12-07T06:10:00+00:00",
    ...ek,
  };
}

describe("satirlariDogrula", () => {
  it("dört durumu kabul eder; Katılmadı satırında kaynak boş olabilir", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir(),
      satir({ status: "online", source: "manual", checked_in_at: null }),
      satir({ status: "excused", source: "manual" }),
      satir({ status: "absent", source: null, checked_in_at: null }),
    ]);
    expect(hatalar).toEqual([]);
    expect(satirlar.map((s) => s.status)).toEqual([
      "attended",
      "online",
      "excused",
      "absent",
    ]);
    expect(satirlar[3].source).toBeUndefined();
  });

  it("etkinlik kimliğini metne çevirir (bigint metin de gelebilir)", () => {
    const { satirlar } = satirlariDogrula([satir(), satir({ event_id: "42" })]);
    expect(satirlar.map((s) => s.event_id)).toEqual(["7", "42"]);
  });

  it("geçersiz durum E04 ile rapora girer, diğer satırlar okunur", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir({ status: "late" }),
      satir({ user_id: AYSE }),
    ]);
    expect(satirlar).toHaveLength(1);
    expect(satirlar[0].user_id).toBe(AYSE);
    expect(hatalar).toEqual([
      { sira: 1, alan: "status", kod: "E04", mesaj: "İzin verilmeyen değer" },
    ]);
  });

  it("büyük/küçük harf farkı da geçersiz durum sayılır", () => {
    const { hatalar } = satirlariDogrula([satir({ status: "Attended" })]);
    expect(hatalar.map((h) => h.kod)).toEqual(["E04"]);
  });

  it("zorunlu alanı eksik satır E01, biçimi hatalı satır E02 alır; bütün hatalar birlikte", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir({ user_id: null, status: undefined }),
      satir({ event_id: "abc", event_date: "07.12.2026" }),
      satir({ event_date: "2026-02-30" }),
    ]);
    expect(satirlar).toEqual([]);
    expect(hatalar.map((h) => [h.sira, h.alan, h.kod])).toEqual([
      [1, "user_id", "E01"],
      [1, "status", "E01"],
      [2, "event_id", "E02"],
      [2, "event_date", "E02"],
      [3, "event_date", "E03"],
    ]);
  });

  it("nesne olmayan satır E02 alır", () => {
    const { hatalar } = satirlariDogrula(["bozuk"]);
    expect(hatalar).toEqual([
      { sira: 1, alan: "", kod: "E02", mesaj: "Alanın biçimi hatalı" },
    ]);
  });
});

describe("durumAdi", () => {
  it("kodları ekrandaki adlara çevirir", () => {
    expect(
      (["attended", "absent", "excused", "online"] as const).map(durumAdi),
    ).toEqual(["Katıldı", "Katılmadı", "Mazeretli", "Online"]);
  });
});

describe("katilimcilarlaEslestir", () => {
  it("ortak listede olmayan kişi sayılmaz ve bir kez eşleşmeyen kayıt olur", () => {
    const { satirlar } = satirlariDogrula([
      satir(),
      satir({ user_id: YABANCI }),
      satir({ event_id: 8, user_id: YABANCI, status: "absent" }),
    ]);
    const { kayitlar, eslesmeyenler } = katilimcilarlaEslestir(
      satirlar,
      new Set([ALI]),
    );
    expect(kayitlar).toEqual([
      { katilimciId: ALI, etkinlikId: "7", durum: "attended" },
      { katilimciId: null, etkinlikId: "7", durum: "attended" },
      { katilimciId: null, etkinlikId: "8", durum: "absent" },
    ]);
    expect(eslesmeyenler).toEqual([
      {
        kaynak: "gunluk",
        kaynakKayitKimligi: YABANCI,
        alan: "participant",
        neden: ESLESMEYEN_NEDENI,
      },
    ]);
    // unmatched_records kısıtlarındaki değerler (divizyon-veri, T-17.1).
    expect(ESLESMEYEN_NEDENI).toBe("no_match");
  });
});

describe("etkinlikleriCikar", () => {
  it("etkinlikleri tekil, gün sırasıyla ve senkronu başarılı olarak verir", () => {
    const { satirlar } = satirlariDogrula([
      satir({ event_id: 9, event_date: "2026-12-08", event_kind: "ders" }),
      satir(),
      satir({ user_id: AYSE }),
    ]);
    expect(etkinlikleriCikar(satirlar)).toEqual([
      {
        id: "7",
        gun: "2026-12-07",
        senkronBasarili: true,
        baslik: "Program günü",
        tur: "program_gunu",
        baslangic: "2026-12-07T06:00:00+00:00",
        bitis: "2026-12-07T14:00:00+00:00",
      },
      {
        id: "9",
        gun: "2026-12-08",
        senkronBasarili: true,
        baslik: "Program günü",
        tur: "ders",
        baslangic: "2026-12-07T06:00:00+00:00",
        bitis: "2026-12-07T14:00:00+00:00",
      },
    ]);
  });

  it("türü ya da bitişi eksik etkinlik atlanmaz; eksik alan null kalır (T10.1)", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir({ event_kind: null, event_ends_at: null, squad_id: 12 }),
    ]);
    expect(hatalar).toEqual([]);
    expect(satirlar[0].squad_id).toBe("12");
    expect(etkinlikleriCikar(satirlar)[0]).toMatchObject({
      tur: null,
      bitis: null,
    });
  });

  it("çıkan etkinlik ve kayıtlar devam kuralına doğrudan girer (Online katıldı, Mazeretli katılmadı)", () => {
    const { satirlar } = satirlariDogrula([
      satir({ event_id: 1, event_date: "2026-12-01", status: "attended" }),
      satir({ event_id: 2, event_date: "2026-12-02", status: "online" }),
      satir({ event_id: 3, event_date: "2026-12-03", status: "excused" }),
      satir({ event_id: 4, event_date: "2026-12-04", status: "absent" }),
    ]);
    const { kayitlar } = katilimcilarlaEslestir(satirlar, new Set([ALI]));
    const sonuc = bireyselEtkinlikDevami(ALI, "2026-12-01", {
      etkinlikler: etkinlikleriCikar(satirlar),
      kayitlar,
      bugun: "2026-12-08",
    });
    expect(sonuc.katildi).toBe(2);
    expect(sonuc.payda).toBe(4);
    expect(sonuc.oran).toBe(50);
  });
});

function bagimliliklar(
  ek: Partial<KatilimOkumaBagimliliklari> = {},
): KatilimOkumaBagimliliklari {
  return {
    izinVar: vi.fn(async () => true),
    oku: vi.fn(async () => [satir()]),
    ortakKatilimcilar: vi.fn(async () => new Set([ALI])),
    eslesmeyenleriYaz: vi.fn(async () => {}),
    logYaz: vi.fn(async () => {}),
    simdi: () => new Date("2026-12-08T09:00:00Z"),
    ...ek,
  };
}

describe("katilimiOku", () => {
  it("izni olmayan kullanıcı için görünüme gitmez", async () => {
    const b = bagimliliklar({ izinVar: vi.fn(async () => false) });
    expect(await katilimiOku(b)).toEqual({ durum: "yetkisiz" });
    expect(b.oku).not.toHaveBeenCalled();
  });

  it("görünüm henüz yoksa ekranı kırmadan gorunum_yok döner", async () => {
    const b = bagimliliklar({ oku: vi.fn(async () => null) });
    expect(await katilimiOku(b)).toEqual({ durum: "gorunum_yok" });
    expect(b.logYaz).not.toHaveBeenCalled();
  });

  it("okuma başarısız olursa hata mesajı döner", async () => {
    const b = bagimliliklar({
      oku: vi.fn(async () => {
        throw new Error("bağlantı koptu");
      }),
    });
    expect(await katilimiOku(b)).toEqual({
      durum: "hata",
      mesaj: OKUMA_HATASI_MESAJI,
    });
    // Başarısız okuma da log'a nedeniyle yazılır (T-13.1).
    expect(b.logYaz).toHaveBeenCalledTimes(1);
    expect(b.logYaz).toHaveBeenCalledWith(
      expect.objectContaining({
        sonuc: "failed",
        islenen: 0,
        reddedilen: 0,
        hatalar: [{ kod: "OKUMA", asama: "okuma", neden: "bağlantı koptu" }],
      }),
    );
  });

  it("log yazılamaması okumayı durdurmaz (T-13.1)", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const b = bagimliliklar({
        logYaz: vi.fn(async () => {
          throw new Error("Aktarım log'u yazılamadı: x");
        }),
      });
      expect((await katilimiOku(b)).durum).toBe("tamam");
    } finally {
      log.mockRestore();
    }
  });

  it("izin sorgusu hata verirse de hata döner", async () => {
    const b = bagimliliklar({
      izinVar: vi.fn(async () => {
        throw new Error("x");
      }),
    });
    expect((await katilimiOku(b)).durum).toBe("hata");
    expect(b.oku).not.toHaveBeenCalled();
  });

  it("okuma hatası log'a yalnızca aşama, kod ve mesajla yazılır", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const hata = Object.assign(new Error("görünüm okunamadı"), {
        code: "PGRST301",
      });
      await katilimiOku(
        bagimliliklar({
          oku: vi.fn(async () => {
            throw hata;
          }),
        }),
      );
      expect(log).toHaveBeenCalledTimes(1);
      const [baslik, ayrinti] = log.mock.calls[0]!;
      expect(baslik).toBe("[gunluk-katilim] okuma hatası");
      expect(ayrinti).toEqual({
        asama: "okuma",
        kod: "PGRST301",
        mesaj: "görünüm okunamadı",
      });

      log.mockClear();
      await katilimiOku(
        bagimliliklar({
          izinVar: vi.fn(async () => {
            throw new Error("izin yok");
          }),
        }),
      );
      expect(log.mock.calls[0]![1]).toEqual({
        asama: "izin",
        kod: null,
        mesaj: "izin yok",
      });
    } finally {
      log.mockRestore();
    }
  });

  it("geçersiz satırı raporlar, eşleşmeyeni yazar, okumayı kısmi başarılı loglar", async () => {
    const b = bagimliliklar({
      oku: vi.fn(async () => [
        satir(),
        satir({ status: "geldi" }),
        satir({ user_id: YABANCI }),
      ]),
    });
    const sonuc = await katilimiOku(b);
    expect(sonuc.durum).toBe("tamam");
    if (sonuc.durum !== "tamam") return;
    expect(sonuc.kayitlar).toHaveLength(2);
    expect(sonuc.hatalar.map((h) => [h.sira, h.kod])).toEqual([[2, "E04"]]);
    expect(sonuc.eslesmeyenSayisi).toBe(1);
    expect(b.ortakKatilimcilar).toHaveBeenCalledWith([ALI, YABANCI]);
    expect(b.eslesmeyenleriYaz).toHaveBeenCalledWith([
      expect.objectContaining({ kaynakKayitKimligi: YABANCI }),
    ]);
    expect(b.logYaz).toHaveBeenCalledWith(
      expect.objectContaining({
        sonuc: "partial",
        islenen: 2,
        reddedilen: 1,
      }),
    );
  });

  it("bütün satırlar geçerliyse başarılı, hiçbiri geçerli değilse başarısız loglar", async () => {
    const iyi = bagimliliklar();
    await katilimiOku(iyi);
    expect(iyi.logYaz).toHaveBeenCalledWith(
      expect.objectContaining({ sonuc: "success", reddedilen: 0 }),
    );
    expect(iyi.eslesmeyenleriYaz).not.toHaveBeenCalled();

    const kotu = bagimliliklar({
      oku: vi.fn(async () => [satir({ status: "x" })]),
    });
    await katilimiOku(kotu);
    expect(kotu.logYaz).toHaveBeenCalledWith(
      expect.objectContaining({ sonuc: "failed", islenen: 0, reddedilen: 1 }),
    );
  });
});

// divizyon-veri'deki izleme.unmatched_records check kısıtları (dev'de
// doğrulandı, 8 Aralık 2026). Kısıta uymayan değer record_unmatched'te hata
// verir ve bütün katılım okuması "hata" döner.
const KISIT = {
  source: ["gunluk", "degerlendirme", "marketplace", "clickup"],
  field: ["participant", "team", "sprint"],
  reason: ["no_match", "multiple_candidates"],
};

describe("eşleşmeyen kayıt unmatched_records kısıtlarına uyuyor", () => {
  it("katilimiOku'nun yazdığı her kayıt kısıttaki değerlerden", async () => {
    const b = bagimliliklar({
      oku: vi.fn(async () => [
        satir({ user_id: YABANCI }),
        satir({ user_id: YABANCI, event_id: 8 }),
      ]),
    });
    expect((await katilimiOku(b)).durum).toBe("tamam");
    const yazilan = vi
      .mocked(b.eslesmeyenleriYaz)
      .mock.calls.flatMap(([kayitlar]) => kayitlar);
    // Kişi başına bir kayıt.
    expect(yazilan).toHaveLength(1);
    for (const k of yazilan) {
      expect(KISIT.source).toContain(k.kaynak);
      expect(KISIT.field).toContain(k.alan);
      expect(KISIT.reason).toContain(k.neden);
      // Günlük kişisi ClickUp kaynağıyla yazılmıyor (no_clickup_person).
      expect(k.kaynak).not.toBe("clickup");
    }
  });
});

describe("eksikEtkinlikleriEkle", () => {
  const var_ = {
    id: "1",
    gun: "2026-12-18",
    senkronBasarili: true,
    baslik: "Program günü",
    tur: "program_gunu",
    baslangic: "2026-12-18T06:30:00Z",
    bitis: null,
  };
  const olay = (id: number, starts_at: string) => ({
    id,
    title: `E${id}`,
    kind: "ders",
    starts_at,
    ends_at: null,
  });
  it("görünümde olmayan geçmiş ve gelecek etkinlikler katılım kaydı yok olarak eklenir", () => {
    const sonuc = eksikEtkinlikleriEkle(
      [var_],
      [
        olay(1, "2026-12-25T07:00:00Z"),
        olay(13, "2026-12-19T16:00:00Z"),
        olay(3, "2026-12-22T21:30:00Z"),
      ],
    );
    // 3: 22 Aralık 21:30 UTC = 23 Aralık Türkiye günü; 1 görünümde var, eklenmez.
    expect(sonuc.map((e) => [e.id, e.gun, e.katilimKaydiYok ?? false])).toEqual(
      [
        ["1", "2026-12-18", false],
        ["13", "2026-12-19", true],
        ["3", "2026-12-23", true],
      ],
    );
  });
});
