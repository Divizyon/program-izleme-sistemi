import { describe, expect, it } from "vitest";

import type { IterasyonSatiri } from "@/lib/gunluk-aktiflik";
import type { KatilimAktarimLogu } from "@/lib/gunluk-katilim";
import {
  gunlukTalepleriniOku,
  TALEP_GORUNUMU,
  TALEP_OKUMA_HATASI_MESAJI,
  TALEP_SUTUNLARI,
  tureGoreSuz,
  turGrubu,
  type TalepOkumaBagimliliklari,
  type TurGrubu,
} from "@/lib/gunluk-talep";

// Bugün 12 Aralık 2026. Program: 10 ve 11 numaralı bitişik dönemler
// (20 Ekim – 18 Aralık). 1 numaralı seed dönemi zincire bitişik değil.
const SIMDI = new Date("2026-12-12T09:00:00Z");

const DONEMLER: IterasyonSatiri[] = [
  { id: 1, name: "seed", starts_on: "2026-01-01", ends_on: "2026-01-31" },
  { id: 10, name: "Dönem 1", starts_on: "2026-10-20", ends_on: "2026-11-18" },
  { id: 11, name: "Dönem 2", starts_on: "2026-11-19", ends_on: "2026-12-18" },
];

const DESTEK = "11111111-1111-4111-8111-111111111111";
const ONERI = "22222222-2222-4222-8222-222222222222";
const GECE = "33333333-3333-4333-8333-333333333333";
const DIGER = "44444444-4444-4444-8444-444444444444";
const GERI_ALINAN = "55555555-5555-4555-8555-555555555555";
const ESKI = "66666666-6666-4666-8666-666666666666";
const ERKEN = "77777777-7777-4777-8777-777777777777";

const TALEPLER = [
  // Destek; görünüme fazladan alan gelse bile taşınmamalı.
  {
    request_id: DESTEK,
    type_code: "tech_support",
    created_at: "2026-11-20T10:00:00Z",
    status: "closed",
    user_id: "88888888-8888-4888-8888-888888888888",
    first_reply_at: "2026-11-20T12:30:00Z",
  },
  // Öneri; ilk dönemde.
  {
    request_id: ONERI,
    type_code: "project_proposal",
    created_at: "2026-10-25T08:00:00Z",
    status: "open",
  },
  // Türkiye saatiyle 18 Kasım 23:30 (UTC 20:30): Dönem 1'in son günü.
  // UTC'ye göre gün alınsa da 18 Kasım; asıl sınama aşağıda (19 Kasım 00:30).
  {
    request_id: GECE,
    type_code: "venue_operations",
    created_at: "2026-11-18T20:30:00Z",
    status: "answered",
  },
  // Türkiye saatiyle 19 Kasım 00:30 (UTC 18 Kasım 21:30): Dönem 2'ye düşer.
  {
    request_id: DIGER,
    type_code: "other",
    created_at: "2026-11-18T21:30:00Z",
    status: "claimed",
  },
  // Geri alınmış: hiçbir sayıya girmez.
  {
    request_id: GERI_ALINAN,
    type_code: "tech_support",
    created_at: "2026-11-25T10:00:00Z",
    status: "cancelled",
  },
  // Seed dönemi: program dışında.
  {
    request_id: ESKI,
    type_code: "tech_support",
    created_at: "2026-01-10T10:00:00Z",
    status: "closed",
  },
  // Program başlamadan (Türkiye günüyle 19 Ekim) açılmış: alınmaz.
  {
    request_id: ERKEN,
    type_code: "other",
    created_at: "2026-10-19T20:00:00Z",
    status: "open",
  },
  // Talep kimliği eksik: hata raporuna girer.
  {
    request_id: null,
    type_code: "tech_support",
    created_at: "2026-11-21T10:00:00Z",
    status: "open",
  },
  // Tür eksik, zaman bozuk: iki hata, tek satır.
  {
    request_id: "99999999-9999-4999-8999-999999999999",
    type_code: null,
    created_at: "dün",
    status: "open",
  },
];

