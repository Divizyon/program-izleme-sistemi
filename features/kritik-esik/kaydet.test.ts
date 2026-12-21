import { describe, expect, it } from "vitest";

import { KRITIK_ESIK_UYARISI } from "@/lib/kritik-esik";
import type { Oturum } from "@/lib/yetki";

import { KAYDEDILEMEDI_MESAJI, kritikEsigiKaydet } from "./kaydet";

const DIREKTOR: Oturum = { kullaniciId: "kullanici-1", rol: "direktor" };

function sahteEkle() {
  const satirlar: { value: number; set_by: string }[] = [];
  return {
    satirlar,
    ekle: async (satir: { value: number; set_by: string }) => {
      satirlar.push(satir);
    },
  };
}

describe("kritikEsigiKaydet", () => {
  it("Direktörlük geçerli değeri kendi adına ekler", async () => {
    const { satirlar, ekle } = sahteEkle();
    const sonuc = await kritikEsigiKaydet({
      oturum: DIREKTOR,
      formDegeri: " 75 ",
      ekle,
    });

    expect(sonuc).toEqual({ durum: "kaydedildi", deger: 75 });
    expect(satirlar).toEqual([{ value: 75, set_by: "kullanici-1" }]);
  });

  it.each(["0", "100"])("uç değer %s kabul edilir", async (deger) => {
    const { ekle } = sahteEkle();
    const sonuc = await kritikEsigiKaydet({
      oturum: DIREKTOR,
      formDegeri: deger,
      ekle,
    });
    expect(sonuc).toEqual({ durum: "kaydedildi", deger: Number(deger) });
  });

  it.each(["101", "-1", "85,5", "85.5", "", "abc", "%80", "1e2"])(
    "%s reddedilir, aralığı belirten uyarı döner ve hiçbir şey yazılmaz",
    async (deger) => {
      const { satirlar, ekle } = sahteEkle();
      const sonuc = await kritikEsigiKaydet({
        oturum: DIREKTOR,
        formDegeri: deger,
        ekle,
      });

      expect(sonuc).toEqual({
        durum: "uyari",
        uyari: KRITIK_ESIK_UYARISI,
        girilen: deger,
      });
      expect(KRITIK_ESIK_UYARISI).toContain("0 ile 100");
      expect(satirlar).toEqual([]);
    },
  );

  it("alan hiç gelmezse uyarı döner", async () => {
    const { satirlar, ekle } = sahteEkle();
    const sonuc = await kritikEsigiKaydet({
      oturum: DIREKTOR,
      formDegeri: null,
      ekle,
    });
    expect(sonuc).toMatchObject({ durum: "uyari", girilen: "" });
    expect(satirlar).toEqual([]);
  });

  it("oturum yoksa 401; değer doğrulanmaz ve yazılmaz", async () => {
    const { satirlar, ekle } = sahteEkle();
    const sonuc = await kritikEsigiKaydet({
      oturum: null,
      formDegeri: "75",
      ekle,
    });
    expect(sonuc).toEqual({ durum: 401 });
    expect(satirlar).toEqual([]);
  });

  it("rolü olmayan hesap 403 alır, geçersiz değerde de", async () => {
    const { satirlar, ekle } = sahteEkle();
    const oturum: Oturum = { kullaniciId: "kullanici-2", rol: null };

    expect(await kritikEsigiKaydet({ oturum, formDegeri: "75", ekle })).toEqual(
      { durum: 403 },
    );
    expect(
      await kritikEsigiKaydet({ oturum, formDegeri: "101", ekle }),
    ).toEqual({ durum: 403 });
    expect(satirlar).toEqual([]);
  });

  it("ekleme başarısızsa hata mesajı döner", async () => {
    const sonuc = await kritikEsigiKaydet({
      oturum: DIREKTOR,
      formDegeri: "75",
      ekle: async () => {
        throw new Error("RLS");
      },
    });
    expect(sonuc).toEqual({ durum: "hata", mesaj: KAYDEDILEMEDI_MESAJI });
  });
});
