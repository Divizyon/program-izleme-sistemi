import { describe, expect, it } from "vitest";

import type { IterasyonSatiri } from "@/lib/gunluk-aktiflik";
import {
  gunlukTalepleriniOku,
  TALEP_DURUM_GORUNUMU,
  TALEP_GORUNUMU,
  TALEP_OKUMA_HATASI_MESAJI,
  type TalepOkumaBagimliliklari,
} from "@/lib/gunluk-talep";

// Bugün 12 Aralık 2026. Program: 10 ve 11 numaralı bitişik dönemler
// (20 Ekim – 18 Aralık). 1 numaralı seed dönemi zincire bitişik değil.
const SIMDI = new Date("2026-12-12T09:00:00Z");

const DONEMLER: IterasyonSatiri[] = [
  { id: 1, name: "seed", starts_on: "2026-01-01", ends_on: "2026-01-31" },
  { id: 10, name: "Dönem 1", starts_on: "2026-10-20", ends_on: "2026-11-18" },
  { id: 11, name: "Dönem 2", starts_on: "2026-11-19", ends_on: "2026-12-18" },
];

const T1 = "11111111-1111-4111-8111-111111111111";
const T2 = "22222222-2222-4222-8222-222222222222";
const ESKI = "33333333-3333-4333-8333-333333333333";
const ERKEN = "44444444-4444-4444-8444-444444444444";

const TALEPLER = [
  // Programda; görünüme fazladan alan gelse bile taşınmamalı.
  {
    request_id: T1,
    status: "closed",
    created_at: "2026-11-20T10:00:00Z",
    first_reply_at: "2026-11-20T12:30:00Z",
    user_id: "55555555-5555-4555-8555-555555555555",
    type_code: "tech_support",
  },
  // Programda; henüz yanıt yok.
  {
    request_id: T2,
    status: "open",
    created_at: "2026-10-25T08:00:00Z",
    first_reply_at: null,
  },
  // Seed dönemi: program dışında.
  {
    request_id: ESKI,
    status: "closed",
    created_at: "2026-01-10T10:00:00Z",
    first_reply_at: null,
  },
  // Program başlamadan (Türkiye günüyle 19 Ekim) açılmış: alınmaz.
  {
    request_id: ERKEN,
    status: "open",
    created_at: "2026-10-19T20:00:00Z",
    first_reply_at: null,
  },
  // Talep kimliği eksik: hata raporuna girer.
  {
    request_id: null,
    status: "open",
    created_at: "2026-11-21T10:00:00Z",
    first_reply_at: null,
  },
];

const DURUMLAR = [
  // Sıra event_id'ye göre; aynı zamanlı iki değişiklik de doğru sıralanır.
  {
    event_id: 3,
    request_id: T1,
    from_status: "answered",
    to_status: "closed",
    changed_at: "2026-11-21T09:00:00Z",
    actor_id: null,
  },
  {
    event_id: 1,
    request_id: T1,
    from_status: null,
    to_status: "open",
    changed_at: "2026-11-20T10:00:00Z",
  },
  {
    event_id: "2",
    request_id: T1,
    from_status: "open",
    to_status: "answered",
    changed_at: "2026-11-20T12:30:00Z",
  },
  // Program dışındaki talebin geçmişi alınmaz.
  {
    event_id: 4,
    request_id: ESKI,
    from_status: null,
    to_status: "open",
    changed_at: "2026-01-10T10:00:00Z",
  },
  // Zamanı eksik: hata raporuna girer.
  {
    event_id: 5,
    request_id: T2,
    from_status: null,
    to_status: "open",
    changed_at: null,
  },
];

function bagimliliklar(
  degisiklik: Partial<TalepOkumaBagimliliklari> = {},
): TalepOkumaBagimliliklari {
  return {
    izinVar: async () => true,
    talepleriOku: async () => TALEPLER,
    durumlariOku: async () => DURUMLAR,
    iterasyonlar: async () => DONEMLER,
    simdi: () => SIMDI,
    ...degisiklik,
  };
}

