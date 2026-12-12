import { describe, expect, it } from "vitest";

import type { IterasyonSatiri } from "@/lib/gunluk-aktiflik";
import type { KatilimAktarimLogu } from "@/lib/gunluk-katilim";
import {
  durumAdi,
  TALEP_DURUM_GORUNUMU,
  TALEP_GORUNUMU,
  TALEP_YANIT_HATASI_MESAJI,
  talepYanitlariniOku,
  type TalepYanitBagimliliklari,
} from "@/lib/gunluk-talep-yanit";

// Bugün 12 Aralık 2026. Program: 10 ve 11 numaralı bitişik dönemler
// (20 Ekim – 18 Aralık). 1 numaralı seed dönemi zincire bitişik değil.
const SIMDI = new Date("2026-12-12T09:00:00Z");

const DONEMLER: IterasyonSatiri[] = [
  { id: 1, name: "seed", starts_on: "2026-01-01", ends_on: "2026-01-31" },
  { id: 10, name: "Dönem 1", starts_on: "2026-10-20", ends_on: "2026-11-18" },
  { id: 11, name: "Dönem 2", starts_on: "2026-11-19", ends_on: "2026-12-18" },
];

const YANITLI = "11111111-1111-4111-8111-111111111111";
const BEKLEYEN = "22222222-2222-4222-8222-222222222222";
const YENIDEN = "33333333-3333-4333-8333-333333333333";
const COZULMEMIS = "44444444-4444-4444-8444-444444444444";
const ESKI = "55555555-5555-4555-8555-555555555555";
const GERI_ALINAN = "88888888-8888-4888-8888-888888888888";

const TALEPLER = [
  // Yanıtlı ve kapanmış; fazladan gelen alanlar taşınmamalı.
  {
    request_id: YANITLI,
    created_at: "2026-11-20T10:00:00Z",
    first_reply_at: "2026-11-20T12:30:00Z",
    status: "closed",
    user_id: "66666666-6666-4666-8666-666666666666",
    closed_at: "2026-11-21T09:00:00Z",
    closed_with_resolution: true,
  },
  // Henüz yanıt yok.
  {
    request_id: BEKLEYEN,
    created_at: "2026-10-25T08:00:00Z",
    first_reply_at: null,
    status: "open",
  },
  // Kapanıp yeniden açılmış; ilk yanıt ilk mesajdır, değişmez.
  {
    request_id: YENIDEN,
    created_at: "2026-11-01T09:00:00Z",
    first_reply_at: "2026-11-01T09:45:00Z",
    status: "open",
  },
  // Yanıtlanmış ama çözülmemiş: yine "yanıtlandı".
  {
    request_id: COZULMEMIS,
    created_at: "2026-12-01T07:00:00Z",
    first_reply_at: "2026-12-02T08:00:00Z",
    status: "claimed",
  },
  // Geri alınmış: hiçbir sayıya girmez, listeye alınmaz.
  {
    request_id: GERI_ALINAN,
    created_at: "2026-11-25T10:00:00Z",
    first_reply_at: "2026-11-25T11:00:00Z",
    status: "cancelled",
  },
  // Seed dönemi: program dışında.
  {
    request_id: ESKI,
    created_at: "2026-01-10T10:00:00Z",
    first_reply_at: null,
    status: "closed",
  },
  // Talep kimliği eksik: hata raporuna girer.
  {
    request_id: null,
    created_at: "2026-11-21T10:00:00Z",
    first_reply_at: null,
    status: "open",
  },
  // İlk yanıt açılıştan önce: veri hatası (E02).
  {
    request_id: "77777777-7777-4777-8777-777777777777",
    created_at: "2026-11-22T10:00:00Z",
    first_reply_at: "2026-11-22T09:00:00Z",
    status: "answered",
  },
];

