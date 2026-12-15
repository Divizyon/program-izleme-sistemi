import { describe, expect, it } from "vitest";

import {
  ETKINLIK_METINLERI as M,
  etkinlikVerisi,
  gecmiseOkumayiEkle,
  type KaynakGecmisi,
} from "./etkinlik-verisi";
import type { GunlukEtkinligi } from "./gunluk-katilim";
import type { LumaOkumaSonucu } from "./luma";

function etkinlik(ek: Partial<GunlukEtkinligi> = {}): GunlukEtkinligi {
  return {
    id: "1",
    gun: "2026-12-07",
    senkronBasarili: true,
    baslik: "Demo Günü",
    tur: "program_gunu",
    baslangic: "2026-12-07T06:00:00Z",
    bitis: "2026-12-07T14:00:00Z",
    ...ek,
  };
}

const basarili: KaynakGecmisi = {
  durum: "tamam",
  son: {
    started_at: "2026-12-11T07:00:00Z",
    finished_at: "2026-12-11T07:00:05Z",
    result: "success",
  },
  sonBasarili: {
    started_at: "2026-12-11T07:00:00Z",
    finished_at: "2026-12-11T07:00:05Z",
    result: "success",
  },
};
const hicYok: KaynakGecmisi = { durum: "tamam", son: null, sonBasarili: null };

const lumaTamam = (
  kayitlar: [string, { sayi: number; adlar: string[] }][],
): LumaOkumaSonucu => ({
  durum: "tamam",
  kayitlar: new Map(
    kayitlar.map(([id, k]) => [
      id,
      { ...k, kullaniciIdleri: [], eslesmeyenAdlar: [] },
    ]),
  ),
});

describe("etkinlikVerisi", () => {
  it("liste Günlük'ten gelir; Luma'da karşılığı olan sayı, olmayan 'Kayıt yok' alır", () => {
    const veri = etkinlikVerisi({
      gunluk: {
        durum: "tamam",
        etkinlikler: [
          etkinlik({ id: "2", gun: "2026-12-08", baslik: "Atölye" }),
          etkinlik(),
        ],
        katilim: new Map([
          ["1", { katilan: 2, eslesmeyen: 1, katilanEkipleri: [] }],
        ]),
      },
      luma: lumaTamam([["1", { sayi: 3, adlar: ["Ali", "Can", "Ece"] }]]),
      gecmis: { gunluk: basarili, luma: basarili },
    });
    expect(veri.durum).toBe("liste");
    expect(veri.uyarilar).toEqual([]);
    expect(veri.satirlar).toEqual([
      {
        id: "1",
        gun: "2026-12-07",
        ad: "Demo Günü",
        tur: "program_gunu",
        tarihMetni: "07.12.2026",
        baslangicSaati: "09:00",
        bitisSaati: "17:00",
        baslangicAni: "2026-12-07T06:00:00Z",
        bitisAni: "2026-12-07T14:00:00Z",
        kayit: {
          durum: "var",
          sayi: 3,
          adlar: ["Ali", "Can", "Ece"],
          kullaniciIdleri: [],
          eslesmeyenAdlar: [],
        },
        katilim: { katilan: 2, eslesmeyen: 1, katilanEkipleri: [] },
      },
      expect.objectContaining({
        id: "2",
        kayit: { durum: "kayit_yok", metin: "Kayıt yok" },
        // Katılım kaydı yoksa 0 (T10.3).
        katilim: { katilan: 0, eslesmeyen: 0, katilanEkipleri: [] },
      }),
    ]);
  });

  it("eksik bilgili etkinlik listede kalır; eksik alanda 'Belirtilmemiş'", () => {
    const veri = etkinlikVerisi({
      gunluk: {
        durum: "tamam",
        etkinlikler: [etkinlik({ baslik: null, tur: null, bitis: null })],
      },
      luma: lumaTamam([]),
      gecmis: { gunluk: basarili, luma: basarili },
    });
    expect(veri.satirlar?.[0]).toMatchObject({
      ad: M.belirtilmemis,
      tur: M.belirtilmemis,
      bitisSaati: M.belirtilmemis,
      baslangicSaati: "09:00",
    });
  });

  it("her kaynağın son güncelleme zamanı ayrı görünür", () => {
    const veri = etkinlikVerisi({
      gunluk: { durum: "tamam", etkinlikler: [] },
      luma: lumaTamam([]),
      gecmis: { gunluk: basarili, luma: hicYok },
    });
    expect(veri.kaynaklar).toEqual([
      {
        kaynak: "luma",
        ad: "Luma kayıtları",
        sonGuncellemeMetni: M.henuzGuncellenmedi,
        basarili: true,
      },
      {
        kaynak: "gunluk",
        ad: "Dijital Günlük",
        sonGuncellemeMetni: "11.12.2026 10:00",
        basarili: true,
      },
    ]);
  });

  it("Luma güncellenemezse uyarı kaynağı ve son başarılı zamanı söyler; liste Günlük'le devam eder", () => {
    const veri = etkinlikVerisi({
      gunluk: { durum: "tamam", etkinlikler: [etkinlik()] },
      luma: { durum: "hata" },
      gecmis: { gunluk: basarili, luma: basarili },
    });
    expect(veri.durum).toBe("liste");
    expect(veri.uyarilar).toEqual([
      "Etkinlik verisi güncellenemedi: Luma kayıtları. Son başarılı güncelleme: 11.12.2026 10:00.",
    ]);
    expect(veri.satirlar?.[0].kayit).toEqual({ durum: "bilinmiyor" });
  });

  it("Günlük güncellenemezse satır verilmez (ekran son başarılı veriyi tutar) ve uyarı çıkar", () => {
    const veri = etkinlikVerisi({
      gunluk: { durum: "hata" },
      luma: lumaTamam([]),
      gecmis: { gunluk: basarili, luma: basarili },
    });
    expect(veri.durum).toBe("guncellenemedi");
    expect(veri.satirlar).toBeNull();
    expect(veri.uyarilar).toEqual([
      "Etkinlik verisi güncellenemedi: Dijital Günlük. Son başarılı güncelleme: 11.12.2026 10:00.",
    ]);
  });

  it("veri hiç alınmadıysa 'Etkinlik verisi henüz alınmadı'; boş liste verilmez", () => {
    const veri = etkinlikVerisi({
      gunluk: { durum: "gorunum_yok" },
      luma: { durum: "hata" },
      gecmis: { gunluk: hicYok, luma: hicYok },
    });
    expect(veri.durum).toBe("henuz_alinmadi");
    expect(veri.satirlar).toBeNull();
    expect(veri.uyarilar).toEqual([
      "Etkinlik verisi henüz alınmadı: Luma kayıtları.",
      "Etkinlik verisi henüz alınmadı: Dijital Günlük.",
    ]);
  });

  it("geçmiş okunamazsa son başarılı zaman 'yok' yazar", () => {
    const veri = etkinlikVerisi({
      gunluk: { durum: "tamam", etkinlikler: [] },
      luma: { durum: "hata" },
      gecmis: { gunluk: basarili, luma: { durum: "okunamadi" } },
    });
    expect(veri.uyarilar).toEqual([
      "Etkinlik verisi güncellenemedi: Luma kayıtları. Son başarılı güncelleme: yok.",
    ]);
  });
});