describe("gunlukTalepleriniOku", () => {
  it("programdaki talepleri açılış, ilk yanıt, durum ve durum geçmişiyle döner", async () => {
    const sonuc = await gunlukTalepleriniOku(bagimliliklar());
    expect(sonuc.durum).toBe("tamam");
    if (sonuc.durum !== "tamam") return;

    // toEqual: sahip kimliği, tür ve değiştirenin kimliği sonuçta olmamalı.
    expect(sonuc.talepler).toEqual([
      {
        talepId: T2,
        acilisZamani: "2026-10-25T08:00:00Z",
        ilkYanitZamani: null,
        durum: "open",
        durumGecmisi: [],
      },
      {
        talepId: T1,
        acilisZamani: "2026-11-20T10:00:00Z",
        ilkYanitZamani: "2026-11-20T12:30:00Z",
        durum: "closed",
        durumGecmisi: [
          { eski: null, yeni: "open", zaman: "2026-11-20T10:00:00Z" },
          { eski: "open", yeni: "answered", zaman: "2026-11-20T12:30:00Z" },
          { eski: "answered", yeni: "closed", zaman: "2026-11-21T09:00:00Z" },
        ],
      },
    ]);
    expect(sonuc.programBaslangici).toBe("2026-10-20");
    expect(sonuc.bugun).toBe("2026-12-12");
  });

  it("program süzgeci açılış gününü Türkiye saatiyle alır", async () => {
    // 19 Ekim 21:30 UTC = 20 Ekim 00:30 Türkiye: programın ilk günü.
    const sonuc = await gunlukTalepleriniOku(
      bagimliliklar({
        talepleriOku: async () => [
          {
            request_id: ERKEN,
            status: "open",
            created_at: "2026-10-19T21:30:00Z",
            first_reply_at: null,
          },
        ],
        durumlariOku: async () => [],
      }),
    );
    if (sonuc.durum !== "tamam") throw new Error("tamam bekleniyordu");
    expect(sonuc.talepler.map((t) => t.talepId)).toEqual([ERKEN]);
  });

  it("hatalı satırları görünümüyle rapora koyar, diğerlerini okumaya devam eder", async () => {
    const sonuc = await gunlukTalepleriniOku(bagimliliklar());
    if (sonuc.durum !== "tamam") throw new Error("tamam bekleniyordu");
    expect(sonuc.hatalar.map((h) => [h.gorunum, h.sira])).toEqual([
      [TALEP_GORUNUMU, 5],
      [TALEP_DURUM_GORUNUMU, 5],
    ]);
    expect(sonuc.talepler).toHaveLength(2);
  });

  it("program yoksa talep dönmez", async () => {
    const sonuc = await gunlukTalepleriniOku(
      bagimliliklar({ iterasyonlar: async () => [] }),
    );
    if (sonuc.durum !== "tamam") throw new Error("tamam bekleniyordu");
    expect(sonuc.talepler).toEqual([]);
    expect(sonuc.programBaslangici).toBeNull();
  });

  it("görünümlerden biri yoksa gorunum_yok döner", async () => {
    expect(
      await gunlukTalepleriniOku(
        bagimliliklar({ talepleriOku: async () => null }),
      ),
    ).toEqual({ durum: "gorunum_yok" });
    expect(
      await gunlukTalepleriniOku(
        bagimliliklar({ durumlariOku: async () => null }),
      ),
    ).toEqual({ durum: "gorunum_yok" });
  });

  it("izin yoksa görünümlere hiç gitmez", async () => {
    let okundu = false;
    const sonuc = await gunlukTalepleriniOku(
      bagimliliklar({
        izinVar: async () => false,
        talepleriOku: async () => {
          okundu = true;
          return TALEPLER;
        },
        durumlariOku: async () => {
          okundu = true;
          return DURUMLAR;
        },
      }),
    );
    expect(sonuc).toEqual({ durum: "yetkisiz" });
    expect(okundu).toBe(false);
  });

  it("okuma başarısız olunca hata mesajı döner", async () => {
    const sonuc = await gunlukTalepleriniOku(
      bagimliliklar({
        durumlariOku: async () => {
          throw new Error("bağlantı koptu");
        },
      }),
    );
    expect(sonuc).toEqual({ durum: "hata", mesaj: TALEP_OKUMA_HATASI_MESAJI });
  });

  it("dönemler okunamazsa hata mesajı döner", async () => {
    const sonuc = await gunlukTalepleriniOku(
      bagimliliklar({
        iterasyonlar: async () => {
          throw new Error("RLS");
        },
      }),
    );
    expect(sonuc).toEqual({ durum: "hata", mesaj: TALEP_OKUMA_HATASI_MESAJI });
  });
});
