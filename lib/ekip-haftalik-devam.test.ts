import { describe, expect, it } from "vitest";

import type { Etkinlik, EtkinlikKaydi } from "./devam";
import {
  aktifEkipKimlikleri,
  ekipHaftalikDevam,
  type EkipHaftalikGirdisi,
  type EkipUyeligi,
} from "./ekip-haftalik-devam";

// Program 2 Kasım 2026 Pazartesi başlar; bugün 9 Aralık Çarşamba (6. hafta).
const BUGUN = "2026-12-09";

const etkinlik = (id: string, gun: string): Etkinlik => ({
  id,
  gun,
  senkronBasarili: true,
});
const katildi = (katilimciId: string, etkinlikId: string): EtkinlikKaydi => ({
  katilimciId,
  etkinlikId,
  durum: "attended",
});
const katilmadi = (katilimciId: string, etkinlikId: string): EtkinlikKaydi => ({
  katilimciId,
  etkinlikId,
  durum: "absent",
});
const uyelik = (
  ekipId: string,
  katilimciId: string,
  giris: string,
  cikis: string | null = null,
): EkipUyeligi => ({ ekipId, katilimciId, giris, cikis });

function girdi(ek: Partial<EkipHaftalikGirdisi> = {}): EkipHaftalikGirdisi {
  return {
    programBaslangic: "2026-11-02",
    bugun: BUGUN,
    ekipler: [
      { id: "1", ad: "Ekip A" },
      { id: "2", ad: "Ekip B" },
    ],
    uyelikler: [],
    etkinlikler: [],
    kayitlar: [],
    ...ek,
  };
}

/** Ekibin haftalık oranları, hafta sırasıyla (oran yoksa null). */
function oranlar(g: EkipHaftalikGirdisi, ekipId: string) {
  const seri = ekipHaftalikDevam(g).find((s) => s.id === ekipId);
  return seri?.noktalar.map((n) => n.oran) ?? null;
}

