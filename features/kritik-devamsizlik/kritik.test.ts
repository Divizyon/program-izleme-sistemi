import { describe, expect, it } from "vitest";

import type { Etkinlik, EtkinlikKaydi, KayitDurumu } from "@/lib/devam";

import {
  kritikDevamsizlar,
  MENTOR_YOK,
  mentorBugunEkipte,
  mentorMetni,
  son4HaftaAraligi,
  type KritikGirdisi,
  type KritikKatilimci,
  type MentorUyeligi,
} from "./kritik";

// Bugün Salı 8 Aralık 2026. Son biten dört hafta: 9 Kasım – 6 Aralık.
// Etkinlikler: 2 Kasım haftası (son 4 haftanın dışında), 9 Kasım'dan 6 Aralık'a
// her hafta bir etkinlik (e1–e4), 8 Aralık'ta bugün bir etkinlik (e5, devam
// eden hafta: dönem toplamına girer, son 4 haftaya girmez), 10 Aralık
// (gerçekleşmedi). e4'te kaynağın başarılı senkronu yok.
const BUGUN = "2026-12-08";
const ETKINLIKLER: Etkinlik[] = [
  { id: "e0", gun: "2026-11-04", senkronBasarili: true },
  { id: "e1", gun: "2026-11-11", senkronBasarili: true },
  { id: "e2", gun: "2026-11-18", senkronBasarili: true },
  { id: "e3", gun: "2026-11-25", senkronBasarili: true },
  { id: "e4", gun: "2026-12-02", senkronBasarili: false },
  { id: "e5", gun: "2026-12-08", senkronBasarili: true },
  { id: "e6", gun: "2026-12-10", senkronBasarili: true },
];

function kayitlar(
  id: string,
  durumlar: Partial<Record<string, KayitDurumu>>,
): EtkinlikKaydi[] {
  return Object.entries(durumlar).map(([etkinlikId, durum]) => ({
    katilimciId: id,
    etkinlikId,
    durum: durum!,
  }));
}

const kisi = (
  id: string,
  ad: string,
  ekipId: string | null,
  aktif = true,
  baslangic = "2026-11-01",
): KritikKatilimci => ({
  id,
  ad,
  ekipId,
  ekip: ekipId === null ? null : `Ekip ${ekipId}`,
  baslangic,
  aktif,
});

const MENTORLAR: MentorUyeligi[] = [
  { ekipId: "1", ad: "Mehmet Yıldız", baslangic: "2026-11-01", bitis: null },
  { ekipId: "1", ad: "Ahmet Er", baslangic: "2026-11-01", bitis: null },
  // Ayrılmış ve henüz katılmamış mentor gösterilmez.
  {
    ekipId: "1",
    ad: "Zeynep Ak",
    baslangic: "2026-11-01",
    bitis: "2026-12-03",
  },
  { ekipId: "1", ad: "Can Su", baslangic: "2026-12-10", bitis: null },
];

function girdi(ek: Partial<KritikGirdisi> = {}): KritikGirdisi {
  return {
    katilimcilar: [
      kisi("a", "Ayşe Kaya", "1"),
      kisi("b", "Burak Er", "1"),
      kisi("c", "Cem Ak", "1"),
      kisi("d", "Deniz Öz", "1", false),
    ],
    mentorlar: MENTORLAR,
    etkinlikler: ETKINLIKLER,
    kayitlar: [
      // Dönem: e0 katıldı, e1–e3 katılmadı, e4 katıldı, e5 katıldı → 3/6 = %50, Kritik.
      // e6 gerçekleşmedi, sayılmaz.
      ...kayitlar("a", {
        e0: "attended",
        e1: "absent",
        e2: "absent",
        e3: "absent",
        e4: "attended",
        e5: "attended",
        e6: "attended",
      }),
      // Dönem 5/6 → %83,3, Normal (Online katıldı, Mazeretli katılmadı).
      ...kayitlar("b", {
        e0: "attended",
        e1: "online",
        e2: "attended",
        e3: "attended",
        e4: "excused",
        e5: "attended",
      }),
      // e4 Kayıt eksik: dönem 5/5 = %100, paydaya girseydi 5/6.
      ...kayitlar("c", {
        e0: "attended",
        e1: "attended",
        e2: "attended",
        e3: "attended",
        e5: "attended",
      }),
    ],
    bugun: BUGUN,
    esik: 80,
    ...ek,
  };
}