function bagimliliklar(
  ust: Partial<TalepOkumaBagimliliklari> = {},
): TalepOkumaBagimliliklari & { loglar: KatilimAktarimLogu[] } {
  const loglar: KatilimAktarimLogu[] = [];
  return {
    loglar,
    izinVar: async () => true,
    talepleriOku: async () => TALEPLER,
    iterasyonlar: async () => DONEMLER,
    logYaz: async (log) => {
      loglar.push(log);
    },
    simdi: () => SIMDI,
    ...ust,
  };
}

async function tamam(b = bagimliliklar()) {
  const sonuc = await gunlukTalepleriniOku(b);
  if (sonuc.durum !== "tamam") throw new Error(`Beklenmeyen: ${sonuc.durum}`);
  return sonuc;
}

describe("gunlukTalepleriniOku", () => {
  it("talep başına bir satır: kimlik, tür, açılma zamanı, dönem; başka alan yok", async () => {
    const { talepler } = await tamam();
    expect(talepler.find((t) => t.talepId === DESTEK)).toEqual({
      talepId: DESTEK,
      tur: "tech_support",
      turGrubu: "destek",
      acilisZamani: "2026-11-20T10:00:00Z",
      acilisGunu: "2026-11-20",
      donemId: 11,
    });
  });

  it("talep sahibi, durum ve yanıt bilgisi okunmaz", async () => {
    expect(TALEP_SUTUNLARI).not.toMatch(/user_id|first_reply_at|title|body/);
    const { talepler } = await tamam();
    for (const t of talepler) {
      expect(t).not.toHaveProperty("durum");
      expect(t).not.toHaveProperty("ilkYanitZamani");
    }
  });

  it("program içindekiler açılışa göre sıralı; program dışı ve geri alınan yok", async () => {
    const { talepler } = await tamam();
    expect(talepler.map((t) => t.talepId)).toEqual([
      ONERI,
      GECE,
      DIGER,
      DESTEK,
    ]);
  });

  it("geri alınan (cancelled) talep toplamda görünmüyor, hata da değil", async () => {
    const { talepler, hatalar } = await tamam();
    expect(talepler.some((t) => t.talepId === GERI_ALINAN)).toBe(false);
    expect(hatalar.some((h) => h.sira === 5)).toBe(false);
  });

  it("açılma zamanı Türkiye saatiyle: gece yarısından sonra açılan sonraki güne ve döneme düşer", async () => {
    const { talepler } = await tamam();
    const gece = talepler.find((t) => t.talepId === GECE)!;
    const ertesi = talepler.find((t) => t.talepId === DIGER)!;
    expect([gece.acilisGunu, gece.donemId]).toEqual(["2026-11-18", 10]);
    // UTC'de 18 Kasım 21:30, Türkiye'de 19 Kasım 00:30.
    expect([ertesi.acilisGunu, ertesi.donemId]).toEqual(["2026-11-19", 11]);
  });

  it("23:30'da açılan talep o güne düşer (UTC'de önceki gün değil)", async () => {
    // Türkiye 1 Aralık 23:30 = UTC 1 Aralık 20:30; Türkiye 2 Aralık 02:00 =
    // UTC 1 Aralık 23:00 → 2 Aralık.
    const b = bagimliliklar({
      talepleriOku: async () => [
        {
          request_id: DESTEK,
          type_code: "tech_support",
          created_at: "2026-12-01T20:30:00Z",
          status: "open",
        },
        {
          request_id: ONERI,
          type_code: "project_proposal",
          created_at: "2026-12-01T23:00:00Z",
          status: "open",
        },
      ],
    });
    const { talepler } = await tamam(b);
    expect(talepler.map((t) => t.acilisGunu)).toEqual([
      "2026-12-01",
      "2026-12-02",
    ]);
  });

  it("türler üç gruba ayrılır; bilinmeyen tür Diğer'e girer", () => {
    expect(
      [
        "project_proposal",
        "tech_support",
        "program_mentoring",
        "venue_operations",
        "other",
        "yeni_tur",
      ].map(turGrubu),
    ).toEqual(["oneri", "destek", "destek", "destek", "diger", "diger"]);
  });

  it("tür grubu seçimi: boş seçim hepsi, seçilen gruplar ayrı ayrı", async () => {
    const { talepler } = await tamam();
    const say = (gruplar: TurGrubu[]) =>
      tureGoreSuz(talepler, new Set(gruplar)).length;
    expect(say([])).toBe(4);
    expect(say(["oneri"])).toBe(1);
    expect(say(["destek"])).toBe(2);
    expect(say(["diger"])).toBe(1);
    expect(say(["oneri", "destek", "diger"])).toBe(4);
  });

  it("hatalı satırlar raporlanır, diğerlerini engellemez", async () => {
    const { hatalar } = await tamam();
    expect(hatalar).toEqual([
      expect.objectContaining({
        gorunum: TALEP_GORUNUMU,
        sira: 8,
        alan: "request_id",
        kod: "E01",
      }),
      expect.objectContaining({ sira: 9, alan: "type_code", kod: "E01" }),
      expect.objectContaining({ sira: 9, alan: "created_at", kod: "E02" }),
    ]);
  });

  it("her okuma log'a bir satır yazar; hatalı satır varken partial", async () => {
    const b = bagimliliklar();
    await tamam(b);
    expect(b.loglar).toHaveLength(1);
    expect(b.loglar[0]).toMatchObject({
      sonuc: "partial",
      islenen: 7,
      reddedilen: 2,
    });
  });

  it("hata yoksa success; hiç geçerli satır yoksa failed", async () => {
    const temiz = bagimliliklar({
      talepleriOku: async () => TALEPLER.slice(0, 7),
    });
    await tamam(temiz);
    expect(temiz.loglar[0].sonuc).toBe("success");

    const bozuk = bagimliliklar({
      talepleriOku: async () => TALEPLER.slice(7),
    });
    await tamam(bozuk);
    expect(bozuk.loglar[0]).toMatchObject({
      sonuc: "failed",
      islenen: 0,
      reddedilen: 2,
    });
  });

  it("izin yoksa görünüm okunmaz, log yazılmaz", async () => {
    let okundu = false;
    const b = bagimliliklar({
      izinVar: async () => false,
      talepleriOku: async () => {
        okundu = true;
        return [];
      },
    });
    expect(await gunlukTalepleriniOku(b)).toEqual({ durum: "yetkisiz" });
    expect(okundu).toBe(false);
    expect(b.loglar).toHaveLength(0);
  });

  it("görünüm yoksa gorunum_yok; log yazılmaz", async () => {
    const b = bagimliliklar({ talepleriOku: async () => null });
    expect(await gunlukTalepleriniOku(b)).toEqual({ durum: "gorunum_yok" });
    expect(b.loglar).toHaveLength(0);
  });

  it("okuma ya da log hata verirse hata mesajı döner (son veri çağıranda kalır)", async () => {
    for (const ust of [
      {
        talepleriOku: async () => {
          throw new Error("bağlantı koptu");
        },
      },
      {
        logYaz: async () => {
          throw new Error("log yazılamadı");
        },
      },
    ] satisfies Partial<TalepOkumaBagimliliklari>[]) {
      expect(await gunlukTalepleriniOku(bagimliliklar(ust))).toEqual({
        durum: "hata",
        mesaj: TALEP_OKUMA_HATASI_MESAJI,
      });
    }
  });

  it("program yoksa liste boş, programBaslangici null", async () => {
    const sonuc = await tamam(bagimliliklar({ iterasyonlar: async () => [] }));
    expect(sonuc.talepler).toEqual([]);
    expect(sonuc.programBaslangici).toBeNull();
  });

  it("programın başı ilk dönemin starts_on'u", async () => {
    expect((await tamam()).programBaslangici).toBe("2026-10-20");
  });
});
