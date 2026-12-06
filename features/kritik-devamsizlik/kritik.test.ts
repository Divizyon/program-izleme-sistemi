import { describe, expect, it } from "vitest";

import type { DevamKaydi, KayitDurumu } from "@/lib/devam";

import {
  kritikDevamsizlar,
  MENTOR_YOK,
  mentorBugunEkipte,
  mentorMetni,
  type KritikGirdisi,
  type KritikKatilimci,
  type MentorUyeligi,
} from "./kritik";

// 1–5 Aralık beş program günü; 8 Aralık henüz gerçekleşmedi (bugün 5 Aralık).
// 5 Aralık'ta kaynağın başarılı senkronu yok: o gün kaydı olmayan Kayıt eksik.
const GUNLER = [
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
  "2026-12-05",
];
const GELECEK = "2026-12-08";
const BUGUN = "2026-12-05";
const SENKRON = new Set(GUNLER.slice(0, 4));

function kayitlar(id: string, durumlar: (KayitDurumu | null)[]): DevamKaydi[] {
  return durumlar.flatMap((durum, i) =>
    durum === null ? [] : [{ katilimciId: id, gun: GUNLER[i]!, durum }],
  );
}

const kisi = (
  id: string,
  ad: string,
  ekipId: string | null,
  aktif = true,
): KritikKatilimci => ({
  id,
  ad,
  ekipId,
  ekip: ekipId === null ? null : `Ekip ${ekipId}`,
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
      kisi("e", "Ece Tan", "2"),
    ],
    mentorlar: MENTORLAR,
    programGunleri: [...GUNLER, GELECEK],
    basariliSenkronGunleri: SENKRON,
    kayitlar: [
      // 2/5 → %40, Kritik. Gelecekteki gün sayılmaz.
      ...kayitlar("a", ["attended", "absent", "absent", "absent", "attended"]),
      { katilimciId: "a", gun: GELECEK, durum: "attended" },
      // 4/5 → %80, Normal (Online katıldı, Mazeretli katılmadı sayılır).
      ...kayitlar("b", [
        "attended",
        "online",
        "attended",
        "attended",
        "excused",
      ]),
      // 3/4 → %75, 5 Aralık Kayıt eksik. Paydaya girseydi 3/5 = %60 Kritik olurdu.
      ...kayitlar("c", ["attended", "attended", "attended", "absent", null]),
      // Pasif: hiç kaydı yok ama listede de yok.
      // e: kayıt yok; senkronlu dört gün Katılmadı, 5 Aralık Kayıt eksik → 0/4.
    ],
    bugun: BUGUN,
    esik: 70,
    ...ek,
  };
}

describe("kritikDevamsizlar (T-27.1)", () => {
  it("eşiğin altındaki katılımcı Kritik Devamsızlık etiketli, mentor sütunu dolu", () => {
    const a = kritikDevamsizlar(girdi()).find((s) => s.id === "a");
    expect(a).toMatchObject({
      etiketler: ["kritik_devamsizlik"],
      katildigiGun: 2,
      devamsizGun: 3,
      oranMetni: "%40,0",
      mentorlar: ["Ahmet Er", "Mehmet Yıldız"],
    });
    expect(mentorMetni(a!)).toBe("Ahmet Er, Mehmet Yıldız");
  });

  it("Kayıt eksik günü olan katılımcı bu yüzden Kritik'e düşmüyor, Kayıt eksik görünüyor", () => {
    const c = kritikDevamsizlar(girdi()).find((s) => s.id === "c");
    expect(c).toMatchObject({
      etiketler: ["kayit_eksik"],
      kayitEksikGun: 1,
      oranMetni: "%75,0",
    });
  });

  it("gerçekleşmemiş günler hesaba girmiyor", () => {
    const a = kritikDevamsizlar(girdi()).find((s) => s.id === "a");
    // 8 Aralık'taki Katıldı kaydı sayılsaydı 3/6 olurdu.
    expect(a).toMatchObject({ katildigiGun: 2, devamsizGun: 3, oran: 40 });
  });

  it("eşiğin üstündeki ve pasif katılımcı listede yok", () => {
    const idler = kritikDevamsizlar(girdi()).map((s) => s.id);
    expect(idler).not.toContain("b");
    expect(idler).not.toContain("d");
  });

  it("hem Kritik hem Kayıt eksik olan iki etiketi de taşıyor", () => {
    const e = kritikDevamsizlar(girdi()).find((s) => s.id === "e");
    expect(e).toMatchObject({
      etiketler: ["kritik_devamsizlik", "kayit_eksik"],
      oranMetni: "%0,0",
      mentorlar: [],
    });
    expect(mentorMetni(e!)).toBe(MENTOR_YOK);
  });

  it("sıra: Kritik olanlar en düşük oranla önce, sonra yalnızca Kayıt eksik olanlar", () => {
    expect(kritikDevamsizlar(girdi()).map((s) => s.id)).toEqual([
      "e",
      "a",
      "c",
    ]);
  });

  it("eşikteki katılımcı (Sınırda) Kritik sayılmıyor", () => {
    // a %40; eşik 40 → Sınırda, listede yok.
    expect(
      kritikDevamsizlar(girdi({ esik: 40 })).map((s) => s.id),
    ).not.toContain("a");
    expect(kritikDevamsizlar(girdi({ esik: 41 })).map((s) => s.id)).toContain(
      "a",
    );
  });

  it("bütün günleri Kayıt eksik olan katılımcının oranı yok, Kritik sayılmıyor", () => {
    const satirlar = kritikDevamsizlar(
      girdi({ programGunleri: [GUNLER[4]!], kayitlar: [] }),
    );
    expect(satirlar.find((s) => s.id === "a")).toMatchObject({
      etiketler: ["kayit_eksik"],
      oran: null,
      oranMetni: "—",
    });
  });

  it("ekibi olmayan katılımcının mentoru yok", () => {
    const satirlar = kritikDevamsizlar(
      girdi({ katilimcilar: [kisi("x", "Xavi Yılmaz", null)] }),
    );
    expect(satirlar[0]?.mentorlar).toEqual([]);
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