describe("son 4 hafta", () => {
  it("son biten dört Pazartesi–Pazar haftası; devam eden hafta girmez", () => {
    expect(son4HaftaAraligi("2026-12-08")).toEqual({
      baslangic: "2026-11-09",
      bitis: "2026-12-06",
    });
    // Pazar günü de içinde bulunulan hafta henüz bitmemiş sayılır.
    expect(son4HaftaAraligi("2026-12-13")).toEqual({
      baslangic: "2026-11-09",
      bitis: "2026-12-06",
    });
  });
});

describe("kritik devamsız katılımcılar (T-27.1)", () => {
  it("eşiğin altındaki katılımcı Kritik Devamsızlık etiketli, mentor sütunu dolu", () => {
    const [a] = kritikDevamsizlar(girdi());
    expect(a).toMatchObject({
      id: "a",
      ad: "Ayşe Kaya",
      ekip: "Ekip 1",
      mentorlar: ["Ahmet Er", "Mehmet Yıldız"],
      etiketler: ["kritik_devamsizlik"],
    });
    expect(a?.donem).toEqual({
      katildigiEtkinlik: 3,
      devamsizEtkinlik: 3,
      kayitEksikEtkinlik: 0,
      oran: 50,
      oranMetni: "%50,0",
    });
    expect(mentorMetni(a!)).toBe("Ahmet Er, Mehmet Yıldız");
  });

  it("son 4 hafta yalnızca son biten dört haftanın etkinlikleriyle", () => {
    const [a] = kritikDevamsizlar(girdi());
    // e1–e3 katılmadı, e4 katıldı (senkronu yok ama kaydı var) → 1/4.
    expect(a?.son4Hafta).toMatchObject({
      katildigiEtkinlik: 1,
      devamsizEtkinlik: 3,
      oran: 25,
      oranMetni: "%25,0",
    });
  });

  it("Kayıt eksik etkinliği olan katılımcı bu yüzden Kritik'e düşmüyor, Kayıt eksik görünüyor", () => {
    const c = kritikDevamsizlar(girdi()).find((s) => s.id === "c");
    expect(c).toMatchObject({
      etiketler: ["kayit_eksik"],
      donem: { kayitEksikEtkinlik: 1, oran: 100 },
    });
  });

  it("programa sonradan başlayan katılımcı başlangıçtan önceki etkinlikler yüzünden Kritik'e düşmüyor", () => {
    const satirlar = kritikDevamsizlar(
      girdi({
        katilimcilar: [kisi("g", "Gizem Ay", "1", true, "2026-12-03")],
        kayitlar: kayitlar("g", { e5: "attended" }),
      }),
    );
    // Yalnızca e5 sayılır: 1/1 → %100. Başlangıç sayılmasaydı e0–e3 Katılmadı olurdu.
    expect(satirlar).toEqual([]);
    const yeni = kritikDevamsizlar(
      girdi({
        katilimcilar: [kisi("g", "Gizem Ay", "1", true, "2026-12-03")],
        kayitlar: kayitlar("g", { e5: "attended" }),
        esik: 101,
      }),
    )[0];
    expect(yeni?.donem).toMatchObject({
      katildigiEtkinlik: 1,
      devamsizEtkinlik: 0,
    });
    // Son 4 haftada başlangıçtan sonra etkinlik yok (e4 senkronsuz, kaydı yok).
    expect(yeni?.son4Hafta.oran).toBeNull();
  });

  it("gerçekleşmemiş etkinlikler hesaba girmiyor", () => {
    const [a] = kritikDevamsizlar(girdi());
    expect(a!.donem.katildigiEtkinlik + a!.donem.devamsizEtkinlik).toBe(6);
  });

  it("eşiğin üstündeki ve pasif katılımcı listede yok", () => {
    const idler = kritikDevamsizlar(girdi()).map((s) => s.id);
    expect(idler).not.toContain("b");
    expect(idler).not.toContain("d");
  });

  it("hem Kritik hem Kayıt eksik olan iki etiketi de taşıyor", () => {
    const [x] = kritikDevamsizlar(
      girdi({
        katilimcilar: [kisi("x", "Xavi Yılmaz", "1")],
        kayitlar: kayitlar("x", { e0: "absent", e1: "absent", e5: "attended" }),
      }),
    );
    expect(x?.etiketler).toEqual(["kritik_devamsizlik", "kayit_eksik"]);
  });

  it("sıra: Kritik olanlar en düşük dönem oranıyla önce, sonra yalnızca Kayıt eksik olanlar", () => {
    const satirlar = kritikDevamsizlar(
      girdi({
        katilimcilar: [
          kisi("a", "Ayşe Kaya", "1"),
          kisi("c", "Cem Ak", "1"),
          kisi("z", "Zehra Su", "1"),
        ],
        kayitlar: [
          ...girdi().kayitlar,
          ...kayitlar("z", {
            e0: "absent",
            e1: "absent",
            e2: "absent",
            e3: "absent",
            e5: "absent",
          }),
        ],
      }),
    );
    expect(satirlar.map((s) => s.id)).toEqual(["z", "a", "c"]);
  });

  it("eşikteki katılımcı (Sınırda) Kritik sayılmıyor", () => {
    const satirlar = kritikDevamsizlar(girdi({ esik: 50 }));
    expect(satirlar.find((s) => s.id === "a")).toBeUndefined();
  });

  it("bütün etkinlikleri Kayıt eksik olan katılımcının oranı yok, Kritik sayılmıyor", () => {
    const [x] = kritikDevamsizlar(
      girdi({
        katilimcilar: [kisi("x", "Xavi Yılmaz", "1")],
        etkinlikler: [{ id: "e4", gun: "2026-12-02", senkronBasarili: false }],
        kayitlar: [],
      }),
    );
    expect(x).toMatchObject({
      etiketler: ["kayit_eksik"],
      donem: { oran: null, oranMetni: "—" },
    });
  });

  it("ekibi olmayan katılımcının mentoru yok", () => {
    const satirlar = kritikDevamsizlar(
      girdi({ katilimcilar: [kisi("x", "Xavi Yılmaz", null)], kayitlar: [] }),
    );
    expect(satirlar[0]?.mentorlar).toEqual([]);
    expect(mentorMetni(satirlar[0]!)).toBe(MENTOR_YOK);
  });
});

describe("mentorBugunEkipte", () => {
  const m: MentorUyeligi = {
    ekipId: "1",
    ad: "M",
    baslangic: "2026-12-01",
    bitis: "2026-12-05",
  };

  it("katılma ve ayrılma günleri dahil", () => {
    expect(mentorBugunEkipte(m, "2026-12-01")).toBe(true);
    expect(mentorBugunEkipte(m, "2026-12-05")).toBe(true);
  });

  it("katılmadan önce ve ayrıldıktan sonra değil", () => {
    expect(mentorBugunEkipte(m, "2026-11-30")).toBe(false);
    expect(mentorBugunEkipte(m, "2026-12-06")).toBe(false);
  });

  it("ayrılma günü yoksa hâlâ ekipte", () => {
    expect(mentorBugunEkipte({ ...m, bitis: null }, "2027-01-01")).toBe(true);
  });
});