const DURUMLAR = [
  // Sıra event_id'ye göre; satırlar karışık gelse bile doğru sıralanır.
  {
    event_id: 3,
    request_id: YANITLI,
    from_status: "answered",
    to_status: "closed",
    changed_at: "2026-11-21T09:00:00Z",
    actor_id: null,
  },
  {
    event_id: 1,
    request_id: YANITLI,
    from_status: null,
    to_status: "open",
    changed_at: "2026-11-20T10:00:00Z",
  },
  {
    event_id: 2,
    request_id: YANITLI,
    from_status: "open",
    to_status: "answered",
    changed_at: "2026-11-20T12:30:00Z",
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
    to_status: "answered",
    changed_at: "2026-11-01T09:45:00Z",
  },
  {
    event_id: 12,
    request_id: YENIDEN,
    from_status: "answered",
    to_status: "closed",
    changed_at: "2026-11-02T10:00:00Z",
  },
  {
    event_id: 13,
    request_id: YENIDEN,
    from_status: "closed",
    to_status: "open",
    changed_at: "2026-11-05T10:00:00Z",
  },
  // Geri alınan talebin geçmişi alınmaz.
  {
    event_id: 30,
    request_id: GERI_ALINAN,
    from_status: "open",
    to_status: "cancelled",
    changed_at: "2026-11-25T12:00:00Z",
  },
  // Program dışı talebin geçmişi alınmaz.
  {
    event_id: 20,
    request_id: ESKI,
    from_status: null,
    to_status: "open",
    changed_at: "2026-01-10T10:00:00Z",
  },
  // Durum boş: hata raporuna girer.
  {
    event_id: 21,
    request_id: BEKLEYEN,
    from_status: "open",
    to_status: null,
    changed_at: "2026-10-26T10:00:00Z",
  },
];

function bagimliliklar(
  ust: Partial<TalepYanitBagimliliklari> = {},
): TalepYanitBagimliliklari & { loglar: KatilimAktarimLogu[] } {
  const loglar: KatilimAktarimLogu[] = [];
  return {
    loglar,
    izinVar: async () => true,
    talepleriOku: async () => TALEPLER,
    durumlariOku: async () => DURUMLAR,
    iterasyonlar: async () => DONEMLER,
    logYaz: async (log) => {
      loglar.push(log);
    },
    simdi: () => SIMDI,
    ...ust,
  };
}

async function tamam(b = bagimliliklar()) {
  const sonuc = await talepYanitlariniOku(b);
  if (sonuc.durum !== "tamam") throw new Error(`Beklenmeyen: ${sonuc.durum}`);
  return sonuc;
}

