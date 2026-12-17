import { describe, expect, it, vi } from "vitest";

import { KARAR_NOTU_METINLERI } from "@/lib/uyari-karar";

import {
  KAYDEDILEMEDI_MESAJI,
  kararNotuKaydet,
  UYARI_BULUNAMADI_MESAJI,
  type KararNotuGirdisi,
} from "./karar-notu";

const DIREKTOR = { kullaniciId: "kullanici-1", rol: "direktor" as const };
const SIMDI = new Date("2026-12-16T11:05:00.000Z");

function girdi(ek: Partial<KararNotuGirdisi> = {}): KararNotuGirdisi {
  return {
    oturum: DIREKTOR,
    uyariDegeri: "7",
    notDegeri: "  Mentorla görüşüldü, takipte.  ",
    izinVar: vi.fn(async () => true),
    yaz: vi.fn(async () => true),
    simdi: () => SIMDI,
    ...ek,
  };
}

describe("kararNotuKaydet (E7-T07)", () => {
  it("not, yazan ve zaman birlikte yazılır; yalnız son hali (AC-08.1, 08.2)", async () => {
    const g = girdi();
    expect(await kararNotuKaydet(g)).toEqual({
      durum: "kaydedildi",
      uyariId: 7,
    });
    expect(g.yaz).toHaveBeenCalledWith({
      uyariId: 7,
      not: "Mentorla görüşüldü, takipte.",
      yazan: "kullanici-1",
      zaman: "2026-12-16T11:05:00.000Z",
    });
  });

  it("boş not kaydedilmez, hiçbir şey yazılmaz (AC-08.4)", async () => {
    for (const notDegeri of ["", "    ", null]) {
      const g = girdi({ notDegeri });
      expect(await kararNotuKaydet(g)).toEqual({
        durum: "uyari",
        uyariId: 7,
        uyari: KARAR_NOTU_METINLERI.bos,
        girilen: typeof notDegeri === "string" ? notDegeri : "",
      });
      expect(g.yaz).not.toHaveBeenCalled();
    }
  });

  it("oturum yoksa 401, rolü yoksa 403; değer doğrulanmaz", async () => {
    const yok = girdi({ oturum: null });
    expect(await kararNotuKaydet(yok)).toEqual({ durum: 401 });
    const rolsuz = girdi({ oturum: { kullaniciId: "k2", rol: null } });
    expect(await kararNotuKaydet(rolsuz)).toEqual({ durum: 403 });
    expect(rolsuz.izinVar).not.toHaveBeenCalled();
    expect(rolsuz.yaz).not.toHaveBeenCalled();
  });

  it("güncelleme izni yoksa 403; izin okunamazsa hata", async () => {
    const izinsiz = girdi({ izinVar: vi.fn(async () => false) });
    expect(await kararNotuKaydet(izinsiz)).toEqual({ durum: 403 });
    expect(izinsiz.yaz).not.toHaveBeenCalled();

    const okunamadi = girdi({
      izinVar: vi.fn(async () => {
        throw new Error("rpc");
      }),
    });
    expect(await kararNotuKaydet(okunamadi)).toEqual({
      durum: "hata",
      uyariId: null,
      mesaj: KAYDEDILEMEDI_MESAJI,
    });
  });

  it("uyarı kimliği geçersizse ya da uyarı yoksa yazılmaz", async () => {
    const gecersiz = girdi({ uyariDegeri: "abc" });
    expect(await kararNotuKaydet(gecersiz)).toMatchObject({
      durum: "hata",
      mesaj: UYARI_BULUNAMADI_MESAJI,
    });
    expect(gecersiz.yaz).not.toHaveBeenCalled();

    const yok = girdi({ yaz: vi.fn(async () => false) });
    expect(await kararNotuKaydet(yok)).toEqual({
      durum: "hata",
      uyariId: 7,
      mesaj: UYARI_BULUNAMADI_MESAJI,
    });
  });

  it("yazma hata verirse kaydedilmedi sayılır", async () => {
    const g = girdi({
      yaz: vi.fn(async () => {
        throw new Error("db");
      }),
    });
    expect(await kararNotuKaydet(g)).toEqual({
      durum: "hata",
      uyariId: 7,
      mesaj: KAYDEDILEMEDI_MESAJI,
    });
  });
});
