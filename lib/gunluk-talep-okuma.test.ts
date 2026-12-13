import { describe, expect, it } from "vitest";

import type { IterasyonSatiri } from "@/lib/gunluk-aktiflik";
import type { KatilimAktarimLogu } from "@/lib/gunluk-katilim";
import { TALEP_GORUNUMU } from "@/lib/gunluk-talep";
import {
  gunlukTalepVerisiniOku,
  TALEP_OKUMA_SUTUNLARI,
  TALEP_VERISI_HATASI_MESAJI,
  type TalepVerisiBagimliliklari,
} from "@/lib/gunluk-talep-okuma";
import { TALEP_DURUM_GORUNUMU } from "@/lib/gunluk-talep-yanit";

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
const YENIDEN = "33333333-3333-4333-8333-333333333333";
const OTHER = "44444444-4444-4444-8444-444444444444";
const YENI_TUR = "55555555-5555-4555-8555-555555555555";
const GERI_ALINAN = "66666666-6666-4666-8666-666666666666";
const ESKI = "77777777-7777-4777-8777-777777777777";
const ERKEN_YANIT = "88888888-8888-4888-8888-888888888888";

const TALEPLER = [
  // 1. Destek; yanıtlı ve kapanmış. Fazladan gelen alan taşınmamalı.
  {
    request_id: DESTEK,
    type_code: "tech_support",
    created_at: "2026-11-20T10:00:00Z",
    first_reply_at: "2026-11-20T12:30:00Z",
    status: "closed",
    user_id: "99999999-9999-4999-8999-999999999999",
  },
  // 2. Öneri; henüz yanıt yok.
  {
    request_id: ONERI,
    type_code: "project_proposal",
    created_at: "2026-10-25T08:00:00Z",
    first_reply_at: null,
    status: "open",
  },
  // 3. Destek (mentorluk); kapanıp yeniden açılmış.
  {
    request_id: YENIDEN,
    type_code: "program_mentoring",
    created_at: "2026-11-01T09:00:00Z",
    first_reply_at: "2026-11-01T09:45:00Z",
    status: "open",
  },
  // 4. other: hiçbir sayıya girmez, yanıt süresine de.
  {
    request_id: OTHER,
    type_code: "other",
    created_at: "2026-11-22T10:00:00Z",
    first_reply_at: "2026-11-22T10:30:00Z",
    status: "answered",
  },
  // 5. Listede olmayan yeni tür: other gibi.
  {
    request_id: YENI_TUR,
    type_code: "yeni_tur",
    created_at: "2026-11-23T10:00:00Z",
    first_reply_at: null,
    status: "open",
  },
  // 6. Geri alınmış.
  {
    request_id: GERI_ALINAN,
    type_code: "tech_support",
    created_at: "2026-11-25T10:00:00Z",
    first_reply_at: "2026-11-25T11:00:00Z",
    status: "cancelled",
  },
  // 7. Seed dönemi: program dışında.
  {
    request_id: ESKI,
    type_code: "tech_support",
    created_at: "2026-01-10T10:00:00Z",
    first_reply_at: null,
    status: "closed",
  },
  // 8. Talep kimliği eksik: iki kartın doğrulamasına da takılır, bir kez yazılır.
  {
    request_id: null,
    type_code: "tech_support",
    created_at: "2026-11-21T10:00:00Z",
    first_reply_at: null,
    status: "open",
  },
  // 9. İlk yanıt açılıştan önce: T-18.7'nin doğrulamasına takılır.
  {
    request_id: ERKEN_YANIT,
    type_code: "venue_operations",
    created_at: "2026-11-22T10:00:00Z",
    first_reply_at: "2026-11-22T09:00:00Z",
    status: "answered",
  },
];

const DURUMLAR = [
  {
    event_id: 2,
    request_id: DESTEK,
    from_status: "open",
    to_status: "answered",
    changed_at: "2026-11-20T12:30:00Z",
  },
  {
    event_id: 1,
    request_id: DESTEK,
    from_status: null,
    to_status: "open",
    changed_at: "2026-11-20T10:00:00Z",
  },
  {
    event_id: 10,
    request_id: YENIDEN,
    from_status: null,
    to_status: "open",
    changed_at: "2026-11-01T09:00:00Z",
  },
  {
    event_id: 11,
    request_id: YENIDEN,
    from_status: "open",
    to_status: "closed",
    changed_at: "2026-11-02T10:00:00Z",
  },
  {
    event_id: 12,
    request_id: YENIDEN,
    from_status: "closed",
    to_status: "open",
    changed_at: "2026-11-05T10:00:00Z",
  },
  // other türündeki talebin geçmişi hiçbir yere girmez.
  {
    event_id: 20,
    request_id: OTHER,
    from_status: null,
    to_status: "open",
    changed_at: "2026-11-22T10:00:00Z",
  },
  // 7. Durum boş: hata raporuna girer.
  {
    event_id: 21,
    request_id: ONERI,
    from_status: "open",
    to_status: null,
    changed_at: "2026-10-26T10:00:00Z",
  },
];