describe("talepYanitlariniOku", () => {
  it("program içindeki talepleri açılışa göre sıralı verir; fazla alan taşınmaz", async () => {
    const { talepler } = await tamam();
    expect(talepler.map((t) => t.talepId)).toEqual([
      BEKLEYEN,
      YENIDEN,
      YANITLI,
      COZULMEMIS,
    ]);
    expect(Object.keys(talepler[2]).sort()).toEqual(
      [
        "acilisZamani",
        "durum",
        "durumGecmisi",
        "ilkYanitZamani",
        "talepId",
        "yanitDurumu",
        "yanitSuresiMs",
        "yenidenAcildi",
      ].sort(),
    );
  });

  it("geri alınan (cancelled) talep ve geçmişi hiçbir yere girmez", async () => {
    const { talepler, hatalar } = await tamam();
    expect(talepler.some((t) => t.talepId === GERI_ALINAN)).toBe(false);
    expect(talepler.some((t) => t.durum === "cancelled")).toBe(false);
    expect(hatalar.some((h) => h.sira === 5)).toBe(false);
  });

  it("ilk yanıtı olan yanıtlandı, olmayan bekliyor; çözülmemiş yanıtlı da yanıtlandı", async () => {
    const { talepler } = await tamam();
    const durum = Object.fromEntries(
      talepler.map((t) => [t.talepId, t.yanitDurumu]),
    );
    expect(durum).toEqual({
      [YANITLI]: "yanitlandi",
      [BEKLEYEN]: "bekliyor",
      [YENIDEN]: "yanitlandi",
      [COZULMEMIS]: "yanitlandi",
    });
  });

  it("yanıt süresi açılış → ilk yanıt; elle hesapla aynı", async () => {
    const { talepler } = await tamam();
    const sure = Object.fromEntries(
      talepler.map((t) => [t.talepId, t.yanitSuresiMs]),
    );
    expect(sure[YANITLI]).toBe(150 * 60 * 1000); // 2 sa 30 dk
    expect(sure[COZULMEMIS]).toBe(25 * 60 * 60 * 1000); // 1 gün 1 sa
    expect(sure[BEKLEYEN]).toBeNull();
  });

  it("yeniden açılan talepte süre değişmez; yeniden açılma geçmişten görülür", async () => {
    const { talepler } = await tamam();
    const t = talepler.find((x) => x.talepId === YENIDEN)!;
    expect(t.yanitSuresiMs).toBe(45 * 60 * 1000);
    expect(t.yenidenAcildi).toBe(true);
    expect(t.durumGecmisi.map((d) => `${d.eski}→${d.yeni}`)).toEqual([
      "null→open",
      "open→answered",
      "answered→closed",
      "closed→open",
    ]);
    expect(talepler.find((x) => x.talepId === YANITLI)!.yenidenAcildi).toBe(
      false,
    );
  });

  it("durum geçmişi event_id sırasıyla bağlanır; değiştirenin kimliği taşınmaz", async () => {
    const { talepler } = await tamam();
    expect(talepler.find((x) => x.talepId === YANITLI)!.durumGecmisi).toEqual([
      { eski: null, yeni: "open", zaman: "2026-11-20T10:00:00Z" },
      { eski: "open", yeni: "answered", zaman: "2026-11-20T12:30:00Z" },
      { eski: "answered", yeni: "closed", zaman: "2026-11-21T09:00:00Z" },
    ]);
  });

  it("hatalı satırlar raporlanır, diğerlerini engellemez", async () => {
    const { hatalar } = await tamam();
    expect(hatalar).toEqual([
      expect.objectContaining({
        gorunum: TALEP_GORUNUMU,
        sira: 7,
        alan: "request_id",
        kod: "E01",
      }),
      expect.objectContaining({
        gorunum: TALEP_GORUNUMU,
        sira: 8,
        alan: "first_reply_at",
        kod: "E02",
      }),
      expect.objectContaining({
        gorunum: TALEP_DURUM_GORUNUMU,
        sira: 10,
        alan: "to_status",
        kod: "E01",
      }),
    ]);
  });

  it("her okuma log'a bir satır yazar (hatalı satır varken partial)", async () => {
    const b = bagimliliklar();
    await tamam(b);
    expect(b.loglar).toHaveLength(1);
    expect(b.loglar[0]).toMatchObject({
      sonuc: "partial",
      islenen: 6 + 9,
      reddedilen: 3,
    });
  });

  it("hata yoksa log success, iki okumada iki satır", async () => {
    const b = bagimliliklar({
      talepleriOku: async () => TALEPLER.slice(0, 6),
      durumlariOku: async () => DURUMLAR.slice(0, 9),
    });
    await tamam(b);
    await tamam(b);
    expect(b.loglar.map((l) => l.sonuc)).toEqual(["success", "success"]);
  });

  it("hiç geçerli satır yoksa log failed", async () => {
    const b = bagimliliklar({
      talepleriOku: async () => [TALEPLER[6]],
      durumlariOku: async () => [DURUMLAR[9]],
    });
    await tamam(b);
    expect(b.loglar[0]).toMatchObject({
      sonuc: "failed",
      islenen: 0,
      reddedilen: 2,
    });
  });

  it("izin yoksa görünümler okunmaz, log yazılmaz", async () => {
    let okundu = false;
    const b = bagimliliklar({
      izinVar: async () => false,
      talepleriOku: async () => {
        okundu = true;
        return [];
      },
    });
    expect(await talepYanitlariniOku(b)).toEqual({ durum: "yetkisiz" });
    expect(okundu).toBe(false);
    expect(b.loglar).toHaveLength(0);
  });

  it("görünüm yoksa gorunum_yok; log yazılmaz", async () => {
    const b = bagimliliklar({ durumlariOku: async () => null });
    expect(await talepYanitlariniOku(b)).toEqual({ durum: "gorunum_yok" });
    expect(b.loglar).toHaveLength(0);
  });

  it("okuma ya da log hata verirse hata mesajı döner", async () => {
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
    ] satisfies Partial<TalepYanitBagimliliklari>[]) {
      expect(await talepYanitlariniOku(bagimliliklar(ust))).toEqual({
        durum: "hata",
        mesaj: TALEP_YANIT_HATASI_MESAJI,
      });
    }
  });
});

describe("durumAdi", () => {
  it("beş durum kodu kartın karşılığına çevrilir; bilinmeyen kod olduğu gibi", () => {
    expect(
      ["open", "claimed", "answered", "closed", "cancelled"].map(durumAdi),
    ).toEqual(["Açıldı", "Üstlendi", "Çözüldü", "Kapatıldı", "Geri alındı"]);
    expect(durumAdi("yeni_durum")).toBe("yeni_durum");
  });
});
