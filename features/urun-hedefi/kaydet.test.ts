import { describe, expect, it } from "vitest";

import { URUN_HEDEFI_UYARISI } from "@/lib/urun-hedefi";
import type { Oturum } from "@/lib/yetki";

import {
  DONEM_GECERSIZ_MESAJI,
  KAYDEDILEMEDI_MESAJI,
  urunHedefiniKaydet,
  type HedefSatiriEklemesi,
} from "./kaydet";

const DIREKTOR: Oturum = { kullaniciId: "kullanici-1", rol: "direktor" };

function sahteEkle() {
  const satirlar: HedefSatiriEklemesi[] = [];
  return {
    satirlar,
    ekle: async (satir: HedefSatiriEklemesi) => {
      satirlar.push(satir);
    },
  };
}

describe("urunHedefiniKaydet", () => {
  it("Direktörlük hedefi kendi adına yeni satır olarak ekler", async () => {
    const { satirlar, ekle } = sahteEkle();
    const sonuc = await urunHedefiniKaydet({
      oturum: DIREKTOR,
      donemDegeri: "7",
      hedefDegeri: " 24 ",
      ekle,
    });

    expect(sonuc).toEqual({ durum: "kaydedildi", deger: 24 });
    expect(satirlar).toEqual([
      { iteration_id: 7, value: 24, set_by: "kullanici-1" },
    ]);
  });

  it("güncelleme de yeni satırdır (eski değer önceki satırda kalır)", async () => {
    const { satirlar, ekle } = sahteEkle();
    for (const hedef of ["10", "12"]) {
      await urunHedefiniKaydet({
        oturum: DIREKTOR,
        donemDegeri: "7",
        hedefDegeri: hedef,
        ekle,
      });
    }
    expect(satirlar.map((s) => s.value)).toEqual([10, 12]);
  });

  it.each(["", "  ", "0", "-5", "2,5", "abc"])(
    "%s reddedilir, uyarı döner ve hiçbir şey yazılmaz",
    async (hedef) => {
      const { satirlar, ekle } = sahteEkle();
      const sonuc = await urunHedefiniKaydet({
        oturum: DIREKTOR,
        donemDegeri: "7",
        hedefDegeri: hedef,
        ekle,
      });
      expect(sonuc).toEqual({
        durum: "uyari",
        uyari: URUN_HEDEFI_UYARISI,
        girilen: hedef,
      });
      expect(satirlar).toEqual([]);
    },
  );

  it("hedef alanı hiç gelmezse uyarı döner", async () => {
    const { satirlar, ekle } = sahteEkle();
    const sonuc = await urunHedefiniKaydet({
      oturum: DIREKTOR,
      donemDegeri: "7",
      hedefDegeri: null,
      ekle,
    });
    expect(sonuc).toMatchObject({ durum: "uyari", girilen: "" });
    expect(satirlar).toEqual([]);
  });

  it.each([null, "", "x", "0"])(
    "dönem geçersizse (%s) hata döner ve yazılmaz",
    async (donem) => {
      const { satirlar, ekle } = sahteEkle();
      const sonuc = await urunHedefiniKaydet({
        oturum: DIREKTOR,
        donemDegeri: donem,
        hedefDegeri: "10",
        ekle,
      });
      expect(sonuc).toEqual({ durum: "hata", mesaj: DONEM_GECERSIZ_MESAJI });
      expect(satirlar).toEqual([]);
    },
  );

  it("oturum yoksa 401; değer doğrulanmaz ve yazılmaz", async () => {
    const { satirlar, ekle } = sahteEkle();
    const sonuc = await urunHedefiniKaydet({
      oturum: null,
      donemDegeri: "7",
      hedefDegeri: "10",
      ekle,
    });
    expect(sonuc).toEqual({ durum: 401 });
    expect(satirlar).toEqual([]);
  });

  it("rolü olmayan hesap 403 alır, geçersiz değerde de", async () => {
    const { satirlar, ekle } = sahteEkle();
    const oturum: Oturum = { kullaniciId: "kullanici-2", rol: null };
    expect(
      await urunHedefiniKaydet({
        oturum,
        donemDegeri: "7",
        hedefDegeri: "10",
        ekle,
      }),
    ).toEqual({ durum: 403 });
    expect(
      await urunHedefiniKaydet({
        oturum,
        donemDegeri: "7",
        hedefDegeri: "-1",
        ekle,
      }),
    ).toEqual({ durum: 403 });
    expect(satirlar).toEqual([]);
  });

  it("ekleme başarısızsa hata mesajı döner", async () => {
    const sonuc = await urunHedefiniKaydet({
      oturum: DIREKTOR,
      donemDegeri: "7",
      hedefDegeri: "10",
      ekle: async () => {
        throw new Error("RLS");
      },
    });
    expect(sonuc).toEqual({ durum: "hata", mesaj: KAYDEDILEMEDI_MESAJI });
  });
});
