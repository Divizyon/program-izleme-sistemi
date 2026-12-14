import { describe, expect, it } from "vitest";

import type { Oturum } from "@/lib/yetki";
import { ESIK_UYARISI } from "@/lib/yetkinlik-esigi";

import {
  type EsikSatirEklemesi,
  KAYDEDILEMEDI_MESAJI,
  YETKINLIK_GECERSIZ,
  yetkinlikEsiginiKaydet,
} from "./kaydet";

const DIREKTOR: Oturum = { kullaniciId: "kullanici-1", rol: "direktor" };
const Y1 = "11111111-1111-4111-8111-111111111111";

function sahteEkle() {
  const satirlar: EsikSatirEklemesi[] = [];
  return {
    satirlar,
    ekle: async (s: EsikSatirEklemesi) => {
      satirlar.push(s);
    },
  };
}

describe("yetkinlikEsiginiKaydet", () => {
  it("Direktörlük geçerli değeri kendi adına, yeni satır olarak ekler", async () => {
    const { satirlar, ekle } = sahteEkle();
    const sonuc = await yetkinlikEsiginiKaydet({
      oturum: DIREKTOR,
      yetkinlikId: Y1,
      formDegeri: " 0,25 ",
      ekle,
    });
    expect(sonuc).toEqual({ durum: "kaydedildi", deger: 0.25 });
    expect(satirlar).toEqual([
      { competency_id: Y1, value: 0.25, set_by: "kullanici-1" },
    ]);
  });

  it.each(["-1", "", "abc"])(
    "%s reddedilir ve hiçbir şey yazılmaz",
    async (deger) => {
      const { satirlar, ekle } = sahteEkle();
      expect(
        await yetkinlikEsiginiKaydet({
          oturum: DIREKTOR,
          yetkinlikId: Y1,
          formDegeri: deger,
          ekle,
        }),
      ).toEqual({ durum: "uyari", uyari: ESIK_UYARISI, girilen: deger });
      expect(satirlar).toEqual([]);
    },
  );

  it("yetkinlik kimliği uuid değilse uyarı", async () => {
    const { satirlar, ekle } = sahteEkle();
    expect(
      await yetkinlikEsiginiKaydet({
        oturum: DIREKTOR,
        yetkinlikId: "x",
        formDegeri: "1",
        ekle,
      }),
    ).toEqual({ durum: "uyari", uyari: YETKINLIK_GECERSIZ, girilen: "1" });
    expect(satirlar).toEqual([]);
  });

  it("oturum yoksa 401, rolsüz 403; yazılmaz", async () => {
    const { satirlar, ekle } = sahteEkle();
    expect(
      await yetkinlikEsiginiKaydet({
        oturum: null,
        yetkinlikId: Y1,
        formDegeri: "1",
        ekle,
      }),
    ).toEqual({ durum: 401 });
    expect(
      await yetkinlikEsiginiKaydet({
        oturum: { kullaniciId: "k2", rol: null },
        yetkinlikId: Y1,
        formDegeri: "1",
        ekle,
      }),
    ).toEqual({ durum: 403 });
    expect(satirlar).toEqual([]);
  });

  it("ekleme başarısızsa hata mesajı döner", async () => {
    expect(
      await yetkinlikEsiginiKaydet({
        oturum: DIREKTOR,
        yetkinlikId: Y1,
        formDegeri: "1",
        ekle: async () => {
          throw new Error("RLS");
        },
      }),
    ).toEqual({ durum: "hata", mesaj: KAYDEDILEMEDI_MESAJI });
  });
});