type Sayac = Record<
  "izinVar" | "talepleriOku" | "durumlariOku" | "iterasyonlar",
  number
>;

function bagimliliklar(ust: Partial<TalepVerisiBagimliliklari> = {}) {
  const loglar: KatilimAktarimLogu[] = [];
  const sayac: Sayac = {
    izinVar: 0,
    talepleriOku: 0,
    durumlariOku: 0,
    iterasyonlar: 0,
  };
  const b: TalepVerisiBagimliliklari = {
    izinVar: async () => (sayac.izinVar++, true),
    talepleriOku: async () => (sayac.talepleriOku++, TALEPLER),
    durumlariOku: async () => (sayac.durumlariOku++, DURUMLAR),
    iterasyonlar: async () => (sayac.iterasyonlar++, DONEMLER),
    logYaz: async (log) => {
      loglar.push(log);
    },
    simdi: () => SIMDI,
    ...ust,
  };
  return { b, loglar, sayac };
}

async function tamam(b = bagimliliklar().b) {
  const sonuc = await gunlukTalepVerisiniOku(b);
  if (sonuc.durum !== "tamam") throw new Error(`Beklenmeyen: ${sonuc.durum}`);
  return sonuc;
}

describe("gunlukTalepVerisiniOku", () => {
  it("görünümler, izin ve dönemler birer kez okunur; log tek satır", async () => {
    const { b, loglar, sayac } = bagimliliklar();
    await tamam(b);
    expect(sayac).toEqual({
      izinVar: 1,
      talepleriOku: 1,
      durumlariOku: 1,
      iterasyonlar: 1,
    });
    expect(loglar).toHaveLength(1);
  });

  it("iki kartın sütunları birlikte seçilir; kişi ve içerik seçilmez", () => {
    for (const sutun of [
      "request_id",
      "type_code",
      "created_at",
      "status",
      "first_reply_at",
    ]) {
      expect(TALEP_OKUMA_SUTUNLARI).toContain(sutun);
    }
    expect(TALEP_OKUMA_SUTUNLARI).not.toMatch(
      /user_id|title|body|claimed|closed_at/,
    );
  });

  it("talep başına tek satır: T-18.6'nın alanları ve T-18.7'nin yanıt bilgisi", async () => {
    const { talepler } = await tamam();
    expect(talepler.find((t) => t.talepId === DESTEK)).toEqual({
      talepId: DESTEK,
      tur: "tech_support",
      turGrubu: "destek",
      acilisZamani: "2026-11-20T10:00:00Z",
      acilisGunu: "2026-11-20",
      donemId: 11,
      ilkYanitZamani: "2026-11-20T12:30:00Z",
      yanitDurumu: "yanitlandi",
      yanitSuresiMs: 2.5 * 60 * 60 * 1000,
      durum: "closed",
      durumGecmisi: [
        { eski: null, yeni: "open", zaman: "2026-11-20T10:00:00Z" },
        { eski: "open", yeni: "answered", zaman: "2026-11-20T12:30:00Z" },
      ],
      yenidenAcildi: false,
    });
  });

  it("yalnız Öneri ve Destek talepleri, açılışa göre sıralı", async () => {
    const { talepler } = await tamam();
    expect(talepler.map((t) => t.talepId)).toEqual([ONERI, YENIDEN, DESTEK]);
    expect(talepler.find((t) => t.talepId === YENIDEN)?.yenidenAcildi).toBe(
      true,
    );
  });

  it("other ve bilinmeyen tür yanıt süresine de girmez; hata da değil", async () => {
    const { talepler, hatalar } = await tamam();
    const kimlikler = talepler.map((t) => t.talepId);
    expect(kimlikler).not.toContain(OTHER);
    expect(kimlikler).not.toContain(YENI_TUR);
    expect(hatalar.some((h) => h.sira === 4 || h.sira === 5)).toBe(false);
  });

  it("geri alınan ve program dışındaki talep listede yok", async () => {
    const kimlikler = (await tamam()).talepler.map((t) => t.talepId);
    expect(kimlikler).not.toContain(GERI_ALINAN);
    expect(kimlikler).not.toContain(ESKI);
  });

  it("hatalı satır bir kez raporlanır; yanıtı hatalı talep listede yok", async () => {
    const { talepler, hatalar } = await tamam();
    expect(hatalar).toEqual([
      expect.objectContaining({
        gorunum: TALEP_GORUNUMU,
        sira: 8,
        alan: "request_id",
        kod: "E01",
      }),
      expect.objectContaining({
        gorunum: TALEP_GORUNUMU,
        sira: 9,
        alan: "first_reply_at",
        kod: "E02",
      }),
      expect.objectContaining({
        gorunum: TALEP_DURUM_GORUNUMU,
        sira: 7,
        alan: "to_status",
        kod: "E01",
      }),
    ]);
    expect(talepler.map((t) => t.talepId)).not.toContain(ERKEN_YANIT);
  });

  it("log: hatalı satır varken partial; işlenen iki görünümün geçerli satırları", async () => {
    const { b, loglar } = bagimliliklar();
    await tamam(b);
    expect(loglar[0]).toMatchObject({
      sonuc: "partial",
      islenen: 7 + 6,
      reddedilen: 3,
    });
  });

  it("log: hata yoksa success, hiç geçerli satır yoksa failed", async () => {
    const temiz = bagimliliklar({
      talepleriOku: async () => TALEPLER.slice(0, 7),
      durumlariOku: async () => DURUMLAR.slice(0, 6),
    });
    await tamam(temiz.b);
    expect(temiz.loglar[0].sonuc).toBe("success");

    const bozuk = bagimliliklar({
      talepleriOku: async () => [TALEPLER[7]],
      durumlariOku: async () => [DURUMLAR[6]],
    });
    await tamam(bozuk.b);
    expect(bozuk.loglar[0]).toMatchObject({
      sonuc: "failed",
      islenen: 0,
      reddedilen: 2,
    });
  });

  it("izin yoksa hiçbir görünüm okunmaz, log yazılmaz", async () => {
    const { b, loglar, sayac } = bagimliliklar({ izinVar: async () => false });
    expect(await gunlukTalepVerisiniOku(b)).toEqual({ durum: "yetkisiz" });
    expect(sayac.talepleriOku + sayac.durumlariOku).toBe(0);
    expect(loglar).toHaveLength(0);
  });

  it("görünümlerden biri yoksa gorunum_yok; log yazılmaz", async () => {
    for (const ust of [
      { talepleriOku: async () => null },
      { durumlariOku: async () => null },
    ] satisfies Partial<TalepVerisiBagimliliklari>[]) {
      const { b, loglar } = bagimliliklar(ust);
      expect(await gunlukTalepVerisiniOku(b)).toEqual({
        durum: "gorunum_yok",
      });
      expect(loglar).toHaveLength(0);
    }
  });

  it("izin ya da okuma hata verirse hata mesajı döner (son veri çağıranda kalır)", async () => {
    const hata = async () => {
      throw new Error("bağlantı koptu");
    };
    for (const ust of [
      { izinVar: hata },
      { talepleriOku: hata },
      { durumlariOku: hata },
    ] satisfies Partial<TalepVerisiBagimliliklari>[]) {
      expect(await gunlukTalepVerisiniOku(bagimliliklar(ust).b)).toEqual({
        durum: "hata",
        mesaj: TALEP_VERISI_HATASI_MESAJI,
      });
    }
  });

  it("log yazılamazsa okuma durmaz, veri döner (Performans 2)", async () => {
    const sonuc = await gunlukTalepVerisiniOku(
      bagimliliklar({
        logYaz: async () => {
          throw new Error("bağlantı koptu");
        },
      }).b,
    );
    expect(sonuc.durum).toBe("tamam");
  });

  it("programın başı ilk dönemin starts_on'u; program yoksa liste boş", async () => {
    expect((await tamam()).programBaslangici).toBe("2026-10-20");
    const bos = await tamam(bagimliliklar({ iterasyonlar: async () => [] }).b);
    expect(bos.talepler).toEqual([]);
    expect(bos.programBaslangici).toBeNull();
  });
});