describe("gecmiseOkumayiEkle (Performans 2 ve 4)", () => {
  const ESKI = {
    started_at: "2026-12-12T07:00:00Z",
    finished_at: "2026-12-12T07:00:01Z",
    result: "success",
  };
  const GECMIS: KaynakGecmisi = {
    durum: "tamam",
    son: ESKI,
    sonBasarili: ESKI,
  };
  const AN = new Date("2026-12-13T08:00:00Z");

  it("bu istekteki başarılı okuma son ve son başarılı güncelleme olur", () => {
    const g = gecmiseOkumayiEkle(GECMIS, { sonuc: "success", bitis: AN });
    expect(g).toEqual({
      durum: "tamam",
      son: {
        started_at: AN.toISOString(),
        finished_at: AN.toISOString(),
        result: "success",
      },
      sonBasarili: {
        started_at: AN.toISOString(),
        finished_at: AN.toISOString(),
        result: "success",
      },
    });
  });

  it("başarısız okuma son olur, son başarılı geçmişten kalır", () => {
    const g = gecmiseOkumayiEkle(GECMIS, { sonuc: "failed", bitis: AN });
    expect(g).toMatchObject({ son: { result: "failed" }, sonBasarili: ESKI });
  });

  it("okuma yoksa ya da geçmiş okunamadıysa geçmiş olduğu gibi kalır", () => {
    expect(gecmiseOkumayiEkle(GECMIS, null)).toBe(GECMIS);
    const okunamadi: KaynakGecmisi = { durum: "okunamadi" };
    expect(gecmiseOkumayiEkle(okunamadi, { sonuc: "success", bitis: AN })).toBe(
      okunamadi,
    );
  });

  it("Luma'nın son güncellemesi son başarılı aktarımdır; reddedilen dosya saymaz (E10-T06)", () => {
    const veri = etkinlikVerisi({
      gunluk: { durum: "tamam", etkinlikler: [] },
      luma: lumaTamam([]),
      gecmis: {
        gunluk: basarili,
        luma: {
          durum: "tamam",
          son: {
            started_at: "2026-12-12T07:00:00Z",
            finished_at: "2026-12-12T07:00:01Z",
            result: "failed",
          },
          sonBasarili: {
            started_at: "2026-12-11T07:00:00Z",
            finished_at: "2026-12-11T07:00:05Z",
            result: "success",
          },
        },
      },
    });
    expect(veri.kaynaklar[0]).toMatchObject({
      kaynak: "luma",
      sonGuncellemeMetni: "11.12.2026 10:00",
    });
  });
});