describe("ekiplerin haftalık devamı (T-32.1)", () => {
  it("her ekip için program başından bugünün haftasına kadar bir nokta; son hafta devam ediyor", () => {
    const seriler = ekipHaftalikDevam(
      girdi({
        uyelikler: [
          uyelik("1", "ayse", "2026-11-02"),
          uyelik("2", "can", "2026-11-02"),
        ],
      }),
    );
    expect(seriler.map((s) => s.ad)).toEqual(["Ekip A", "Ekip B"]);
    for (const s of seriler) {
      expect(s.noktalar).toHaveLength(6);
      expect(s.noktalar[0]).toMatchObject({
        no: 1,
        baslangic: "2026-11-02",
        bitis: "2026-11-08",
      });
      expect(s.noktalar.map((n) => n.devamEdiyor)).toEqual([
        false,
        false,
        false,
        false,
        false,
        true,
      ]);
    }
  });

  it("ekibin oranı o ekipteki üyelerin Katıldı toplamı / paydası; verisiz hafta %0 değil null", () => {
    const g = girdi({
      uyelikler: [
        uyelik("1", "ayse", "2026-11-02"),
        uyelik("1", "deniz", "2026-11-02"),
        uyelik("2", "can", "2026-11-02"),
      ],
      etkinlikler: [etkinlik("e1", "2026-11-03"), etkinlik("e2", "2026-11-17")],
      kayitlar: [
        katildi("ayse", "e1"),
        katilmadi("deniz", "e1"),
        katildi("can", "e1"),
        katildi("ayse", "e2"),
        katildi("deniz", "e2"),
        katilmadi("can", "e2"),
      ],
    });
    expect(oranlar(g, "1")).toEqual([50, null, 100, null, null, null]);
    expect(oranlar(g, "2")).toEqual([100, null, 0, null, null, null]);
  });

  it("ekip değiştiren katılımcı etkinliğin gününde hangi ekipteyse orada sayılır (Ali örneği)", () => {
    // Ali 2 Kasım'da A'ya katıldı, 30 Kasım'da B'ye geçti. A'nın kalıcı üyesi
    // Ayşe, B'nin kalıcı üyesi Can.
    const g = girdi({
      uyelikler: [
        uyelik("1", "ali", "2026-11-02", "2026-11-30"),
        uyelik("2", "ali", "2026-11-30"),
        uyelik("1", "ayse", "2026-11-02"),
        uyelik("2", "can", "2026-11-02"),
      ],
      etkinlikler: [
        etkinlik("kasim", "2026-11-04"),
        etkinlik("aralik", "2026-12-02"),
      ],
      kayitlar: [
        katildi("ali", "kasim"),
        katildi("ayse", "kasim"),
        katilmadi("can", "kasim"),
        katilmadi("ali", "aralik"),
        katildi("ayse", "aralik"),
        katildi("can", "aralik"),
      ],
    });
    // A: Kasım haftasında Ali + Ayşe (2/2); Aralık haftasında yalnızca Ayşe (1/1).
    expect(oranlar(g, "1")).toEqual([100, null, null, null, 100, null]);
    // B: Kasım haftasında yalnızca Can (0/1); Aralık haftasında Ali + Can (1/2).
    expect(oranlar(g, "2")).toEqual([0, null, null, null, 50, null]);
  });

  it("hafta ortasında ekip değiştirende ayrılış günü ve sonrası yeni ekibe sayılır", () => {
    // Ali Çarşamba (2 Aralık) A'dan B'ye geçti: Salı etkinliği A'ya, Çarşamba
    // ve Perşembe B'ye. Ayşe A'da kalıyor ve üç etkinliğe de katıldı.
    const g = girdi({
      bugun: "2026-12-06",
      uyelikler: [
        uyelik("1", "ali", "2026-11-02", "2026-12-02"),
        uyelik("2", "ali", "2026-12-02"),
        uyelik("1", "ayse", "2026-11-02"),
      ],
      etkinlikler: [
        etkinlik("sali", "2026-12-01"),
        etkinlik("carsamba", "2026-12-02"),
        etkinlik("persembe", "2026-12-03"),
      ],
      kayitlar: [
        katildi("ali", "sali"),
        katilmadi("ali", "carsamba"),
        katildi("ali", "persembe"),
        katildi("ayse", "sali"),
        katildi("ayse", "carsamba"),
        katildi("ayse", "persembe"),
      ],
    });
    // A, 5. hafta: Ali yalnız Salı (1/1) + Ayşe 3/3 = 4/4. Ali'nin Çarşamba
    // devamsızlığı A'ya girmez (ayrılış günü artık A'da değil).
    expect(oranlar(g, "1")?.[4]).toBe(100);
    // B, 5. hafta: Ali Çarşamba ve Perşembe = 1/2.
    expect(oranlar(g, "2")?.[4]).toBe(50);
  });

  it("ekibe katılmadan önceki etkinlik o ekipte sayılmaz", () => {
    const g = girdi({
      uyelikler: [
        uyelik("1", "ayse", "2026-11-02"),
        uyelik("1", "yeni", "2026-11-10"),
      ],
      etkinlikler: [etkinlik("e1", "2026-11-03"), etkinlik("e2", "2026-11-11")],
      kayitlar: [
        katildi("ayse", "e1"),
        katilmadi("yeni", "e1"),
        katildi("ayse", "e2"),
        katilmadi("yeni", "e2"),
      ],
    });
    expect(oranlar(g, "1")?.slice(0, 2)).toEqual([100, 50]);
  });

  it("gerçekleşmemiş (bugünden sonraki) etkinlik sayılmaz", () => {
    const g = girdi({
      uyelikler: [uyelik("1", "ayse", "2026-11-02")],
      etkinlikler: [
        etkinlik("bugun", "2026-12-09"),
        etkinlik("yarin", "2026-12-10"),
      ],
      kayitlar: [katildi("ayse", "bugun")],
    });
    expect(oranlar(g, "1")?.[5]).toBe(100);
  });

  it("Ortak Veri'ye eklenen ekip grafikte çıkar; mevcut ekiplerin sırası değişmez", () => {
    const once = girdi({
      uyelikler: [
        uyelik("1", "ayse", "2026-11-02"),
        uyelik("2", "can", "2026-11-02"),
      ],
    });
    const sonra = girdi({
      ekipler: [{ id: "3", ad: "Çınar" }, ...once.ekipler],
      uyelikler: [...once.uyelikler, uyelik("3", "ece", "2026-12-07")],
    });
    expect(ekipHaftalikDevam(once).map((s) => s.ad)).toEqual([
      "Ekip A",
      "Ekip B",
    ]);
    expect(ekipHaftalikDevam(sonra).map((s) => s.ad)).toEqual([
      "Ekip A",
      "Ekip B",
      "Çınar",
    ]);
  });

  it("aktif katılımcısı olmayan ekip çizilmez (PO kararı, 7 Aralık)", () => {
    const g = girdi({
      uyelikler: [
        uyelik("1", "ayse", "2026-11-02"),
        uyelik("2", "can", "2026-11-02", "2026-12-01"),
      ],
    });
    expect(ekipHaftalikDevam(g).map((s) => s.id)).toEqual(["1"]);
    expect(aktifEkipKimlikleri(g.uyelikler, BUGUN)).toEqual(new Set(["1"]));
  });

  it("çıktıda kişi bilgisi yok: yalnızca ekip kimliği, adı ve haftalık oranlar", () => {
    const [seri] = ekipHaftalikDevam(
      girdi({
        uyelikler: [uyelik("1", "ayse", "2026-11-02")],
        etkinlikler: [etkinlik("e1", "2026-11-03")],
        kayitlar: [katildi("ayse", "e1")],
      }),
    );
    expect(Object.keys(seri).sort()).toEqual(["ad", "id", "noktalar"]);
    expect(Object.keys(seri.noktalar[0]).sort()).toEqual([
      "baslangic",
      "bitis",
      "devamEdiyor",
      "no",
      "oran",
      "payda",
    ]);
    expect(JSON.stringify(seri)).not.toContain("ayse");
  });

  it("program henüz başlamadıysa boş", () => {
    expect(
      ekipHaftalikDevam(girdi({ programBaslangic: "2026-12-14" })),
    ).toEqual([]);
  });
});
